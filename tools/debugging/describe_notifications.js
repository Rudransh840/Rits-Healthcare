const db = require('../../backend/config/db');

async function run() {
  try {
    const [rows] = await db.promise().query("DESCRIBE notifications");
    console.log("notifications schema:", rows);
  } catch (err) {
    console.error(err);
  } finally {
    db.end();
  }
}

run();
