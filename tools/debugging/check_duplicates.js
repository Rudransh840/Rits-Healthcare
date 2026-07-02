const db = require('../../../backend/config/db');

async function check() {
  try {
    const [rows] = await db.promise().query(
      "SELECT employee_id, COUNT(*) as count FROM employees GROUP BY employee_id HAVING count > 1"
    );
    console.log("Duplicate employee IDs in database:", rows);
    process.exit(0);
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}

check();
