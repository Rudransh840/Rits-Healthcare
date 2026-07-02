const db = require('../../../backend/config/db');

(async () => {
  try {
    const [employees] = await db.promise().query('SELECT id FROM employees LIMIT 1');
    if (employees.length === 0) {
      console.error('No employees found.');
      process.exit(1);
    }
    const empId = employees[0].id;

    // Insert mock claim in FINANCE_APPROVED status
    const [c] = await db.promise().query(
      `INSERT INTO claims (employee_id, claim_type, amount, hr_recommended_amount, admissible_amount, status) 
       VALUES (?, 'Health Checkup', 8000.00, 5200.00, null, 'FINANCE_APPROVED')`,
      [empId]
    );
    const claimId = c.insertId;
    console.log(`Created test claim ID: ${claimId}`);

    // Query like /api/finance/payments
    const query = `
      SELECT 
        c.id AS claim_id,
        e.name AS employee_name,
        e.employee_id AS employee_code,
        c.claim_type AS claim_type,
        c.amount AS amount,
        c.hr_recommended_amount AS hr_recommended_amount,
        c.admissible_amount AS admissible_amount,
        c.status AS claim_status,
        p.payment_status AS payment_status,
        p.paid_amount AS paid_amount,
        p.payment_date AS payment_date,
        p.transaction_ref AS transaction_ref,
        c.created_at AS uploadDate,
        e.department AS sbu
      FROM claims c
      JOIN employees e ON c.employee_id = e.employee_id
      LEFT JOIN payments p ON c.id = p.claim_id
      WHERE c.id = ?
    `;
    const [rows] = await db.promise().query(query, [claimId]);
    console.log('Result Row:', rows[0]);

    // Cleanup
    await db.promise().query('DELETE FROM claims WHERE id = ?', [claimId]);
    console.log('Cleanup complete.');
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
})();
