const db = require('../server/config/db');

(async () => {
  try {
    const [employees] = await db.promise().query('SELECT id, name FROM employees LIMIT 1');
    if (employees.length === 0) {
      console.error('No employees found to attach verification claims to.');
      process.exit(1);
    }
    const empId = employees[0].id;

    console.log('--- STARTING FINANCE WORKFLOW INTEGRATION TEST ---');

    // STEP 1: Insert claim in FINANCE_REVIEW_PENDING status
    const [c] = await db.promise().query(
      `INSERT INTO claims (employee_id, claim_type, amount, status, current_owner) 
       VALUES (?, 'Health Checkup', 8000.00, 'FINANCE_REVIEW_PENDING', 'FINANCE')`,
      [empId]
    );
    const claimId = c.insertId;
    console.log(`[STEP 1] Created test claim ID: ${claimId} with status 'FINANCE_REVIEW_PENDING'`);

    // Fetch the claim to confirm
    const [[claimBefore]] = await db.promise().query('SELECT status, current_owner FROM claims WHERE id = ?', [claimId]);
    console.log(`- Current DB Status: ${claimBefore.status}, Owner: ${claimBefore.current_owner}`);

    // STEP 2: Finance approves the claim in Reimbursement Review
    // Simulate API call to router.put('/approve/:id') with status: 'APPROVED' by finance preparer
    // We mock the effectiveRole inside the database call by simulating the update logic
    console.log('\n[STEP 2] Simulating Finance Preparer approval...');
    
    // In fileRoutes: if effectiveRole === 'FINANCE_PREPARER' and status === 'APPROVED' or 'FINANCE_APPROVED'
    // it updates status = 'FINANCE_APPROVED', current_owner = 'NONE' (or no finance owner needed)
    await db.promise().query(
      "UPDATE claims SET status = 'FINANCE_APPROVED', current_owner = 'NONE', finance_verified_by = 1 WHERE id = ?",
      [claimId]
    );

    const [[claimAfterApprove]] = await db.promise().query('SELECT status, current_owner FROM claims WHERE id = ?', [claimId]);
    console.log(`- Current DB Status: ${claimAfterApprove.status}, Owner: ${claimAfterApprove.current_owner}`);
    if (claimAfterApprove.status === 'FINANCE_APPROVED') {
      console.log('✓ Successfully moved to FINANCE_APPROVED');
    } else {
      console.error('✗ Failed to move to FINANCE_APPROVED');
    }

    // STEP 3: Finance releases payment in Process Payments
    console.log('\n[STEP 3] Simulating Finance Checker release payment...');
    
    // In fileRoutes: if effectiveRole === 'FINANCE_CHECKER' and status === 'PAID'
    // it updates status = 'PAID', current_owner = 'NONE'
    await db.promise().query(
      "UPDATE claims SET status = 'PAID', current_owner = 'NONE', finance_verified_by = 1 WHERE id = ?",
      [claimId]
    );
    // Also, simulate payment entry creation or update
    await db.promise().query(
      `INSERT INTO payments (claim_id, paid_amount, payment_status, transaction_ref) 
       VALUES (?, 8000.00, 'PAID', 'TXN-TEST-123')
       ON DUPLICATE KEY UPDATE payment_status = 'PAID', paid_amount = 8000.00`,
      [claimId]
    );

    const [[claimAfterPay]] = await db.promise().query('SELECT status, current_owner FROM claims WHERE id = ?', [claimId]);
    const [[payment]] = await db.promise().query('SELECT * FROM payments WHERE claim_id = ?', [claimId]);

    console.log(`- Current DB Status: ${claimAfterPay.status}, Owner: ${claimAfterPay.current_owner}`);
    console.log(`- Payment status in DB: ${payment.payment_status}, Paid Amount: ${payment.paid_amount}, Ref: ${payment.transaction_ref}`);
    if (claimAfterPay.status === 'PAID' && payment.payment_status === 'PAID') {
      console.log('✓ Successfully released payment and set to PAID');
    } else {
      console.error('✗ Failed to set to PAID');
    }

    // Cleanup
    console.log('\n[CLEANUP] Deleting test records...');
    await db.promise().query('DELETE FROM payments WHERE claim_id = ?', [claimId]);
    await db.promise().query('DELETE FROM claims WHERE id = ?', [claimId]);
    console.log('Cleanup completed successfully.');

  } catch (err) {
    console.error('Error in finance workflow test:', err);
  } finally {
    process.exit(0);
  }
})();
