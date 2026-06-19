const db = require('./config/db');
const jwt = require('jsonwebtoken');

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
  console.log('--- STARTING WORKFLOW API VERIFICATION TESTS ---');
  let testClaimId = null;

  try {
    // 1. Create a test claim in the database with status = FINANCE_CHECKER_PENDING
    // employee_id = 5 (EMP001), created_by = 5
    const [insertResult] = await db.promise().query(
      `INSERT INTO claims (employee_id, claim_type, amount, status, created_by) 
       VALUES (?, ?, ?, ?, ?)`,
      ['EMP001', 'Health Checkup', 1500.00, 'FINANCE_CHECKER_PENDING', 5]
    );
    testClaimId = insertResult.insertId;
    console.log(`[SETUP] Created test claim with ID: ${testClaimId}`);

    // Create user headers
    const preparerHeaders = getAuthHeader(17, 'finance.preparer', 'FINANCE_PREPARER');
    const checkerHeaders = getAuthHeader(15, 'finance.checker', 'FINANCE_CHECKER');
    const hrHeaders = getAuthHeader(2, 'HR001', 'HR');
    const employeeHeaders = getAuthHeader(5, 'EMP001', 'EMPLOYEE');

    // TEST 1: Finance Preparer cannot request direct employee clarification (EMPLOYEE_CLARIFICATION_REQUIRED)
    console.log('\n--- TEST 1: Finance Preparer cannot request direct employee clarification ---');
    let res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: preparerHeaders,
      body: JSON.stringify({ status: 'EMPLOYEE_CLARIFICATION_REQUIRED', remarks: 'Need clarification' })
    });
    console.log('Status Code:', res.status);
    let data = await res.json();
    console.log('Response Message:', data.message);
    if (res.status !== 403) {
      throw new Error(`Test 1 Failed: Preparer should be blocked (403), got ${res.status}`);
    }
    console.log('Test 1 Passed!');

    // TEST 2: Finance Checker cannot request direct employee clarification (EMPLOYEE_CLARIFICATION_REQUIRED)
    console.log('\n--- TEST 2: Finance Checker cannot request direct employee clarification ---');
    res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: checkerHeaders,
      body: JSON.stringify({ status: 'EMPLOYEE_CLARIFICATION_REQUIRED', remarks: 'Need clarification' })
    });
    console.log('Status Code:', res.status);
    data = await res.json();
    console.log('Response Message:', data.message);
    if (res.status !== 403) {
      throw new Error(`Test 2 Failed: Checker should be blocked (403), got ${res.status}`);
    }
    console.log('Test 2 Passed!');

    // TEST 3: Finance Checker requests clarification to Finance Preparer without remarks (mandatory remarks check)
    console.log('\n--- TEST 3: Finance Checker requests clarification to Finance Preparer without remarks ---');
    res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: checkerHeaders,
      body: JSON.stringify({ status: 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', remarks: '' })
    });
    console.log('Status Code:', res.status);
    data = await res.json();
    console.log('Response Message:', data.message);
    if (res.status !== 400) {
      throw new Error(`Test 3 Failed: Should complain about missing remarks (400), got ${res.status}`);
    }
    console.log('Test 3 Passed!');

    // TEST 4: Finance Checker successfully requests clarification to Finance Preparer (FINANCE_PREPARER_CLARIFICATION_REQUIRED)
    console.log('\n--- TEST 4: Finance Checker successfully requests clarification to Finance Preparer ---');
    const checkerRemarks = 'Check if medical receipts match the date.';
    res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: checkerHeaders,
      body: JSON.stringify({ status: 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', remarks: checkerRemarks })
    });
    console.log('Status Code:', res.status);
    data = await res.json();
    console.log('Response Message:', data.message);
    if (res.status !== 200) {
      throw new Error(`Test 4 Failed: Expected 200, got ${res.status}`);
    }

    // Verify DB state
    const [claimsAfterChecker] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [testClaimId]);
    const claimAC = claimsAfterChecker[0];
    console.log('DB Claim Status:', claimAC.status);
    console.log('DB Clarification Remarks:', claimAC.clarification_remarks);
    if (claimAC.status !== 'FINANCE_PREPARER_CLARIFICATION_REQUIRED' || claimAC.clarification_remarks !== checkerRemarks) {
      throw new Error('Test 4 Failed: Database was not updated correctly.');
    }

    // Verify approvals/audit logs
    const [approvalsAC] = await db.promise().query('SELECT * FROM approvals WHERE claim_id = ? ORDER BY id DESC LIMIT 1', [testClaimId]);
    console.log('Approval Audit Action:', approvalsAC[0].action_taken);
    console.log('Approval Audit Remarks:', approvalsAC[0].remarks);
    if (approvalsAC[0].action_taken !== 'FINANCE_CHECKER_CLARIFICATION_REQUESTED') {
      throw new Error('Test 4 Failed: Invalid approval audit action.');
    }
    console.log('Test 4 Passed!');

    // TEST 5: Finance Preparer requests clarification to HR (HR_CLARIFICATION_REQUIRED)
    console.log('\n--- TEST 5: Finance Preparer requests clarification to HR ---');
    const preparerRemarks = 'HR please check the hospital rate details.';
    res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: preparerHeaders,
      body: JSON.stringify({ status: 'HR_CLARIFICATION_REQUIRED', remarks: preparerRemarks })
    });
    console.log('Status Code:', res.status);
    data = await res.json();
    console.log('Response Message:', data.message);
    if (res.status !== 200) {
      throw new Error(`Test 5 Failed: Expected 200, got ${res.status}`);
    }

    const [claimsAfterPrep] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [testClaimId]);
    console.log('DB Claim Status:', claimsAfterPrep[0].status);
    if (claimsAfterPrep[0].status !== 'HR_CLARIFICATION_REQUIRED') {
      throw new Error('Test 5 Failed: Expected HR_CLARIFICATION_REQUIRED');
    }
    console.log('Test 5 Passed!');

    // TEST 6: HR views claim, status is HR_CLARIFICATION_REQUIRED
    console.log('\n--- TEST 6: HR sees raw status HR_CLARIFICATION_REQUIRED ---');
    res = await fetch(`http://localhost:8090/api/files/all`, {
      method: 'GET',
      headers: {
        'Authorization': hrHeaders['Authorization']
      }
    });
    console.log('Status Code:', res.status);
    data = await res.json();
    const hrClaim = data.find(c => c.id === testClaimId);
    console.log('Mapped Claim Status for HR:', hrClaim ? hrClaim.status : 'NOT_FOUND');
    if (!hrClaim || hrClaim.status !== 'HR_CLARIFICATION_REQUIRED') {
      throw new Error('Test 6 Failed: HR should see raw status HR_CLARIFICATION_REQUIRED');
    }
    console.log('Test 6 Passed!');

    // TEST 7: HR requests clarification from employee without remarks -> Expect 400
    console.log('\n--- TEST 7: HR requests clarification from employee without remarks ---');
    res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: hrHeaders,
      body: JSON.stringify({ status: 'EMPLOYEE_CLARIFICATION_REQUIRED', remarks: '   ' })
    });
    console.log('Status Code:', res.status);
    data = await res.json();
    console.log('Response Message:', data.message);
    if (res.status !== 400) {
      throw new Error(`Test 7 Failed: Expected 400, got ${res.status}`);
    }
    console.log('Test 7 Passed!');

    // TEST 8: HR requests clarification from employee with remarks -> Expect 200
    console.log('\n--- TEST 8: HR requests clarification from employee with remarks ---');
    const hrRemarks = 'Please re-upload clear receipt files.';
    res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: hrHeaders,
      body: JSON.stringify({ status: 'EMPLOYEE_CLARIFICATION_REQUIRED', remarks: hrRemarks })
    });
    console.log('Status Code:', res.status);
    data = await res.json();
    console.log('Response Message:', data.message);
    if (res.status !== 200) {
      throw new Error(`Test 8 Failed: Expected 200, got ${res.status}`);
    }

    // Verify DB claim status & remarks
    const [claimsAfterHR] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [testClaimId]);
    console.log('DB Claim Status:', claimsAfterHR[0].status);
    console.log('DB Clarification Remarks:', claimsAfterHR[0].clarification_remarks);
    if (claimsAfterHR[0].status !== 'EMPLOYEE_CLARIFICATION_REQUIRED' || claimsAfterHR[0].clarification_remarks !== hrRemarks) {
      throw new Error('Test 8 Failed: Database status or remarks were not updated correctly.');
    }

    // Verify audit log for employee clarification requested
    const [approvalsAfterHR] = await db.promise().query('SELECT * FROM approvals WHERE claim_id = ? ORDER BY id DESC LIMIT 1', [testClaimId]);
    console.log('HR Approval Action:', approvalsAfterHR[0].action_taken);
    if (approvalsAfterHR[0].action_taken !== 'EMPLOYEE_CLARIFICATION_REQUESTED') {
      throw new Error('Test 8 Failed: Audit log action should be EMPLOYEE_CLARIFICATION_REQUESTED');
    }
    console.log('Test 8 Passed!');

    // TEST 9: Employee uploads checkup documents (simulating response)
    console.log('\n--- TEST 9: Employee submits clarification (upload checkup docs) ---');
    const form = new FormData();
    form.append('checkupDate', '2026-06-15');
    form.append('spouseName', 'Spouse Name');
    form.append('hospitalName', 'Apollo Hospital');
    form.append('bill', new Blob(['fake bill pdf content'], { type: 'application/pdf' }), 'bill.pdf');
    form.append('summaryReport', new Blob(['fake summary pdf content'], { type: 'application/pdf' }), 'summary.pdf');

    res = await fetch(`http://localhost:8090/api/files/upload-checkup-docs/${testClaimId}`, {
      method: 'POST',
      headers: {
        'Authorization': employeeHeaders['Authorization']
      },
      body: form
    });
    console.log('Status Code:', res.status);
    data = await res.json();
    console.log('Response Message:', data.message);
    if (res.status !== 200) {
      throw new Error(`Test 9 Failed: Upload checkup docs failed, status ${res.status}`);
    }

    // Verify DB state after employee upload
    const [claimsAfterUpload] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [testClaimId]);
    console.log('DB Claim Status after upload:', claimsAfterUpload[0].status);
    if (claimsAfterUpload[0].status !== 'HR_VERIFICATION_PENDING') {
      throw new Error(`Test 9 Failed: Expected status HR_VERIFICATION_PENDING, got ${claimsAfterUpload[0].status}`);
    }

    // Verify audit log
    const [approvalsAfterUpload] = await db.promise().query('SELECT * FROM approvals WHERE claim_id = ? ORDER BY id DESC LIMIT 1', [testClaimId]);
    console.log('Upload Action logged:', approvalsAfterUpload[0].action_taken);
    if (approvalsAfterUpload[0].action_taken !== 'EMPLOYEE_CLARIFICATION_RESPONDED') {
      throw new Error('Test 9 Failed: Expected audit action EMPLOYEE_CLARIFICATION_RESPONDED');
    }
    console.log('Test 9 Passed!');

    // TEST 10: HR Internal Resolution returns claim to Finance Review (Preparer)
    console.log('\n--- TEST 10: HR Internal Resolution (returns claim to Finance Preparer review) ---');
    await db.promise().query('UPDATE claims SET status = "HR_CLARIFICATION_REQUIRED" WHERE id = ?', [testClaimId]);

    res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: hrHeaders,
      body: JSON.stringify({ status: 'FINANCE_REVIEW_PENDING', remarks: 'Resolved internally by HR' })
    });
    console.log('Status Code:', res.status);
    data = await res.json();
    console.log('Response Message:', data.message);
    if (res.status !== 200) {
      throw new Error(`Test 10 Failed: Expected 200, got ${res.status}`);
    }

    const [claimsAfterResolve] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [testClaimId]);
    console.log('DB Claim Status after internal resolution:', claimsAfterResolve[0].status);
    if (claimsAfterResolve[0].status !== 'FINANCE_REVIEW_PENDING') {
      throw new Error(`Test 10 Failed: Expected status FINANCE_REVIEW_PENDING, got ${claimsAfterResolve[0].status}`);
    }

    const [approvalsAfterResolve] = await db.promise().query('SELECT * FROM approvals WHERE claim_id = ? ORDER BY id DESC LIMIT 1', [testClaimId]);
    console.log('Resolution Action logged:', approvalsAfterResolve[0].action_taken);
    if (approvalsAfterResolve[0].action_taken !== 'HR_RESOLVED') {
      throw new Error('Test 10 Failed: Expected audit action HR_RESOLVED');
    }
    console.log('Test 10 Passed!');

    // TEST 11: HR rejection with short remarks (<10 chars) -> Expect 400
    console.log('\n--- TEST 11: HR rejection with short remarks (<10 chars) ---');
    res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: hrHeaders,
      body: JSON.stringify({ status: 'REJECTED', remarks: 'no' })
    });
    console.log('Status Code:', res.status);
    data = await res.json();
    console.log('Response Message:', data.message);
    if (res.status !== 400) {
      throw new Error(`Test 11 Failed: Expected 400, got ${res.status}`);
    }
    console.log('Test 11 Passed!');

    // TEST 12: HR rejection with valid remarks (>=10 chars) -> Expect 200
    console.log('\n--- TEST 12: HR rejection with valid remarks (>=10 chars) ---');
    const hrRejectRemarks = 'Documents do not match RITES policy guidelines.';
    res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: hrHeaders,
      body: JSON.stringify({ status: 'REJECTED', remarks: hrRejectRemarks })
    });
    console.log('Status Code:', res.status);
    data = await res.json();
    console.log('Response Message:', data.message);
    if (res.status !== 200) {
      throw new Error(`Test 12 Failed: Expected 200, got ${res.status}`);
    }

    // Verify DB fields for HR rejection
    const [claimsAfterHRReject] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [testClaimId]);
    const claimHRR = claimsAfterHRReject[0];
    console.log('DB Claim Status:', claimHRR.status);
    console.log('DB Rejected By:', claimHRR.rejected_by);
    console.log('DB Rejection Reason:', claimHRR.rejection_reason);
    console.log('DB Rejection Date:', claimHRR.rejection_date);
    if (claimHRR.status !== 'HR_REJECTED' || !claimHRR.rejected_by || claimHRR.rejection_reason !== hrRejectRemarks || !claimHRR.rejection_date) {
      throw new Error('Test 12 Failed: Rejection fields not updated correctly in database.');
    }

    // Verify approvals/audit logs for HR rejection
    const [approvalsHRR] = await db.promise().query('SELECT * FROM approvals WHERE claim_id = ? ORDER BY id DESC LIMIT 1', [testClaimId]);
    console.log('Approval Audit Action:', approvalsHRR[0].action_taken);
    console.log('Approval Audit Old Status:', approvalsHRR[0].old_status);
    console.log('Approval Audit New Status:', approvalsHRR[0].new_status);
    if (approvalsHRR[0].action_taken !== 'HR_REJECTED' || !approvalsHRR[0].old_status) {
      throw new Error('Test 12 Failed: Invalid approval audit fields.');
    }
    console.log('Test 12 Passed!');

    // TEST 13: Finance Preparer rejection with valid remarks -> Expect 200
    console.log('\n--- TEST 13: Finance Preparer rejection with valid remarks ---');
    // Reset status to FINANCE_REVIEW_PENDING
    await db.promise().query('UPDATE claims SET status = "FINANCE_REVIEW_PENDING" WHERE id = ?', [testClaimId]);
    
    const preparerRejectRemarks = 'Duplicate bills submitted for same medical date.';
    res = await fetch(`http://localhost:8090/api/files/approve/${testClaimId}`, {
      method: 'PUT',
      headers: preparerHeaders,
      body: JSON.stringify({ status: 'REJECTED', remarks: preparerRejectRemarks })
    });
    console.log('Status Code:', res.status);
    data = await res.json();
    console.log('Response Message:', data.message);
    if (res.status !== 200) {
      throw new Error(`Test 13 Failed: Expected 200, got ${res.status}`);
    }

    const [claimsAfterPrepReject] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [testClaimId]);
    console.log('DB Claim Status:', claimsAfterPrepReject[0].status);
    if (claimsAfterPrepReject[0].status !== 'FINANCE_REJECTED') {
      throw new Error('Test 13 Failed: Expected status FINANCE_REJECTED');
    }
    console.log('Test 13 Passed!');

    console.log('\n======================================');
    console.log('ALL WORKFLOW TRANSITION TESTS PASSED!');
    console.log('======================================');

  } catch (error) {
    console.error('VERIFICATION TEST FAILURE:', error);
  } finally {
    // Cleanup the test claim
    if (testClaimId) {
      console.log(`\n[CLEANUP] Deleting test records for claim ID: ${testClaimId}`);
      await db.promise().query('DELETE FROM audit_logs WHERE entity_type = "CLAIM" AND entity_id = ?', [testClaimId]);
      await db.promise().query('DELETE FROM approvals WHERE claim_id = ?', [testClaimId]);
      await db.promise().query('DELETE FROM documents WHERE claim_id = ?', [testClaimId]);
      await db.promise().query('DELETE FROM claims WHERE id = ?', [testClaimId]);
    }
    process.exit(0);
  }
}

runTests();
