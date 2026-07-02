const db = require('../../../backend/config/db');
const fs = require('fs');
const path = require('path');

async function migrate() {
  try {
    console.log("Reading migration SQL file...");
    const sqlPath = path.join(__dirname, '../database/migrations/add_vouchers_table.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');

    // Split statements by semicolon and filter out empty ones
    const statements = sqlContent
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    console.log(`Found ${statements.length} SQL statements to execute.`);

    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i];
      console.log(`Executing statement ${i + 1}/${statements.length}:`);
      console.log(stmt);
      await db.promise().query(stmt);
      console.log("Statement executed successfully.\n");
    }

    console.log("Migration completed successfully!");
  } catch (err) {
    console.error("Migration error:", err.message);
  } finally {
    process.exit(0);
  }
}

migrate();
