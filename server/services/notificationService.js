const db = require('../config/db');

/**
 * Creates a notification asynchronously.
 * Returns a promise so that tests can await it, but runs inside setImmediate 
 * and handles database errors internally to prevent interrupting business routes.
 */
const createNotification = ({ recipientId, claimId, notificationType, title, message, actionUrl }) => {
  if (!recipientId || !notificationType || !title || !message) {
    console.error('Missing required notification parameters:', { recipientId, notificationType, title, message });
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    setImmediate(async () => {
      try {
        const [result] = await db.promise().query(
          `INSERT INTO notifications (recipient_id, claim_id, notification_type, title, message, action_url, is_read) 
           VALUES (?, ?, ?, ?, ?, ?, 0)`,
          [recipientId, claimId || null, notificationType, title, message, actionUrl || null]
        );
        resolve(result);
      } catch (err) {
        console.error('Asynchronous notification insertion failed:', err);
        resolve(null);
      }
    });
  });
};

module.exports = {
  createNotification
};
