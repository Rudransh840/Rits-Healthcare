const db = require('../../../backend/config/db');
const assert = require('assert');
const { assignNextHR, assignNextFinance } = require('../../../backend/services/assignmentService');

async function runTests() {
  console.log("--- STARTING WORKLOAD ASSIGNMENT & IDEMPOTENCY INTEGRATION TESTS ---");
  const connection = await db.promise().getConnection();

  try {
    // ----------------------------------------------------
    // SETUP: Get some test employees
    // ----------------------------------------------------
    const [employees] = await connection.query("SELECT * FROM employees");
    const empUser = employees.find(e => e.role === 'EMPLOYEE' && e.is_active === 1);
    const hrUsers = employees.filter(e => e.role === 'HR' && e.is_active === 1);
    const finUsers = employees.filter(e => e.role === 'FINANCE_PREPARER' && e.is_active === 1);

    if (!empUser || hrUsers.length < 2 || finUsers.length < 2) {
      console.warn("[WARNING] This test requires at least 1 active EMPLOYEE, 2 active HRs, and 2 active FINANCE_PREPARERs.");
      console.warn("Please seed the database before running.");
      process.exit(1);
    }

    console.log(`[SETUP] Emp: ${empUser.employee_id}, HRs: ${hrUsers.map(u => u.employee_id).join(',')}, Fin: ${finUsers.map(u => u.employee_id).join(',')}`);

    // Create a clean test claim
    await connection.beginTransaction();
    const [cResult] = await connection.query(
      "INSERT INTO claims (employee_id, claim_type, amount, status, created_by, current_owner) VALUES (?, 'Health Checkup', 5000.00, 'PENDING', ?, 'HR')",
      [empUser.employee_id, empUser.id]
    );
    const claimId = cResult.insertId;
    await connection.commit();
    console.log(`[SETUP] Created test claim ID: ${claimId}`);

    // ----------------------------------------------------
    // TEST 1: HR Assignment Idempotency
    // ----------------------------------------------------
    console.log("\n--- TEST 1: HR Assignment Idempotency ---");
    await connection.beginTransaction();
    
    // First assignment
    const firstAssignedHrId = await assignNextHR(connection, empUser.id, claimId);
    console.log(`[TEST 1] First assignment assigned HR ID: ${firstAssignedHrId}`);
    assert.ok(firstAssignedHrId, "Should successfully assign an HR");

    // Second assignment (idempotent call)
    const secondAssignedHrId = await assignNextHR(connection, empUser.id, claimId);
    console.log(`[TEST 1] Second (idempotent) assignment assigned HR ID: ${secondAssignedHrId}`);
    assert.strictEqual(firstAssignedHrId, secondAssignedHrId, "Idempotent call must return the exact same assigned HR ID");

    // Check that notifications and audit logs are not duplicated
    const [notifCountRows] = await connection.query(
      "SELECT COUNT(*) AS count FROM notifications WHERE employee_id = ? AND title = 'New Claim Assigned'",
      [firstAssignedHrId]
    );
    const [auditCountRows] = await connection.query(
      "SELECT COUNT(*) AS count FROM audit_logs WHERE entity_id = ? AND action = 'HR_ASSIGNED'",
      [claimId]
    );
    console.log(`- Notifications count: ${notifCountRows[0].count} (Expected: 1)`);
    console.log(`- Audit logs count: ${auditCountRows[0].count} (Expected: 1)`);
    assert.strictEqual(notifCountRows[0].count, 1, "Should create exactly 1 notification for HR assignment");
    assert.strictEqual(auditCountRows[0].count, 1, "Should create exactly 1 audit log entry for HR assignment");
    
    await connection.commit();
    console.log("✓ TEST 1 PASSED: HR Assignment is fully idempotent");

    // ----------------------------------------------------
    // TEST 2: HR Assignment Workflow Status Check
    // ----------------------------------------------------
    console.log("\n--- TEST 2: HR Assignment Status Check ---");
    await connection.beginTransaction();

    // Create a new claim with non-PENDING status
    const [cResult2] = await connection.query(
      "INSERT INTO claims (employee_id, claim_type, amount, status, created_by, current_owner) VALUES (?, 'Health Checkup', 5000.00, 'HR_APPROVED', ?, 'FINANCE')",
      [empUser.employee_id, empUser.id]
    );
    const claimId2 = cResult2.insertId;

    // Try assigning HR, should throw because status is not 'PENDING'
    try {
      await assignNextHR(connection, empUser.id, claimId2);
      assert.fail("Should have failed because status is HR_APPROVED");
    } catch (err) {
      console.log(`- Caught expected error: "${err.message}"`);
      assert.ok(err.message.includes("Expected claim status to be 'PENDING'"), "Error message should mention PENDING status");
    }

    await connection.rollback();
    console.log("✓ TEST 2 PASSED: HR Assignment aborted correctly on invalid status");

    // ----------------------------------------------------
    // TEST 3: HR Assignment Self-Approval Prevention
    // ----------------------------------------------------
    console.log("\n--- TEST 3: HR Assignment Self-Approval Prevention ---");
    await connection.beginTransaction();

    const hrClaimant = hrUsers[0];
    const [cResult3] = await connection.query(
      "INSERT INTO claims (employee_id, claim_type, amount, status, created_by, current_owner) VALUES (?, 'Health Checkup', 5000.00, 'PENDING', ?, 'HR')",
      [hrClaimant.employee_id, hrClaimant.id]
    );
    const claimId3 = cResult3.insertId;

    const assignedHrId3 = await assignNextHR(connection, hrClaimant.id, claimId3);
    console.log(`- Claimant HR ID: ${hrClaimant.id}, Assigned HR ID: ${assignedHrId3}`);
    assert.notStrictEqual(hrClaimant.id, assignedHrId3, "HR user must never be assigned to their own claim");

    await connection.rollback();
    console.log("✓ TEST 3 PASSED: HR Self-approval prevention worked successfully");

    // ----------------------------------------------------
    // TEST 4: Finance Assignment Idempotency & Workflow Status Check
    // ----------------------------------------------------
    console.log("\n--- TEST 4: Finance Assignment Idempotency & Status Check ---");
    await connection.beginTransaction();

    // Create a claim in HR_VERIFICATION_PENDING
    const [cResult4] = await connection.query(
      "INSERT INTO claims (employee_id, claim_type, amount, status, created_by, current_owner) VALUES (?, 'Health Checkup', 5000.00, 'HR_VERIFICATION_PENDING', ?, 'FINANCE')",
      [empUser.employee_id, empUser.id]
    );
    const claimId4 = cResult4.insertId;

    // First Finance assignment
    const firstAssignedFinId = await assignNextFinance(connection, claimId4);
    console.log(`[TEST 4] First Finance assigned ID: ${firstAssignedFinId}`);
    assert.ok(firstAssignedFinId, "Should assign a Finance Preparer");

    // Second Finance assignment (idempotent)
    const secondAssignedFinId = await assignNextFinance(connection, claimId4);
    console.log(`[TEST 4] Second Finance assigned ID: ${secondAssignedFinId}`);
    assert.strictEqual(firstAssignedFinId, secondAssignedFinId, "Should return same Finance Preparer on idempotent call");

    // Check duplicate counts
    const [finNotifCount] = await connection.query(
      "SELECT COUNT(*) AS count FROM notifications WHERE employee_id = ? AND title = 'New Finance Claim Assigned'",
      [firstAssignedFinId]
    );
    const [finAuditCount] = await connection.query(
      "SELECT COUNT(*) AS count FROM audit_logs WHERE entity_id = ? AND action = 'FINANCE_PREPARER_ASSIGNED'",
      [claimId4]
    );
    console.log(`- Notifications count: ${finNotifCount[0].count} (Expected: 1)`);
    console.log(`- Audit logs count: ${finAuditCount[0].count} (Expected: 1)`);
    assert.strictEqual(finNotifCount[0].count, 1);
    assert.strictEqual(finAuditCount[0].count, 1);

    await connection.rollback();
    console.log("✓ TEST 4 PASSED: Finance assignment is idempotent");

    // ----------------------------------------------------
    // TEST 5: Least-Workload Distribution
    // ----------------------------------------------------
    console.log("\n--- TEST 5: Least-Workload Distribution ---");
    await connection.beginTransaction();

    // We will clear workloads for HR users, assign them some mock claims, and verify least workload assignments
    const hrA = hrUsers[0];
    const hrB = hrUsers[1];

    // Mock claims for HR A (status PENDING/DOCUMENTS_SUBMITTED)
    // We create 2 active claims for HR A, and 0 for HR B. New claim should assign to HR B.
    const [c1] = await connection.query(
      "INSERT INTO claims (employee_id, claim_type, amount, status, created_by, assigned_hr_id, current_owner) VALUES (?, 'Health Checkup', 5000.00, 'PENDING', ?, ?, 'HR')",
      [empUser.employee_id, empUser.id, hrA.id]
    );
    const [c2] = await connection.query(
      "INSERT INTO claims (employee_id, claim_type, amount, status, created_by, assigned_hr_id, current_owner) VALUES (?, 'Health Checkup', 5000.00, 'DOCUMENTS_SUBMITTED', ?, ?, 'HR')",
      [empUser.employee_id, empUser.id, hrA.id]
    );

    // Create a new unassigned claim
    const [cUnassigned] = await connection.query(
      "INSERT INTO claims (employee_id, claim_type, amount, status, created_by, current_owner) VALUES (?, 'Health Checkup', 5000.00, 'PENDING', ?, 'HR')",
      [empUser.employee_id, empUser.id]
    );
    const unassignedClaimId = cUnassigned.insertId;

    // Fetch workloads before running the assignment to see actual workloads
    const eligibleHrIds = hrUsers.filter(h => h.id !== empUser.id).map(h => h.id);
    const [existingWorkloads] = await connection.query(
      `SELECT assigned_hr_id, COUNT(*) as count 
       FROM claims 
       WHERE assigned_hr_id IN (?) 
         AND status NOT IN ('PAID', 'REJECTED', 'HR_REJECTED', 'FINANCE_REJECTED', 'CANCELLED', 'CLOSED') 
       GROUP BY assigned_hr_id`,
      [eligibleHrIds]
    );
    const wMap = {};
    eligibleHrIds.forEach(id => { wMap[id] = 0; });
    existingWorkloads.forEach(row => {
      wMap[row.assigned_hr_id] = row.count;
    });

    // Since we inserted two active claims for hrA, add 2 to its workload map entry
    wMap[hrA.id] += 2;

    // Run assignment (excluding employee)
    const assignedHrId5 = await assignNextHR(connection, empUser.id, unassignedClaimId);

    // Find the minimum workload among all eligible HRs
    let minW = Infinity;
    eligibleHrIds.forEach(id => {
      if (wMap[id] < minW) {
        minW = wMap[id];
      }
    });

    const expectedHrIds = eligibleHrIds.filter(id => wMap[id] === minW);
    console.log(`- Eligible HRs workload map:`, wMap);
    console.log(`- Minimum workload value: ${minW}, Expected HR IDs: [${expectedHrIds.join(', ')}]`);
    console.log(`- Assigned HR ID: ${assignedHrId5}`);
    
    assert.ok(expectedHrIds.includes(assignedHrId5), "Dynamic workload system must assign to an HR with the least active claims");

    await connection.rollback();
    console.log("✓ TEST 5 PASSED: Least-workload assignment successful");

  } catch (error) {
    console.error("!!! TEST SUITE FAILED !!!");
    console.error(error);
    process.exit(1);
  } finally {
    // Cleanup the initial setup claim
    try {
      console.log("\n[CLEANUP] Cleaning up test records...");
      await db.promise().query("DELETE FROM notifications WHERE title IN ('New Claim Assigned', 'New Finance Claim Assigned')");
      await db.promise().query("DELETE FROM audit_logs WHERE action IN ('HR_ASSIGNED', 'FINANCE_PREPARER_ASSIGNED')");
      await db.promise().query("DELETE FROM approvals WHERE claim_id IN (SELECT id FROM claims WHERE amount = 5000.00)");
      await db.promise().query("DELETE FROM payments WHERE claim_id IN (SELECT id FROM claims WHERE amount = 5000.00)");
      await db.promise().query("DELETE FROM claims WHERE amount = 5000.00");
      console.log("Cleanup completed.");
    } catch (e) {
      console.error("Cleanup error:", e);
    }
    connection.release();
  }
}

runTests().then(() => {
  console.log("\n--- ALL ASSIGNMENT INTEGRATION TESTS PASSED SUCCESSFULLY! ---");
  process.exit(0);
});
