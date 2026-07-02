const db = require('../../../backend/config/db');

async function check() {
  try {
    const [rows] = await db.promise().query("SELECT * FROM notifications LIMIT 10");
    console.log("notifications records:", rows);
    process.exit(0);
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}

check();
