const db = require('../../../backend/config/db');

// Exact getApprovedAmount logic from src/pages/FinanceExtendedPages.jsx
const getApprovedAmount = (claim) => {
  if (claim.hr_recommended_amount !== null && claim.hr_recommended_amount !== undefined && claim.hr_recommended_amount !== '') {
    return Number(claim.hr_recommended_amount);
  }
  if (claim.admissible_amount !== null && claim.admissible_amount !== undefined && claim.admissible_amount !== '') {
    return Number(claim.admissible_amount);
  }
  return Number(claim.amount || 0);
};

(async () => {
  try {
    // Let's create or update 3 test claims specifically to demonstrate the cases.
    // Employee with ID 1 usually exists or we can join with any active employee.
    const [employees] = await db.promise().query('SELECT id FROM employees LIMIT 1');
    if (employees.length === 0) {
      console.error('No employees found to attach verification claims to.');
      process.exit(1);
    }
    const empId = employees[0].id;

    console.log('Inserting verification claims representing the 3 cases...\n');

    // Case 1: hr_recommended_amount present
    // Let's set amount=10000, admissible_amount=9000, hr_recommended_amount=8500
    const [c1] = await db.promise().query(
      `INSERT INTO claims (employee_id, claim_type, amount, admissible_amount, hr_recommended_amount, status) 
       VALUES (?, 'MEDICAL_BILL', 10000.00, 9000.00, 8500.00, 'HR_APPROVED')`,
      [empId]
    );
    const claimId1 = c1.insertId;

    // Case 2: hr_recommended_amount missing but admissible_amount present
    // Let's set amount=12000, admissible_amount=11000, hr_recommended_amount=null
    const [c2] = await db.promise().query(
      `INSERT INTO claims (employee_id, claim_type, amount, admissible_amount, hr_recommended_amount, status) 
       VALUES (?, 'MEDICAL_BILL', 12000.00, 11000.00, NULL, 'HR_APPROVED')`,
      [empId]
    );
    const claimId2 = c2.insertId;

    // Case 3: Both missing and amount used as fallback
    // Let's set amount=7500, admissible_amount=null, hr_recommended_amount=null
    const [c3] = await db.promise().query(
      `INSERT INTO claims (employee_id, claim_type, amount, admissible_amount, hr_recommended_amount, status) 
       VALUES (?, 'MEDICAL_BILL', 7500.00, NULL, NULL, 'HR_APPROVED')`,
      [empId]
    );
    const claimId3 = c3.insertId;

    // Now, run the actual query that /api/finance/payments uses to retrieve these claims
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
      WHERE c.id IN (?, ?, ?)
    `;

    const [rows] = await db.promise().query(query, [claimId1, claimId2, claimId3]);

    console.log('--- HIERARCHY EVALUATION RESULT TABLE ---');
    const tableData = rows.map(claim => {
      let caseDesc = '';
      if (claim.claim_id === claimId1) {
        caseDesc = 'Case 1: hr_recommended_amount present';
      } else if (claim.claim_id === claimId2) {
        caseDesc = 'Case 2: admissible_amount present, hr_recommended_amount missing';
      } else if (claim.claim_id === claimId3) {
        caseDesc = 'Case 3: Both missing (uses amount)';
      }

      return {
        'Claim ID': claim.claim_id,
        'Original Amount (amount)': claim.amount,
        'Admissible Amount': claim.admissible_amount,
        'HR Recommended Amount': claim.hr_recommended_amount,
        'Calculated Approved Amount': getApprovedAmount(claim),
        'Evaluation Case': caseDesc
      };
    });
    console.table(tableData);

    console.log('\nCleaning up verification claims...');
    await db.promise().query('DELETE FROM claims WHERE id IN (?, ?, ?)', [claimId1, claimId2, claimId3]);
    console.log('Cleanup completed successfully.');

  } catch (err) {
    console.error('Error verifying hierarchy:', err);
  } finally {
    process.exit(0);
  }
})();
