const express = require('express');
const db = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const { lazyAssignUnassignedFinanceClaims } = require('../services/assignmentService');
const { getFinanceApprovedClaims } = require('../services/reportService');
const { generateAndSendExcel } = require('../services/excelService');

const router = express.Router();

/**
 * @route   GET /api/finance/payments
 * @desc    Get real claims and payments data joined with employee details
 * @access  Private (FINANCE, ADMIN)
 */
router.get('/payments', verifyToken, authorizeRoles('FINANCE_PREPARER', 'ADMIN'), async (req, res) => {
  try {
    if (req.user.role === 'FINANCE_PREPARER') {
      await lazyAssignUnassignedFinanceClaims();
    }

    let query = `
      SELECT 
        c.id AS claim_id,
        e.name AS employee_name,
        e.employee_id AS employee_code,
        c.claim_type AS claim_type,
        c.amount AS amount,
        c.hr_recommended_amount AS hr_recommended_amount,
        c.admissible_amount AS admissible_amount,
        c.status AS claim_status,
        p.payment_status AS payment_status,
        p.paid_amount AS paid_amount,
        p.payment_date AS payment_date,
        p.transaction_ref AS transaction_ref,
        c.created_at AS uploadDate,
        e.department AS sbu,
        p.payment_destination AS payment_destination,
        p.paid_to_name AS paid_to_name
      FROM claims c
      JOIN employees e ON c.employee_id = e.employee_id
      LEFT JOIN payments p ON c.id = p.claim_id
    `;
    let params = [];
    if (['FINANCE_PREPARER'].includes(req.user.role)) {
      query += ` WHERE c.status IN ('HR_APPROVED', 'FINANCE_REVIEW_PENDING','FINANCE_APPROVED', 'VOUCHER_GENERATED', 'SENT_TO_SAP', 'PAID', 'FINANCE_REJECTED', 'CLARIFICATION_REQUIRED', 'HR_CLARIFICATION_REQUIRED', 'REJECTED', 'EMPLOYEE_CLARIFICATION_REQUIRED', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED') AND c.assigned_finance_preparer_id = ?`;
      params.push(req.user.id);
    }
    query += ` ORDER BY c.created_at DESC`;

    const [rows] = await db.promise().query(query, params);
    res.json(rows);
  } catch (error) {
    console.error('Fetch Finance Payments Error:', error);
    res.status(500).json({ message: 'Server error fetching payment logs' });
  }
});


/**
 * @route   GET /api/finance/reports/my-approved-claims
 * @desc    Export claims assigned and approved by the logged-in Finance Preparer to Excel
 * @access  Private (FINANCE_PREPARER, ADMIN)
 */
router.get('/reports/my-approved-claims', verifyToken, authorizeRoles('FINANCE_PREPARER', 'ADMIN'), async (req, res) => {
  try {
    const { fromDate, toDate } = req.query;
    const report = await getFinanceApprovedClaims({ fromDate, toDate }, req.user);
    
    if (!report.sheets || report.sheets[0].rows.length === 0) {
      return res.status(200).json({ empty: true, message: 'No approved claims were found for the selected date range.' });
    }
    
    await generateAndSendExcel(res, report.filename, report.sheets);
  } catch (error) {
    console.error('Export Finance Approved Claims Error:', error);
    res.status(500).json({ message: 'Server error generating claims export' });
  }
});

module.exports = router;
