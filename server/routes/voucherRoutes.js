const express = require('express');
const db = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const { verifyClaimOwnership } = require('../middleware/claimOwnership');

const router = express.Router();

/**
 * @route   POST /api/vouchers/generate/:claimId
 * @desc    Generate a payment voucher after Finance Review
 * @access  Private (FINANCE_PREPARER, ADMIN)
 */
router.post('/generate/:claimId', verifyToken, authorizeRoles('FINANCE_PREPARER', 'ADMIN'), verifyClaimOwnership, async (req, res) => {
  const { claimId } = req.params;
  const { remarks } = req.body;

  try {
    // 1. Validate Claim Exists
    const [claims] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [claimId]);
    if (!claims || claims.length === 0) {
      return res.status(404).json({ message: 'Claim not found' });
    }
    const claim = claims[0];

    // 2. Validate Claim Status = FINANCE_APPROVED
    if (claim.status !== 'FINANCE_APPROVED') {
      return res.status(400).json({ message: `Voucher can only be generated for claims in FINANCE_APPROVED status. Current status: ${claim.status}` });
    }

    // 3. Validate Voucher not already generated
    const [existingVoucher] = await db.promise().query(
      'SELECT id, voucher_number, voucher_amount, payment_destination, payee_name, status, generated_at FROM vouchers WHERE claim_id = ?', 
      [claimId]
    );
    if (existingVoucher && existingVoucher.length > 0) {
      return res.status(200).json({
        voucher_number: existingVoucher[0].voucher_number,
        claim_id: parseInt(claimId, 10),
        amount: parseFloat(existingVoucher[0].voucher_amount),
        payment_destination: existingVoucher[0].payment_destination,
        payee_name: existingVoucher[0].payee_name,
        status: existingVoucher[0].status,
        generated_date: existingVoucher[0].generated_at
      });
    }

    // 4. Generate unique voucher number in VCH-YYYY-EMPLOYEE_ID format
    const year = new Date().getFullYear();

    if (!claim.employee_id) {
      return res.status(400).json({ message: 'Employee ID missing while generating voucher' });
    }

    const voucherNumber = `VCH-${year}-${claim.employee_id}`;

    // Ensure employee does not already have a voucher for this year
    const [existingYearVoucher] = await db.promise().query(
      'SELECT id, voucher_number, voucher_amount, payment_destination, payee_name, status, generated_at FROM vouchers WHERE voucher_number = ?',
      [voucherNumber]
    );

    if (existingYearVoucher && existingYearVoucher.length > 0) {
      // Link the existing voucher to this claim
      await db.promise().query(
        'UPDATE claims SET status = "VOUCHER_GENERATED", voucher_number = ? WHERE id = ?',
        [voucherNumber, claimId]
      );
      
      return res.status(200).json({
        voucher_number: existingYearVoucher[0].voucher_number,
        claim_id: parseInt(claimId, 10),
        amount: parseFloat(existingYearVoucher[0].voucher_amount),
        payment_destination: existingYearVoucher[0].payment_destination,
        payee_name: existingYearVoucher[0].payee_name,
        status: existingYearVoucher[0].status,
        generated_date: existingYearVoucher[0].generated_at
      });
    }

    // Get claim details for voucher
    const amount = claim.admissible_amount || claim.hr_recommended_amount || claim.amount || 0;
    const paymentDestination = claim.payment_destination || 'EMPLOYEE';
    
    // Retrieve payee name
    let payeeName = claim.paid_to_name;
    if (!payeeName) {
      // Fetch employee name
      const [[empRow]] = await db.promise().query(
        'SELECT name FROM employees WHERE employee_id = ?',
        [claim.employee_id]
      );
      const employeeName = empRow ? empRow.name : 'Employee';

      // Fetch hospital name
      let hospitalName = claim.hospital_name;
      if (!hospitalName && claim.hospital_id) {
        const [[hospRow]] = await db.promise().query(
          'SELECT hospital_name FROM hospitals WHERE id = ?',
          [claim.hospital_id]
        );
        if (hospRow) hospitalName = hospRow.hospital_name;
      }
      if (!hospitalName) hospitalName = 'Hospital';

      payeeName = paymentDestination === 'HOSPITAL' ? hospitalName : employeeName;
    }

    // 5. Create voucher record in DB
    const [voucherInsert] = await db.promise().query(
      `INSERT INTO vouchers (claim_id, voucher_number, voucher_amount, payment_destination, payee_name, status, generated_by, remarks) 
       VALUES (?, ?, ?, ?, ?, 'GENERATED', ?, ?)`,
      [claimId, voucherNumber, amount, paymentDestination, payeeName, req.user.id, remarks || '']
    );

    // 6. Update claim voucher_number and status
    await db.promise().query(
      'UPDATE claims SET status = "VOUCHER_GENERATED", voucher_number = ? WHERE id = ?',
      [voucherNumber, claimId]
    );

    // 7. Create approvals and audit logs entry
    await db.promise().query(
      'INSERT INTO approvals (claim_id, approver_id, approver_role, action_taken, remarks, old_status, new_status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [claimId, req.user.id, req.user.role, 'VOUCHER_GENERATED', remarks || 'Voucher generated successfully.', 'FINANCE_APPROVED', 'VOUCHER_GENERATED']
    );

    await db.promise().query(
      'INSERT INTO audit_logs (employee_id, action, entity_type, entity_id, description) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'VOUCHER_GENERATED', 'CLAIM', claimId, `Voucher ${voucherNumber} generated by Finance Preparer.`]
    );

    if (claim.claim_type === 'Health Checkup') {
      const currentYear = new Date().getFullYear();
      await db.promise().query(
        `UPDATE ehc_master SET request_status = 'VOUCHER_GENERATED' WHERE employee_id = ? AND (claim_id = ? OR ehc_year = ?)`,
        [claim.employee_id, claimId, currentYear]
      );
      await db.promise().query(
        `INSERT INTO ehc_status_history (employee_id, ehc_year, status, remarks, action_by, action_role) 
         VALUES (?, ?, 'VOUCHER_GENERATED', ?, ?, ?)`,
        [claim.employee_id, currentYear, remarks || 'Voucher generated successfully.', req.user.username || 'FINANCE', req.user.role]
      );
    }

    // 8. Return response
    return res.status(201).json({
      voucher_number: voucherNumber,
      claim_id: parseInt(claimId, 10),
      amount: parseFloat(amount),
      payment_destination: paymentDestination,
      payee_name: payeeName,
      status: 'GENERATED',
      generated_date: new Date()
    });

  } catch (error) {
    console.error('Voucher Generation Error:', error);
    return res.status(500).json({ message: 'Server error generating voucher' });
  }
});

/**
 * @route   POST /api/vouchers/send-to-sap/:voucherId
 * @desc    Simulate voucher transmission to SAP (sets status = SENT_TO_SAP)
 * @access  Private (FINANCE_PREPARER, ADMIN)
 */
router.post('/send-to-sap/:voucherId', verifyToken, authorizeRoles('FINANCE_PREPARER', 'ADMIN'), verifyClaimOwnership, async (req, res) => {
  const { voucherId } = req.params;

  try {
    const [vouchers] = await db.promise().query('SELECT * FROM vouchers WHERE id = ?', [voucherId]);
    if (!vouchers || vouchers.length === 0) {
      return res.status(404).json({ message: 'Voucher not found' });
    }
    const voucher = vouchers[0];

    if (voucher.status !== 'GENERATED') {
      return res.status(400).json({ message: `Voucher is not in GENERATED state. Current state: ${voucher.status}` });
    }

    // Update voucher status
    await db.promise().query('UPDATE vouchers SET status = "SENT_TO_SAP" WHERE id = ?', [voucherId]);

    // Update claim status
    await db.promise().query(
      'UPDATE claims SET status = "SENT_TO_SAP" WHERE id = ?',
      [voucher.claim_id]
    );

    // Log audit logs and approvals
    await db.promise().query(
      'INSERT INTO approvals (claim_id, approver_id, approver_role, action_taken, remarks, old_status, new_status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [voucher.claim_id, req.user.id, req.user.role, 'SENT_TO_SAP', 'Voucher transmitted to SAP.', 'VOUCHER_GENERATED', 'SENT_TO_SAP']
    );

    await db.promise().query(
      'INSERT INTO audit_logs (employee_id, action, entity_type, entity_id, description) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'SENT_TO_SAP', 'CLAIM', voucher.claim_id, `Voucher ${voucher.voucher_number} marked as transmitted to SAP.`]
    );

    const [[claim]] = await db.promise().query(
      'SELECT claim_type, employee_id FROM claims WHERE id = ?',
      [voucher.claim_id]
    );

    if (claim && (claim.claim_type === 'Health Checkup' || claim.claimType === 'Health Checkup')) {
      const [[ehcMaster]] = await db.promise().query(
        'SELECT employee_id, ehc_year, request_status FROM ehc_master WHERE claim_id = ?',
        [voucher.claim_id]
      );
      if (ehcMaster) {
        if (ehcMaster.request_status !== 'SENT_TO_SAP') {
          await db.promise().query(
            "UPDATE ehc_master SET request_status = 'SENT_TO_SAP' WHERE claim_id = ?",
            [voucher.claim_id]
          );
        }

        const [latestTimeline] = await db.promise().query(
          'SELECT status FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ? ORDER BY id DESC LIMIT 1',
          [ehcMaster.employee_id, ehcMaster.ehc_year]
        );
        const isAlreadySent = latestTimeline && latestTimeline.length > 0 && latestTimeline[0].status === 'SENT_TO_SAP';

        if (!isAlreadySent) {
          await db.promise().query(
            `INSERT INTO ehc_status_history (employee_id, ehc_year, status, remarks, action_by, action_role) 
             VALUES (?, ?, 'SENT_TO_SAP', 'Voucher transmitted to SAP', ?, ?)`,
            [ehcMaster.employee_id, ehcMaster.ehc_year, req.user.username || 'FINANCE', req.user.role]
          );
        }
      }
    }

    return res.json({ message: 'Voucher successfully transmitted to SAP!', status: 'SENT_TO_SAP' });

  } catch (error) {
    console.error('Voucher Send to SAP Error:', error);
    return res.status(500).json({ message: 'Server error updating voucher status' });
  }
});

/**
 * @route   GET /api/vouchers
 * @desc    Get all generated vouchers (search and status filter supported)
 * @access  Private (FINANCE_PREPARER, ADMIN)
 */
router.get('/', verifyToken, authorizeRoles('FINANCE_PREPARER', 'ADMIN'), async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = `
      SELECT 
        v.*,
        e.employee_id,
        e.name AS employee_name,
        e.department AS sbu,
        c.claim_type,
        c.amount AS claim_amount,
        fin.employee_id AS assigned_finance_id,
        hr.employee_id AS assigned_hr_id
      FROM vouchers v
      JOIN claims c ON v.claim_id = c.id
      JOIN employees e ON c.employee_id = e.employee_id
      LEFT JOIN employees hr ON c.assigned_hr_id = hr.id
      LEFT JOIN employees fin ON c.assigned_finance_preparer_id = fin.id
    `;
    let params = [];
    let conditions = [];

    if (['FINANCE_PREPARER'].includes(req.user.role)) {
      conditions.push('(c.claim_type != "Health Checkup" OR c.assigned_finance_preparer_id = ?)');
      params.push(req.user.id);
    }

    if (status && status !== 'ALL') {
      conditions.push('v.status = ?');
      params.push(status);
    }

    if (search) {
      conditions.push('(v.voucher_number LIKE ? OR v.claim_id = ? OR v.payee_name LIKE ? OR e.name LIKE ? OR e.employee_id LIKE ?)');
      params.push(`%${search}%`, isNaN(parseInt(search)) ? -1 : parseInt(search), `%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    query += ' ORDER BY v.generated_at DESC';

    const [rows] = await db.promise().query(query, params);
    
    const formatted = rows.map(r => ({
      id: r.id,
      voucher_number: r.voucher_number,
      claim_id: r.claim_id,
      amount: parseFloat(r.voucher_amount),
      payment_destination: r.payment_destination,
      payee_name: r.payee_name,
      status: r.status,
      generated_date: r.generated_at,
      sap_reference: r.sap_reference,
      payment_date: r.payment_date,
      remarks: r.remarks,
      employee_id: r.employee_id,
      employee_name: r.employee_name,
      sbu: r.sbu,
      claim_type: r.claim_type,
      claim_amount: parseFloat(r.claim_amount),
      assigned_finance_id: r.assigned_finance_id || null,
      assigned_hr_id: r.assigned_hr_id || null
    }));

    return res.json(formatted);
  } catch (error) {
    console.error('Fetch Vouchers Error:', error);
    return res.status(500).json({ message: 'Server error retrieving vouchers' });
  }
});

/**
 * @route   GET /api/vouchers/:id
 * @desc    Get single voucher details by ID
 * @access  Private (FINANCE_PREPARER, ADMIN)
 */
router.get('/:id', verifyToken, authorizeRoles('FINANCE_PREPARER', 'ADMIN'), async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await db.promise().query(
      `SELECT 
        v.*,
        e.employee_id,
        e.name AS employee_name,
        e.department AS sbu,
        c.claim_type,
        c.amount AS claim_amount,
        fin.employee_id AS assigned_finance_id,
        hr.employee_id AS assigned_hr_id
      FROM vouchers v
      JOIN claims c ON v.claim_id = c.id
      JOIN employees e ON c.employee_id = e.employee_id
      LEFT JOIN employees hr ON c.assigned_hr_id = hr.id
      LEFT JOIN employees fin ON c.assigned_finance_preparer_id = fin.id
      WHERE v.id = ?`,
      [id]
    );
    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: 'Voucher not found' });
    }
    const r = rows[0];
    return res.json({
      id: r.id,
      voucher_number: r.voucher_number,
      claim_id: r.claim_id,
      amount: parseFloat(r.voucher_amount),
      payment_destination: r.payment_destination,
      payee_name: r.payee_name,
      status: r.status,
      generated_date: r.generated_at,
      sap_reference: r.sap_reference,
      payment_date: r.payment_date,
      remarks: r.remarks,
      employee_id: r.employee_id,
      employee_name: r.employee_name,
      sbu: r.sbu,
      claim_type: r.claim_type,
      claim_amount: parseFloat(r.claim_amount),
      assigned_finance_id: r.assigned_finance_id || null,
      assigned_hr_id: r.assigned_hr_id || null
    });
  } catch (error) {
    console.error('Fetch Voucher Detail Error:', error);
    return res.status(500).json({ message: 'Server error retrieving voucher details' });
  }
});

/**
 * @route   GET /api/vouchers/claim/:claimId
 * @desc    Get voucher details by associated claim ID
 * @access  Private (FINANCE_PREPARER, ADMIN)
 */
router.get('/claim/:claimId', verifyToken, authorizeRoles('FINANCE_PREPARER', 'ADMIN'), async (req, res) => {
  const { claimId } = req.params;
  try {
    const [rows] = await db.promise().query(
      `SELECT 
        v.*,
        e.employee_id,
        e.name AS employee_name,
        e.department AS sbu,
        c.claim_type,
        c.amount AS claim_amount,
        fin.employee_id AS assigned_finance_id,
        hr.employee_id AS assigned_hr_id
      FROM vouchers v
      JOIN claims c ON v.claim_id = c.id
      JOIN employees e ON c.employee_id = e.employee_id
      LEFT JOIN employees hr ON c.assigned_hr_id = hr.id
      LEFT JOIN employees fin ON c.assigned_finance_preparer_id = fin.id
      WHERE v.claim_id = ?`,
      [claimId]
    );
    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: 'Voucher not found for this claim' });
    }
    const r = rows[0];
    return res.json({
      id: r.id,
      voucher_number: r.voucher_number,
      claim_id: r.claim_id,
      amount: parseFloat(r.voucher_amount),
      payment_destination: r.payment_destination,
      payee_name: r.payee_name,
      status: r.status,
      generated_date: r.generated_at,
      sap_reference: r.sap_reference,
      payment_date: r.payment_date,
      remarks: r.remarks,
      employee_id: r.employee_id,
      employee_name: r.employee_name,
      sbu: r.sbu,
      claim_type: r.claim_type,
      claim_amount: parseFloat(r.claim_amount),
      assigned_finance_id: r.assigned_finance_id || null,
      assigned_hr_id: r.assigned_hr_id || null
    });
  } catch (error) {
    console.error('Fetch Voucher by Claim ID Error:', error);
    return res.status(500).json({ message: 'Server error retrieving voucher' });
  }
});

module.exports = router;
