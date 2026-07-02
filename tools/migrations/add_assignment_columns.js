const db = require('../../../backend/config/db');

async function main() {
  try {
    console.log("Checking claims table columns...");
    const [fields] = await db.promise().query("DESCRIBE claims");
    
    const hasAssignedHr = fields.some(f => f.Field === 'assigned_hr_id');
    const hasAssignedFinance = fields.some(f => f.Field === 'assigned_finance_preparer_id');

    if (!hasAssignedHr) {
      console.log("Adding assigned_hr_id to claims table...");
      await db.promise().query("ALTER TABLE claims ADD COLUMN assigned_hr_id VARCHAR(50) DEFAULT NULL");
      console.log("assigned_hr_id column added.");
    } else {
      console.log("assigned_hr_id already exists.");
    }

    if (!hasAssignedFinance) {
      console.log("Adding assigned_finance_preparer_id to claims table...");
      await db.promise().query("ALTER TABLE claims ADD COLUMN assigned_finance_preparer_id VARCHAR(50) DEFAULT NULL");
      console.log("assigned_finance_preparer_id column added.");
    } else {
      console.log("assigned_finance_preparer_id already exists.");
    }

    console.log("Migration complete.");
  } catch (err) {
    console.error("Error altering claims table:", err);
  } finally {
    process.exit(0);
  }
}

main();
