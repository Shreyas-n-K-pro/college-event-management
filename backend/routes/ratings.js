const express = require('express');
const router = express.Router();
const { promisePool } = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { logRatingSubmitted } = require('../services/activityLogger');

/**
 * GET /api/ratings/event/:eventId
 * Get all ratings for an event
 */
router.get('/event/:eventId', async (req, res) => {
  try {
    const { eventId } = req.params;
    const { limit = 10, offset = 0 } = req.query;

    // Verify event exists
    const [event] = await promisePool.query(
      'SELECT id FROM events WHERE id = ?',
      [eventId]
    );
    if (event.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Get ratings with user info
    const [ratings] = await promisePool.query(`
      SELECT 
        r.id,
        r.user_id,
        r.rating_stars,
        r.comment,
        r.created_at,
        u.name,
        u.avatar_url
      FROM ratings r
      JOIN users u ON r.user_id = u.id
      WHERE r.event_id = ?
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `, [eventId, parseInt(limit), parseInt(offset)]);

    // Get rating summary
    const [summary] = await promisePool.query(`
      SELECT 
        COUNT(*) as total_ratings,
        AVG(rating_stars) as average_rating,
        COUNT(CASE WHEN rating_stars = 5 THEN 1 END) as five_star_count,
        COUNT(CASE WHEN rating_stars = 4 THEN 1 END) as four_star_count,
        COUNT(CASE WHEN rating_stars = 3 THEN 1 END) as three_star_count,
        COUNT(CASE WHEN rating_stars = 2 THEN 1 END) as two_star_count,
        COUNT(CASE WHEN rating_stars = 1 THEN 1 END) as one_star_count
      FROM ratings
      WHERE event_id = ?
    `, [eventId]);

    res.json({
      ratings,
      summary: summary[0]
    });
  } catch (error) {
    console.error('Error fetching ratings:', error);
    res.status(500).json({ error: 'Failed to fetch ratings' });
  }
});

/**
 * GET /api/ratings/event/:eventId/my-rating
 * Get current user's rating for an event
 */
router.get('/event/:eventId/my-rating', authenticate, async (req, res) => {
  try {
    const { eventId } = req.params;
    const userId = req.user.userId;

    const [rating] = await promisePool.query(`
      SELECT id, rating_stars, comment, created_at, updated_at
      FROM ratings
      WHERE event_id = ? AND user_id = ?
    `, [eventId, userId]);

    if (rating.length === 0) {
      return res.status(404).json({ has_rating: false });
    }

    res.json({
      has_rating: true,
      rating: rating[0]
    });
  } catch (error) {
    console.error('Error fetching user rating:', error);
    res.status(500).json({ error: 'Failed to fetch rating' });
  }
});

/**
 * POST /api/ratings
 * Submit or update a rating for an event
 */
router.post('/', authenticate, async (req, res) => {
  try {
    const { eventId, ratingStars, comment } = req.body;
    const userId = req.user.userId;

    // Validate inputs
    if (!eventId || ratingStars === undefined) {
      return res.status(400).json({ error: 'Missing required fields: eventId, ratingStars' });
    }

    if (ratingStars < 1 || ratingStars > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    // Verify event exists and get title
    const [event] = await promisePool.query(
      'SELECT id, title FROM events WHERE id = ?',
      [eventId]
    );
    if (event.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Check if user is registered/attended event
    const [registration] = await promisePool.query(`
      SELECT id, status FROM registrations
      WHERE user_id = ? AND event_id = ?
    `, [userId, eventId]);

    if (registration.length === 0) {
      return res.status(403).json({ error: 'Only registered users can rate events' });
    }

    // Check if event is completed
    const [eventData] = await promisePool.query(
      'SELECT date, end_date, status FROM events WHERE id = ?',
      [eventId]
    );

    const eventDate = new Date(eventData[0].end_date || eventData[0].date);
    if (eventDate > new Date()) {
      return res.status(403).json({ error: 'Can only rate completed events' });
    }

    // Insert or update rating
    const [existingRating] = await promisePool.query(`
      SELECT id FROM ratings WHERE event_id = ? AND user_id = ?
    `, [eventId, userId]);

    if (existingRating.length > 0) {
      // Update existing rating
      await promisePool.query(`
        UPDATE ratings SET rating_stars = ?, comment = ?, updated_at = NOW()
        WHERE event_id = ? AND user_id = ?
      `, [ratingStars, comment || null, eventId, userId]);

      return res.json({
        id: existingRating[0].id,
        event_id: eventId,
        user_id: userId,
        rating_stars: ratingStars,
        comment: comment || null,
        message: 'Rating updated successfully'
      });
    } else {
      // Create new rating
      const [result] = await promisePool.query(`
        INSERT INTO ratings (user_id, event_id, rating_stars, comment)
        VALUES (?, ?, ?, ?)
      `, [userId, eventId, ratingStars, comment || null]);

      // Log rating activity to notifications
      await logRatingSubmitted(userId, eventId, event[0].title || 'Event', ratingStars);

      res.status(201).json({
        id: result.insertId,
        event_id: eventId,
        user_id: userId,
        rating_stars: ratingStars,
        comment: comment || null,
        message: 'Rating submitted successfully'
      });
    }
  } catch (error) {
    console.error('Error submitting rating:', error);
    res.status(500).json({ error: 'Failed to submit rating' });
  }
});

/**
 * DELETE /api/ratings/:ratingId
 * Delete a rating (user can only delete their own)
 */
router.delete('/:ratingId', authenticate, async (req, res) => {
  try {
    const { ratingId } = req.params;
    const userId = req.user.id;

    const [rating] = await promisePool.query(
      'SELECT user_id FROM ratings WHERE id = ?',
      [ratingId]
    );

    if (rating.length === 0) {
      return res.status(404).json({ error: 'Rating not found' });
    }

    if (rating[0].user_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Can only delete your own rating' });
    }

    await promisePool.query('DELETE FROM ratings WHERE id = ?', [ratingId]);

    res.json({ message: 'Rating deleted successfully' });
  } catch (error) {
    console.error('Error deleting rating:', error);
    res.status(500).json({ error: 'Failed to delete rating' });
  }
});

module.exports = router;
