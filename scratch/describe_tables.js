const db = require('../server/config/db');

(async () => {
  try {
    const [claimsCols] = await db.promise().query('DESCRIBE claims');
    console.log('--- CLAIMS COLUMNS ---');
    console.table(claimsCols);

    const [docsCols] = await db.promise().query('DESCRIBE documents');
    console.log('\n--- DOCUMENTS COLUMNS ---');
    console.table(docsCols);

  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
})();
