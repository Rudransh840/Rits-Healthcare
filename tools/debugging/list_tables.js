const db = require('../../../backend/config/db');

async function check() {
  try {
    const [rows] = await db.promise().query("SHOW TABLES");
    console.log("MySQL Tables:", rows);
    process.exit(0);
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}

check();
