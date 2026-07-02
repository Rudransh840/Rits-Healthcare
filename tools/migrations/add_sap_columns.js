const db = require('../../backend/config/db');

async function main() {
  try {
    console.log("Checking columns of vouchers table...");
    const [fields] = await db.promise().query("DESCRIBE vouchers");

    const hasGenFinId = fields.some(f => f.Field === 'generated_by_finance_id');
    const hasSapSentAt = fields.some(f => f.Field === 'sap_sent_at');
    const hasSapSentBy = fields.some(f => f.Field === 'sap_sent_by');

    if (!hasGenFinId) {
      console.log("Adding generated_by_finance_id to vouchers table...");
      await db.promise().query("ALTER TABLE vouchers ADD COLUMN generated_by_finance_id VARCHAR(50) DEFAULT NULL");
    }
    if (!hasSapSentAt) {
      console.log("Adding sap_sent_at to vouchers table...");
      await db.promise().query("ALTER TABLE vouchers ADD COLUMN sap_sent_at TIMESTAMP DEFAULT NULL NULL");
    }
    if (!hasSapSentBy) {
      console.log("Adding sap_sent_by to vouchers table...");
      await db.promise().query("ALTER TABLE vouchers ADD COLUMN sap_sent_by VARCHAR(255) DEFAULT NULL");
    }

    console.log("Vouchers SAP and generation columns checked/added successfully.");
  } catch (err) {
    console.error("Migration Error:", err);
  } finally {
    process.exit(0);
  }
}

main();
