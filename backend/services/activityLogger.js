const { promisePool } = require('../config/database');

/**
 * Activity Logging Service
 * Logs all user activities to notifications table
 */

const ActivityTypes = {
  REGISTRATION: 'registration',
  CERTIFICATE_DOWNLOAD: 'certificate_download',
  RATING_SUBMITTED: 'rating_submitted',
  EVENT_REMINDER: 'event_reminder',
  EVENT_UPDATE: 'event_update',
  ATTENDANCE_MARKED: 'attendance_marked',
  PROFILE_UPDATE: 'profile_update',
  COLLABORATOR_ADDED: 'collaborator_added',
  COLLABORATOR_REMOVED: 'collaborator_removed',
  GENERAL: 'general'
};

/**
 * Log an activity and create a notification
 * @param {Object} params - Activity parameters
 * @param {number} params.userId - User ID
 * @param {string} params.type - Activity type from ActivityTypes
 * @param {string} params.title - Notification title
 * @param {string} params.message - Notification message
 * @param {number} params.relatedId - Related entity ID (event_id, etc.)
 * @param {Object} params.metadata - Additional metadata (optional)
 */
async function logActivity({ userId, type, title, message, relatedId = null, metadata = null }) {
  try {
    const [result] = await promisePool.query(
      `INSERT INTO notifications (user_id, type, title, message, related_id, metadata, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, ?, FALSE, NOW())`,
      [userId, type, title, message, relatedId, metadata ? JSON.stringify(metadata) : null]
    );
    
    console.log(`📝 Activity logged: ${type} for user ${userId}`);
    return { success: true, notificationId: result.insertId };
  } catch (error) {
    console.error('Error logging activity:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Log event registration activity
 */
async function logRegistration(userId, eventId, eventTitle) {
  return logActivity({
    userId,
    type: ActivityTypes.REGISTRATION,
    title: '✅ Registration Confirmed',
    message: `You have successfully registered for "${eventTitle}"`,
    relatedId: eventId,
    metadata: { action: 'registered' }
  });
}

/**
 * Log certificate download activity
 */
async function logCertificateDownload(userId, eventId, eventTitle, certificateId) {
  return logActivity({
    userId,
    type: ActivityTypes.CERTIFICATE_DOWNLOAD,
    title: '📜 Certificate Downloaded',
    message: `Your certificate for "${eventTitle}" has been generated and downloaded`,
    relatedId: eventId,
    metadata: { certificateId, action: 'downloaded' }
  });
}

/**
 * Log rating submission activity
 */
async function logRatingSubmitted(userId, eventId, eventTitle, ratingStars) {
  return logActivity({
    userId,
    type: ActivityTypes.RATING_SUBMITTED,
    title: '⭐ Rating Submitted',
    message: `You rated "${eventTitle}" with ${ratingStars} stars`,
    relatedId: eventId,
    metadata: { ratingStars, action: 'rated' }
  });
}

/**
 * Log attendance marked activity
 */
async function logAttendanceMarked(userId, eventId, eventTitle) {
  return logActivity({
    userId,
    type: ActivityTypes.ATTENDANCE_MARKED,
    title: '✓ Attendance Confirmed',
    message: `Your attendance for "${eventTitle}" has been marked. You can now download your certificate!`,
    relatedId: eventId,
    metadata: { action: 'attendance_marked' }
  });
}

/**
 * Log event update activity
 */
async function logEventUpdate(userId, eventId, eventTitle, updateType) {
  return logActivity({
    userId,
    type: ActivityTypes.EVENT_UPDATE,
    title: '📢 Event Update',
    message: `"${eventTitle}" has been ${updateType}`,
    relatedId: eventId,
    metadata: { updateType }
  });
}

/**
 * Log collaborator added
 */
async function logCollaboratorAdded(userId, eventId, eventTitle, addedBy) {
  return logActivity({
    userId,
    type: ActivityTypes.COLLABORATOR_ADDED,
    title: '👥 Added as Collaborator',
    message: `You have been added as a collaborator for "${eventTitle}" by ${addedBy}`,
    relatedId: eventId,
    metadata: { addedBy, action: 'collaborator_added' }
  });
}

/**
 * Log collaborator removed
 */
async function logCollaboratorRemoved(userId, eventId, eventTitle, removedBy) {
  return logActivity({
    userId,
    type: ActivityTypes.COLLABORATOR_REMOVED,
    title: '👥 Removed as Collaborator',
    message: `You have been removed as a collaborator from "${eventTitle}"`,
    relatedId: eventId,
    metadata: { removedBy, action: 'collaborator_removed' }
  });
}

/**
 * Get activity history for a user
 */
async function getActivityHistory(userId, limit = 50) {
  try {
    const [activities] = await promisePool.query(
      `SELECT * FROM notifications 
       WHERE user_id = ? 
       ORDER BY created_at DESC 
       LIMIT ?`,
      [userId, limit]
    );
    return { success: true, data: activities };
  } catch (error) {
    console.error('Error fetching activity history:', error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  ActivityTypes,
  logActivity,
  logRegistration,
  logCertificateDownload,
  logRatingSubmitted,
  logAttendanceMarked,
  logEventUpdate,
  logCollaboratorAdded,
  logCollaboratorRemoved,
  getActivityHistory
};
