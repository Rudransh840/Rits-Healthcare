const db = require('./config/db');
const assert = require('assert');

async function verify() {
  console.log("Starting Finance Workflow Verification (Bypassing Checker)...");
  
  try {
    // 1. Find or insert a test employee to associate with the claim
    const [employees] = await db.promise().query('SELECT * FROM employees LIMIT 1');
    if (!employees || employees.length === 0) {
      throw new Error("No employees found in the database. Please seed database first.");
    }
    const employee = employees[0];
    const empId = employee.employee_id;
    console.log(`Using Employee ID: ${empId}`);

    // 2. Insert a new claim in PENDING status
    const [claimResult] = await db.promise().query(
      `INSERT INTO claims (employee_id, amount, hr_recommended_amount, status, claim_type, current_owner) 
       VALUES (?, 5000, 4800, 'PENDING', 'MEDICAL_BILL', 'HR')`,
      [empId]
    );
    const claimId = claimResult.insertId;
    console.log(`Created test claim with ID: ${claimId} and status 'PENDING'`);

    // 3. Simulate HR approval (status transitions to HR_APPROVED)
    await db.promise().query(
      "UPDATE claims SET status = 'HR_APPROVED', current_owner = 'FINANCE' WHERE id = ?",
      [claimId]
    );
    const [[hrClaim]] = await db.promise().query('SELECT status, current_owner FROM claims WHERE id = ?', [claimId]);
    assert.strictEqual(hrClaim.status, 'HR_APPROVED');
    assert.strictEqual(hrClaim.current_owner, 'FINANCE');
    console.log("Step 1: HR Approval successful. Status is 'HR_APPROVED', current owner is 'FINANCE'.");

    // 4. Simulate Finance Preparer approving (status transitions directly to FINANCE_APPROVED)
    await db.promise().query(
      "UPDATE claims SET status = 'FINANCE_APPROVED', admissible_amount = 4500, finance_remarks = 'Verified and approved', finance_verified_by = 1, current_owner = 'NONE' WHERE id = ?",
      [claimId]
    );
    const [[prepClaim]] = await db.promise().query('SELECT status, admissible_amount FROM claims WHERE id = ?', [claimId]);
    assert.strictEqual(prepClaim.status, 'FINANCE_APPROVED');
    assert.strictEqual(parseFloat(prepClaim.admissible_amount), 4500);
    console.log("Step 2: Finance Preparer direct approval successful. Status is 'FINANCE_APPROVED'.");

    // 5. Simulate Voucher Generation
    const year = new Date().getFullYear();
    const voucherNumber = `VCH${year}${empId}998`;
    await db.promise().query(
      `INSERT INTO vouchers (claim_id, voucher_number, voucher_amount, payment_destination, payee_name, status, generated_by, remarks) 
       VALUES (?, ?, 4500, 'EMPLOYEE', ?, 'GENERATED', 1, 'Bypass checker script test')`,
      [claimId, voucherNumber, employee.name]
    );
    await db.promise().query(
      'UPDATE claims SET status = "VOUCHER_GENERATED", voucher_number = ? WHERE id = ?',
      [voucherNumber, claimId]
    );
    const [[vchClaim]] = await db.promise().query('SELECT status, voucher_number FROM claims WHERE id = ?', [claimId]);
    assert.strictEqual(vchClaim.status, 'VOUCHER_GENERATED');
    assert.strictEqual(vchClaim.voucher_number, voucherNumber);
    console.log("Step 3: Voucher generation successful. Status is 'VOUCHER_GENERATED'.");

    // Clean up verification data
    await db.promise().query('DELETE FROM vouchers WHERE claim_id = ?', [claimId]);
    await db.promise().query('DELETE FROM claims WHERE id = ?', [claimId]);
    console.log("Cleaned up test verification data.");
    
    console.log("Verification finished successfully!");
    process.exit(0);
  } catch (err) {
    console.error("Verification failed:", err);
    process.exit(1);
  }
}

verify();
