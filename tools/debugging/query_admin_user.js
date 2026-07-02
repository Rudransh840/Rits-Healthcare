const db = require('../../../backend/config/db');

async function check() {
  try {
    const [rows] = await db.promise().query(
      "SELECT id, employee_id, name, role, is_active FROM employees"
    );
    console.log("All employees in MySQL:", rows);
    process.exit(0);
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}

check();
