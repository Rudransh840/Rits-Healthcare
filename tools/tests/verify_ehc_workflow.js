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
  console.log('--- STARTING EHC MODULE PHASE 1 VERIFICATION ---');
  let testEmployee = null;
  let originalDob = null;
  const currentYear = new Date().getFullYear();

  try {
    // 1. Dynamic Setup: Select the first active employee from the database dynamically
    const [employees] = await db.promise().query(
      "SELECT id, employee_id, name, role, dob FROM employees WHERE role = 'EMPLOYEE' LIMIT 1"
    );

    if (!employees || employees.length === 0) {
      throw new Error("No active employee found with role 'EMPLOYEE' to run tests.");
    }

    testEmployee = employees[0];
    const employeeId = testEmployee.employee_id;
    originalDob = testEmployee.dob;
    console.log(`[SETUP] Selected first active employee dynamically: ID ${testEmployee.id}, Employee ID ${employeeId}, Name ${testEmployee.name}, Original DOB: ${originalDob}`);

    // Generate auth headers for this employee
    const authHeaders = getAuthHeader(testEmployee.id, employeeId, 'EMPLOYEE');

    // Make sure database is clean for this test employee and current year before test run
    await db.promise().query('DELETE FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ?', [employeeId, currentYear]);
    await db.promise().query('DELETE FROM ehc_master WHERE employee_id = ? AND ehc_year = ?', [employeeId, currentYear]);
    // Select the first hospital from the database dynamically
    const [hospitals] = await db.promise().query(
      "SELECT id, hospital_name FROM hospitals LIMIT 1"
    );
    const testHospital = (hospitals && hospitals.length > 0) ? hospitals[0] : { id: 1, hospital_name: 'Test Hospital' };
    console.log(`[SETUP] Selected first hospital dynamically: ID ${testHospital.id}, Name ${testHospital.hospital_name}`);

    console.log(`[SETUP] Cleaned up any legacy EHC records for ${employeeId} in year ${currentYear}`);

    // 2. Test API 1: Raise EHC Request
    console.log('\n--- TEST 1: Raise EHC Request (POST /api/ehc/request) ---');
    let res = await fetch('http://localhost:8090/api/ehc/request', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        request_scope: 'SELF_AND_SPOUSE',
        designation: 'Senior Manager',
        employment_placement: 'Corporate Office',
        category: 'Class I',
        hospitalId: testHospital.id
      })
    });

    console.log('Status Code:', res.status);
    let data = await res.json();
    console.log('Response:', data);
    
    assert.strictEqual(res.status, 200, 'Expected status code 200');
    assert.strictEqual(data.success, true, 'Expected success property to be true');

    // Verify DB insertion in ehc_master
    const [ehcRequests] = await db.promise().query(
      'SELECT * FROM ehc_master WHERE employee_id = ? AND ehc_year = ?',
      [employeeId, currentYear]
    );
    assert.strictEqual(ehcRequests.length, 1, 'EHC request record should be inserted in database');
    const reqRecord = ehcRequests[0];
    console.log('Inserted EHC Record Status:', reqRecord.request_status);
    console.log('Inserted EHC Record Eligibility:', reqRecord.eligibility_status);
    console.log('Inserted EHC Record Scope:', reqRecord.request_scope);
    console.log('Inserted EHC Record Age:', reqRecord.age);
    console.log('Inserted EHC Record Hospital ID:', reqRecord.hospital_id);

    assert.strictEqual(reqRecord.request_status, 'REQUEST_RAISED', 'Status must be REQUEST_RAISED');
    assert.strictEqual(reqRecord.eligibility_status, 'ELIGIBLE', 'Eligibility must be ELIGIBLE');
    assert.strictEqual(reqRecord.request_scope, 'SELF_AND_SPOUSE', 'Request scope must match input');
    assert.strictEqual(reqRecord.hospital_id, testHospital.id, 'Hospital ID must match input');
    
    // Assert calculated age dynamically based on existing DOB
    function calculateExpectedAge(dob) {
      if (!dob) return null;
      const birthDate = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age;
    }
    const expectedAge = calculateExpectedAge(originalDob);
    if (expectedAge !== null) {
      assert.strictEqual(reqRecord.age, expectedAge, `Age must be dynamically calculated as ${expectedAge}`);
      console.log(`Assertion passed: Inserted EHC Record Age matches expected: ${reqRecord.age}`);
    } else {
      console.log('Skipped age calculation assertion as employee DOB is null');
    }

    // Verify DB insertion in ehc_status_history
    const [historyRecords] = await db.promise().query(
      'SELECT * FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ?',
      [employeeId, currentYear]
    );
    assert.strictEqual(historyRecords.length, 1, 'Timeline entry record should be inserted in database');
    const histRecord = historyRecords[0];
    console.log('Inserted Timeline Status:', histRecord.status);
    console.log('Inserted Timeline Action By:', histRecord.action_by);
    console.log('Inserted Timeline Action Role:', histRecord.action_role);

    assert.strictEqual(histRecord.status, 'REQUEST_RAISED', 'History status must be REQUEST_RAISED');
    assert.strictEqual(histRecord.action_by, employeeId, 'Action by must be employee_id');
    assert.strictEqual(histRecord.action_role, 'EMPLOYEE', 'Action role must be EMPLOYEE');

    // 3. Test duplicate protection: block identical requests for same year
    console.log('\n--- TEST 2: Duplicate Request Prevention ---');
    res = await fetch('http://localhost:8090/api/ehc/request', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ request_scope: 'SELF' })
    });

    console.log('Status Code (Duplicate request):', res.status);
    let dupData = await res.json();
    console.log('Response (Duplicate request):', dupData);

    assert.strictEqual(res.status, 400, 'Duplicate request should return HTTP 400');
    assert.strictEqual(dupData.success, false, 'Duplicate request should return success = false');
    assert.strictEqual(dupData.message, 'EHC request already exists for current year', 'Should return correct duplicate message');

    const [ehcRequestsAfterDup] = await db.promise().query(
      'SELECT * FROM ehc_master WHERE employee_id = ? AND ehc_year = ?',
      [employeeId, currentYear]
    );
    assert.strictEqual(ehcRequestsAfterDup.length, 1, 'Database must still contain exactly one record');

    // 4. Test API 2: Current EHC Request (GET /api/ehc/current)
    console.log('\n--- TEST 3: Get Current EHC Request (GET /api/ehc/current) ---');
    res = await fetch('http://localhost:8090/api/ehc/current', {
      method: 'GET',
      headers: authHeaders
    });

    console.log('Status Code:', res.status);
    let currentData = await res.json();
    console.log('Current EHC Request Keys:', Object.keys(currentData));
    
    assert.strictEqual(res.status, 200, 'Expected status 200');
    assert.strictEqual(currentData.success, true, 'Expected success = true');
    assert.ok(currentData.employee, 'Employee details should be returned');
    assert.ok(currentData.ehcRequest, 'Current EHC request details should be returned');
    assert.strictEqual(currentData.currentStatus, 'REQUEST_RAISED', 'Current status should be REQUEST_RAISED');
    assert.strictEqual(currentData.requestScope, 'SELF_AND_SPOUSE', 'Request scope should be SELF_AND_SPOUSE');

    // 5. Test API 3: Get Dependants (GET /api/ehc/dependants)
    console.log('\n--- TEST 4: Get Dependants (GET /api/ehc/dependants) ---');
    res = await fetch('http://localhost:8090/api/ehc/dependants', {
      method: 'GET',
      headers: authHeaders
    });

    console.log('Status Code:', res.status);
    let depData = await res.json();
    console.log('Number of dependants found:', depData.dependants ? depData.dependants.length : 0);

    assert.strictEqual(res.status, 200, 'Expected status 200');
    assert.strictEqual(depData.success, true, 'Expected success = true');
    assert.ok(Array.isArray(depData.dependants), 'Dependants should be an array');

    // 6. Test API 4: EHC Timeline (GET /api/ehc/timeline/:employeeId/:year)
    console.log(`\n--- TEST 5: Get EHC Timeline (GET /api/ehc/timeline/${employeeId}/${currentYear}) ---`);
    res = await fetch(`http://localhost:8090/api/ehc/timeline/${employeeId}/${currentYear}`, {
      method: 'GET',
      headers: authHeaders
    });

    console.log('Status Code:', res.status);
    let timelineData = await res.json();
    console.log('Timeline timeline entries found:', timelineData.timeline ? timelineData.timeline.length : 0);

    assert.strictEqual(res.status, 200, 'Expected status 200');
    assert.strictEqual(timelineData.success, true, 'Expected success = true');
    assert.ok(Array.isArray(timelineData.timeline), 'Timeline should be an array');
    assert.strictEqual(timelineData.timeline[0].status, 'REQUEST_RAISED', 'First entry must be REQUEST_RAISED');

    console.log('\n--- ALL EHC PHASE 1 VERIFICATION TESTS PASSED SUCCESSFULLY! ---');

  } catch (err) {
    console.error('\n!!! TEST RUN FAILED !!!');
    console.error(err);
    process.exit(1);
  } finally {
    // 7. Cleanup
    if (testEmployee) {
      console.log('\n[CLEANUP] Cleaning up test records...');
      const employeeId = testEmployee.employee_id;
      await db.promise().query('DELETE FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ?', [employeeId, currentYear]);
      await db.promise().query('DELETE FROM ehc_master WHERE employee_id = ? AND ehc_year = ?', [employeeId, currentYear]);
      
      console.log('[CLEANUP] Test records cleaned up.');
    }
    process.exit(0);
  }
}

runTests();
