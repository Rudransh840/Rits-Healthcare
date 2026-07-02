const db = require('../../../backend/config/db');

async function main() {
  try {
    console.log("Checking columns of vouchers table...");
    const [fields] = await db.promise().query("DESCRIBE vouchers");

    const hasEmpId = fields.some(f => f.Field === 'employee_id');
    const hasEmpName = fields.some(f => f.Field === 'employee_name');
    const hasHospName = fields.some(f => f.Field === 'hospital_name');
    const hasApprovedAmt = fields.some(f => f.Field === 'approved_amount');
    const hasClaimAmt = fields.some(f => f.Field === 'claim_amount');
    const hasFinPrep = fields.some(f => f.Field === 'finance_preparer');
    const hasVoucherStatus = fields.some(f => f.Field === 'voucher_status');

    if (!hasEmpId) {
      console.log("Adding employee_id to vouchers table...");
      await db.promise().query("ALTER TABLE vouchers ADD COLUMN employee_id VARCHAR(50) DEFAULT NULL");
    }
    if (!hasEmpName) {
      console.log("Adding employee_name to vouchers table...");
      await db.promise().query("ALTER TABLE vouchers ADD COLUMN employee_name VARCHAR(255) DEFAULT NULL");
    }
    if (!hasHospName) {
      console.log("Adding hospital_name to vouchers table...");
      await db.promise().query("ALTER TABLE vouchers ADD COLUMN hospital_name VARCHAR(255) DEFAULT NULL");
    }
    if (!hasApprovedAmt) {
      console.log("Adding approved_amount to vouchers table...");
      await db.promise().query("ALTER TABLE vouchers ADD COLUMN approved_amount DECIMAL(10,2) DEFAULT 0.00");
    }
    if (!hasClaimAmt) {
      console.log("Adding claim_amount to vouchers table...");
      await db.promise().query("ALTER TABLE vouchers ADD COLUMN claim_amount DECIMAL(10,2) DEFAULT 0.00");
    }
    if (!hasFinPrep) {
      console.log("Adding finance_preparer to vouchers table...");
      await db.promise().query("ALTER TABLE vouchers ADD COLUMN finance_preparer VARCHAR(255) DEFAULT NULL");
    }
    if (!hasVoucherStatus) {
      console.log("Adding voucher_status to vouchers table...");
      await db.promise().query("ALTER TABLE vouchers ADD COLUMN voucher_status VARCHAR(50) DEFAULT 'GENERATED'");
    }

    console.log("Vouchers columns checked/added successfully.");
  } catch (err) {
    console.error("Migration Error:", err);
  } finally {
    process.exit(0);
  }
}

main();
