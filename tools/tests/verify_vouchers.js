const db = require('../../backend/config/db');
const assert = require('assert');

async function verify() {
  console.log("Starting Voucher Workflow Verification...");
  
  try {
    // 1. Find or insert a test employee to associate with the claim
    const [employees] = await db.promise().query('SELECT * FROM employees LIMIT 1');
    if (!employees || employees.length === 0) {
      throw new Error("No employees found in the database. Please seed database first.");
    }
    const employee = employees[0];
    const empId = employee.employee_id;
    console.log(`Using Employee ID: ${empId}`);

    // Insert a new claim in FINANCE_APPROVED status
    const [claimResult] = await db.promise().query(
      `INSERT INTO claims (employee_id, amount, hr_recommended_amount, admissible_amount, status, claim_type, current_owner) 
       VALUES (?, 5000, 4800, 4500, 'FINANCE_APPROVED', 'MEDICAL_BILL', 'FINANCE_PREPARER')`,
      [empId]
    );
    const claimId = claimResult.insertId;
    console.log(`Created test claim with ID: ${claimId} and status 'FINANCE_APPROVED'`);

    // 2. Simulate Voucher Generation
    const year = new Date().getFullYear();
    const prefix = `VCH${year}${empId}`;
    const [lastVoucher] = await db.promise().query(
      'SELECT voucher_number FROM vouchers WHERE voucher_number LIKE ? ORDER BY id DESC LIMIT 1',
      [`${prefix}%`]
    );

    let nextNum = 1;
    if (lastVoucher && lastVoucher.length > 0) {
      const lastVNum = lastVoucher[0].voucher_number;
      const lastNumStr = lastVNum.substring(prefix.length);
      const parsedNum = parseInt(lastNumStr, 10);
      if (!isNaN(parsedNum)) {
        nextNum = parsedNum + 1;
      }
    }
    const sequenceStr = String(nextNum).padStart(3, '0');
    const voucherNumber = `${prefix}${sequenceStr}`;
    console.log(`Generated Voucher Number: ${voucherNumber}`);

    // Insert voucher
    const [voucherInsert] = await db.promise().query(
      `INSERT INTO vouchers (claim_id, voucher_number, voucher_amount, payment_destination, payee_name, status, generated_by, remarks) 
       VALUES (?, ?, 4500, 'EMPLOYEE', ?, 'GENERATED', 1, 'Verification script test')`,
      [claimId, voucherNumber, employee.name]
    );
    const voucherId = voucherInsert.insertId;

    // Update claim status
    await db.promise().query(
      'UPDATE claims SET status = "VOUCHER_GENERATED", voucher_number = ? WHERE id = ?',
      [voucherNumber, claimId]
    );

    // Assert claim status is updated
    const [[updatedClaim]] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [claimId]);
    assert.strictEqual(updatedClaim.status, 'VOUCHER_GENERATED');
    assert.strictEqual(updatedClaim.voucher_number, voucherNumber);
    console.log("Assertion passed: Claim status updated to 'VOUCHER_GENERATED'.");

    // 3. Simulate transmitting to SAP
    await db.promise().query('UPDATE vouchers SET status = "SENT_TO_SAP" WHERE id = ?', [voucherId]);
    await db.promise().query('UPDATE claims SET status = "SENT_TO_SAP" WHERE id = ?', [claimId]);

    const [[sapClaim]] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [claimId]);
    const [[sapVoucher]] = await db.promise().query('SELECT * FROM vouchers WHERE id = ?', [voucherId]);
    assert.strictEqual(sapClaim.status, 'SENT_TO_SAP');
    assert.strictEqual(sapVoucher.status, 'SENT_TO_SAP');
    console.log("Assertion passed: Claim and Voucher status updated to 'SENT_TO_SAP'.");

    // 4. Simulate SAP Payment Update Callback
    const sapReference = 'SAP-REF-99999';
    const paymentDate = new Date();
    
    // Update voucher table status, sap_reference, payment_date
    await db.promise().query(
      'UPDATE vouchers SET status = "PAID", sap_reference = ?, payment_date = ? WHERE id = ?',
      [sapReference, paymentDate, voucherId]
    );

    // Update claim status
    await db.promise().query(
      'UPDATE claims SET status = "PAID", current_owner = "NONE" WHERE id = ?',
      [claimId]
    );

    // Insert payment record
    await db.promise().query(
      `INSERT INTO payments (claim_id, paid_amount, payment_status, transaction_ref, payment_destination, paid_to_name, payment_date) 
       VALUES (?, 4500, 'PAID', ?, 'EMPLOYEE', ?, ?)`,
      [claimId, sapReference, employee.name, paymentDate]
    );

    // Assert final database state
    const [[finalClaim]] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [claimId]);
    const [[finalVoucher]] = await db.promise().query('SELECT * FROM vouchers WHERE id = ?', [voucherId]);
    const [[finalPayment]] = await db.promise().query('SELECT * FROM payments WHERE claim_id = ?', [claimId]);

    assert.strictEqual(finalClaim.status, 'PAID');
    assert.strictEqual(finalVoucher.status, 'PAID');
    assert.strictEqual(finalVoucher.sap_reference, sapReference);
    assert.strictEqual(finalPayment.payment_status, 'PAID');
    assert.strictEqual(finalPayment.transaction_ref, sapReference);

    console.log("Assertion passed: Final DB state is PAID with SAP Reference and Payment record.");

    // Clean up verification data to avoid cluttering DB
    await db.promise().query('DELETE FROM payments WHERE claim_id = ?', [claimId]);
    await db.promise().query('DELETE FROM vouchers WHERE id = ?', [voucherId]);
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
