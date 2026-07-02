const db = require('../../../backend/config/db');

async function main() {
  try {
    const [tables] = await db.promise().query("SHOW TABLES");
    console.log("Tables in database:");
    console.log(tables);

    for (let tableObj of tables) {
      const tableName = Object.values(tableObj)[0];
      const [fields] = await db.promise().query(`DESCRIBE \`${tableName}\``);
      const columns = fields.map(f => f.Field);
      if (columns.some(c => c.toLowerCase().includes('participant') || c.toLowerCase().includes('ehc') || c.toLowerCase().includes('depend'))) {
        console.log(`\nTable ${tableName} has interesting columns:`);
        console.log(fields.map(f => `${f.Field} (${f.Type})`));
      }
    }
  } catch (err) {
    console.error("Error:", err);
  } finally {
    process.exit(0);
  }
}

main();
