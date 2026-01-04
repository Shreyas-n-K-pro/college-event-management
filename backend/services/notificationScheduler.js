const { promisePool } = require('../config/database');
const cron = require('node-cron');

/**
 * Notification Scheduler Service
 * Automatically sends event reminders 1 hour before event start time
 */

class NotificationScheduler {
  constructor() {
    this.scheduledJobs = new Map();
    this.isRunning = false;
  }

  /**
   * Start the notification scheduler
   * Runs every 5 minutes to check for upcoming events
   */
  start() {
    if (this.isRunning) {
      console.log('⚠️ Notification scheduler is already running');
      return;
    }

    console.log('✅ Starting notification scheduler...');
    
    // Run every 5 minutes
    this.cronJob = cron.schedule('*/5 * * * *', async () => {
      await this.checkUpcomingEvents();
    });

    // Run immediately on start
    this.checkUpcomingEvents();
    this.isRunning = true;
    
    console.log('✅ Notification scheduler started successfully');
  }

  /**
   * Stop the notification scheduler
   */
  stop() {
    if (this.cronJob) {
      this.cronJob.stop();
      this.isRunning = false;
      console.log('🛑 Notification scheduler stopped');
    }
  }

  /**
   * Check for upcoming events and schedule notifications
   */
  async checkUpcomingEvents() {
    try {
      const now = new Date();
      const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
      const twoHoursLater = new Date(now.getTime() + 120 * 60 * 1000);

      // Find events starting in the next 1-2 hours
      const [events] = await promisePool.query(
        `SELECT e.id, e.title, e.date, e.venue, e.organizer_id
         FROM events e
         WHERE e.date BETWEEN ? AND ?
         AND e.status = 'published'`,
        [oneHourLater.toISOString().slice(0, 19).replace('T', ' '), 
         twoHoursLater.toISOString().slice(0, 19).replace('T', ' ')]
      );

      console.log(`📅 Found ${events.length} upcoming events to notify`);

      for (const event of events) {
        await this.sendEventReminders(event);
      }
    } catch (error) {
      console.error('❌ Error checking upcoming events:', error);
    }
  }

  /**
   * Send event reminder notifications to all registered users
   */
  async sendEventReminders(event) {
    try {
      // Get all registered users for this event
      const [registrations] = await promisePool.query(
        `SELECT DISTINCT r.user_id, u.name, u.email
         FROM registrations r
         JOIN users u ON r.user_id = u.id
         WHERE r.event_id = ?
         AND r.status = 'registered'`,
        [event.id]
      );

      if (registrations.length === 0) {
        return;
      }

      console.log(`📧 Sending reminders for "${event.title}" to ${registrations.length} users`);

      // Check if notifications already sent
      const [existingNotifications] = await promisePool.query(
        `SELECT COUNT(*) as count FROM notifications
         WHERE event_id = ?
         AND type = 'event_reminder'
         AND created_at > DATE_SUB(NOW(), INTERVAL 2 HOUR)`,
        [event.id]
      );

      if (existingNotifications[0].count > 0) {
        console.log(`⏭️ Reminders already sent for event ${event.id}`);
        return;
      }

      // Create notifications for each registered user
      const notifications = registrations.map(reg => [
        reg.user_id,
        event.id,
        'event_reminder',
        `Event Reminder: ${event.title}`,
        `Your event "${event.title}" is starting in 1 hour at ${event.venue || 'the venue'}. Don't forget to attend!`,
        JSON.stringify({
          event_id: event.id,
          event_title: event.title,
          event_date: event.date,
          venue: event.venue,
          time_to_event: '1 hour'
        }),
        `/events/${event.id}`
      ]);

      if (notifications.length > 0) {
        await promisePool.query(
          `INSERT INTO notifications (user_id, event_id, type, title, message, related_data, action_url)
           VALUES ?`,
          [notifications]
        );

        console.log(`✅ Sent ${notifications.length} event reminders for "${event.title}"`);
      }
    } catch (error) {
      console.error(`❌ Error sending reminders for event ${event.id}:`, error);
    }
  }

  /**
   * Send a custom notification to a user
   */
  async sendNotification(userId, notification) {
    try {
      await promisePool.query(
        `INSERT INTO notifications (user_id, event_id, type, title, message, related_data, action_url)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          notification.event_id || null,
          notification.type || 'general',
          notification.title,
          notification.message,
          JSON.stringify(notification.data || {}),
          notification.action_url || null
        ]
      );

      console.log(`✅ Sent notification to user ${userId}: ${notification.title}`);
      return true;
    } catch (error) {
      console.error('❌ Error sending notification:', error);
      return false;
    }
  }

  /**
   * Send bulk notifications to multiple users
   */
  async sendBulkNotifications(userIds, notification) {
    try {
      const notifications = userIds.map(userId => [
        userId,
        notification.event_id || null,
        notification.type || 'general',
        notification.title,
        notification.message,
        JSON.stringify(notification.data || {}),
        notification.action_url || null
      ]);

      await promisePool.query(
        `INSERT INTO notifications (user_id, event_id, type, title, message, related_data, action_url)
         VALUES ?`,
        [notifications]
      );

      console.log(`✅ Sent ${notifications.length} bulk notifications`);
      return true;
    } catch (error) {
      console.error('❌ Error sending bulk notifications:', error);
      return false;
    }
  }

  /**
   * Send notification when new event is published
   */
  async notifyNewEvent(event) {
    try {
      // Get users interested in this event category or all users
      const [users] = await promisePool.query(
        `SELECT id FROM users
         WHERE role = 'user'
         AND (
           JSON_CONTAINS(interests, ?)
           OR interests IS NULL
         )
         LIMIT 1000`,
        [JSON.stringify(event.category)]
      );

      if (users.length === 0) return;

      await this.sendBulkNotifications(
        users.map(u => u.id),
        {
          event_id: event.id,
          type: 'new_event',
          title: `New Event: ${event.title}`,
          message: `A new event "${event.title}" has been published. Check it out!`,
          data: { event_id: event.id, category: event.category },
          action_url: `/events/${event.id}`
        }
      );
    } catch (error) {
      console.error('Error notifying new event:', error);
    }
  }

  /**
   * Send notification when event is cancelled
   */
  async notifyEventCancellation(eventId, eventTitle) {
    try {
      const [registrations] = await promisePool.query(
        'SELECT user_id FROM registrations WHERE event_id = ? AND status = "registered"',
        [eventId]
      );

      if (registrations.length === 0) return;

      await this.sendBulkNotifications(
        registrations.map(r => r.user_id),
        {
          event_id: eventId,
          type: 'event_cancelled',
          title: `Event Cancelled: ${eventTitle}`,
          message: `The event "${eventTitle}" has been cancelled. We apologize for the inconvenience.`,
          data: { event_id: eventId },
          action_url: `/events`
        }
      );
    } catch (error) {
      console.error('Error notifying event cancellation:', error);
    }
  }

  /**
   * Send registration confirmation notification
   */
  async notifyRegistrationConfirmation(userId, event) {
    try {
      await this.sendNotification(userId, {
        event_id: event.id,
        type: 'registration_confirmation',
        title: `Registration Confirmed: ${event.title}`,
        message: `You have successfully registered for "${event.title}" on ${new Date(event.date).toLocaleDateString()}.`,
        data: { event_id: event.id },
        action_url: `/events/${event.id}`
      });
    } catch (error) {
      console.error('Error sending registration confirmation:', error);
    }
  }
}

// Create singleton instance
const notificationScheduler = new NotificationScheduler();

module.exports = notificationScheduler;
