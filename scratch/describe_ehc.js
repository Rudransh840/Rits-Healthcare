const db = require('../server/config/db');

(async () => {
  try {
    const [ehcMasterCols] = await db.promise().query('DESCRIBE ehc_master');
    console.log('--- EHC MASTER COLUMNS ---');
    console.table(ehcMasterCols);

    const [ehcHistoryCols] = await db.promise().query('DESCRIBE ehc_status_history');
    console.log('\n--- EHC STATUS HISTORY COLUMNS ---');
    console.table(ehcHistoryCols);

  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
})();
