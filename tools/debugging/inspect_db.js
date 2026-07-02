const db = require('../../../backend/config/db');

async function main() {
  try {
    const [depFields] = await db.promise().query("DESCRIBE dependents");
    console.log("dependents columns:");
    console.log(depFields.map(f => `${f.Field} (${f.Type})`));

    const [empFields] = await db.promise().query("DESCRIBE employees");
    console.log("\nemployees columns:");
    console.log(empFields.map(f => `${f.Field} (${f.Type})`));

    const [dependents] = await db.promise().query("SELECT * FROM dependents LIMIT 20");
    console.log("\nSample dependents rows:");
    console.log(dependents);

    const [employees] = await db.promise().query("SELECT * FROM employees LIMIT 5");
    console.log("\nSample employees rows:");
    console.log(employees);
  } catch (err) {
    console.error("Error:", err);
  } finally {
    process.exit(0);
  }
}

main();
