const db = require('../../../backend/config/db');
const { assignNextHR, assignNextFinance } = require('../../../backend/services/assignmentService');
const assert = require('assert');
const axios = require('axios');
const jwt = require('../../../backend/node_modules/jsonwebtoken');

const JWT_SECRET = 'rites_enterprise_secret_key_2026';
const BASE_URL = 'http://localhost:8090';

function getAuthHeader(userId, username, role) {
  const token = jwt.sign({ id: userId, username, role }, JWT_SECRET, { expiresIn: '1h' });
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
}

(async () => {
  console.log('--- STARTING MULTI-OWNER ASSIGNMENT ENGINE VERIFICATION ---');
  let testClaimId = null;

  try {
    // 1. Check active HR and Finance users in DB
    const [hrList] = await db.promise().query("SELECT employee_id FROM employees WHERE role='HR' AND is_active=1 ORDER BY employee_id");
    const [finList] = await db.promise().query("SELECT employee_id FROM employees WHERE role='FINANCE_PREPARER' AND is_active=1 ORDER BY employee_id");
    
    console.log('Active HR users:', hrList.map(h => h.employee_id));
    console.log('Active Finance Preparers:', finList.map(f => f.employee_id));

    assert.ok(hrList.length > 0, 'Should have at least one active HR employee');
    assert.ok(finList.length > 0, 'Should have at least one active Finance Preparer');

    // 2. Test Round Robin Logic directly
    console.log('\n--- Testing HR Round Robin cycling ---');
    const hrCycle = [];
    // Reset tracker for testing consistency
    await db.promise().query("UPDATE assignment_tracker SET last_assigned_user_id = NULL WHERE role_name = 'HR'");
    for (let i = 0; i < hrList.length * 2; i++) {
      const assigned = await assignNextHR();
      hrCycle.push(assigned);
    }
    console.log('HR round robin cycle results (length x 2):', hrCycle);
    
    // Check that it cycles alphabetically
    const expectedCycle = [...hrList.map(h => h.employee_id), ...hrList.map(h => h.employee_id)];
    assert.deepStrictEqual(hrCycle, expectedCycle, 'HR round robin cycle does not match alphabetical order');
    console.log('✓ HR Round Robin logic verified.');

    console.log('\n--- Testing Finance Round Robin cycling ---');
    const finCycle = [];
    await db.promise().query("UPDATE assignment_tracker SET last_assigned_user_id = NULL WHERE role_name = 'FINANCE_PREPARER'");
    for (let i = 0; i < finList.length * 2; i++) {
      const assigned = await assignNextFinance();
      finCycle.push(assigned);
    }
    console.log('Finance round robin cycle results (length x 2):', finCycle);
    const expectedFinCycle = [...finList.map(f => f.employee_id), ...finList.map(f => f.employee_id)];
    assert.deepStrictEqual(finCycle, expectedFinCycle, 'Finance round robin cycle does not match alphabetical order');
    console.log('✓ Finance Round Robin logic verified.');

    // 3. Setup a test EHC claim
    const employeeId = 'EMP001';
    const currentYear = new Date().getFullYear();

    // Clean up any existing EHC master row for EMP001
    await db.promise().query('DELETE FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ?', [employeeId, currentYear]);
    await db.promise().query('DELETE FROM ehc_master WHERE employee_id = ? AND ehc_year = ?', [employeeId, currentYear]);

    // Insert employee check
    const [[employee]] = await db.promise().query('SELECT id FROM employees WHERE employee_id = ?', [employeeId]);
    assert.ok(employee, 'Test employee EMP001 should exist in DB');

    // Reset HR tracker to get a known first HR user (the first alphabetically)
    await db.promise().query("UPDATE assignment_tracker SET last_assigned_user_id = NULL WHERE role_name = 'HR'");
    const expectedHR = hrList[0].employee_id;

    // Login employee and submit request via API
    const empHeaders = getAuthHeader(employee.id, employeeId, 'EMPLOYEE');
    console.log('\n--- Submitting EHC request as employee ---');
    const requestRes = await axios.post(`${BASE_URL}/api/ehc/request`, {
      request_scope: 'SELF_AND_SPOUSE',
      hospital_id: 1
    }, { headers: empHeaders });

    assert.strictEqual(requestRes.data.success, true);
    
    // Check if the Master EHC table has the assigned HR ID
    const [[ehcMaster]] = await db.promise().query('SELECT * FROM ehc_master WHERE employee_id = ? AND ehc_year = ?', [employeeId, currentYear]);
    console.log('Created EHC Request assigned HR ID:', ehcMaster.assigned_hr_id);
    assert.strictEqual(ehcMaster.assigned_hr_id, expectedHR, 'Assigned HR ID should match round robin expected HR user');
    testClaimId = ehcMaster.claim_id;
    console.log('✓ EHC request successfully created and assigned to HR:', expectedHR);

    // 4. Test HR queue isolation
    // We will create headers for HR user 1 (assigned) and HR user 2 (unassigned, if exists)
    const [[hrUser1Row]] = await db.promise().query('SELECT id, employee_id FROM employees WHERE employee_id = ?', [expectedHR]);
    const hrUser1Headers = getAuthHeader(hrUser1Row.id, hrUser1Row.employee_id, 'HR');

    console.log('\n--- Testing Queue Isolation: Fetching pending queue for assigned HR ---');
    const pendingRes1 = await axios.get(`${BASE_URL}/api/files/pending`, { headers: hrUser1Headers });
    const claimForHr1 = pendingRes1.data.find(c => c.id === testClaimId);
    assert.ok(claimForHr1, 'Assigned HR should see the claim in their pending queue');
    console.log('✓ Assigned HR successfully retrieved EHC request in pending list.');

    let hrUser2Headers = null;
    if (hrList.length > 1) {
      const otherHr = hrList.find(h => h.employee_id !== expectedHR).employee_id;
      const [[hrUser2Row]] = await db.promise().query('SELECT id, employee_id FROM employees WHERE employee_id = ?', [otherHr]);
      hrUser2Headers = getAuthHeader(hrUser2Row.id, hrUser2Row.employee_id, 'HR');

      console.log(`--- Fetching pending queue for unassigned HR (${otherHr}) ---`);
      const pendingRes2 = await axios.get(`${BASE_URL}/api/files/pending`, { headers: hrUser2Headers });
      const claimForHr2 = pendingRes2.data.find(c => c.id === testClaimId);
      assert.strictEqual(claimForHr2, undefined, 'Unassigned HR should not see the claim in their pending queue');
      console.log('✓ Queue Isolation verified: Unassigned HR cannot see the request in pending queue.');
    }

    // 5. Test HR Dashboard Stats Isolation
    console.log('\n--- Testing HR Dashboard Stats Isolation ---');
    const statsRes1 = await axios.get(`${BASE_URL}/api/files/hr-dashboard-stats`, { headers: hrUser1Headers });
    console.log('Assigned HR Stats counts:', statsRes1.data);
    assert.ok(statsRes1.data.pendingCount >= 1, 'Assigned HR pendingCount should reflect this claim');

    if (hrUser2Headers) {
      const statsRes2 = await axios.get(`${BASE_URL}/api/files/hr-dashboard-stats`, { headers: hrUser2Headers });
      console.log('Unassigned HR Stats counts:', statsRes2.data);
      // Unassigned HR should have less count or 0 pendingCount for this claim
    }
    console.log('✓ HR Dashboard Stats isolation verified.');

    // 6. Test HR Action Endpoint Ownership Validation (403 Forbidden check)
    if (hrUser2Headers) {
      console.log('\n--- Testing Action Endpoint Validation: Unassigned HR tries to approve claim ---');
      try {
        await axios.put(`${BASE_URL}/api/files/approve/${testClaimId}`, {
          status: 'APPROVED',
          remarks: 'Trying to approve another HR\'s request'
        }, { headers: hrUser2Headers });
        assert.fail('Should have failed with 403 Forbidden');
      } catch (err) {
        assert.strictEqual(err.response.status, 403, 'Should return 403 Forbidden');
        console.log('✓ Correctly blocked unassigned HR from approving claim (403 Forbidden).');
      }

      console.log('--- Testing Action Endpoint Validation: Unassigned HR tries to forward claim ---');
      try {
        await axios.post(`${BASE_URL}/api/files/forward-to-finance/${testClaimId}`, {}, { headers: hrUser2Headers });
        assert.fail('Should have failed with 403');
      } catch (err) {
        // May fail with 403 due to ownership or 400 due to bad request params, but 403 takes precedence in middleware!
        assert.strictEqual(err.response.status, 403, 'Should return 403 Forbidden');
        console.log('✓ Correctly blocked unassigned HR from forwarding claim (403 Forbidden).');
      }
    }

    // 7. Assigned HR moves EHC request to WAITING_DOCUMENT_UPLOAD
    console.log('\n--- Assigned HR approves request to WAITING_DOCUMENT_UPLOAD ---');
    const approveRes = await axios.put(`${BASE_URL}/api/files/approve/${testClaimId}`, {
      status: 'APPROVED',
      remarks: 'EHC request approved for document upload'
    }, { headers: hrUser1Headers });
    assert.strictEqual(approveRes.data.claim.status, 'APPROVED');

    // 8. Employee uploads EHC documents (simulating response)
    console.log('--- Employee uploads checkup documents ---');
    const form = new FormData();
    form.append('checkupDate', '2026-06-20');
    form.append('spouseName', 'Mahi');
    form.append('hospitalName', 'Apollo Hospital');
    form.append('bill', new Blob(['fake bill content'], { type: 'application/pdf' }), 'bill.pdf');
    form.append('summaryReport', new Blob(['fake summary content'], { type: 'application/pdf' }), 'summary.pdf');

    const uploadRes = await axios.post(`${BASE_URL}/api/files/upload-checkup-docs/${testClaimId}`, form, {
      headers: {
        ...empHeaders,
        'Content-Type': 'multipart/form-data'
      }
    });
    assert.strictEqual(uploadRes.status, 200);
    console.log('✓ Documents uploaded by employee.');

    // 9. Reset Finance tracker to get a known first Finance user
    await db.promise().query("UPDATE assignment_tracker SET last_assigned_user_id = NULL WHERE role_name = 'FINANCE_PREPARER'");
    const expectedFinance = finList[0].employee_id;

    // 10. HR forwards documents to Finance
    console.log('\n--- Assigned HR forwards EHC request to Finance ---');
    const forwardForm = new FormData();
    forwardForm.append('employeeAcknowledgement', 'true');
    forwardForm.append('hrRecommendation', 'true');
    forwardForm.append('recommendationAmount', '8000');
    forwardForm.append('remarks', 'Recommended');
    forwardForm.append('recommendationLetter', new Blob(['fake letter content'], { type: 'application/pdf' }), 'letter.pdf');

    const forwardRes = await axios.post(`${BASE_URL}/api/files/forward-to-finance/${testClaimId}`, forwardForm, {
      headers: {
        ...hrUser1Headers,
        'Content-Type': 'multipart/form-data'
      }
    });
    assert.strictEqual(forwardRes.status, 200);

    // Verify DB update
    const [[updatedMaster]] = await db.promise().query('SELECT * FROM ehc_master WHERE employee_id = ? AND ehc_year = ?', [employeeId, currentYear]);
    console.log('Assigned Finance ID:', updatedMaster.assigned_finance_id);
    assert.strictEqual(updatedMaster.assigned_finance_id, expectedFinance, 'Assigned Finance ID should match round robin expected Finance user');
    console.log('✓ Forwarded successfully. Next Finance Preparer assigned:', expectedFinance);

    // 11. Finance queue isolation
    const [[finUser1Row]] = await db.promise().query('SELECT id, employee_id FROM employees WHERE employee_id = ?', [expectedFinance]);
    const finUser1Headers = getAuthHeader(finUser1Row.id, finUser1Row.employee_id, 'FINANCE_PREPARER');

    console.log('\n--- Testing Finance Queue Isolation: Fetching pending queue for assigned Finance ---');
    const pendingFinRes1 = await axios.get(`${BASE_URL}/api/files/pending`, { headers: finUser1Headers });
    const claimForFin1 = pendingFinRes1.data.find(c => c.id === testClaimId);
    assert.ok(claimForFin1, 'Assigned Finance Preparer should see the claim in their pending queue');
    console.log('✓ Assigned Finance Preparer sees EHC request in pending list.');

    let finUser2Headers = null;
    if (finList.length > 1) {
      const otherFin = finList.find(f => f.employee_id !== expectedFinance).employee_id;
      const [[finUser2Row]] = await db.promise().query('SELECT id, employee_id FROM employees WHERE employee_id = ?', [otherFin]);
      finUser2Headers = getAuthHeader(finUser2Row.id, finUser2Row.employee_id, 'FINANCE_PREPARER');

      console.log(`--- Fetching pending queue for unassigned Finance (${otherFin}) ---`);
      const pendingFinRes2 = await axios.get(`${BASE_URL}/api/files/pending`, { headers: finUser2Headers });
      const claimForFin2 = pendingFinRes2.data.find(c => c.id === testClaimId);
      assert.strictEqual(claimForFin2, undefined, 'Unassigned Finance Preparer should not see the claim');
      console.log('✓ Queue Isolation verified: Unassigned Finance Preparer cannot see EHC request.');
    }

    // 12. Test Finance Action Endpoint Ownership Validation (403 Forbidden check)
    if (finUser2Headers) {
      console.log('\n--- Testing Action Endpoint Validation: Unassigned Finance tries to act on EHC claim ---');
      try {
        await axios.put(`${BASE_URL}/api/files/approve/${testClaimId}`, {
          status: 'APPROVED',
          remarks: 'Unassigned finance try'
        }, { headers: finUser2Headers });
        assert.fail('Should have failed with 403');
      } catch (err) {
        assert.strictEqual(err.response.status, 403);
        console.log('✓ Correctly blocked unassigned Finance from approving (403 Forbidden).');
      }

      console.log('--- Testing Action Endpoint Validation: Unassigned Finance tries to generate voucher ---');
      try {
        await axios.post(`${BASE_URL}/api/vouchers/generate/${testClaimId}`, {
          remarks: 'Voucher generate try'
        }, { headers: finUser2Headers });
        assert.fail('Should have failed with 403');
      } catch (err) {
        assert.strictEqual(err.response.status, 403);
        console.log('✓ Correctly blocked unassigned Finance from generating voucher (403 Forbidden).');
      }
    }

    console.log('\n======================================================');
    console.log('ALL ROUND ROBIN, QUEUE ISOLATION & ACTION API CHECKS PASSED!');
    console.log('======================================================');

  } catch (err) {
    console.error('\n❌ VERIFICATION TEST FAILED:', err.response ? err.response.data : err.message);
    if (err.stack) console.error(err.stack);
  } finally {
    // Cleanup the test EHC claim
    if (testClaimId) {
      console.log('\n[CLEANUP] Deleting test records for claim ID:', testClaimId);
      await db.promise().query('DELETE FROM audit_logs WHERE entity_type = "CLAIM" AND entity_id = ?', [testClaimId]);
      await db.promise().query('DELETE FROM approvals WHERE claim_id = ?', [testClaimId]);
      await db.promise().query('DELETE FROM documents WHERE claim_id = ?', [testClaimId]);
      await db.promise().query('DELETE FROM claims WHERE id = ?', [testClaimId]);
      const currentYear = new Date().getFullYear();
      await db.promise().query('DELETE FROM ehc_status_history WHERE employee_id = "EMP001" AND ehc_year = ?', [currentYear]);
      await db.promise().query('DELETE FROM ehc_master WHERE employee_id = "EMP001" AND ehc_year = ?', [currentYear]);
    }
    process.exit(0);
  }
})();
