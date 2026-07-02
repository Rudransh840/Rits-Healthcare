const db = require('../../../backend/config/db');

(async () => {
  try {
    const [rows] = await db.promise().query(
      "SELECT id, amount, hr_recommended_amount, admissible_amount, status FROM claims WHERE status = 'FINANCE_APPROVED'"
    );
    console.log('--- FINANCE APPROVED CLAIMS ---');
    console.table(rows);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
})();
