const db = require('../../../backend/config/db');

async function main() {
  try {
    const [rows] = await db.promise().query("SELECT * FROM employees WHERE role = 'HR'");
    console.log("HR employees:", rows);
  } catch (err) {
    console.error("Error:", err);
  } finally {
    process.exit(0);
  }
}

main();
