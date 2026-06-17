const db = require('c:/Users/rudra/OneDrive/Desktop/Rits Healthcare/server/config/db');
const bcrypt = require('bcryptjs');

async function seed() {
  try {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('finance123', salt);

    // Check employees table ENUM to ensure FINANCE_PREPARER and FINANCE_CHECKER are supported
    const [empFields] = await db.promise().query('DESCRIBE employees');
    const roleField = empFields.find(f => f.Field === 'role');
    console.log('Role Field definition:', roleField);

    // Seed Preparer
    const [existingPrep] = await db.promise().query(
      'SELECT id FROM employees WHERE LOWER(employee_id) = ?',
      ['finance.preparer']
    );
    if (existingPrep.length === 0) {
      await db.promise().query(
        `INSERT INTO employees (employee_id, name, email, department, role, password, first_login, profile_completed) 
         VALUES (?, ?, ?, ?, ?, ?, 0, 1)`,
        [
          'finance.preparer',
          'Finance Preparer Officer',
          'finance.preparer@rites.com',
          'FIN',
          'FINANCE_PREPARER',
          hashedPassword
        ]
      );
      console.log('[SEED] Seeded finance.preparer successfully.');
    } else {
      console.log('[SEED] finance.preparer already exists.');
    }

    // Seed Checker
    const [existingCheck] = await db.promise().query(
      'SELECT id FROM employees WHERE LOWER(employee_id) = ?',
      ['finance.checker']
    );
    if (existingCheck.length === 0) {
      await db.promise().query(
        `INSERT INTO employees (employee_id, name, email, department, role, password, first_login, profile_completed) 
         VALUES (?, ?, ?, ?, ?, ?, 0, 1)`,
        [
          'finance.checker',
          'Finance Checker Officer',
          'finance.checker@rites.com',
          'FIN',
          'FINANCE_CHECKER',
          hashedPassword
        ]
      );
      console.log('[SEED] Seeded finance.checker successfully.');
    } else {
      console.log('[SEED] finance.checker already exists.');
    }

  } catch (err) {
    console.error('[SEED ERROR]', err);
  } finally {
    process.exit(0);
  }
}

seed();
