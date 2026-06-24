const express = require('express');
const db = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/dashboard/hr-summary
 * Operational live data for HR Dashboard
 */
router.get('/hr-summary', verifyToken, authorizeRoles('HR', 'ADMIN'), async (req, res) => {
  try {
    const isCtrlAdmin = req.user.role === 'ADMIN';
    const loggedInHr = req.user.employee_id;
    // Support querying specific HR workload if admin (Correction 6)
    const targetHrId = isCtrlAdmin ? (req.query.hrId || null) : loggedInHr;

    // 1. Fetch claims count for each card metric
    const [assigned] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?))`,
      [targetHrId, targetHrId]
    );

    const [pending] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       WHERE c.status IN ('PENDING', 'HR_VERIFICATION_PENDING') 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?))`,
      [targetHrId, targetHrId]
    );

    const [waiting] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       WHERE c.status = 'WAITING_DOCUMENT_UPLOAD' 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?))`,
      [targetHrId, targetHrId]
    );

    const [submitted] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       WHERE c.status = 'DOCUMENTS_SUBMITTED' 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?))`,
      [targetHrId, targetHrId]
    );

    const [clarifications] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       WHERE c.status IN ('HR_CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED', 'CLARIFICATION_REQUIRED') 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?))`,
      [targetHrId, targetHrId]
    );

    const [approved] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       WHERE c.status IN ('APPROVED', 'FINANCE_REVIEW_PENDING', 'VOUCHER_GENERATED', 'SENT_TO_SAP', 'PAID') 
         AND MONTH(c.created_at) = MONTH(CURRENT_DATE()) AND YEAR(c.created_at) = YEAR(CURRENT_DATE()) 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?))`,
      [targetHrId, targetHrId]
    );

    const [rejected] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       WHERE c.status IN ('REJECTED', 'HR_REJECTED', 'FINANCE_REJECTED') 
         AND MONTH(c.created_at) = MONTH(CURRENT_DATE()) AND YEAR(c.created_at) = YEAR(CURRENT_DATE()) 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?))`,
      [targetHrId, targetHrId]
    );

    const [claimsValue] = await db.promise().query(
      `SELECT COALESCE(SUM(claim_value), 0) AS value
       FROM (
         SELECT c.id,
           MAX(COALESCE(c.admissible_amount, c.hr_recommended_amount, c.amount, 0)) AS claim_value
         FROM claims c
         LEFT JOIN ehc_master m ON c.id = m.claim_id
         WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?))
         GROUP BY c.id
       ) x`,
      [targetHrId, targetHrId]
    );

    const [avgTime] = await db.promise().query(
      `SELECT COALESCE(AVG(TIMESTAMPDIFF(SECOND, raised_at, actioned_at)) / 86400.0, 0) AS avg_days
       FROM (
         SELECT m.employee_id, m.ehc_year, MIN(r.created_at) AS raised_at, MIN(a.created_at) AS actioned_at
         FROM ehc_master m
         JOIN ehc_status_history r ON m.employee_id = r.employee_id AND m.ehc_year = r.ehc_year AND r.status = 'REQUEST_RAISED'
         JOIN ehc_status_history a ON m.employee_id = a.employee_id AND m.ehc_year = a.ehc_year AND a.status IN ('HR_APPROVED', 'HR_VERIFICATION_PENDING')
         WHERE (? IS NULL OR m.assigned_hr_id = ?)
         GROUP BY m.employee_id, m.ehc_year
       ) t`,
      [targetHrId, targetHrId]
    );

    // 2. Fetch chart datasets (all strictly filtered by HR ID if not admin)
    // Claims by Status
    const [statusRows] = await db.promise().query(
      `SELECT c.status, COUNT(DISTINCT c.id) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?)) 
       GROUP BY c.status`,
      [targetHrId, targetHrId]
    );

    // Claims by Month (current year)
    const [monthRows] = await db.promise().query(
      `SELECT MONTHNAME(c.created_at) AS name, MONTH(c.created_at) AS month_num, COUNT(DISTINCT c.id) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?)) AND YEAR(c.created_at) = YEAR(CURRENT_DATE())
       GROUP BY MONTHNAME(c.created_at), MONTH(c.created_at) 
       ORDER BY month_num`,
      [targetHrId, targetHrId]
    );

    // Hospital Distribution
    const [hospRows] = await db.promise().query(
      `SELECT COALESCE(c.hospital_name, h.hospital_name, 'Unknown') AS name, COUNT(DISTINCT c.id) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       LEFT JOIN hospitals h ON c.hospital_id = h.id
       WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?))
       GROUP BY COALESCE(c.hospital_name, h.hospital_name, 'Unknown')
       ORDER BY count DESC`,
      [targetHrId, targetHrId]
    );

    // Department Distribution
    const [deptRows] = await db.promise().query(
      `SELECT COALESCE(e.department, 'Unknown') AS name, COUNT(DISTINCT c.id) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       JOIN employees e ON c.employee_id = e.employee_id
       WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?))
       GROUP BY COALESCE(e.department, 'Unknown')
       ORDER BY count DESC`,
      [targetHrId, targetHrId]
    );

    // 3. Fetch active claims workload
    const [workloadClaims] = await db.promise().query(
      `SELECT c.id, c.status, c.claim_type, c.amount, c.created_at, e.name AS employee_name, e.department, COALESCE(c.hospital_name, h.hospital_name, 'N/A') AS hospital_name, m.request_scope
       FROM claims c
       LEFT JOIN ehc_master m ON c.id = m.claim_id
       JOIN employees e ON c.employee_id = e.employee_id
       LEFT JOIN hospitals h ON c.hospital_id = h.id
       WHERE c.status IN ('PENDING', 'WAITING_DOCUMENT_UPLOAD', 'DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING', 'CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED', 'HR_CLARIFICATION_REQUIRED')
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?))`,
      [targetHrId, targetHrId]
    );

    // 4. Admin Workload breakdown for future Admin Workload Dashboard (Correction 6)
    let hrWorkloads = [];
    if (isCtrlAdmin) {
      const [hrRows] = await db.promise().query(
        `SELECT m.assigned_hr_id AS hr_id, COUNT(*) AS count
         FROM claims c
         LEFT JOIN ehc_master m ON c.id = m.claim_id
         WHERE m.assigned_hr_id IS NOT NULL AND m.assigned_hr_id != ''
         GROUP BY m.assigned_hr_id`
      );
      hrWorkloads = hrRows;
    }

    console.log('HR Dashboard Summary Generated Successfully');
    res.json({
      cards: {
        assignedRequests: assigned[0].count,
        pendingApprovals: pending[0].count,
        waitingDocuments: waiting[0].count,
        documentsSubmitted: submitted[0].count,
        clarificationsRaised: clarifications[0].count,
        approvedThisMonth: approved[0].count,
        rejectedThisMonth: rejected[0].count,
        claimsValue: parseFloat(claimsValue[0].value),
        avgProcessingTime: parseFloat(Number(avgTime[0].avg_days).toFixed(1))
      },
      charts: {
        claimsByStatus: statusRows,
        claimsByMonth: monthRows,
        hospitalDistribution: hospRows,
        departmentDistribution: deptRows
      },
      workloadClaims,
      hrWorkloads
    });

  } catch (error) {
    console.error('HR Summary Dashboard API Error:', error);
    res.status(500).json({ message: 'Server error retrieving HR dashboard summary' });
  }
});

/**
 * GET /api/dashboard/finance-summary
 * Operational live data for Finance Dashboard
 */
router.get('/finance-summary', verifyToken, authorizeRoles('FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN'), async (req, res) => {
  try {
    const isCtrlAdmin = req.user.role === 'ADMIN';
    const loggedInFinance = req.user.employee_id;
    // Support querying specific Finance workload if admin (Correction 6)
    const targetFinanceId = isCtrlAdmin ? (req.query.financeId || null) : loggedInFinance;

    // 1. Fetch claims count for each card metric
    const [pending] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       WHERE c.status = 'FINANCE_REVIEW_PENDING' 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_finance_id = ?))`,
      [targetFinanceId, targetFinanceId]
    );

    const [vouchers] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       WHERE c.status = 'VOUCHER_GENERATED' 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_finance_id = ?))`,
      [targetFinanceId, targetFinanceId]
    );

    const [sap] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       WHERE c.status = 'SENT_TO_SAP' 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_finance_id = ?))`,
      [targetFinanceId, targetFinanceId]
    );

    const [payments] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       LEFT JOIN ehc_master m ON c.id = m.claim_id 
       WHERE c.status = 'PAID' 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_finance_id = ?))`,
      [targetFinanceId, targetFinanceId]
    );

    const [pendingValue] = await db.promise().query(
      `SELECT COALESCE(SUM(resolved_amount), 0) AS value
       FROM (
         SELECT c.id,
           COALESCE(
             (SELECT SUM(v.voucher_amount) FROM vouchers v WHERE v.claim_id = c.id),
             c.admissible_amount,
             c.hr_recommended_amount,
             c.amount,
             0
           ) AS resolved_amount
         FROM claims c
         LEFT JOIN ehc_master m ON c.id = m.claim_id
         WHERE c.status IN ('FINANCE_REVIEW_PENDING', 'VOUCHER_GENERATED', 'SENT_TO_SAP')
           AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_finance_id = ?))
       ) t`,
      [targetFinanceId, targetFinanceId]
    );

    const [totalValue] = await db.promise().query(
      `SELECT COALESCE(SUM(resolved_amount), 0) AS value
       FROM (
         SELECT c.id,
           COALESCE(
             (SELECT SUM(p.paid_amount) FROM payments p WHERE p.claim_id = c.id),
             (SELECT SUM(v.voucher_amount) FROM vouchers v WHERE v.claim_id = c.id),
             c.admissible_amount,
             c.hr_recommended_amount,
             c.amount,
             0
           ) AS resolved_amount
         FROM claims c
         LEFT JOIN ehc_master m ON c.id = m.claim_id
         WHERE c.status = 'PAID'
           AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_finance_id = ?))
       ) t`,
      [targetFinanceId, targetFinanceId]
    );

    // 2. Fetch Finance Chart datasets (strictly filtered by Finance ID if not admin)
    // Monthly Payment Trend
    const [paymentTrendRows] = await db.promise().query(
      `SELECT MONTHNAME(p.payment_date) AS name, MONTH(p.payment_date) AS month_num, SUM(p.paid_amount) AS amount
       FROM claims c
       LEFT JOIN ehc_master m ON c.id = m.claim_id
       JOIN payments p ON c.id = p.claim_id
       WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_finance_id = ?)) AND YEAR(p.payment_date) = YEAR(CURRENT_DATE())
       GROUP BY MONTHNAME(p.payment_date), MONTH(p.payment_date)
       ORDER BY month_num`,
      [targetFinanceId, targetFinanceId]
    );

    // Voucher Generation Trend
    const [voucherTrendRows] = await db.promise().query(
      `SELECT MONTHNAME(v.generated_at) AS name, MONTH(v.generated_at) AS month_num, COUNT(*) AS count
       FROM claims c
       LEFT JOIN ehc_master m ON c.id = m.claim_id
       JOIN vouchers v ON c.id = v.claim_id
       WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_finance_id = ?)) AND YEAR(v.generated_at) = YEAR(CURRENT_DATE())
       GROUP BY MONTHNAME(v.generated_at), MONTH(v.generated_at)
       ORDER BY month_num`,
      [targetFinanceId, targetFinanceId]
    );

    // Hospital Payment Distribution
    const [hospRows] = await db.promise().query(
      `SELECT name, SUM(resolved_amount) AS value
       FROM (
         SELECT COALESCE(h.hospital_name, 'Unknown') AS name,
           COALESCE(
             (SELECT SUM(p.paid_amount) FROM payments p WHERE p.claim_id = c.id),
             (SELECT SUM(v.voucher_amount) FROM vouchers v WHERE v.claim_id = c.id),
             c.admissible_amount,
             c.hr_recommended_amount,
             c.amount,
             0
           ) AS resolved_amount
         FROM claims c
         LEFT JOIN ehc_master m ON c.id = m.claim_id
         LEFT JOIN hospitals h ON c.hospital_id = h.id
         WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_finance_id = ?))
       ) t
       GROUP BY name
       ORDER BY value DESC`,
      [targetFinanceId, targetFinanceId]
    );

    // 3. Fetch active claims workload
    const [workloadClaims] = await db.promise().query(
      `SELECT c.id, c.status, c.claim_type, c.amount, c.created_at, e.name AS employee_name, e.department, h.hospital_name,
              v.voucher_amount, p.paid_amount
       FROM claims c
       LEFT JOIN ehc_master m ON c.id = m.claim_id
       JOIN employees e ON c.employee_id = e.employee_id
       LEFT JOIN hospitals h ON c.hospital_id = h.id
       LEFT JOIN vouchers v ON c.id = v.claim_id
       LEFT JOIN payments p ON c.id = p.claim_id
       WHERE c.status IN ('HR_APPROVED', 'FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', 'FINANCE_CHECKER_PENDING', 'VOUCHER_GENERATED', 'SENT_TO_SAP', 'PAID')
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR m.assigned_finance_id = ?))`,
      [targetFinanceId, targetFinanceId]
    );

    // 4. Admin Workload breakdown for future Admin Workload Dashboard (Correction 6)
    let financeWorkloads = [];
    if (isCtrlAdmin) {
      const [finRows] = await db.promise().query(
        `SELECT m.assigned_finance_id AS finance_id, COUNT(*) AS count
         FROM claims c
         JOIN ehc_master m ON c.id = m.claim_id
         WHERE m.assigned_finance_id IS NOT NULL AND m.assigned_finance_id != ''
         GROUP BY m.assigned_finance_id`
      );
      financeWorkloads = finRows;
    }

    res.json({
      cards: {
        pendingReviews: pending[0].count,
        vouchersGenerated: vouchers[0].count,
        sentToSap: sap[0].count,
        paymentsReleased: payments[0].count,
        pendingPaymentValue: parseFloat(pendingValue[0].value),
        totalPaymentValue: parseFloat(totalValue[0].value)
      },
      charts: {
        monthlyPaymentTrend: paymentTrendRows,
        voucherGenerationTrend: voucherTrendRows,
        hospitalPaymentDistribution: hospRows
      },
      workloadClaims,
      financeWorkloads
    });

  } catch (error) {
    console.error('Finance Summary Dashboard API Error:', error);
    res.status(500).json({ message: 'Server error retrieving Finance dashboard summary' });
  }
});

module.exports = router;
