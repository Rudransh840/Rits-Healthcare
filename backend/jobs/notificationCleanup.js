const db = require('../config/db');

/**
 * Cleanup job to delete notifications older than 365 days.
 */
async function runCleanup() {
  try {
    const [result] = await db.promise().query(
      'DELETE FROM notifications WHERE created_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 365 DAY)'
    );
    console.log(`Notification cleanup job completed successfully. Deleted ${result.affectedRows} old notifications.`);
  } catch (err) {
    console.error('Notification cleanup job failed:', err);
  }
}

module.exports = runCleanup;
