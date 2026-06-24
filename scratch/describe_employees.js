const db = require('../server/config/db');

(async () => {
  try {
    const [empCols] = await db.promise().query('DESCRIBE employees');
    console.log('--- EMPLOYEES COLUMNS ---');
    console.table(empCols);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
})();
