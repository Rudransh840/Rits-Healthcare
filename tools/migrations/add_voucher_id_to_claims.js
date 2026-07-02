const db = require('../../../backend/config/db');

async function main() {
  try {
    console.log("Checking columns of claims table...");
    const [fields] = await db.promise().query("DESCRIBE claims");

    const hasVoucherId = fields.some(f => f.Field === 'voucher_id');

    if (!hasVoucherId) {
      console.log("Adding voucher_id to claims table...");
      await db.promise().query("ALTER TABLE claims ADD COLUMN voucher_id INT DEFAULT NULL");
      console.log("voucher_id column added to claims table.");
    } else {
      console.log("voucher_id column already exists.");
    }

  } catch (err) {
    console.error("Migration Error:", err);
  } finally {
    process.exit(0);
  }
}

main();
