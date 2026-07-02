const db = require('../../../backend/config/db');

(async () => {
  try {
    // 1. Add is_active column
    await db.promise().query('ALTER TABLE employees ADD COLUMN is_active TINYINT(1) DEFAULT 1');
    console.log('Successfully added is_active column to employees table.');

    // 2. Describe table to confirm
    const [cols] = await db.promise().query('DESCRIBE employees');
    console.table(cols);
  } catch (err) {
    console.error('Migration error:', err.message);
  } finally {
    process.exit(0);
  }
})();
