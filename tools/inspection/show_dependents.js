const db = require('../../../backend/config/db');

async function main() {
  try {
    const [rows] = await db.promise().query("SELECT * FROM dependents");
    console.log("dependents count:", rows.length);
    console.log("dependents rows:", rows);
  } catch (err) {
    console.error("Error:", err);
  } finally {
    process.exit(0);
  }
}

main();
