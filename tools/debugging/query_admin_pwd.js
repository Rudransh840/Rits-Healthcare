const db = require('../../../backend/config/db');

async function check() {
  try {
    const [rows] = await db.promise().query(
      "SELECT employee_id, password FROM employees WHERE employee_id = 'ADM001'"
    );
    console.log("Admin account password:", rows);
    process.exit(0);
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}

check();
