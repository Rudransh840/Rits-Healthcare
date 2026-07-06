const express = require('express');
const db = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const { verifyClaimOwnership } = require('../middleware/claimOwnership');
const notificationService = require('../services/notificationService');
const NOTIFICATION_TYPES = require('../constants/notificationTypes');
const notificationRouteBuilder = require('../utils/notificationRouteBuilder');

const router = express.Router();

/**
 * @route   POST /api/vouchers/generate/:claimId
 * @desc    Generate a payment voucher after Finance Review (fallback manually)
 * @access  Private (FINANCE_PREPARER, ADMIN)
 */
router.post('/generate/:claimId', verifyToken, authorizeRoles('FINANCE_PREPARER', 'ADMIN'), verifyClaimOwnership, async (req, res) => {
  const { claimId } = req.params;
  const { remarks } = req.body;

  const connection = await db.promise().getConnection();
  try {
    await connection.beginTransaction();

    // 1. Validate Claim Exists
    const [claims] = await connection.query('SELECT * FROM claims WHERE id = ? FOR UPDATE', [claimId]);
    if (!claims || claims.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ message: 'Claim not found' });
    }
    const claim = claims[0];

    // 2. Validate Claim Status = FINANCE_APPROVED / HR_APPROVED / etc.
    if (!['FINANCE_APPROVED', 'HR_APPROVED', 'FINANCE_REVIEW_PENDING'].includes(claim.status)) {
      await connection.rollback();
      connection.release();
      return res.status(400).json({ message: `Voucher can only be generated for active claims. Current status: ${claim.status}` });
    }

    // 3. Validate Voucher not already generated for this claim
    const [existingVouchers] = await connection.query(
      'SELECT id, voucher_number, voucher_amount, payment_destination, payee_name, status, generated_at FROM vouchers WHERE claim_id = ? FOR UPDATE', 
      [claimId]
    );
    if (existingVouchers && existingVouchers.length > 0) {
      await connection.rollback();
      connection.release();
      return res.status(200).json({
        voucher_number: existingVouchers[0].voucher_number,
        claim_id: parseInt(claimId, 10),
        amount: parseFloat(existingVouchers[0].voucher_amount),
        payment_destination: existingVouchers[0].payment_destination,
        payee_name: existingVouchers[0].payee_name,
        status: existingVouchers[0].status,
        generated_date: existingVouchers[0].generated_at
      });
    }

    // 4. Generate unique voucher number in VCH-YYYY-EMPID format
    const year = new Date().getFullYear();
    if (!claim.employee_id) {
      await connection.rollback();
      connection.release();
      return res.status(400).json({ message: 'Employee ID missing while generating voucher' });
    }
    const voucherNumber = `VCH-${year}-${claim.employee_id}`;

    // Get claim details for voucher
    const amount = claim.admissible_amount || claim.hr_recommended_amount || claim.amount || 0;
    const paymentDestination = claim.payment_destination || 'EMPLOYEE';
    
    // Fetch employee name
    const [[empRow]] = await connection.query(
      'SELECT name FROM employees WHERE employee_id = ?',
      [claim.employee_id]
    );
    const employeeName = empRow ? empRow.name : 'Employee';

    // Fetch hospital name
    let hospitalName = claim.hospital_name;
    if (!hospitalName && claim.hospital_id) {
      const [[hospRow]] = await connection.query(
        'SELECT hospital_name FROM hospitals WHERE id = ?',
        [claim.hospital_id]
      );
      if (hospRow) hospitalName = hospRow.hospital_name;
    }
    if (!hospitalName) hospitalName = 'Assigned Hospital';

    const payeeName = paymentDestination === 'HOSPITAL' ? hospitalName : employeeName;

    // Lookup preparer name
    let approverName = req.user.username;
    const [[approverRow]] = await connection.query(
      'SELECT name FROM employees WHERE id = ?',
      [req.user.id]
    );
    if (approverRow && approverRow.name) {
      approverName = approverRow.name;
    }

    // 5. Create voucher record in DB with full financial snapshot
    const [voucherInsert] = await connection.query(
      `INSERT INTO vouchers (
        claim_id, voucher_number, voucher_amount, payment_destination, payee_name, 
        status, generated_by, remarks, employee_id, employee_name, 
        hospital_name, approved_amount, claim_amount, finance_preparer, 
        voucher_status, generated_by_finance_id
      ) VALUES (?, ?, ?, ?, ?, 'GENERATED', ?, ?, ?, ?, ?, ?, ?, ?, 'GENERATED', ?)`,
      [
        claimId, 
        voucherNumber, 
        amount, 
        paymentDestination, 
        payeeName, 
        req.user.id, 
        remarks || 'Voucher manual generation.',
        claim.employee_id,
        employeeName,
        hospitalName,
        amount,
        claim.amount,
        approverName,
        req.user.employee_id
      ]
    );
    const voucherId = voucherInsert.insertId;

    // 6. Update claim voucher_number, voucher_id, and status
    await connection.query(
      'UPDATE claims SET status = "VOUCHER_GENERATED", voucher_number = ?, voucher_id = ? WHERE id = ?',
      [voucherNumber, voucherId, claimId]
    );

    // 7. Create approvals and audit logs entry
    await connection.query(
      'INSERT INTO approvals (claim_id, approver_id, approver_role, action_taken, remarks, old_status, new_status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [claimId, req.user.id, req.user.role, 'VOUCHER_GENERATED', remarks || 'Voucher generated successfully.', claim.status, 'VOUCHER_GENERATED']
    );

    await connection.query(
      'INSERT INTO audit_logs (employee_id, action, entity_type, entity_id, description) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'VOUCHER_GENERATED', 'CLAIM', claimId, `Voucher ${voucherNumber} generated manually by Finance Preparer.`]
    );

    // Update EHC Master if Health Checkup claim
    if (claim.claim_type === 'Health Checkup') {
      const currentYear = new Date().getFullYear();
      await connection.query(
        `UPDATE ehc_master SET request_status = 'VOUCHER_GENERATED' WHERE claim_id = ?`,
        [claimId]
      );
      await connection.query(
        `INSERT INTO ehc_status_history (employee_id, ehc_year, status, remarks, action_by, action_role) 
         VALUES (?, ?, 'VOUCHER_GENERATED', ?, ?, ?)`,
        [claim.employee_id, currentYear, remarks || 'Voucher generated successfully.', req.user.username || 'FINANCE', req.user.role]
      );
    }

    await connection.commit();
    connection.release();

    // Trigger Notification asynchronously
    if (empRow && empRow.id) {
      notificationService.createNotification({
        recipientId: empRow.id,
        claimId: claimId,
        notificationType: NOTIFICATION_TYPES.VOUCHER_GENERATED,
        title: 'Voucher Generated',
        message: `Voucher ${voucherNumber} has been generated for claim ID ${claimId}.`,
        actionUrl: notificationRouteBuilder.buildEmployeeClaimUrl(claimId)
      });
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
    await connection.rollback();
    connection.release();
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
    // 1. Fetch voucher details
    const [vouchers] = await db.promise().query('SELECT * FROM vouchers WHERE id = ?', [voucherId]);
    if (!vouchers || vouchers.length === 0) {
      return res.status(404).json({ message: 'Voucher not found' });
    }
    const voucher = vouchers[0];

    // 2. Idempotency and Status Validation
    if (voucher.status === 'SENT_TO_SAP') {
      return res.status(409).json({ message: 'Voucher already sent to SAP.' });
    }
    if (voucher.status !== 'GENERATED') {
      return res.status(400).json({ message: `Voucher is not in GENERATED state. Current status: ${voucher.status}.` });
    }

    // 3. Construct voucher transmission payload
    const voucherPayload = {
      voucher_id: voucher.id,
      voucher_number: voucher.voucher_number,
      voucher_amount: voucher.voucher_amount,
      payee_name: voucher.payee_name,
      payment_destination: voucher.payment_destination,
      claim_id: voucher.claim_id
    };

    // 4. Send to SAP (Transaction-Free step - outside SQL transaction)
    let transmissionResult;
    try {
      const sapService = require('../services/sapService');
      transmissionResult = await sapService.sendVoucher(voucherPayload);
    } catch (sapError) {
      // Failure does NOT change database, returns 502 Bad Gateway
      return res.status(502).json({
        success: false,
        message: 'SAP transmission failed: ' + sapError.message
      });
    }

    const { sapReference, correlationId } = transmissionResult;

    // 5. Database update inside a transaction
    const connection = await db.promise().getConnection();
    try {
      await connection.beginTransaction();

      // Lock voucher for update and re-verify status to be absolutely concurrent-safe
      const [lockVouchers] = await connection.query('SELECT status FROM vouchers WHERE id = ? FOR UPDATE', [voucherId]);
      if (lockVouchers[0].status !== 'GENERATED') {
        await connection.rollback();
        connection.release();
        return res.status(409).json({ message: 'Voucher status changed concurrently.' });
      }

      // Update voucher status, sap_reference, sap_sent_at, sap_sent_by
      await connection.query(
        `UPDATE vouchers 
         SET status = 'SENT_TO_SAP', 
             voucher_status = 'SENT_TO_SAP', 
             sap_sent_at = CURRENT_TIMESTAMP, 
             sap_sent_by = ?,
             sap_reference = ? 
         WHERE id = ?`, 
        [req.user.employee_id, sapReference, voucherId]
      );

      // Log approvals and audit logs
      await connection.query(
        'INSERT INTO approvals (claim_id, approver_id, approver_role, action_taken, remarks, old_status, new_status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [voucher.claim_id, req.user.id, req.user.role, 'SENT_TO_SAP', `Voucher sent to SAP for payment processing. Correlation ID: ${correlationId}`, 'VOUCHER_GENERATED', 'SENT_TO_SAP']
      );

      await connection.query(
        'INSERT INTO audit_logs (employee_id, action, entity_type, entity_id, description) VALUES (?, ?, ?, ?, ?)',
        [req.user.id, 'SENT_TO_SAP', 'CLAIM', voucher.claim_id, `Voucher ${voucher.voucher_number} marked as transmitted to SAP. Ref: ${sapReference}`]
      );

      await connection.commit();
      connection.release();

      // Trigger Notification for employee (outside transaction)
      try {
        const [[claim]] = await db.promise().query(
          'SELECT employee_id FROM claims WHERE id = ?',
          [voucher.claim_id]
        );
        if (claim) {
          const [[empDetails]] = await db.promise().query(
            'SELECT id FROM employees WHERE employee_id = ?',
            [claim.employee_id]
          );
          if (empDetails && empDetails.id) {
            const { createNotification } = require('../services/notificationService');
            const { NOTIFICATION_TYPES, notificationRouteBuilder } = require('../utils/notificationHelper');
            createNotification({
              recipientId: empDetails.id,
              claimId: voucher.claim_id,
              notificationType: NOTIFICATION_TYPES.PAYMENT_RELEASED,
              title: 'Voucher Sent to SAP',
              message: 'Your claim voucher has been sent to SAP for payment processing.',
              actionUrl: notificationRouteBuilder.buildEmployeeClaimUrl(voucher.claim_id)
            });
          }
        }
      } catch (notifyErr) {
        console.error('Failed to trigger employee notification:', notifyErr);
      }

      // Return consistent success response contract
      return res.status(200).json({
        success: true,
        message: 'Voucher successfully sent to SAP.',
        voucherId: voucher.id,
        voucherStatus: 'SENT_TO_SAP',
        sapReference,
        correlationId
      });

    } catch (dbError) {
      await connection.rollback();
      connection.release();
      console.error('Database transaction failed during send-voucher updates:', dbError);
      return res.status(500).json({ message: 'Internal server error committing transmission records.' });
    }

  } catch (error) {
    console.error('Send to SAP Error:', error);
    return res.status(500).json({ message: 'Server error processing send-voucher request.' });
  }
});

/**
 * @route   GET /api/vouchers/counts
 * @desc    Get counts of generated and sent to SAP vouchers for tab badges
 * @access  Private (FINANCE_PREPARER, ADMIN)
 */
router.get('/counts', verifyToken, authorizeRoles('FINANCE_PREPARER', 'ADMIN'), async (req, res) => {
  try {
    const isCtrlAdmin = req.user.role === 'ADMIN';
    let query = `
      SELECT 
        COALESCE(SUM(CASE WHEN v.status = 'GENERATED' THEN 1 ELSE 0 END), 0) AS generatedCount,
        COALESCE(SUM(CASE WHEN v.status = 'SENT_TO_SAP' THEN 1 ELSE 0 END), 0) AS sapCount
      FROM vouchers v
      JOIN claims c ON v.claim_id = c.id
    `;
    let params = [];
    if (!isCtrlAdmin) {
      query += ' WHERE c.assigned_finance_preparer_id = ?';
      params.push(req.user.id);
    }
    const [[counts]] = await db.promise().query(query, params);
    return res.json({
      generated: counts.generatedCount,
      sentToSap: counts.sapCount
    });
  } catch (error) {
    console.error('Fetch Voucher Counts Error:', error);
    return res.status(500).json({ message: 'Server error retrieving voucher counts' });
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

    if (req.user.role === 'FINANCE_PREPARER') {
      conditions.push('c.assigned_finance_preparer_id = ?');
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
