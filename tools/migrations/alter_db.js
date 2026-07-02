const db = require('../../../backend/config/db');

async function main() {
  try {
    console.log("Checking payments table columns...");
    const [fields] = await db.promise().query("DESCRIBE payments");
    
    const hasDest = fields.some(f => f.Field === 'payment_destination');
    const hasPaidTo = fields.some(f => f.Field === 'paid_to_name');

    if (!hasDest) {
      console.log("Adding payment_destination to payments table...");
      await db.promise().query("ALTER TABLE payments ADD COLUMN payment_destination VARCHAR(20) DEFAULT 'EMPLOYEE'");
      console.log("payment_destination column added.");
    } else {
      console.log("payment_destination already exists.");
    }

    if (!hasPaidTo) {
      console.log("Adding paid_to_name to payments table...");
      await db.promise().query("ALTER TABLE payments ADD COLUMN paid_to_name VARCHAR(255) DEFAULT NULL");
      console.log("paid_to_name column added.");
    } else {
      console.log("paid_to_name already exists.");
    }

    // Also update existing payments records to set paid_to_name to the employee's name
    console.log("Updating existing payments records with employee name...");
    await db.promise().query(`
      UPDATE payments p
      JOIN claims c ON p.claim_id = c.id
      JOIN employees e ON c.employee_id = e.employee_id
      SET p.paid_to_name = e.name
      WHERE p.paid_to_name IS NULL
    `);
    console.log("Existing payments updated.");

  } catch (err) {
    console.error("Error altering DB:", err);
  } finally {
    process.exit(0);
  }
}

main();
