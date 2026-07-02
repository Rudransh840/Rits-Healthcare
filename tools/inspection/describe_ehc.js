const db = require('../../../backend/config/db');

(async () => {
  try {
    const [ehcCols] = await db.promise().query('DESCRIBE ehc_master');
    console.log('--- EHC_MASTER COLUMNS ---');
    console.table(ehcCols);

    const [trackerCols] = await db.promise().query('DESCRIBE assignment_tracker');
    console.log('\n--- ASSIGNMENT_TRACKER COLUMNS ---');
    console.table(trackerCols);

    const [trackerRows] = await db.promise().query('SELECT * FROM assignment_tracker');
    console.log('\n--- ASSIGNMENT_TRACKER ROWS ---');
    console.table(trackerRows);

  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
})();
