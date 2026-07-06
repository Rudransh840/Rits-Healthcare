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

/**
 * @route   GET /api/finance/payment-history
 * @desc    Get live, paginated payment records joined from payments and claims
 * @access  Private (FINANCE_PREPARER, ADMIN)
 */
router.get('/payment-history', verifyToken, authorizeRoles('FINANCE_PREPARER', 'ADMIN'), async (req, res) => {
  const startTime = Date.now();
  try {
    // 1. Parse and validate pagination parameters
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;

    if (isNaN(page) || page < 1) {
      return res.status(400).json({ message: 'Invalid page parameter. Must be an integer >= 1.' });
    }
    if (isNaN(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ message: 'Invalid limit parameter. Must be an integer between 1 and 100.' });
    }

    // 2. Parse and validate sorting parameters
    const allowedSortColumns = ['payment_date', 'paid_amount', 'employee_name', 'hospital_name', 'voucher_number', 'payment_status'];
    const sortBy = req.query.sortBy || 'payment_date';
    const sortOrder = (req.query.sortOrder || 'DESC').toUpperCase();

    if (!allowedSortColumns.includes(sortBy)) {
      return res.status(400).json({ message: `Invalid sortBy column. Allowed values: ${allowedSortColumns.join(', ')}` });
    }
    if (sortOrder !== 'ASC' && sortOrder !== 'DESC') {
      return res.status(400).json({ message: 'Invalid sortOrder. Allowed values: ASC, DESC.' });
    }

    // 3. Build dynamic filters
    const whereConditions = [];
    const params = [];

    // status filter (exact match against payments.payment_status)
    if (req.query.status) {
      whereConditions.push('p.payment_status = ?');
      params.push(req.query.status);
    }

    // employee filter (partial match against employee_name or employee_id on vouchers)
    if (req.query.employee) {
      whereConditions.push('(v.employee_name LIKE ? OR v.employee_id LIKE ?)');
      const wildCard = `%${req.query.employee}%`;
      params.push(wildCard, wildCard);
    }

    // hospital filter (partial match against hospital_name on vouchers)
    if (req.query.hospital) {
      whereConditions.push('v.hospital_name LIKE ?');
      params.push(`%${req.query.hospital}%`);
    }

    // voucher filter (partial match against voucher_number on vouchers)
    if (req.query.voucher) {
      whereConditions.push('v.voucher_number LIKE ?');
      params.push(`%${req.query.voucher}%`);
    }

    // requestId filter (Claim ID reference, e.g. EHC-000348 or 348)
    if (req.query.requestId) {
      const claimFilter = req.query.requestId;
      let cleanId = claimFilter;
      if (claimFilter.toUpperCase().startsWith('EHC-')) {
        cleanId = parseInt(claimFilter.substring(4), 10);
      } else if (/^\d+$/.test(claimFilter)) {
        cleanId = parseInt(claimFilter, 10);
      } else {
        cleanId = NaN;
      }

      if (!isNaN(cleanId)) {
        whereConditions.push('p.claim_id = ?');
        params.push(cleanId);
      } else {
        // Force query to return empty set if invalid requestId string is passed
        whereConditions.push('1 = 0');
      }
    }

    // sapReference filter (partial match against sap_reference on vouchers)
    if (req.query.sapReference) {
      whereConditions.push('v.sap_reference LIKE ?');
      params.push(`%${req.query.sapReference}%`);
    }

    // date range filters
    if (req.query.dateFrom) {
      whereConditions.push('p.payment_date >= ?');
      params.push(req.query.dateFrom);
    }
    if (req.query.dateTo) {
      whereConditions.push('p.payment_date <= ?');
      params.push(`${req.query.dateTo} 23:59:59`);
    }

    // 4. Role-based filtering
    if (req.user.role === 'FINANCE_PREPARER') {
      whereConditions.push('c.assigned_finance_preparer_id = ?');
      params.push(req.user.id);
    }

    const whereClause = whereConditions.length > 0 ? ` WHERE ${whereConditions.join(' AND ')}` : '';

    // 5. Total Count Query (Calculate once)
    const countQuery = `
      SELECT COUNT(DISTINCT p.id) AS total
      FROM payments p
      JOIN claims c ON p.claim_id = c.id
      LEFT JOIN vouchers v ON v.claim_id = c.id
      ${whereClause}
    `;

    const [countRows] = await db.promise().query(countQuery, params);
    const total = countRows[0].total;

    // 6. Paginated Records Query
    let orderByCol = 'p.payment_date';
    if (sortBy === 'paid_amount') orderByCol = 'p.paid_amount';
    else if (sortBy === 'employee_name') orderByCol = 'v.employee_name';
    else if (sortBy === 'hospital_name') orderByCol = 'v.hospital_name';
    else if (sortBy === 'voucher_number') orderByCol = 'v.voucher_number';
    else if (sortBy === 'payment_status') orderByCol = 'p.payment_status';

    const orderClause = ` ORDER BY ${orderByCol} ${sortOrder}`;
    const offset = (page - 1) * limit;

    const selectQuery = `
      SELECT 
        c.id AS claim_id,
        v.voucher_number,
        v.employee_name,
        v.employee_id,
        v.hospital_name,
        COALESCE(v.payment_destination, c.payment_destination, 'EMPLOYEE') AS payment_destination,
        p.paid_amount,
        p.payment_date,
        p.payment_status,
        v.sap_reference,
        p.transaction_ref,
        v.remarks
      FROM payments p
      JOIN claims c ON p.claim_id = c.id
      LEFT JOIN vouchers v ON v.claim_id = c.id
      ${whereClause}
      ${orderClause}
      LIMIT ? OFFSET ?
    `;

    const selectParams = [...params, limit, offset];
    const [rows] = await db.promise().query(selectQuery, selectParams);

    // 7. Deterministic response formatting
    const data = rows.map(row => {
      const requestId = `EHC-${String(row.claim_id).padStart(6, '0')}`;
      
      let formattedPaymentDate = null;
      if (row.payment_date) {
        const d = new Date(row.payment_date);
        if (!isNaN(d.getTime())) {
          const yyyy = d.getFullYear();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          formattedPaymentDate = `${yyyy}-${mm}-${dd}`;
        }
      }

      return {
        requestId,
        voucherNumber: row.voucher_number || null,
        employeeName: row.employee_name || null,
        employeeId: row.employee_id || null,
        hospitalName: row.hospital_name || null,
        paymentDestination: row.payment_destination || 'EMPLOYEE',
        amount: row.paid_amount ? parseFloat(row.paid_amount) : 0,
        paymentDate: formattedPaymentDate,
        paymentStatus: row.payment_status || 'PENDING',
        sapReference: row.sap_reference || null,
        transactionReference: row.transaction_ref || null,
        remarks: row.remarks || null
      };
    });

    const totalPages = Math.ceil(total / limit);

    // 8. Execution Logging (excluding sensitive data)
    const duration = Date.now() - startTime;
    console.log(`[API REQUEST] GET /api/finance/payment-history - page: ${page}, limit: ${limit}, filters: ${JSON.stringify(req.query)}, exec_time: ${duration}ms`);

    return res.json({
      success: true,
      data,
      summary: {
        total,
        page,
        limit,
        totalPages
      }
    });

  } catch (error) {
    console.error('Fetch Payment History Error:', error);
    return res.status(500).json({ message: 'Server error retrieving payment history' });
  }
});

module.exports = router;
