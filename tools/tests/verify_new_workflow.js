const db = require('../../backend/config/db');
const jwt = require('jsonwebtoken');
const assert = require('assert');

const JWT_SECRET = 'rites_enterprise_secret_key_2026';

// Helper to generate auth token
function getAuthHeader(userId, username, role) {
  const token = jwt.sign({ id: userId, username, role }, JWT_SECRET, { expiresIn: '1h' });
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
}

async function runTests() {
  console.log('--- STARTING NEW WORKFLOW VERIFICATION ---');
  let testClaimId = null;

  try {
    // 1. Setup: Insert a test claim in the database with status = FINANCE_REVIEW_PENDING
    // Associated employee_id = 'EMP001' (id: 5), created_by = 5
    const [insertResult] = await db.promise().query(
      `INSERT INTO claims (employee_id, claim_type, amount, status, created_by) 
       VALUES (?, ?, ?, ?, ?)`,
      ['EMP001', 'MEDICAL_BILL', 8000.00, 'FINANCE_REVIEW_PENDING', 5]
    );
    testClaimId = insertResult.insertId;
    console.log(`[SETUP] Created test claim with ID: ${testClaimId}`);

    // Create Finance Preparer headers (Finance User, ID: 3, Employee ID: FIN001)
    const preparerHeaders = getAuthHeader(3, 'FIN001', 'FINANCE_PREPARER');

    // 2. Finance Preparer approves claim -> automatically generates voucher & moves to VOUCHER_GENERATED
    console.log('\n--- STEP 1: Finance Preparer Approves Claim ---');
    let res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: preparerHeaders,
      body: JSON.stringify({ 
        status: 'APPROVED', 
        remarks: 'Preparer approved and verified receipts.',
        admissible_amount: 8000.00,
        payment_destination: 'EMPLOYEE'
      })
    });

    console.log('Status Code:', res.status);
    let data = await res.json();
    console.log('Response Message:', data.message);
    if (res.status !== 200) {
      throw new Error(`Step 1 Failed: Expected status 200, got ${res.status}`);
    }

    // Verify DB states
    const [[claimAfterApprove]] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [testClaimId]);
    console.log('DB Claim Status:', claimAfterApprove.status);
    console.log('DB Claim Voucher Number:', claimAfterApprove.voucher_number);
    
    assert.strictEqual(claimAfterApprove.status, 'VOUCHER_GENERATED', 'Claim status should be VOUCHER_GENERATED');
    assert.ok(claimAfterApprove.voucher_number, 'Claim should be linked to a voucher number');

    const [vouchers] = await db.promise().query('SELECT * FROM vouchers WHERE claim_id = ?', [testClaimId]);
    assert.strictEqual(vouchers.length, 1, 'Exactly one voucher should be created in the database');
    
    const voucher = vouchers[0];
    console.log('Voucher ID:', voucher.id);
    console.log('Voucher Number:', voucher.voucher_number);
    console.log('Voucher Status:', voucher.status);
    console.log('Voucher Amount:', voucher.voucher_amount);

    assert.strictEqual(voucher.status, 'GENERATED', 'Voucher status should be GENERATED');
    assert.strictEqual(voucher.voucher_number, claimAfterApprove.voucher_number, 'Voucher number in vouchers table and claims table must match');
    
    const currentYear = new Date().getFullYear();
    const expectedVoucherNumber = `VCH-${currentYear}-EMP001`;
    assert.strictEqual(voucher.voucher_number, expectedVoucherNumber, `Voucher number should match format: ${expectedVoucherNumber}`);
    assert.strictEqual(parseFloat(voucher.voucher_amount), 8000.00, 'Voucher amount should be 8000.00');

    // 3. Verify Idempotency: Repeated approval must not create duplicate vouchers
    console.log('\n--- STEP 2: Verify Idempotency of Approval ---');
    res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: preparerHeaders,
      body: JSON.stringify({ 
        status: 'APPROVED', 
        remarks: 'Duplicate approval call check.',
        admissible_amount: 8000.00,
        payment_destination: 'EMPLOYEE'
      })
    });

    console.log('Status Code (Duplicate Approval):', res.status);
    const [vouchersAfterDuplicate] = await db.promise().query('SELECT * FROM vouchers WHERE claim_id = ?', [testClaimId]);
    console.log('Number of vouchers after duplicate call:', vouchersAfterDuplicate.length);
    assert.strictEqual(vouchersAfterDuplicate.length, 1, 'Duplicate approval request must not create duplicate voucher records');

    // 4. Finance Preparer releases payment
    console.log('\n--- STEP 3: Release Payment ---');
    res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: preparerHeaders,
      body: JSON.stringify({ 
        status: 'PAID', 
        remarks: 'Payment released successfully to employee account.',
        payment_destination: 'EMPLOYEE'
      })
    });

    console.log('Status Code:', res.status);
    let payData = await res.json();
    console.log('Response Message:', payData.message);
    if (res.status !== 200) {
      throw new Error(`Step 3 Failed: Expected status 200, got ${res.status}`);
    }

    const [[claimAfterPay]] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [testClaimId]);
    console.log('DB Claim Status After Payment:', claimAfterPay.status);
    assert.strictEqual(claimAfterPay.status, 'PAID', 'Claim status should be PAID');

    const [[voucherAfterPay]] = await db.promise().query('SELECT * FROM vouchers WHERE claim_id = ?', [testClaimId]);
    console.log('DB Voucher Status After Payment:', voucherAfterPay.status);
    assert.strictEqual(voucherAfterPay.status, 'PAYMENT_RELEASED', 'Voucher status should be PAYMENT_RELEASED');

    const [payments] = await db.promise().query('SELECT * FROM payments WHERE claim_id = ?', [testClaimId]);
    assert.strictEqual(payments.length, 1, 'Payment record should be created in payments table');
    console.log('Payment ID:', payments[0].id);
    console.log('Payment Transaction Ref:', payments[0].transaction_ref);
    console.log('Payment Status:', payments[0].payment_status);

    assert.strictEqual(payments[0].payment_status, 'PAID', 'Payment status should be PAID');

    // 5. Verify Duplicate Payment Protection: Repeated payment release must not create duplicate payment records
    console.log('\n--- STEP 4: Verify Idempotency of Payment Release ---');
    res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: preparerHeaders,
      body: JSON.stringify({ 
        status: 'PAID', 
        remarks: 'Duplicate payment release check.',
        payment_destination: 'EMPLOYEE'
      })
    });

    console.log('Status Code (Duplicate Payment Release):', res.status);
    const [paymentsAfterDuplicate] = await db.promise().query('SELECT * FROM payments WHERE claim_id = ?', [testClaimId]);
    console.log('Number of payment records after duplicate call:', paymentsAfterDuplicate.length);
    assert.strictEqual(paymentsAfterDuplicate.length, 1, 'Duplicate payment release request must not create duplicate payment records');

    // 6. Verify Audit Trail and Compliance Logs
    console.log('\n--- STEP 5: Verify Audit Trail & Compliance Logs ---');
    const [approvals] = await db.promise().query('SELECT * FROM approvals WHERE claim_id = ? ORDER BY id ASC', [testClaimId]);
    console.log(`Found ${approvals.length} approval entries.`);
    
    // Check approvals for structured data
    let foundVoucherGenAudit = false;
    let foundPaymentReleaseAudit = false;

    for (const app of approvals) {
      console.log(`Approval Action: ${app.action_taken}`);
      console.log(`Approval Remarks: ${app.remarks}`);
      if (app.action_taken === 'FINANCE_PREPARER_APPROVED' || app.action_taken === 'VOUCHER_GENERATED') {
        if (app.remarks.includes('Voucher Generated.') && app.remarks.includes('Voucher ID:') && app.remarks.includes('Voucher Number:') && app.remarks.includes('Released By:') && app.remarks.includes('Destination:')) {
          foundVoucherGenAudit = true;
        }
      }
      if (app.action_taken === 'PAYMENT_RELEASED') {
        if (app.remarks.includes('Payment Released.') && app.remarks.includes('Voucher ID:') && app.remarks.includes('Voucher Number:') && app.remarks.includes('Released By:') && app.remarks.includes('Destination:')) {
          foundPaymentReleaseAudit = true;
        }
      }
    }

    assert.ok(foundVoucherGenAudit, 'Audit trail must record detailed voucher generation information (voucher_id, voucher_number, released_by, payment_destination, release_timestamp)');
    assert.ok(foundPaymentReleaseAudit, 'Audit trail must record detailed payment release information (voucher_id, voucher_number, released_by, payment_destination, release_timestamp)');
    console.log('Assertion passed: Structured audit entries found in approvals.');

    const [auditLogs] = await db.promise().query('SELECT * FROM audit_logs WHERE entity_id = ? ORDER BY id ASC', [testClaimId]);
    console.log(`Found ${auditLogs.length} audit log entries.`);
    for (const log of auditLogs) {
      console.log(`Audit Log Action: ${log.action}`);
      console.log(`Audit Log Description: ${log.description}`);
    }

    console.log('\n--- ALL WORKFLOW VERIFICATION TESTS PASSED SUCCESSFULLY! ---');

  } catch (err) {
    console.error('\n!!! TEST RUN FAILED !!!');
    console.error(err);
    process.exit(1);
  } finally {
    // 7. Cleanup
    if (testClaimId) {
      console.log('\n[CLEANUP] Cleaning up test records...');
      await db.promise().query('DELETE FROM payments WHERE claim_id = ?', [testClaimId]);
      await db.promise().query('DELETE FROM vouchers WHERE claim_id = ?', [testClaimId]);
      await db.promise().query('DELETE FROM approvals WHERE claim_id = ?', [testClaimId]);
      await db.promise().query('DELETE FROM audit_logs WHERE entity_type = "CLAIM" AND entity_id = ?', [testClaimId]);
      await db.promise().query('DELETE FROM claims WHERE id = ?', [testClaimId]);
      console.log('[CLEANUP] Test records cleaned up.');
    }
    process.exit(0);
  }
}

runTests();
