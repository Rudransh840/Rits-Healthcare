const db = require('../../backend/config/db');

async function run() {
  try {
    const [rows] = await db.promise().query("SELECT * FROM notifications LIMIT 5");
    console.log("notifications sample rows:", rows);
  } catch (err) {
    console.error("Test query error:", err.message);
  } finally {
    db.end();
  }
}

run();
