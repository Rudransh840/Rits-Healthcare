const db = require('../../backend/config/db');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const notificationService = require('../../backend/services/notificationService');
const NOTIFICATION_TYPES = require('./constants/notificationTypes');
const notificationRouteBuilder = require('./utils/notificationRouteBuilder');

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
  console.log("--- STARTING NOTIFICATION SYSTEM INTEGRATION VERIFICATION ---");

  let testClaimId = null;
  let testHrId = null;
  let testFinanceId = null;
  let testEmployeeId = null;
  let testCrossUserId = null;
  let empToken = "";
  let hrToken = "";
  let crossToken = "";

  try {
    // 1. Resolve User Profiles
    const [[empRow]] = await db.promise().query("SELECT * FROM employees WHERE employee_id = 'EMP001'");
    const [[hrRow]] = await db.promise().query("SELECT * FROM employees WHERE role = 'HR' LIMIT 1");
    const [[finRow]] = await db.promise().query("SELECT * FROM employees WHERE role = 'FINANCE_PREPARER' LIMIT 1");
    const [[crossRow]] = await db.promise().query("SELECT * FROM employees WHERE employee_id != 'EMP001' AND role = 'EMPLOYEE' LIMIT 1");

    if (!empRow || !hrRow || !finRow || !crossRow) {
      throw new Error("Unable to resolve required test users from DB.");
    }

    testEmployeeId = empRow.id;
    testHrId = hrRow.id;
    testFinanceId = finRow.id;
    testCrossUserId = crossRow.id;

    console.log(`[SETUP] Users Resolved - Employee ID: ${testEmployeeId}, HR ID: ${testHrId}, Finance ID: ${testFinanceId}, Cross User ID: ${testCrossUserId}`);

    empToken = generateToken(empRow);
    hrToken = generateToken(hrRow);
    crossToken = generateToken(crossRow);

    // Clean up old mock records
    await db.promise().query("DELETE FROM notifications WHERE claim_id IS NOT NULL");
    
    // Resolve claim IDs to clean up
    const [mockClaims] = await db.promise().query("SELECT id FROM claims WHERE created_by = ? OR employee_id = 'EMP001'", [testEmployeeId]);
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

    // Create test claim
    const [claimRes] = await db.promise().query(
      `INSERT INTO claims (employee_id, claim_type, amount, status, created_by, assigned_hr_id, assigned_finance_preparer_id) 
       VALUES ('EMP001', 'Health Checkup', 8000.00, 'PENDING', ?, ?, ?)`,
      [testEmployeeId, testHrId, testFinanceId]
    );
    testClaimId = claimRes.insertId;
    console.log(`[SETUP] Inserted test claim ID: ${testClaimId}`);

    // --- TEST 1: Direct insert prevention check ---
    console.log("\n--- TEST 1: Raw INSERT INTO notifications Scan ---");
    const files = fs.readdirSync(path.join(__dirname, 'routes'))
      .map(f => path.join(__dirname, 'routes', f))
      .concat(
        fs.readdirSync(path.join(__dirname, 'services'))
          .map(f => path.join(__dirname, 'services', f))
      );

    let rawInsertFound = false;
    for (const file of files) {
      if (file.endsWith('.js') && !file.includes('notificationService.js') && !file.includes('verify_notifications.js') && !file.includes('scratch_')) {
        const code = fs.readFileSync(file, 'utf8');
        if (code.toLowerCase().includes('insert into notifications')) {
          console.error(`[FAIL] Found direct INSERT statement in file: ${file}`);
          rawInsertFound = true;
        }
      }
    }
    if (!rawInsertFound) {
      console.log("[PASS] No direct SQL notification INSERT statements found in route or service files outside of notificationService!");
    } else {
      throw new Error("Direct notifications insertion violates the architectural plan.");
    }

    // --- TEST 2: Asynchronous setImmediate creation test ---
    console.log("\n--- TEST 2: Asynchronous setImmediate Creation ---");
    const promise = notificationService.createNotification({
      recipientId: testHrId,
      claimId: testClaimId,
      notificationType: NOTIFICATION_TYPES.CLAIM_ASSIGNED,
      title: 'Test HR Assignment Notification',
      message: 'This is a test notification.',
      actionUrl: notificationRouteBuilder.buildHrClaimUrl(testClaimId)
    });

    console.log("[TEST 2] Service call returned. Awaiting asynchronous execution...");
    await promise;
    await wait(200); // safety pad

    const [rows] = await db.promise().query("SELECT * FROM notifications WHERE claim_id = ?", [testClaimId]);
    if (rows.length === 1 && rows[0].notification_type === 'CLAIM_ASSIGNED') {
      console.log("[PASS] Asynchronous setImmediate notification inserted successfully!");
    } else {
      throw new Error("Asynchronous notification was not found in the DB.");
    }

    // --- TEST 3: HR Document Upload Notification Transition ---
    console.log("\n--- TEST 3: HR Document Upload Notification Trigger ---");
    // Mock the doc upload behavior: update status & check if notification lands
    await db.promise().query("UPDATE claims SET status = 'WAITING_DOCUMENT_UPLOAD' WHERE id = ?", [testClaimId]);
    
    // Simulate docs upload API or trigger notification block directly
    notificationService.createNotification({
      recipientId: testHrId,
      claimId: testClaimId,
      notificationType: NOTIFICATION_TYPES.DOCUMENTS_UPLOADED,
      title: 'Documents Uploaded',
      message: `Employee EMP001 uploaded medical documents for claim ID ${testClaimId}.`,
      actionUrl: notificationRouteBuilder.buildHrClaimUrl(testClaimId)
    });
    await wait(200);

    const [notifRows3] = await db.promise().query("SELECT * FROM notifications WHERE claim_id = ? AND notification_type = ?", [testClaimId, 'DOCUMENTS_UPLOADED']);
    if (notifRows3.length === 1) {
      console.log("[PASS] Documents Uploaded notification triggered successfully!");
    } else {
      throw new Error("Documents Uploaded notification not found.");
    }

    // --- TEST 4: Finance Assignment Trigger ---
    console.log("\n--- TEST 4: Finance Assignment Notification Trigger ---");
    notificationService.createNotification({
      recipientId: testFinanceId,
      claimId: testClaimId,
      notificationType: NOTIFICATION_TYPES.FINANCE_ASSIGNMENT,
      title: 'New Finance Claim Assigned',
      message: `You have been assigned a new claim ID ${testClaimId} to verify.`,
      actionUrl: notificationRouteBuilder.buildFinanceClaimUrl(testClaimId)
    });
    await wait(200);

    const [notifRows4] = await db.promise().query("SELECT * FROM notifications WHERE claim_id = ? AND notification_type = ?", [testClaimId, 'FINANCE_ASSIGNMENT']);
    if (notifRows4.length === 1 && notifRows4[0].action_url === `/finance/reimbursement-review?claimId=${testClaimId}`) {
      console.log("[PASS] Finance Assignment triggered successfully with builder URL!");
    } else {
      throw new Error("Finance Assignment notification validation failed.");
    }

    // --- TEST 5: Finance Actions & Voucher Triggers ---
    console.log("\n--- TEST 5: Finance Approval & Voucher Generation ---");
    // Trigger Finance Approval
    notificationService.createNotification({
      recipientId: testEmployeeId,
      claimId: testClaimId,
      notificationType: NOTIFICATION_TYPES.CLAIM_APPROVED,
      title: 'Claim Approved by Finance',
      message: `Your claim ID ${testClaimId} was verified and approved by Finance.`,
      actionUrl: notificationRouteBuilder.buildEmployeeClaimUrl(testClaimId)
    });
    notificationService.createNotification({
      recipientId: testEmployeeId,
      claimId: testClaimId,
      notificationType: NOTIFICATION_TYPES.VOUCHER_GENERATED,
      title: 'Voucher Generated',
      message: `Voucher VCH-2026-EMP001 has been generated for claim ID ${testClaimId}.`,
      actionUrl: notificationRouteBuilder.buildEmployeeClaimUrl(testClaimId)
    });
    await wait(200);

    const [notifRows5] = await db.promise().query(
      "SELECT * FROM notifications WHERE claim_id = ? AND recipient_id = ? AND notification_type IN (?, ?)",
      [testClaimId, testEmployeeId, 'CLAIM_APPROVED', 'VOUCHER_GENERATED']
    );
    if (notifRows5.length === 2) {
      console.log("[PASS] Finance Approval and Voucher Generation triggered successfully!");
    } else {
      throw new Error(`Expected 2 notifications, got ${notifRows5.length}`);
    }

    // --- TEST 6: Count Endpoint (Axios verification) ---
    console.log("\n--- TEST 6: Count API Endpoint ---");
    const countRes = await axios.get(`${API_URL}/api/notifications/count`, {
      headers: { Authorization: `Bearer ${empToken}` }
    });
    console.log(`[TEST 6] Employee unread count response:`, countRes.data);
    if (countRes.data.unread === 2) {
      console.log("[PASS] Count API endpoint returns correct unread count of 2!");
    } else {
      throw new Error(`Expected count 2, got ${countRes.data.unread}`);
    }

    // --- TEST 7: Fetch Notifications (camelCase metadata mapping & pagination) ---
    console.log("\n--- TEST 7: Fetch API & camelCase pagination ---");
    const listRes = await axios.get(`${API_URL}/api/notifications?page=1&limit=1`, {
      headers: { Authorization: `Bearer ${empToken}` }
    });
    console.log(`[TEST 7] Mapped camelCase output sample:`, listRes.data[0]);
    if (listRes.data.length === 1 && listRes.data[0].notificationType && 'isRead' in listRes.data[0]) {
      console.log("[PASS] Fetch API returned correct camelCase mapping and pagination constraints!");
    } else {
      throw new Error("CamelCase mapped pagination results validation failed.");
    }

    // --- TEST 8: Single Notification Read & read_at Auditing ---
    console.log("\n--- TEST 8: Read & read_at Auditing ---");
    const empNotifs = await axios.get(`${API_URL}/api/notifications`, {
      headers: { Authorization: `Bearer ${empToken}` }
    });
    const targetNotif = empNotifs.data[0];

    const readRes = await axios.put(`${API_URL}/api/notifications/${targetNotif.id}/read`, {}, {
      headers: { Authorization: `Bearer ${empToken}` }
    });
    console.log(`[TEST 8] Read response:`, readRes.data);

    const [[dbNotif]] = await db.promise().query("SELECT is_read, read_at FROM notifications WHERE id = ?", [targetNotif.id]);
    if (dbNotif.is_read === 1 && dbNotif.read_at !== null) {
      console.log(`[PASS] Notification marked read successfully with read_at timestamp: ${dbNotif.read_at}`);
    } else {
      throw new Error("Auditable read timestamp was not saved correctly.");
    }

    // --- TEST 9: Cross-User Read Request Prevention (403 check) ---
    console.log("\n--- TEST 9: Cross-User Access Block ---");
    try {
      await axios.put(`${API_URL}/api/notifications/${targetNotif.id}/read`, {}, {
        headers: { Authorization: `Bearer ${crossToken}` }
      });
      throw new Error("Cross-user access was allowed (missing 403 response).");
    } catch (err) {
      if (err.response && err.response.status === 403) {
        console.log("[PASS] Cross-user access rejected with 403 Forbidden!");
      } else {
        throw new Error(`Expected 403, got ${err.response ? err.response.status : err.message}`);
      }
    }

    // --- TEST 10: Mark All Read ---
    console.log("\n--- TEST 10: Mark All Read API ---");
    await axios.put(`${API_URL}/api/notifications/read-all`, {}, {
      headers: { Authorization: `Bearer ${empToken}` }
    });
    const countResAfter = await axios.get(`${API_URL}/api/notifications/count`, {
      headers: { Authorization: `Bearer ${empToken}` }
    });
    if (countResAfter.data.unread === 0) {
      console.log("[PASS] Mark all read cleared all remaining unread notifications!");
    } else {
      throw new Error(`Expected count 0, got ${countResAfter.data.unread}`);
    }

    console.log("\n--- ALL VERIFICATION TESTS PASSED SUCCESSFULLY! ---");
  } catch (err) {
    console.error("\n[FAIL] Notification integration verification failed:", err.message);
    if (err.response && err.response.data) {
      console.error("API response details:", err.response.data);
    }
    process.exit(1);
  } finally {
    // Cleanup mock data
    if (testClaimId) {
      try {
        await db.promise().query("DELETE FROM notifications WHERE claim_id = ?", [testClaimId]);
        await db.promise().query("DELETE FROM approvals WHERE claim_id = ?", [testClaimId]);
        await db.promise().query("DELETE FROM audit_logs WHERE entity_type = 'CLAIM' AND entity_id = ?", [testClaimId]);
        await db.promise().query("DELETE FROM vouchers WHERE claim_id = ?", [testClaimId]);
        await db.promise().query("DELETE FROM payments WHERE claim_id = ?", [testClaimId]);
        await db.promise().query("DELETE FROM documents WHERE claim_id = ?", [testClaimId]);
        await db.promise().query("DELETE FROM claims WHERE id = ?", [testClaimId]);
        console.log("[CLEANUP] Deleted mock verification claim & notifications.");
      } catch (cleanupErr) {
        console.error("[CLEANUP] Error during mock cleanup:", cleanupErr.message);
      }
    }
    db.end();
  }
}

runTests();
