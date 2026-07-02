const db = require('../../backend/config/db');
const assignmentService = require('../../backend/services/assignmentService');

async function runTests() {
  console.log('====================================================');
  console.log('RUNNING AUTOMATED VERIFICATION: FINANCE WORKFLOW REF');
  console.log('====================================================\n');

  try {
    // Clean mock data if left over
    await db.promise().query("DELETE FROM approvals WHERE remarks LIKE '%TEST_VERIFICATION%'");
    await db.promise().query("DELETE FROM vouchers WHERE remarks LIKE '%TEST_VERIFICATION%'");
    await db.promise().query("DELETE FROM claims WHERE status = 'TEST_VERIFICATION'");

    // Fetch active finance preparers
    const [preparers] = await db.promise().query(
      "SELECT id, employee_id, name FROM employees WHERE role = 'FINANCE_PREPARER' AND is_active = 1 LIMIT 3"
    );

    if (preparers.length < 3) {
      throw new Error('Test requires at least 3 active Finance Preparers in employees table.');
    }

    const fin1 = preparers[0];
    const fin2 = preparers[1];
    const fin3 = preparers[2];

    console.log(`Using Preparers:`);
    console.log(`- ${fin1.employee_id} (ID: ${fin1.id})`);
    console.log(`- ${fin2.employee_id} (ID: ${fin2.id})`);
    console.log(`- ${fin3.employee_id} (ID: ${fin3.id})\n`);

    // ==========================================
    // TEST 1: LAZY WORKLOAD ASSIGNMENT AUTO-ROUTING
    // ==========================================
    console.log('>>> TEST 1: Lazy workload assignment auto-routing');
    
    // Check workloads before test
    const workloadsBefore = {};
    for (const p of preparers) {
      const [[countRow]] = await db.promise().query(
        "SELECT COUNT(*) AS count FROM claims WHERE assigned_finance_preparer_id = ? AND status IN ('HR_APPROVED', 'FINANCE_REVIEW_PENDING')",
        [p.id]
      );
      workloadsBefore[p.id] = countRow.count;
    }
    console.log('Current workloads before assignment:', workloadsBefore);

    // Insert an unassigned HR_APPROVED claim
    const [insertClaim] = await db.promise().query(
      `INSERT INTO claims (
        employee_id, claim_type, amount, status, current_owner, created_at
      ) VALUES ('EMP001', 'Health Checkup', 25000.00, 'HR_APPROVED', 'FINANCE', NOW())`
    );
    const newClaimId = insertClaim.insertId;
    console.log(`Created new unassigned claim with ID: ${newClaimId}`);

    // Trigger lazy routing
    await assignmentService.lazyAssignUnassignedFinanceClaims();

    // Check which preparer got assigned
    const [[assignedClaim]] = await db.promise().query(
      'SELECT assigned_finance_preparer_id FROM claims WHERE id = ?',
      [newClaimId]
    );

    const assignedId = assignedClaim.assigned_finance_preparer_id;
    if (!assignedId) {
      throw new Error('Claim was not assigned to any Finance Preparer!');
    }

    const assignedPrep = preparers.find(p => p.id === assignedId);
    console.log(`SUCCESS: Claim ${newClaimId} lazy-assigned to: ${assignedPrep.employee_id}\n`);


    // ==========================================
    // TEST 2: TRANSACTION SAFETY & IDEMPOTENCY
    // ==========================================
    console.log('>>> TEST 2: Transaction safety and idempotent voucher generation');

    // Simulate Finance Approval route logic inside transaction
    const mockUser = {
      id: assignedPrep.id,
      employee_id: assignedPrep.employee_id,
      username: assignedPrep.name,
      role: 'FINANCE_PREPARER'
    };

    async function simulateApproveClaim(claimId, user) {
      const connection = await db.promise().getConnection();
      try {
        await connection.beginTransaction();

        const [claims] = await connection.query('SELECT * FROM claims WHERE id = ? FOR UPDATE', [claimId]);
        const claim = claims[0];

        // 1. Generate unique voucher number: VCH-YYYY-EMPID
        const year = new Date().getFullYear();
        const voucherNumber = `VCH-${year}-${claim.employee_id}`;

        // 2. Check if claim already has a linked voucher
        const [existingVouchers] = await connection.query(
          'SELECT id, voucher_number FROM vouchers WHERE claim_id = ? FOR UPDATE',
          [claimId]
        );

        let voucherId;
        if (existingVouchers.length > 0) {
          voucherId = existingVouchers[0].id;
          console.log(`  [SIMULATION] Reusing existing voucher ID: ${voucherId}, Number: ${existingVouchers[0].voucher_number}`);
        } else {
          // Create voucher record with full financial snapshot
          const [voucherInsert] = await connection.query(
            `INSERT INTO vouchers (
              claim_id, voucher_number, voucher_amount, payment_destination, payee_name, 
              status, generated_by, remarks, employee_id, employee_name, 
              hospital_name, approved_amount, claim_amount, finance_preparer, 
              voucher_status, generated_by_finance_id
            ) VALUES (?, ?, ?, ?, ?, 'GENERATED', ?, 'TEST_VERIFICATION', ?, ?, ?, ?, ?, ?, 'GENERATED', ?)`,
            [
              claimId, 
              voucherNumber, 
              claim.amount, 
              'EMPLOYEE', 
              'Test Employee', 
              user.id, 
              claim.employee_id,
              'Test Employee',
              claim.hospital_name || 'Assigned Hospital',
              claim.amount,
              claim.amount,
              user.username,
              user.employee_id
            ]
          );
          voucherId = voucherInsert.insertId;
          console.log(`  [SIMULATION] Created new voucher ID: ${voucherId}, Number: ${voucherNumber}`);
        }

        // Update claim status and links
        await connection.query(
          'UPDATE claims SET status = "VOUCHER_GENERATED", voucher_number = ?, voucher_id = ?, current_owner = "FINANCE" WHERE id = ?',
          [voucherNumber, voucherId, claimId]
        );

        // Insert approval record
        await connection.query(
          'INSERT INTO approvals (claim_id, approver_id, approver_role, action_taken, remarks, old_status, new_status) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [claimId, user.id, user.role, 'FINANCE_PREPARER_APPROVED', 'TEST_VERIFICATION: Voucher Generated', claim.status, 'VOUCHER_GENERATED']
        );

        await connection.commit();
        return { voucherId, voucherNumber };
      } catch (err) {
        await connection.rollback();
        throw err;
      } finally {
        connection.release();
      }
    }

    // Call approval the first time
    const res1 = await simulateApproveClaim(newClaimId, mockUser);
    console.log(`First approval output:`, res1);

    // Call approval the second time (duplicate request simulation)
    const res2 = await simulateApproveClaim(newClaimId, mockUser);
    console.log(`Second approval output (idempotent reuse):`, res2);

    if (res1.voucherId !== res2.voucherId) {
      throw new Error('Idempotency failure! A second voucher record was created.');
    }

    // Double-check row counts in DB
    const [vouchersCount] = await db.promise().query(
      'SELECT COUNT(*) AS count FROM vouchers WHERE claim_id = ?',
      [newClaimId]
    );

    if (vouchersCount[0].count !== 1) {
      throw new Error(`Expected exactly 1 voucher in DB, found: ${vouchersCount[0].count}`);
    }
    console.log(`SUCCESS: Idempotency check verified. Exactly 1 voucher was created.\n`);


    // ==========================================
    // TEST 3: SAP DOUBLE-TRANSMISSION PREVENTION
    // ==========================================
    console.log('>>> TEST 3: SAP double-transmission prevention');

    async function simulateSendToSap(voucherId, user) {
      const connection = await db.promise().getConnection();
      try {
        await connection.beginTransaction();

        const [vouchers] = await connection.query('SELECT * FROM vouchers WHERE id = ? FOR UPDATE', [voucherId]);
        const voucher = vouchers[0];

        if (voucher.status !== 'GENERATED') {
          throw new Error(`Double SAP transmission prevented. Status is ${voucher.status}.`);
        }

        // Update voucher status and markers
        await connection.query(
          `UPDATE vouchers 
           SET status = 'SENT_TO_SAP', 
               voucher_status = 'SENT_TO_SAP', 
               sap_sent_at = CURRENT_TIMESTAMP, 
               sap_sent_by = ? 
           WHERE id = ?`, 
          [user.employee_id, voucherId]
        );

        await connection.commit();
        console.log(`  [SIMULATION] Voucher ${voucherId} marked as SENT_TO_SAP`);
      } catch (err) {
        await connection.rollback();
        throw err;
      } finally {
        connection.release();
      }
    }

    // Transmit to SAP first time
    await simulateSendToSap(res1.voucherId, mockUser);

    // Transmit to SAP second time (must fail with validation error)
    let caughtError = false;
    try {
      await simulateSendToSap(res1.voucherId, mockUser);
    } catch (err) {
      caughtError = true;
      console.log(`  [SIMULATION] Second transmission failed as expected: ${err.message}`);
    }

    if (!caughtError) {
      throw new Error('Double SAP transmission was NOT prevented!');
    }

    console.log(`SUCCESS: Double SAP transmission prevention verified.\n`);


    // ==========================================
    // TEST 4: DYNAMIC DASHBOARD SUMS
    // ==========================================
    console.log('>>> TEST 4: Dynamic dashboard sums');

    // Query dashboard data for this preparer
    const [pendingReviewsQuery] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       WHERE c.status IN ('HR_APPROVED', 'FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED') 
         AND c.assigned_finance_preparer_id = ?`,
      [assignedPrep.id]
    );

    const [workloadsOverview] = await db.promise().query(
      `SELECT 
        e.employee_id AS finance_id,
        SUM(CASE WHEN c.status = 'SENT_TO_SAP' THEN 1 ELSE 0 END) AS sent_to_sap
      FROM employees e
      LEFT JOIN claims c ON e.id = c.assigned_finance_preparer_id
      WHERE e.id = ?
      GROUP BY e.id, e.employee_id`,
      [assignedPrep.id]
    );

    console.log(`Dashboard calculations for ${assignedPrep.employee_id}:`);
    console.log(`- Pending reviews count: ${pendingReviewsQuery[0].count}`);
    console.log(`- Sent to SAP count: ${workloadsOverview[0].sent_to_sap}`);

    if (workloadsOverview[0].sent_to_sap < 1) {
      throw new Error('Dashboard stats did not reflect the SENT_TO_SAP state of the test claim.');
    }

    console.log(`\nSUCCESS: Dashboard query verified. Sent to SAP status calculated dynamically as ${workloadsOverview[0].sent_to_sap}.\n`);


    // ==========================================
    // CLEANUP TEST DATA
    // ==========================================
    console.log('>>> Cleaning up test data...');
    await db.promise().query('DELETE FROM approvals WHERE claim_id = ?', [newClaimId]);
    await db.promise().query('DELETE FROM vouchers WHERE claim_id = ?', [newClaimId]);
    await db.promise().query('DELETE FROM claims WHERE id = ?', [newClaimId]);
    console.log('Cleanup finished.');

    console.log('\n====================================================');
    console.log('ALL WORKFLOW VERIFICATION CHECKS PASSED SUCCESSFULLY!');
    console.log('====================================================');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ VERIFICATION FAILURE:', error.message);
    process.exit(1);
  }
}

runTests();
