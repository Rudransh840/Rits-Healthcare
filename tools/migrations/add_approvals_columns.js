const db = require('c:/Users/rudra/OneDrive/Desktop/Rits Healthcare/server/config/db');

async function run() {
  try {
    console.log('Altering approvals table to add old_status and new_status...');
    const [fields] = await db.promise().query('DESCRIBE approvals');
    const hasOld = fields.some(f => f.Field === 'old_status');
    const hasNew = fields.some(f => f.Field === 'new_status');

    if (!hasOld) {
      await db.promise().query('ALTER TABLE approvals ADD COLUMN old_status VARCHAR(255) NULL');
      console.log('- Added old_status');
    }
    if (!hasNew) {
      await db.promise().query('ALTER TABLE approvals ADD COLUMN new_status VARCHAR(255) NULL');
      console.log('- Added new_status');
    }
    console.log('Done.');
  } catch (err) {
    console.error('Error altering approvals table:', err.message);
  } finally {
    process.exit(0);
  }
}

run();
