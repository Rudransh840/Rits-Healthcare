const db = require('../../backend/config/db');

async function run() {
  try {
    // Check if there are any values in notifications that violate the constraint (unlikely, but safe)
    await db.promise().query(
      `DELETE FROM notifications WHERE claim_id IS NOT NULL AND claim_id NOT IN (SELECT id FROM claims)`
    );
    console.log("Cleaned up any orphaned claim references.");

    await db.promise().query(
      `ALTER TABLE notifications 
       ADD CONSTRAINT fk_notifications_claim_id 
       FOREIGN KEY (claim_id) REFERENCES claims(id) 
       ON DELETE CASCADE`
    );
    console.log("Successfully added foreign key notifications.claim_id -> claims.id!");
  } catch (err) {
    if (err.code === 'ER_DUP_KEYNAME') {
      console.log("Foreign key constraint already exists.");
    } else {
      console.error("Error adding foreign key constraint:", err);
    }
  } finally {
    db.end();
  }
}

run();
