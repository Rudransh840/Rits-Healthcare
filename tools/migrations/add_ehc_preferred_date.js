const db = require('../../../backend/config/db');

async function main() {
  try {
    console.log("Checking columns of ehc_master table...");
    const [fields] = await db.promise().query("DESCRIBE ehc_master");

    const hasPrefDate = fields.some(f => f.Field === 'preferred_examination_date');

    if (!hasPrefDate) {
      console.log("Adding preferred_examination_date to ehc_master table...");
      await db.promise().query("ALTER TABLE ehc_master ADD COLUMN preferred_examination_date DATE DEFAULT NULL");
      console.log("preferred_examination_date column added successfully.");
    } else {
      console.log("preferred_examination_date column already exists.");
    }
  } catch (err) {
    console.error("Migration Error:", err);
  } finally {
    process.exit(0);
  }
}

main();
