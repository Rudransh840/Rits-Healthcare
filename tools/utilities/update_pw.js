const db = require('../../../backend/config/db');

async function main() {
  try {
    await db.promise().query("UPDATE employees SET password = 'HR@123' WHERE employee_id = 'HR001'");
    console.log("Password updated successfully for HR001!");
  } catch (err) {
    console.error("Error:", err);
  } finally {
    process.exit(0);
  }
}

main();
