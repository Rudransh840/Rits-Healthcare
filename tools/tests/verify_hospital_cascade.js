const db = require('../../backend/config/db');
const jwt = require('jsonwebtoken');
const axios = require('axios');

const SECRET = process.env.JWT_SECRET || 'rites_enterprise_secret_key_2026';
const API_URL = 'http://localhost:8085';

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, username: user.employee_id, role: user.role, employee_id: user.employee_id },
    SECRET,
    { expiresIn: '1h' }
  );
};

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function runTests() {
  console.log("--- STARTING CASCADING HOSPITAL SELECTION INTEGRATION VERIFICATION ---");

  let testCityId = null;
  let testHospitalId = null;
  let testExpiredHospitalId = null;
  let testClaimId = null;
  let empToken = "";
  let employeeId = null;

  try {
    // 1. Resolve Employee
    const [[empRow]] = await db.promise().query("SELECT * FROM employees WHERE employee_id = 'EMP001'");
    if (!empRow) {
      throw new Error("Unable to resolve EMP001 employee from DB.");
    }
    employeeId = empRow.id;
    empToken = generateToken(empRow);

    // Clean up any old mock data
    await db.promise().query("DELETE FROM notifications WHERE claim_id IS NOT NULL");
    
    // Resolve claim IDs to clean up
    const [mockClaims] = await db.promise().query("SELECT id FROM claims WHERE created_by = ? OR employee_id = 'EMP001'", [employeeId]);
    const mockClaimIds = mockClaims.map(c => c.id);
    if (mockClaimIds.length > 0) {
      const placeholders = mockClaimIds.map(() => '?').join(',');
      await db.promise().query(`DELETE FROM approvals WHERE claim_id IN (${placeholders})`, mockClaimIds);
      await db.promise().query(`DELETE FROM audit_logs WHERE entity_type = 'CLAIM' AND entity_id IN (${placeholders})`, mockClaimIds);
      await db.promise().query(`DELETE FROM vouchers WHERE claim_id IN (${placeholders})`, mockClaimIds);
      await db.promise().query(`DELETE FROM payments WHERE claim_id IN (${placeholders})`, mockClaimIds);
      await db.promise().query(`DELETE FROM documents WHERE claim_id IN (${placeholders})`, mockClaimIds);
      await db.promise().query(`DELETE FROM claims WHERE id IN (${placeholders})`, mockClaimIds);
    }
    await db.promise().query("DELETE FROM ehc_status_history WHERE employee_id = 'EMP001'");
    await db.promise().query("DELETE FROM ehc_master WHERE employee_id = 'EMP001'");
    await db.promise().query("DELETE FROM hospitals WHERE hospital_code IN ('TEST_HOSP_1', 'TEST_HOSP_EXP')");
    await db.promise().query("DELETE FROM cities WHERE city_name = 'Testville'");

    // 2. Insert mock city
    const [cityRes] = await db.promise().query(
      `INSERT INTO cities (city_name, state_name) VALUES ('Testville', 'Test State')`
    );
    testCityId = cityRes.insertId;

    // 3. Insert mock active hospital
    const [hospRes] = await db.promise().query(
      `INSERT INTO hospitals (hospital_code, hospital_name, city_id, address, contact_person, email, phone, valid_till) 
       VALUES (?, ?, ?, ?, ?, ?, ?, DATE_ADD(CURDATE(), INTERVAL 30 DAY))`,
      ['TEST_HOSP_1', 'Active Test Hospital', testCityId, '123 Test Rd', 'Jane Doe', 'jane@test.com', '1234567890']
    );
    testHospitalId = hospRes.insertId;

    // 4. Insert mock expired hospital
    const [expHospRes] = await db.promise().query(
      `INSERT INTO hospitals (hospital_code, hospital_name, city_id, address, contact_person, email, phone, valid_till) 
       VALUES (?, ?, ?, ?, ?, ?, ?, DATE_SUB(CURDATE(), INTERVAL 1 DAY))`,
      ['TEST_HOSP_EXP', 'Expired Test Hospital', testCityId, '456 Exp Rd', 'John Doe', 'john@test.com', '9876543210']
    );
    testExpiredHospitalId = expHospRes.insertId;

    console.log(`[SETUP] Mock data initialized. City ID: ${testCityId}, Active Hospital ID: ${testHospitalId}, Expired Hospital ID: ${testExpiredHospitalId}`);

    // --- TEST 1: GET /api/hospitals/states ---
    console.log("\n--- TEST 1: Fetch States ---");
    const statesRes = await axios.get(`${API_URL}/api/hospitals/states`, {
      headers: { Authorization: `Bearer ${empToken}` }
    });
    console.log("[TEST 1] States list response:", statesRes.data);
    if (Array.isArray(statesRes.data) && statesRes.data.includes('Test State')) {
      console.log("[PASS] States fetched successfully, including Test State!");
    } else {
      throw new Error("States fetching verification failed.");
    }

    // --- TEST 2: GET /api/hospitals/cities ---
    console.log("\n--- TEST 2: Fetch Cities filtered by State ---");
    const citiesRes = await axios.get(`${API_URL}/api/hospitals/cities?state=Test State`, {
      headers: { Authorization: `Bearer ${empToken}` }
    });
    console.log("[TEST 2] Cities list response:", citiesRes.data);
    if (Array.isArray(citiesRes.data) && citiesRes.data.includes('Testville')) {
      console.log("[PASS] Cities filtered and returned successfully for State!");
    } else {
      throw new Error("Cities filtering validation failed.");
    }

    // --- TEST 3: GET /api/hospitals/list & expired check ---
    console.log("\n--- TEST 3: Fetch active hospitals list & hide internal keys ---");
    const listRes = await axios.get(`${API_URL}/api/hospitals/list?state=Test State&city=Testville`, {
      headers: { Authorization: `Bearer ${empToken}` }
    });
    console.log("[TEST 3] Hospitals list response:", listRes.data);
    
    const hospIds = listRes.data.map(h => h.hospitalId);
    if (hospIds.includes(testHospitalId) && !hospIds.includes(testExpiredHospitalId)) {
      console.log("[PASS] Expired hospital successfully filtered out of the list!");
    } else {
      throw new Error("Expired hospital list filtering failed.");
    }

    // Check camelCase and hidden keys
    const firstItem = listRes.data[0];
    if (firstItem.hospitalId && firstItem.hospitalName && !('city_id' in firstItem)) {
      console.log("[PASS] Mapped response columns match cleaner model and do not expose city_id!");
    } else {
      throw new Error("Clean schema mappings validation failed.");
    }

    // --- TEST 4: Backend validation on EHC submit ---
    console.log("\n--- TEST 4: Submission Validation Checks ---");
    
    // Test A: Missing fields
    try {
      await axios.post(`${API_URL}/api/ehc/request`, {
        hospital_id: testHospitalId
      }, {
        headers: { Authorization: `Bearer ${empToken}` }
      });
      throw new Error("Allowed submission with missing state and city fields.");
    } catch (err) {
      if (err.response && err.response.status === 400) {
        console.log("[PASS] Correctly rejected submission with missing state/city validation!");
      } else {
        throw new Error(`Expected 400, got ${err.response ? err.response.status : err.message}`);
      }
    }

    // Test B: State mismatch
    try {
      await axios.post(`${API_URL}/api/ehc/request`, {
        hospital_id: testHospitalId,
        state: 'Wrong State',
        city: 'Testville'
      }, {
        headers: { Authorization: `Bearer ${empToken}` }
      });
      throw new Error("Allowed submission with wrong state value.");
    } catch (err) {
      if (err.response && err.response.status === 400 && err.response.data.message.includes('state mismatch')) {
        console.log("[PASS] Correctly rejected state mismatch verification!");
      } else {
        throw new Error(`Expected 400, got ${err.response ? err.response.status : err.message}`);
      }
    }

    // Test C: Expired empanelment submission
    try {
      await axios.post(`${API_URL}/api/ehc/request`, {
        hospital_id: testExpiredHospitalId,
        state: 'Test State',
        city: 'Testville'
      }, {
        headers: { Authorization: `Bearer ${empToken}` }
      });
      throw new Error("Allowed submission for an expired hospital.");
    } catch (err) {
      if (err.response && err.response.status === 400 && err.response.data.message.includes('expired')) {
        console.log("[PASS] Correctly rejected expired hospital registration!");
      } else {
        throw new Error(`Expected 400, got ${err.response ? err.response.status : err.message}`);
      }
    }

    // Test D: Successful submission with historical snapshot persist
    console.log("\n--- TEST 5: Successful submission & Claims Snapshot ---");
    const subRes = await axios.post(`${API_URL}/api/ehc/request`, {
      hospital_id: testHospitalId,
      state: 'Test State',
      city: 'Testville',
      request_scope: 'SELF'
    }, {
      headers: { Authorization: `Bearer ${empToken}` }
    });
    console.log("[TEST 5] Submit response:", subRes.data);

    // Verify claim record has snapshot details
    const [claims] = await db.promise().query(
      "SELECT hospital_id, hospital_name, city, state FROM claims WHERE employee_id = 'EMP001' ORDER BY id DESC LIMIT 1"
    );
    if (claims.length === 1) {
      const claim = claims[0];
      console.log("[TEST 5] Claims Snapshot Row:", claim);
      if (claim.hospital_id === testHospitalId &&
          claim.hospital_name === 'Active Test Hospital' &&
          claim.city === 'Testville' &&
          claim.state === 'Test State') {
        console.log("[PASS] Claims record stored active reference and snapshot details perfectly!");
      } else {
        throw new Error("Historical snapshot mismatch in claims table.");
      }
    } else {
      throw new Error("No claim record created.");
    }

    console.log("\n--- ALL CASCADING SELECTION TESTS PASSED SUCCESSFULLY! ---");

  } catch (err) {
    console.error("\n[FAIL] Cascading selection verification failed:", err.message);
    if (err.response && err.response.data) {
      console.error("API response details:", err.response.data);
    }
    process.exit(1);
  } finally {
    // Clean up mock verification records
    try {
      await db.promise().query("DELETE FROM notifications WHERE claim_id IS NOT NULL");
      
      const [mockClaims] = await db.promise().query("SELECT id FROM claims WHERE created_by = ? OR employee_id = 'EMP001'", [employeeId]);
      const mockClaimIds = mockClaims.map(c => c.id);
      if (mockClaimIds.length > 0) {
        const placeholders = mockClaimIds.map(() => '?').join(',');
        await db.promise().query(`DELETE FROM approvals WHERE claim_id IN (${placeholders})`, mockClaimIds);
        await db.promise().query(`DELETE FROM audit_logs WHERE entity_type = 'CLAIM' AND entity_id IN (${placeholders})`, mockClaimIds);
        await db.promise().query(`DELETE FROM vouchers WHERE claim_id IN (${placeholders})`, mockClaimIds);
        await db.promise().query(`DELETE FROM payments WHERE claim_id IN (${placeholders})`, mockClaimIds);
        await db.promise().query(`DELETE FROM documents WHERE claim_id IN (${placeholders})`, mockClaimIds);
        await db.promise().query(`DELETE FROM claims WHERE id IN (${placeholders})`, mockClaimIds);
      }
      await db.promise().query("DELETE FROM ehc_status_history WHERE employee_id = 'EMP001'");
      await db.promise().query("DELETE FROM ehc_master WHERE employee_id = 'EMP001'");
      await db.promise().query("DELETE FROM hospitals WHERE hospital_code IN ('TEST_HOSP_1', 'TEST_HOSP_EXP')");
      await db.promise().query("DELETE FROM cities WHERE city_name = 'Testville'");
      console.log("[CLEANUP] Deleted cascading mock database records.");
    } catch (cleanErr) {
      console.error("[CLEANUP] Error during cascading clean up:", cleanErr.message);
    }
    db.end();
  }
}

runTests();
