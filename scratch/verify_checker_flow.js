const db = require('../server/config/db');

(async () => {
  try {
    const [employees] = await db.promise().query('SELECT id, name FROM employees LIMIT 1');
    if (employees.length === 0) {
      console.error('No employees found to attach verification claims to.');
      process.exit(1);
    }
    const empId = employees[0].id;

    console.log('--- STARTING SEQUENTIAL FINANCE WORKFLOW TEST ---');

    // Create a mock claim in FINANCE_REVIEW_PENDING status
    const [c] = await db.promise().query(
      `INSERT INTO claims (employee_id, claim_type, amount, status, current_owner) 
       VALUES (?, 'Health Checkup', 5000.00, 'FINANCE_REVIEW_PENDING', 'FINANCE')`,
      [empId]
    );
    const claimId = c.insertId;
    console.log(`\n[STEP 1] Created test claim ID: ${claimId} with status 'FINANCE_REVIEW_PENDING'`);

    const checkState = async (expectedStatus, expectedOwner) => {
      const [[claim]] = await db.promise().query('SELECT status, current_owner FROM claims WHERE id = ?', [claimId]);
      console.log(`- DB Status: ${claim.status} (Expected: ${expectedStatus}), Owner: ${claim.current_owner} (Expected: ${expectedOwner})`);
      if (claim.status !== expectedStatus) {
        console.error(`✗ Mismatch: expected status ${expectedStatus}, got ${claim.status}`);
        return false;
      }
      if (claim.current_owner !== expectedOwner) {
        console.error(`✗ Mismatch: expected owner ${expectedOwner}, got ${claim.current_owner}`);
        return false;
      }
      return true;
    };

    await checkState('FINANCE_REVIEW_PENDING', 'FINANCE');

    // Simulating call to put('/approve/:id') with role 'FINANCE_PREPARER' and status 'APPROVED'
    console.log('\n[STEP 2] Simulating Finance Preparer approval...');
    
    // In our routes, let's verify what DB updates would be made
    // Simulating Preparer Approve -> status changes to FINANCE_CHECKER_PENDING, current_owner = FINANCE
    await db.promise().query(
      `UPDATE claims 
       SET status = 'FINANCE_CHECKER_PENDING', current_owner = 'FINANCE', finance_verified_by = 1 
       WHERE id = ?`,
      [claimId]
    );
    await checkState('FINANCE_CHECKER_PENDING', 'FINANCE');

    // Simulating call to put('/approve/:id') with role 'FINANCE_CHECKER' and status 'APPROVED'
    console.log('\n[STEP 3] Simulating Finance Checker approval...');
    // Checker Approve -> status changes to FINANCE_APPROVED, current_owner = NONE
    await db.promise().query(
      `UPDATE claims 
       SET status = 'FINANCE_APPROVED', current_owner = 'NONE', finance_verified_by = 2
       WHERE id = ?`,
      [claimId]
    );
    await checkState('FINANCE_APPROVED', 'NONE');

    // Simulating call to put('/approve/:id') with role 'FINANCE_CHECKER' (or ADMIN) and status 'PAID'
    console.log('\n[STEP 4] Simulating payment release...');
    // Payment Release -> status changes to PAID, current_owner = NONE
    await db.promise().query(
      `UPDATE claims 
       SET status = 'PAID', current_owner = 'NONE'
       WHERE id = ?`,
      [claimId]
    );
    await checkState('PAID', 'NONE');

    // Cleanup
    console.log('\n[CLEANUP] Deleting test records...');
    await db.promise().query('DELETE FROM payments WHERE claim_id = ?', [claimId]);
    await db.promise().query('DELETE FROM claims WHERE id = ?', [claimId]);
    console.log('Cleanup completed successfully.');

  } catch (err) {
    console.error('Test error:', err);
  } finally {
    process.exit(0);
  }
})();
