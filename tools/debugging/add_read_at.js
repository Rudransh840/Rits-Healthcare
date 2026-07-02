const db = require('../../backend/config/db');

async function run() {
  try {
    await db.promise().query(
      `ALTER TABLE notifications ADD COLUMN read_at DATETIME NULL AFTER is_read`
    );
    console.log("Successfully added read_at column to notifications table!");
  } catch (err) {
    if (err.code === 'ER_DUP_COLUMNNAME') {
      console.log("read_at column already exists.");
    } else {
      console.error("Error adding read_at column:", err);
    }
  } finally {
    db.end();
  }
}

run();
