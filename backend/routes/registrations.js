const express = require('express');
const router = express.Router();
const { promisePool } = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { logRegistration } = require('../services/activityLogger');
const { EVENT_STATUS, REGISTRATION_STATUS } = require('../config/constants');

/**
 * @route   POST /api/registrations
 * @desc    Register for an event
 * @access  Private
 */
router.post('/', authenticate, async (req, res) => {
  let connection;
  try {
    const { event_id, registration_data } = req.body;

    if (!event_id) {
      return res.status(400).json({
        success: false,
        message: 'Event ID is required'
      });
    }

    // Get a connection for the transaction
    connection = await promisePool.getConnection();
    await connection.beginTransaction();

    // Check if event exists and is accepting registrations
    // Use FOR UPDATE to lock the row and prevent concurrent modifications during this check
    const [events] = await connection.query(
      'SELECT * FROM events WHERE id = ? AND status = ? FOR UPDATE',
      [event_id, EVENT_STATUS.PUBLISHED]
    );

    if (events.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Event not found or not available for registration'
      });
    }

    const event = events[0];

    // Check if registration deadline passed
    if (event.registration_deadline && new Date(event.registration_deadline) < new Date()) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Registration deadline has passed'
      });
    }

    // Check if event is full
    if (event.max_participants > 0) {
      const [regCount] = await connection.query(
        'SELECT COUNT(*) as count FROM registrations WHERE event_id = ? AND status != ?',
        [event_id, REGISTRATION_STATUS.CANCELLED]
      );

      if (regCount[0].count >= event.max_participants) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Event is full'
        });
      }
    }

    // Check if already registered
    const [existing] = await connection.query(
      'SELECT * FROM registrations WHERE user_id = ? AND event_id = ?',
      [req.user.userId, event_id]
    );

    if (existing.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: 'Already registered for this event',
        data: existing[0]
      });
    }

    // Create registration
    const [result] = await connection.query(
      'INSERT INTO registrations (user_id, event_id, registration_data, status) VALUES (?, ?, ?, ?)',
      [req.user.userId, event_id, JSON.stringify(registration_data || {}), REGISTRATION_STATUS.REGISTERED]
    );

    await connection.commit();

    // Get created registration (can use pool here as it's a read after commit)
    const [registrations] = await promisePool.query(
      `SELECT r.*, e.title as event_title, e.date as event_date, e.venue
       FROM registrations r
       JOIN events e ON r.event_id = e.id
       WHERE r.id = ?`,
      [result.insertId]
    );

    // Log registration activity to notifications
    // Using try-catch to ensure failure here doesn't affect the response
    try {
      await logRegistration(req.user.userId, event_id, event.title);
    } catch (logError) {
      console.error('Error logging registration activity:', logError);
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: registrations[0]
    });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Error creating registration:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  } finally {
    if (connection) connection.release();
  }
});

/**
 * @route   GET /api/registrations/my
 * @desc    Get current user's registrations
 * @access  Private
 */
router.get('/my', authenticate, async (req, res) => {
  try {
    const { status, upcoming } = req.query;

    let query = `SELECT r.*, e.title, e.description, e.date, e.end_date, e.venue, e.banner_url, e.category, e.status as event_status
                 FROM registrations r
                 JOIN events e ON r.event_id = e.id
                 WHERE r.user_id = ?`;
    const params = [req.user.userId];

    if (status) {
      query += ' AND r.status = ?';
      params.push(status);
    }

    if (upcoming === 'true') {
      query += ' AND e.date >= NOW()';
    }

    query += ' ORDER BY e.date DESC';

    const [registrations] = await promisePool.query(query, params);

    res.json({
      success: true,
      data: registrations
    });
  } catch (error) {
    console.error('Error fetching registrations:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

/**
 * @route   GET /api/registrations/:id
 * @desc    Get registration details
 * @access  Private
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const [registrations] = await promisePool.query(
      `SELECT r.*, e.title, e.description, e.date, e.end_date, e.venue, e.banner_url, e.category,
              u.name as user_name, u.email
       FROM registrations r
       JOIN events e ON r.event_id = e.id
       JOIN users u ON r.user_id = u.id
       WHERE r.id = ?`,
      [id]
    );

    if (registrations.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found'
      });
    }

    const registration = registrations[0];

    // Check if user owns this registration or is admin/organizer
    if (req.user.role === 'user' && registration.user_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this registration'
      });
    }

    res.json({
      success: true,
      data: registration
    });
  } catch (error) {
    console.error('Error fetching registration:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

/**
 * @route   DELETE /api/registrations/:id
 * @desc    Cancel registration
 * @access  Private
 */
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // Get registration
    const [registrations] = await promisePool.query(
      'SELECT * FROM registrations WHERE id = ?',
      [id]
    );

    if (registrations.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found'
      });
    }

    const registration = registrations[0];

    // Check if user owns this registration
    if (registration.user_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this registration'
      });
    }

    // Check if already attended
    if (registration.attended) {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel - attendance already marked'
      });
    }

    // Update status to cancelled
    await promisePool.query(
      'UPDATE registrations SET status = ? WHERE id = ?',
      [REGISTRATION_STATUS.CANCELLED, id]
    );

    res.json({
      success: true,
      message: 'Registration cancelled successfully'
    });
  } catch (error) {
    console.error('Error cancelling registration:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
