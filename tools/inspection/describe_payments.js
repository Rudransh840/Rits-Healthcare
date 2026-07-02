const db = require('../../../backend/config/db');

(async () => {
  try {
    const [cols] = await db.promise().query('DESCRIBE payments');
    console.log('--- PAYMENTS COLUMNS ---');
    console.table(cols);

    const [rows] = await db.promise().query('SELECT * FROM payments LIMIT 10');
    console.log('\n--- PAYMENTS ROWS ---');
    console.table(rows);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
})();
