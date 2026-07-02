const db = require('../../../backend/config/db');

(async () => {
  try {
    const [paymentsCols] = await db.promise().query('DESCRIBE payments');
    console.log('--- PAYMENTS COLUMNS ---');
    console.table(paymentsCols);

    const [claims] = await db.promise().query('SELECT id, status, amount, hr_recommended_amount, admissible_amount FROM claims LIMIT 10');
    console.log('\n--- CLAIMS ---');
    console.table(claims);

    const [payments] = await db.promise().query('SELECT * FROM payments LIMIT 10');
    console.log('\n--- PAYMENTS ---');
    console.table(payments);

  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
})();
