const db = require('../../backend/config/db');
const jwt = require('jsonwebtoken');
const assert = require('assert');

const JWT_SECRET = 'rites_enterprise_secret_key_2026';

// Helper to generate auth token
function getAuthHeader(userId, username, role) {
  const token = jwt.sign({ id: userId, username, role }, JWT_SECRET, { expiresIn: '1h' });
  return {
    'Authorization': `Bearer ${token}`
  };
}

async function runTests() {
  console.log('--- STARTING RECONNECTED EHC WORKFLOW END-TO-END VERIFICATION ---');
  let testEmployee = null;
  const currentYear = new Date().getFullYear();

  try {
    // 1. Dynamic Setup
    const [employees] = await db.promise().query(
      "SELECT id, employee_id, name, role, dob FROM employees WHERE role = 'EMPLOYEE' LIMIT 1"
    );

    if (!employees || employees.length === 0) {
      throw new Error("No active employee found with role 'EMPLOYEE' to run tests.");
    }

    testEmployee = employees[0];
    const employeeId = testEmployee.employee_id;
    console.log(`[SETUP] Selected employee dynamically: ID ${testEmployee.id}, Employee ID ${employeeId}`);

    // Generate auth headers
    const employeeHeaders = getAuthHeader(testEmployee.id, employeeId, 'EMPLOYEE');
    const hrHeaders = getAuthHeader(2, 'HR001', 'HR'); // HR User: ID 2, HR001
    const financeHeaders = getAuthHeader(3, 'FIN001', 'FINANCE_PREPARER'); // Finance User: ID 3, FIN001

    // Clean up existing records for this employee and year
    await db.promise().query('DELETE FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ?', [employeeId, currentYear]);
    await db.promise().query('DELETE FROM ehc_master WHERE employee_id = ? AND ehc_year = ?', [employeeId, currentYear]);
    
    // Find linked claims from previous runs and clean them up
    const [oldClaims] = await db.promise().query(
      "SELECT id FROM claims WHERE employee_id = ? AND claim_type = 'Health Checkup'",
      [employeeId]
    );
    for (const c of oldClaims) {
      await db.promise().query('DELETE FROM approvals WHERE claim_id = ?', [c.id]);
      await db.promise().query('DELETE FROM documents WHERE claim_id = ?', [c.id]);
      await db.promise().query('DELETE FROM payments WHERE claim_id = ?', [c.id]);
      await db.promise().query('DELETE FROM vouchers WHERE claim_id = ?', [c.id]);
      await db.promise().query('DELETE FROM claims WHERE id = ?', [c.id]);
    }
    
    // Select first hospital
    const [hospitals] = await db.promise().query("SELECT id, hospital_name FROM hospitals LIMIT 1");
    const testHospital = hospitals[0] || { id: 1, hospital_name: 'Test Hospital' };

    // --- STEP 1: Raise EHC Request ---
    console.log('\n[STEP 1] Raising EHC Request...');
    let res = await fetch('http://localhost:8090/api/ehc/request', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...employeeHeaders
      },
      body: JSON.stringify({
        request_scope: 'SELF_AND_SPOUSE',
        designation: 'Senior Manager',
        employment_placement: 'Corporate Office',
        category: 'Class I',
        hospitalId: testHospital.id
      })
    });

    assert.strictEqual(res.status, 200, 'EHC Request creation should succeed');
    let data = await res.json();
    assert.strictEqual(data.success, true);

    // Verify DB states
    const [[ehcMaster]] = await db.promise().query(
      'SELECT * FROM ehc_master WHERE employee_id = ? AND ehc_year = ?',
      [employeeId, currentYear]
    );
    assert.ok(ehcMaster, 'ehc_master record should exist');
    assert.strictEqual(ehcMaster.request_status, 'REQUEST_RAISED');
    assert.ok(ehcMaster.claim_id, 'ehc_master should contain the linked claim_id');

    const claimId = ehcMaster.claim_id;
    const [[claim]] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [claimId]);
    assert.ok(claim, 'Linked claim record should exist in claims table');
    assert.strictEqual(claim.status, 'PENDING');
    assert.strictEqual(claim.claim_type, 'Health Checkup');
    assert.strictEqual(claim.current_owner, 'HR');

    const [timeline1] = await db.promise().query(
      'SELECT * FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ? ORDER BY created_at ASC',
      [employeeId, currentYear]
    );
    assert.strictEqual(timeline1.length, 1);
    assert.strictEqual(timeline1[0].status, 'REQUEST_RAISED');

    console.log('✓ Step 1 Successful: ehc_master, claims, and ehc_status_history synchronized.');

    // --- STEP 2: HR Approval ---
    console.log('\n[STEP 2] HR Approving EHC Claim...');
    // Resolve the assigned HR dynamically from claims table
    const [[assignedHrRow]] = await db.promise().query('SELECT assigned_hr_id FROM claims WHERE id = ?', [claimId]);
    const assignedHrId = assignedHrRow.assigned_hr_id;
    const [[hrEmployee]] = await db.promise().query('SELECT employee_id FROM employees WHERE id = ?', [assignedHrId]);
    const dynamicHrHeaders = getAuthHeader(assignedHrId, hrEmployee.employee_id, 'HR');

    res = await fetch(`http://localhost:8090/api/files/approve/${claimId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...dynamicHrHeaders
      },
      body: JSON.stringify({
        status: 'APPROVED',
        remarks: 'Approved for checkup.'
      })
    });

    assert.strictEqual(res.status, 200, 'HR approval should succeed');
    
    // Verify updated states
    const [[ehcMaster2]] = await db.promise().query(
      'SELECT * FROM ehc_master WHERE employee_id = ? AND ehc_year = ?',
      [employeeId, currentYear]
    );
    const [[claim2]] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [claimId]);
    
    assert.strictEqual(claim2.status, 'WAITING_DOCUMENT_UPLOAD');
    assert.strictEqual(ehcMaster2.request_status, 'WAITING_DOCUMENT_UPLOAD');

    const [timeline2] = await db.promise().query(
      'SELECT * FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ? ORDER BY created_at ASC',
      [employeeId, currentYear]
    );
    assert.strictEqual(timeline2.length, 3);
    assert.strictEqual(timeline2[1].status, 'HR_APPROVED');
    assert.strictEqual(timeline2[2].status, 'WAITING_DOCUMENT_UPLOAD');

    console.log('✓ Step 2 Successful: HR approval synchronized to WAITING_DOCUMENT_UPLOAD.');

    // --- STEP 3: Document Upload ---
    console.log('\n[STEP 3] Uploading Checkup Documents...');
    const uploadForm = new FormData();
    uploadForm.append('checkupDate', '2026-06-23');
    uploadForm.append('spouseName', 'Meera Verma');
    uploadForm.append('hospitalName', 'Apollo Hospital');
    uploadForm.append('bill', new Blob(['fake bill pdf content'], { type: 'application/pdf' }), 'bill.pdf');
    uploadForm.append('summaryReport', new Blob(['fake summary pdf content'], { type: 'application/pdf' }), 'summary.pdf');

    res = await fetch(`http://localhost:8090/api/files/upload-checkup-docs/${claimId}`, {
      method: 'POST',
      headers: employeeHeaders,
      body: uploadForm
    });

    assert.strictEqual(res.status, 200, 'Document upload should succeed');

    // Verify updated states
    const [[ehcMaster3]] = await db.promise().query(
      'SELECT * FROM ehc_master WHERE employee_id = ? AND ehc_year = ?',
      [employeeId, currentYear]
    );
    const [[claim3]] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [claimId]);

    assert.strictEqual(claim3.status, 'DOCUMENTS_SUBMITTED');
    assert.strictEqual(ehcMaster3.request_status, 'DOCUMENTS_SUBMITTED');

    const [timeline3] = await db.promise().query(
      'SELECT * FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ? ORDER BY created_at ASC',
      [employeeId, currentYear]
    );
    assert.strictEqual(timeline3.length, 4);
    assert.strictEqual(timeline3[3].status, 'DOCUMENTS_SUBMITTED');

    console.log('✓ Step 3 Successful: Document upload synchronized to DOCUMENTS_SUBMITTED.');

    // --- STEP 4: HR Verification Forward to Finance ---
    console.log('\n[STEP 4] HR Verifying & Forwarding to Finance...');
    const forwardForm = new FormData();
    forwardForm.append('employeeAcknowledgement', 'true');
    forwardForm.append('hrRecommendation', 'true');
    forwardForm.append('recommendationAmount', '8000.00');
    forwardForm.append('remarks', 'Recommended full reimbursement.');
    forwardForm.append('recommendationLetter', new Blob(['fake letter pdf content'], { type: 'application/pdf' }), 'letter.pdf');

    res = await fetch(`http://localhost:8090/api/files/forward-to-finance/${claimId}`, {
      method: 'POST',
      headers: dynamicHrHeaders,
      body: forwardForm
    });

    assert.strictEqual(res.status, 200, 'HR forward-to-finance should succeed');

    // Verify updated states
    const [[ehcMaster4]] = await db.promise().query(
      'SELECT * FROM ehc_master WHERE employee_id = ? AND ehc_year = ?',
      [employeeId, currentYear]
    );
    const [[claim4]] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [claimId]);

    assert.strictEqual(claim4.status, 'FINANCE_REVIEW_PENDING');
    assert.strictEqual(ehcMaster4.request_status, 'FINANCE_REVIEW_PENDING');

    const [timeline4] = await db.promise().query(
      'SELECT * FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ? ORDER BY created_at ASC',
      [employeeId, currentYear]
    );
    assert.strictEqual(timeline4.length, 6);
    assert.strictEqual(timeline4[4].status, 'HR_DOCUMENT_VERIFIED');
    assert.strictEqual(timeline4[5].status, 'FINANCE_REVIEW_PENDING');

    console.log('✓ Step 4 Successful: Forward-to-finance synchronized to FINANCE_REVIEW_PENDING.');

    // --- STEP 5: Finance Review & Voucher Generation ---
    console.log('\n[STEP 5] Finance Review & Voucher Generation...');
    // Resolve the assigned Finance Preparer dynamically from claims table
    const [[assignedFinRow]] = await db.promise().query('SELECT assigned_finance_preparer_id FROM claims WHERE id = ?', [claimId]);
    const assignedFinId = assignedFinRow.assigned_finance_preparer_id;
    const [[finEmployee]] = await db.promise().query('SELECT employee_id FROM employees WHERE id = ?', [assignedFinId]);
    const dynamicFinHeaders = getAuthHeader(assignedFinId, finEmployee.employee_id, 'FINANCE_PREPARER');

    res = await fetch(`http://localhost:8090/api/files/approve/${claimId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...dynamicFinHeaders
      },
      body: JSON.stringify({
        status: 'APPROVED',
        remarks: 'Finance approved claim.'
      })
    });

    assert.strictEqual(res.status, 200, 'Finance preparer approval should succeed');

    // Verify updated states
    const [[ehcMaster5]] = await db.promise().query(
      'SELECT * FROM ehc_master WHERE employee_id = ? AND ehc_year = ?',
      [employeeId, currentYear]
    );
    const [[claim5]] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [claimId]);

    assert.strictEqual(claim5.status, 'VOUCHER_GENERATED');
    assert.strictEqual(ehcMaster5.request_status, 'VOUCHER_GENERATED');

    const [timeline5] = await db.promise().query(
      'SELECT * FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ? ORDER BY created_at ASC',
      [employeeId, currentYear]
    );
    assert.strictEqual(timeline5.length, 7);
    assert.strictEqual(timeline5[6].status, 'VOUCHER_GENERATED');

    console.log('✓ Step 5 Successful: Voucher generation synchronized to VOUCHER_GENERATED.');

    // --- STEP 5.5: Send to SAP ---
    console.log('\n[STEP 5.5] Sending Voucher to SAP...');
    const [[voucherDb]] = await db.promise().query('SELECT id FROM vouchers WHERE claim_id = ?', [claimId]);
    assert.ok(voucherDb, 'Voucher record must exist');
    res = await fetch(`http://localhost:8090/api/vouchers/send-to-sap/${voucherDb.id}`, {
      method: 'POST',
      headers: dynamicFinHeaders
    });
    assert.strictEqual(res.status, 200, 'Send to SAP should succeed');

    // Send a second time to verify idempotency (it should return 400 because voucher is not in GENERATED state, but EHC timeline should not get duplicates)
    await fetch(`http://localhost:8090/api/vouchers/send-to-sap/${voucherDb.id}`, {
      method: 'POST',
      headers: dynamicFinHeaders
    });

    const [[ehcMaster5_5]] = await db.promise().query(
      'SELECT * FROM ehc_master WHERE employee_id = ? AND ehc_year = ?',
      [employeeId, currentYear]
    );
    const [[claim5_5]] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [claimId]);
    assert.strictEqual(claim5_5.status, 'SENT_TO_SAP');
    assert.strictEqual(ehcMaster5_5.request_status, 'SENT_TO_SAP');

    const [timeline5_5] = await db.promise().query(
      'SELECT * FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ? ORDER BY created_at ASC',
      [employeeId, currentYear]
    );
    assert.strictEqual(timeline5_5.length, 8);
    assert.strictEqual(timeline5_5[7].status, 'SENT_TO_SAP');
    console.log('✓ Step 5.5 Successful: Send to SAP synchronized to SENT_TO_SAP.');

    // --- STEP 6: SAP Payment Confirm Callback ---
    console.log('\n[STEP 6] Simulating SAP Payment Callback...');
    res = await fetch('http://localhost:8090/api/sap/payment-update', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        voucher_number: claim5.voucher_number,
        sap_reference: 'SAP999888777',
        status: 'PAID',
        payment_date: new Date().toISOString()
      })
    });

    assert.strictEqual(res.status, 200, 'SAP Callback update should succeed');

    // Call a second time to verify callback idempotency and duplicate prevention
    res = await fetch('http://localhost:8090/api/sap/payment-update', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        voucher_number: claim5.voucher_number,
        sap_reference: 'SAP999888777',
        status: 'PAID',
        payment_date: new Date().toISOString()
      })
    });
    assert.strictEqual(res.status, 200, 'Duplicate SAP Callback update should succeed');

    // Verify final states
    const [[ehcMaster6]] = await db.promise().query(
      'SELECT * FROM ehc_master WHERE employee_id = ? AND ehc_year = ?',
      [employeeId, currentYear]
    );
    const [[claim6]] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [claimId]);

    assert.strictEqual(claim6.status, 'PAID');
    assert.strictEqual(ehcMaster6.request_status, 'PAID');

    const [timeline6] = await db.promise().query(
      'SELECT * FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ? ORDER BY created_at ASC',
      [employeeId, currentYear]
    );
    assert.strictEqual(timeline6.length, 9);
    assert.strictEqual(timeline6[8].status, 'PAID');

    console.log('✓ Step 6 Successful: SAP Payment status synchronized to PAID.');

    console.log('\n======================================================');
    console.log('ALL E-TO-E RECONNECTION FLOW VERIFICATION TESTS PASSED!');
    console.log('======================================================');

  } catch (err) {
    console.error('\n!!! VERIFICATION FAILED !!!');
    console.error(err);
    process.exit(1);
  } finally {
    // Clean up
    console.log('\n[CLEANUP] Cleaning up test data...');
    if (testEmployee) {
      const employeeId = testEmployee.employee_id;
      await db.promise().query('DELETE FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ?', [employeeId, currentYear]);
      await db.promise().query('DELETE FROM ehc_master WHERE employee_id = ? AND ehc_year = ?', [employeeId, currentYear]);
      const [oldClaims] = await db.promise().query(
        "SELECT id FROM claims WHERE employee_id = ? AND claim_type = 'Health Checkup'",
        [employeeId]
      );
      for (const c of oldClaims) {
        await db.promise().query('DELETE FROM approvals WHERE claim_id = ?', [c.id]);
        await db.promise().query('DELETE FROM documents WHERE claim_id = ?', [c.id]);
        await db.promise().query('DELETE FROM payments WHERE claim_id = ?', [c.id]);
        await db.promise().query('DELETE FROM vouchers WHERE claim_id = ?', [c.id]);
        await db.promise().query('DELETE FROM claims WHERE id = ?', [c.id]);
      }
    }
    console.log('[CLEANUP] Done.');
    process.exit(0);
  }
}

runTests();
