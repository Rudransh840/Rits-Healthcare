const express = require('express');
const db = require('../config/db');
const { sendEmail } = require('../utils/emailService');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const { verifyClaimOwnership } = require('../middleware/claimOwnership');
const sapService = require('../services/sapService');

const router = express.Router();

/**
 * @route   POST /api/sap/send-voucher
 * @desc    Transmit voucher data to SAP integration service
 * @access  Private (FINANCE_PREPARER, ADMIN)
 */
router.post('/send-voucher', verifyToken, authorizeRoles('FINANCE_PREPARER', 'ADMIN'), verifyClaimOwnership, async (req, res) => {
  const { voucherId } = req.body;

  if (!voucherId) {
    return res.status(400).json({ message: 'Missing voucherId in request body.' });
  }

  try {
    // 1. Fetch voucher details
    const [vouchers] = await db.promise().query('SELECT * FROM vouchers WHERE id = ?', [voucherId]);
    if (!vouchers || vouchers.length === 0) {
      return res.status(404).json({ message: 'Voucher not found.' });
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
 * @route   POST /api/sap/payment-update
 * @desc    Callback endpoint for SAP to confirm external payment processing
 * @access  Public (Called by SAP)
 */
router.post('/payment-update', async (req, res) => {
  const { voucher_number, sap_reference, status, payment_date } = req.body;

  // 1. Validate payload
  if (!voucher_number || !sap_reference || !status || !payment_date) {
    return res.status(400).json({ message: 'Missing required fields in payload.' });
  }

  try {
    // 2. Fetch voucher details
    const [vouchers] = await db.promise().query('SELECT * FROM vouchers WHERE voucher_number = ?', [voucher_number]);
    if (!vouchers || vouchers.length === 0) {
      return res.status(404).json({ message: `Voucher ${voucher_number} not found.` });
    }
    const voucher = vouchers[0];

    // 3. Ignore duplicate callbacks
    if (voucher.status === 'PAID') {
      return res.json({ message: 'Voucher payment has already been updated to PAID.' });
    }

    if (status.toUpperCase() !== 'PAID') {
      return res.status(400).json({ message: 'This endpoint currently only processes PAID status updates.' });
    }

    const claimId = voucher.claim_id;
    const formattedPaymentDate = new Date(payment_date);

    // 4. Retrieve claim and employee details for email notification
    const [claimDetails] = await db.promise().query(
      `SELECT c.id AS claim_id, c.claim_type, c.employee_id, e.email, e.name AS employee_name
       FROM claims c
       JOIN employees e ON c.employee_id = e.employee_id
       WHERE c.id = ?`,
      [claimId]
    );

    // 5. Update vouchers table status, sap_reference, and payment_date
    await db.promise().query(
      'UPDATE vouchers SET status = "PAID", sap_reference = ?, payment_date = ? WHERE id = ?',
      [sap_reference, formattedPaymentDate, voucher.id]
    );

    // 6. Update claims table status to PAID
    await db.promise().query(
      'UPDATE claims SET status = "PAID", current_owner = "NONE" WHERE id = ?',
      [claimId]
    );

    // 7. Update or insert payments table record
    const [existingPayments] = await db.promise().query('SELECT id FROM payments WHERE claim_id = ?', [claimId]);
    if (existingPayments && existingPayments.length > 0) {
      // Update existing record
      await db.promise().query(
        `UPDATE payments 
         SET payment_status = 'PAID', 
             transaction_ref = ?, 
             payment_date = ?, 
             payment_destination = ?, 
             paid_to_name = ? 
         WHERE claim_id = ?`,
        [sap_reference, formattedPaymentDate, voucher.payment_destination, voucher.payee_name, claimId]
      );
    } else {
      // Insert new record
      await db.promise().query(
        `INSERT INTO payments (claim_id, paid_amount, payment_status, transaction_ref, payment_destination, paid_to_name, payment_date) 
         VALUES (?, ?, 'PAID', ?, ?, ?, ?)`,
        [claimId, voucher.voucher_amount, sap_reference, voucher.payment_destination, voucher.payee_name, formattedPaymentDate]
      );
    }

    // 8. Create approval history and audit log entries
    const systemUserId = 1; // System agent identifier
    await db.promise().query(
      'INSERT INTO approvals (claim_id, approver_id, approver_role, action_taken, remarks, old_status, new_status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        claimId,
        systemUserId,
        'SYSTEM',
        'PAYMENT_RELEASED',
        `Payment confirmed by SAP. Reference: ${sap_reference}`,
        voucher.status,
        'PAID'
      ]
    );

    await db.promise().query(
      'INSERT INTO audit_logs (employee_id, action, entity_type, entity_id, description) VALUES (?, ?, ?, ?, ?)',
      [
        systemUserId,
        'PAYMENT_RELEASED',
        'CLAIM',
        claimId,
        `Payment confirmed by SAP for Voucher: ${voucher_number}. Ref: ${sap_reference}`
      ]
    );

    if (claimDetails && claimDetails.length > 0 && claimDetails[0].claim_type === 'Health Checkup') {
      const [[ehcMaster]] = await db.promise().query(
        'SELECT employee_id, ehc_year, request_status FROM ehc_master WHERE claim_id = ?',
        [claimId]
      );
      if (ehcMaster) {
        if (ehcMaster.request_status !== 'PAID') {
          await db.promise().query(
            "UPDATE ehc_master SET request_status = 'PAID' WHERE claim_id = ?",
            [claimId]
          );
        }

        const [existingPaid] = await db.promise().query(
          "SELECT id FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ? AND status = 'PAID'",
          [ehcMaster.employee_id, ehcMaster.ehc_year]
        );
        if (existingPaid.length === 0) {
          await db.promise().query(
            `INSERT INTO ehc_status_history (employee_id, ehc_year, status, remarks, action_by, action_role) 
             VALUES (?, ?, 'PAID', 'Payment released successfully', 'SYSTEM', 'SYSTEM')`,
            [ehcMaster.employee_id, ehcMaster.ehc_year]
          );
        }
      }
    }

    // 9. Send email notification to employee
    if (claimDetails && claimDetails.length > 0) {
      const employee = claimDetails[0];
      if (employee.email) {
        const formattedAmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(voucher.voucher_amount);
        const emailSubject = 'Payment Released Successfully';
        const emailHtml = `
          <p>Dear <strong>${employee.employee_name}</strong>,</p>
          <p>We are pleased to inform you that your medical reimbursement claim payment has been processed and released successfully by SAP.</p>
          <p><strong>Payment Details:</strong></p>
          <ul>
            <li><strong>Claim Number:</strong> EHC-${String(claimId).padStart(6, '0')}</li>
            <li><strong>Voucher Number:</strong> ${voucher_number}</li>
            <li><strong>SAP Reference:</strong> ${sap_reference}</li>
            <li><strong>Payment Amount:</strong> ${formattedAmt}</li>
            <li><strong>Payment Date:</strong> ${formattedPaymentDate.toLocaleDateString('en-IN')}</li>
          </ul>
          <br/>
          <p>Regards,<br/><strong>Finance & Accounts Department</strong><br/>RITES Healthcare</p>
        `;

        // Send email asynchronously and log outcome
        sendEmail(employee.email, emailSubject, emailHtml)
          .then(sent => {
            if (sent) {
              console.log(`[SAP CALLBACK] Payment released notification email sent to ${employee.email}`);
            } else {
              console.warn(`[SAP CALLBACK] Failed to send email to ${employee.email}`);
            }
          })
          .catch(err => {
            console.error('[SAP CALLBACK] Email delivery error:', err.message);
          });
      }
    }

    return res.json({ message: 'Payment status updated successfully and notification triggered!' });

  } catch (error) {
    console.error('SAP Payment Update Error:', error);
    return res.status(500).json({ message: 'Server error processing SAP payment update' });
  }
});

module.exports = router;
