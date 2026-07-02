const db = require('../../../backend/config/db');

async function main() {
  try {
    console.log("Starting DB migration for dynamic assignment system...");

    // 1. Update ehc_master.assigned_hr_id from employee_id string to integer id
    console.log("Mapping ehc_master.assigned_hr_id values to employee IDs...");
    await db.promise().query(`
      UPDATE ehc_master m 
      JOIN employees e ON m.assigned_hr_id = e.employee_id 
      SET m.assigned_hr_id = CAST(e.id AS CHAR)
    `);

    // 2. Update ehc_master.assigned_finance_id from employee_id string to integer id
    console.log("Mapping ehc_master.assigned_finance_id values to employee IDs...");
    await db.promise().query(`
      UPDATE ehc_master m 
      JOIN employees e ON m.assigned_finance_id = e.employee_id 
      SET m.assigned_finance_id = CAST(e.id AS CHAR)
    `);

    // 3. Clear non-integer assignments in ehc_master to allow safe ALTER TABLE to INT
    console.log("Clearing any stale/unmapped string assignments to make column type transition safe...");
    await db.promise().query(`
      UPDATE ehc_master 
      SET assigned_hr_id = NULL 
      WHERE assigned_hr_id IS NOT NULL AND assigned_hr_id NOT REGEXP '^[0-9]+$'
    `);
    await db.promise().query(`
      UPDATE ehc_master 
      SET assigned_finance_id = NULL 
      WHERE assigned_finance_id IS NOT NULL AND assigned_finance_id NOT REGEXP '^[0-9]+$'
    `);

    // 4. Alter column types in ehc_master to INT
    console.log("Modifying columns in ehc_master to INT type...");
    await db.promise().query("ALTER TABLE ehc_master MODIFY COLUMN assigned_hr_id INT DEFAULT NULL");
    await db.promise().query("ALTER TABLE ehc_master MODIFY COLUMN assigned_finance_id INT DEFAULT NULL");

    // 5. Alter column types in claims to INT
    console.log("Modifying columns in claims to INT type...");
    await db.promise().query("ALTER TABLE claims MODIFY COLUMN assigned_hr_id INT DEFAULT NULL");
    await db.promise().query("ALTER TABLE claims MODIFY COLUMN assigned_finance_preparer_id INT DEFAULT NULL");

    // 6. Add indexes on claims table for status and assigned columns
    console.log("Adding performance indexes to claims table...");
    try {
      await db.promise().query("CREATE INDEX idx_claims_status_hr ON claims (status, assigned_hr_id)");
      console.log("Index idx_claims_status_hr created.");
    } catch (e) {
      if (e.code === 'ER_DUP_KEYNAME') {
        console.log("Index idx_claims_status_hr already exists.");
      } else {
        throw e;
      }
    }

    try {
      await db.promise().query("CREATE INDEX idx_claims_status_finance ON claims (status, assigned_finance_preparer_id)");
      console.log("Index idx_claims_status_finance created.");
    } catch (e) {
      if (e.code === 'ER_DUP_KEYNAME') {
        console.log("Index idx_claims_status_finance already exists.");
      } else {
        throw e;
      }
    }

    console.log("DB migration completed successfully.");
  } catch (err) {
    console.error("Migration error:", err);
  } finally {
    process.exit(0);
  }
}

main();
