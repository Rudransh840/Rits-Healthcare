const db = require('../../../backend/config/db');

(async () => {
  try {
    const [rows] = await db.promise().query("SELECT id, employee_id, name, role, first_login FROM employees WHERE role = 'ADMIN'");
    console.log('--- ADMIN USERS ---');
    console.table(rows);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
})();
