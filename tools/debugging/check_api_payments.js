const db = require('../../../backend/config/db');

(async () => {
  try {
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
      LIMIT 10
    `;
    const [rows] = await db.promise().query(query);
    console.log('--- API PAYMENTS QUERY ROW KEYS & VALUES ---');
    if (rows.length > 0) {
      console.log('Row 0:', rows[0]);
    } else {
      console.log('No rows returned by query.');
    }
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
})();
