const db = require('../../../backend/config/db');

async function check() {
  try {
    const [rows] = await db.promise().query("DESCRIBE notifications");
    console.log("notifications schema:", rows);
    process.exit(0);
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}

check();
