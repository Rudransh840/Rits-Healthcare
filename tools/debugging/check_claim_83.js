const db = require('../../../backend/config/db');

(async () => {
  try {
    const [rows] = await db.promise().query(
      "SELECT c.*, p.paid_amount, p.payment_status FROM claims c LEFT JOIN payments p ON c.id = p.claim_id WHERE c.id = 83"
    );
    console.log('--- CLAIM 83 DETAILS ---');
    console.log(rows[0]);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
})();
