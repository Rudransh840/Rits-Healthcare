const db = require('../../backend/config/db');
const jwt = require('jsonwebtoken');
const assert = require('assert');

const JWT_SECRET = 'rites_enterprise_secret_key_2026';

function getAuthHeader(userId, username, role) {
  const token = jwt.sign({ id: userId, username, role }, JWT_SECRET, { expiresIn: '1h' });
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
}

async function runTests() {
  console.log('--- STARTING SECURE FINANCE EXPORT VERIFICATION ---');

  try {
    // 1. Resolve or Seed users
    const [existingUsers] = await db.promise().query(
      "SELECT id, employee_id, role FROM employees WHERE employee_id IN ('FIN001', 'FIN002', 'FIN003') OR role = 'ADMIN'"
    );

    let fin1 = existingUsers.find(u => u.employee_id === 'FIN001');
    let fin2 = existingUsers.find(u => u.employee_id === 'FIN002');
    let fin3 = existingUsers.find(u => u.employee_id === 'FIN003');
    let admin = existingUsers.find(u => u.role === 'ADMIN');

    // Helper function to insert a Finance Preparer if missing
    async function ensureFinanceUser(employeeId, name) {
      const [rows] = await db.promise().query("SELECT id, employee_id, role FROM employees WHERE employee_id = ?", [employeeId]);
      if (rows.length > 0) return rows[0];

      const [res] = await db.promise().query(
        "INSERT INTO employees (employee_id, name, role, dob, password, email, department, is_active) VALUES (?, ?, 'FINANCE_PREPARER', '1990-01-01', 'password', ?, 'Finance', 1)",
        [employeeId, name, `${employeeId.toLowerCase()}@rites.com`]
      );
      console.log(`[SETUP] Seeded user ${employeeId} with DB ID ${res.insertId}`);
      return { id: res.insertId, employee_id: employeeId, role: 'FINANCE_PREPARER' };
    }

    // Helper function to insert an Admin if missing
    async function ensureAdminUser() {
      const [rows] = await db.promise().query("SELECT id, employee_id, role FROM employees WHERE role = 'ADMIN' LIMIT 1");
      if (rows.length > 0) return rows[0];

      const [res] = await db.promise().query(
        "INSERT INTO employees (employee_id, name, role, dob, password, email, department, is_active) VALUES ('ADMIN001', 'Admin User', 'ADMIN', '1880-01-01', 'password', 'admin@rites.com', 'Admin', 1)"
      );
      console.log(`[SETUP] Seeded admin user with DB ID ${res.insertId}`);
      return { id: res.insertId, employee_id: 'ADMIN001', role: 'ADMIN' };
    }

    // Helper function to ensure mock employees exist
    async function ensureTestEmployee(employeeId, name) {
      const [rows] = await db.promise().query("SELECT id FROM employees WHERE employee_id = ?", [employeeId]);
      if (rows.length > 0) return rows[0].id;

      const [res] = await db.promise().query(
        "INSERT INTO employees (employee_id, name, role, dob, password, email, department, is_active) VALUES (?, ?, 'EMPLOYEE', '1990-01-01', 'password', ?, 'Engineering', 1)",
        [employeeId, name, `${employeeId.toLowerCase()}@rites.com`]
      );
      return res.insertId;
    }

    fin1 = await ensureFinanceUser('FIN001', 'Finance Preparer One');
    fin2 = await ensureFinanceUser('FIN002', 'Finance Preparer Two');
    fin3 = await ensureFinanceUser('FIN003', 'Finance Preparer Three');
    admin = await ensureAdminUser();

    // Ensure mock employee records exist in db so INNER JOIN is satisfied
    await ensureTestEmployee('EMP_TEST1', 'Test Employee One');
    await ensureTestEmployee('EMP_TEST2', 'Test Employee Two');
    await ensureTestEmployee('EMP_TEST3', 'Test Employee Three');
    await ensureTestEmployee('EMP_TEST4', 'Test Employee Four');
    await ensureTestEmployee('EMP_TEST5', 'Test Employee Five');

    console.log(`[SETUP] Users Resolved - FIN001 ID: ${fin1.id}, FIN002 ID: ${fin2.id}, FIN003 ID: ${fin3.id}, ADMIN ID: ${admin.id}`);

    // Create auth headers
    const fin1Headers = getAuthHeader(fin1.id, fin1.employee_id, 'FINANCE_PREPARER');
    const fin2Headers = getAuthHeader(fin2.id, fin2.employee_id, 'FINANCE_PREPARER');
    const fin3Headers = getAuthHeader(fin3.id, fin3.employee_id, 'FINANCE_PREPARER');
    const adminHeaders = getAuthHeader(admin.id, admin.employee_id, 'ADMIN');

    // 2. Clean up any existing test claims
    console.log('[SETUP] Cleaning up old test claims...');
    await db.promise().query("DELETE FROM claims WHERE amount = 9999.00 OR finance_remarks LIKE 'TEST_EXCLUDE_%' OR finance_remarks LIKE 'TEST_OWN_%'");

    // 3. Create test claims
    console.log('[SETUP] Inserting test claims...');
    
    // Claim A: Claimant 'EMP_TEST1', assigned to FIN001, status 'FINANCE_APPROVED', type 'Health Checkup'
    const [resA] = await db.promise().query(
      "INSERT INTO claims (employee_id, claim_type, amount, admissible_amount, status, assigned_finance_preparer_id, finance_remarks) VALUES ('EMP_TEST1', 'Health Checkup', 9999.00, 8000.00, 'FINANCE_APPROVED', ?, 'TEST_OWN_A')",
      [fin1.id]
    );

    // Claim B: Claimant 'FIN001' (Self-Approval), assigned to FIN001, status 'FINANCE_APPROVED', type 'Health Checkup'
    const [resB] = await db.promise().query(
      "INSERT INTO claims (employee_id, claim_type, amount, admissible_amount, status, assigned_finance_preparer_id, finance_remarks) VALUES ('FIN001', 'Health Checkup', 9999.00, 8000.00, 'FINANCE_APPROVED', ?, 'TEST_OWN_B_SELF')",
      [fin1.id]
    );

    // Claim C: Claimant 'EMP_TEST2', assigned to FIN002, status 'FINANCE_APPROVED', type 'Health Checkup'
    const [resC] = await db.promise().query(
      "INSERT INTO claims (employee_id, claim_type, amount, admissible_amount, status, assigned_finance_preparer_id, finance_remarks) VALUES ('EMP_TEST2', 'Health Checkup', 9999.00, 8000.00, 'FINANCE_APPROVED', ?, 'TEST_OWN_C')",
      [fin2.id]
    );

    // Claim D: Claimant 'EMP_TEST3', assigned to FIN003, status 'PAID', type 'Health Checkup'
    const [resD] = await db.promise().query(
      "INSERT INTO claims (employee_id, claim_type, amount, admissible_amount, status, assigned_finance_preparer_id, finance_remarks) VALUES ('EMP_TEST3', 'Health Checkup', 9999.00, 8000.00, 'PAID', ?, 'TEST_OWN_D')",
      [fin3.id]
    );

    // Claim E: Claimant 'EMP_TEST4', assigned to FIN001, status 'HR_APPROVED' (Non-eligible status), type 'Health Checkup'
    const [resE] = await db.promise().query(
      "INSERT INTO claims (employee_id, claim_type, amount, admissible_amount, status, assigned_finance_preparer_id, finance_remarks) VALUES ('EMP_TEST4', 'Health Checkup', 9999.00, 0.00, 'HR_APPROVED', ?, 'TEST_EXCLUDE_E_STATUS')",
      [fin1.id]
    );

    // Claim F: Claimant 'EMP_TEST5', assigned to FIN001, status 'FINANCE_APPROVED', type 'Travel' (Non-eligible type)
    const [resF] = await db.promise().query(
      "INSERT INTO claims (employee_id, claim_type, amount, admissible_amount, status, assigned_finance_preparer_id, finance_remarks) VALUES ('EMP_TEST5', 'Travel', 9999.00, 8000.00, 'FINANCE_APPROVED', ?, 'TEST_EXCLUDE_F_TYPE')",
      [fin1.id]
    );

    console.log('[SETUP] Test claims successfully inserted!');

    // 4. Test API call as FIN001
    console.log('\n--- TEST 1: Export as FIN001 (verify only eligible, non-self claims appear) ---');
    let res = await fetch(`http://localhost:8090/api/finance/reports/my-approved-claims`, {
      headers: fin1Headers
    });
    
    assert.strictEqual(res.status, 200, 'Expected status 200 OK');
    let contentType = res.headers.get('content-type');
    assert.ok(contentType.includes('spreadsheetml') || contentType.includes('octet-stream'), 'Expected Excel file attachment');

    // We can also call the service directly to inspect the data array and verify constraints
    const reportService = require('../../backend/services/reportService');
    
    const report1 = await reportService.getFinanceApprovedClaims({}, fin1);
    console.log('FIN001 Report sheets:', report1.sheets[0].name);
    console.log('FIN001 Claims count:', report1.sheets[0].rows.length);
    console.log('FIN001 Claims data:', report1.sheets[0].rows);

    // Assert that Claim A appears for FIN001, and our mock self-claim B and other incorrect claims are ignored.
    const claimsFin1 = report1.sheets[0].rows.filter(r => r[5] === 9999.00); // Filter to only our test claims
    assert.strictEqual(claimsFin1.length, 1, 'FIN001 should export exactly 1 test claim');
    assert.strictEqual(claimsFin1[0][7], 'TEST_OWN_A', 'Exported claim should be Claim A (TEST_OWN_A)');

    // Verify headers format matches the required columns:
    const expectedHeaders = [
      'Claim ID',
      'Employee ID',
      'Employee Name',
      'Hospital',
      'Checkup Type',
      'Claimed Amount',
      'Approved Amount',
      'Finance Remarks',
      'Payment Destination',
      'Claim Status',
      'Finance Approval Date'
    ];
    assert.deepStrictEqual(report1.sheets[0].headers, expectedHeaders, 'Excel headers must match requirements exactly');
    console.log('[PASS] FIN001 export validations and header schema formatting!');

    // 5. Verify Self-Approval Exclusion explicitly
    console.log('\n--- TEST 2: Self-Approval Exclusion Check ---');
    const selfClaimFound = report1.sheets[0].rows.some(row => row[7] === 'TEST_OWN_B_SELF' || row[1] === 'FIN001');
    assert.strictEqual(selfClaimFound, false, 'Self-approval claim FIN001 must NOT be in the export');
    console.log('[PASS] Self-approval claims are excluded successfully!');

    // 6. Ownership Regression Test
    console.log('\n--- TEST 3: Ownership Regression Test (FIN001, FIN002, FIN003 division) ---');
    const report2 = await reportService.getFinanceApprovedClaims({}, fin2);
    const report3 = await reportService.getFinanceApprovedClaims({}, fin3);
    
    const claimsFin2 = report2.sheets[0].rows.filter(r => r[5] === 9999.00);
    const claimsFin3 = report3.sheets[0].rows.filter(r => r[5] === 9999.00);

    console.log('FIN002 Test Claims count:', claimsFin2.length);
    console.log('FIN003 Test Claims count:', claimsFin3.length);

    assert.strictEqual(claimsFin2.length, 1, 'FIN002 should export exactly 1 claim');
    assert.strictEqual(claimsFin2[0][7], 'TEST_OWN_C', 'FIN002 claim should be Claim C (TEST_OWN_C)');

    assert.strictEqual(claimsFin3.length, 1, 'FIN003 should export exactly 1 claim');
    assert.strictEqual(claimsFin3[0][7], 'TEST_OWN_D', 'FIN003 claim should be Claim D (TEST_OWN_D)');

    // Verify disjointness (no duplicate claims exported)
    const fin1Ids = new Set(claimsFin1.map(r => r[0]));
    const fin2Ids = new Set(claimsFin2.map(r => r[0]));
    const fin3Ids = new Set(claimsFin3.map(r => r[0]));

    for (let id of fin2Ids) {
      assert.ok(!fin1Ids.has(id), `Claim ID ${id} is present in both FIN001 and FIN002 exports!`);
    }
    for (let id of fin3Ids) {
      assert.ok(!fin1Ids.has(id), `Claim ID ${id} is present in both FIN001 and FIN003 exports!`);
      assert.ok(!fin2Ids.has(id), `Claim ID ${id} is present in both FIN002 and FIN003 exports!`);
    }

    // Verify sum of counts of eligible claims equals total approved claims matching this test
    const totalExported = claimsFin1.length + claimsFin2.length + claimsFin3.length;
    assert.strictEqual(totalExported, 3, 'Total eligible exported test claims across all three finance users should be exactly 3');

    console.log('[PASS] Ownership regression validation (exclusive assignments, no duplicates/omissions)!');

    // 7. Security parameter tampering test
    console.log('\n--- TEST 4: Security Parameter Tampering Test ---');
    // Try to pass assigned_finance_preparer_id of FIN002, or financeId, or employeeId in query parameters
    let resTamper = await fetch(`http://localhost:8090/api/finance/reports/my-approved-claims?assigned_finance_preparer_id=${fin2.id}&financeId=${fin2.id}&employeeId=EMP_TEST2`, {
      headers: fin1Headers
    });
    
    assert.strictEqual(resTamper.status, 200, 'Expected status 200 OK');
    const parsedTamperReport = await reportService.getFinanceApprovedClaims(
      { assigned_finance_preparer_id: fin2.id, financeId: fin2.id, employeeId: 'EMP_TEST2' },
      fin1
    );
    const tamperFilteredRows = parsedTamperReport.sheets[0].rows.filter(r => r[5] === 9999.00);
    assert.strictEqual(tamperFilteredRows.length, 1, 'Tampered parameters should be ignored, returning only FIN001 claims');
    assert.strictEqual(tamperFilteredRows[0][7], 'TEST_OWN_A', 'Exported claim must remain FIN001 claim');
    console.log('[PASS] Tampering parameters ignored successfully!');

    // 8. Admin EHC exports unaffected
    console.log('\n--- TEST 5: Admin reports remain unaffected ---');
    let resAdmin = await fetch(`http://localhost:8090/api/admin/reports/ehc-export`, {
      headers: adminHeaders
    });
    assert.strictEqual(resAdmin.status, 200, 'Expected admin export status 200 OK');
    console.log('[PASS] Admin EHC export functions normally!');

    // 9. Empty Result test (200 OK with JSON empty status)
    console.log('\n--- TEST 6: Empty state return JSON ---');
    let resEmpty = await fetch(`http://localhost:8090/api/finance/reports/my-approved-claims?fromDate=2035-01-01&toDate=2035-01-02`, {
      headers: fin1Headers
    });
    assert.strictEqual(resEmpty.status, 200, 'Expected status 200 OK');
    let emptyJson = await resEmpty.json();
    console.log('Empty response JSON:', emptyJson);
    assert.strictEqual(emptyJson.empty, true, 'Response empty property should be true');
    assert.strictEqual(emptyJson.message, 'No approved claims were found for the selected date range.', 'Message should match expected empty message');
    console.log('[PASS] Empty state returns 200 JSON payload!');

    // Cleanup
    console.log('\n[CLEANUP] Cleaning up mock claims and employees...');
    await db.promise().query("DELETE FROM claims WHERE amount = 9999.00");
    await db.promise().query("DELETE FROM employees WHERE employee_id LIKE 'EMP_TEST%'");
    console.log('[CLEANUP] Cleanup successful!');

    console.log('\n--- ALL VERIFICATION TESTS PASSED SUCCESSFULLY! ---');
  } catch (err) {
    console.error('TESTING FAILURE:', err);
    process.exit(1);
  } finally {
    db.end();
  }
}

runTests();
