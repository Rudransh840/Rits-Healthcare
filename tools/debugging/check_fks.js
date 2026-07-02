const db = require('../../backend/config/db');

async function run() {
  try {
    const [rows] = await db.promise().query(
      `SELECT CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME 
       FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
       WHERE TABLE_NAME = 'notifications' AND REFERENCED_TABLE_NAME IS NOT NULL`
    );
    console.log("existing foreign keys on notifications:", rows);
  } catch (err) {
    console.error(err);
  } finally {
    db.end();
  }
}

run();
