const { promisePool } = require('../config/database');

/**
 * Check if user has permission to access/modify an event
 * Permission levels:
 * - view_only: Can only view event details, registrations, and reports
 * - manage_registrations: Can view events and manage registrations (approve/reject, check-ins)
 * - full_access: Can view, create, edit, and delete events and all related data
 */
async function checkEventPermission(userId, eventId, requiredPermission = 'view_only') {
  try {
    // Check if user is the organizer
    const [event] = await promisePool.query(
      'SELECT organizer_id FROM events WHERE id = ?',
      [eventId]
    );

    if (event.length === 0) {
      return { hasPermission: false, reason: 'Event not found' };
    }

    // Organizer has full access
    if (event[0].organizer_id === userId) {
      return { hasPermission: true, role: 'organizer' };
    }

    // Check collaborator permissions
    const [collaborator] = await promisePool.query(
      'SELECT permission FROM event_collaborators WHERE event_id = ? AND user_id = ?',
      [eventId, userId]
    );

    if (collaborator.length === 0) {
      return { hasPermission: false, reason: 'Not a collaborator' };
    }

    const userPermission = collaborator[0].permission;

    // Permission hierarchy check
    const permissionHierarchy = {
      'view_only': ['view_only'],
      'manage_registrations': ['view_only', 'manage_registrations'],
      'full_access': ['view_only', 'manage_registrations', 'full_access']
    };

    const hasPermission = permissionHierarchy[userPermission]?.includes(requiredPermission);

    return {
      hasPermission: hasPermission || false,
      permission: userPermission,
      role: 'collaborator'
    };
  } catch (error) {
    console.error('Error checking event permission:', error);
    return { hasPermission: false, reason: 'Server error' };
  }
}

/**
 * Middleware to check event access permission
 */
const requireEventPermission = (requiredPermission = 'view_only') => {
  return async (req, res, next) => {
    try {
      const eventId = req.params.eventId || req.params.id || req.body.event_id;
      const userId = req.user.userId;

      // Admin has access to everything
      if (req.user.role === 'admin') {
        req.eventPermission = { hasPermission: true, role: 'admin', permission: 'full_access' };
        return next();
      }

      if (!eventId) {
        return res.status(400).json({
          success: false,
          message: 'Event ID required'
        });
      }

      const permissionCheck = await checkEventPermission(userId, eventId, requiredPermission);

      if (!permissionCheck.hasPermission) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to perform this action',
          required: requiredPermission,
          reason: permissionCheck.reason
        });
      }

      // Attach permission info to request for use in route handlers
      req.eventPermission = permissionCheck;
      next();
    } catch (error) {
      console.error('Error in permission middleware:', error);
      res.status(500).json({
        success: false,
        message: 'Server error checking permissions'
      });
    }
  };
};

/**
 * Get all events where user is organizer or collaborator
 */
async function getUserAccessibleEvents(userId) {
  try {
    const [events] = await promisePool.query(
      `SELECT DISTINCT e.*, 
        CASE 
          WHEN e.organizer_id = ? THEN 'organizer'
          ELSE ec.permission
        END as access_level
       FROM events e
       LEFT JOIN event_collaborators ec ON e.id = ec.event_id AND ec.user_id = ?
       WHERE e.organizer_id = ? OR ec.user_id = ?
       ORDER BY e.date DESC`,
      [userId, userId, userId, userId]
    );

    return events;
  } catch (error) {
    console.error('Error fetching accessible events:', error);
    return [];
  }
}

module.exports = {
  checkEventPermission,
  requireEventPermission,
  getUserAccessibleEvents
};
