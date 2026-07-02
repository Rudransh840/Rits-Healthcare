const express = require('express');
const db = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const { lazyAssignUnassignedFinanceClaims } = require('../services/assignmentService');

const router = express.Router();

/**
 * GET /api/dashboard/hr-summary
 * Operational live data for HR Dashboard
 */
router.get('/hr-summary', verifyToken, authorizeRoles('HR', 'ADMIN'), async (req, res) => {
  try {
    const isCtrlAdmin = req.user.role === 'ADMIN';
    let targetHrDbId = null;

    if (isCtrlAdmin) {
      if (req.query.hrId) {
        const [[emp]] = await db.promise().query(
          'SELECT id FROM employees WHERE employee_id = ? OR id = ?',
          [req.query.hrId, req.query.hrId]
        );
        targetHrDbId = emp ? emp.id : null;
      }
    } else {
      targetHrDbId = req.user.id;
    }

    // 1. Fetch claims count for each card metric
    const [assigned] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?))`,
      [targetHrDbId, targetHrDbId]
    );

    const [pending] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       WHERE c.status IN ('PENDING', 'HR_VERIFICATION_PENDING') 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?))`,
      [targetHrDbId, targetHrDbId]
    );

    const [waiting] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       WHERE c.status = 'WAITING_DOCUMENT_UPLOAD' 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?))`,
      [targetHrDbId, targetHrDbId]
    );

    const [submitted] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       WHERE c.status = 'DOCUMENTS_SUBMITTED' 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?))`,
      [targetHrDbId, targetHrDbId]
    );

    const [clarifications] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       WHERE c.status IN ('HR_CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED', 'CLARIFICATION_REQUIRED') 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?))`,
      [targetHrDbId, targetHrDbId]
    );

    const [approved] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       WHERE c.status IN ('APPROVED', 'FINANCE_REVIEW_PENDING', 'VOUCHER_GENERATED', 'SENT_TO_SAP', 'PAID') 
         AND MONTH(c.created_at) = MONTH(CURRENT_DATE()) AND YEAR(c.created_at) = YEAR(CURRENT_DATE()) 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?))`,
      [targetHrDbId, targetHrDbId]
    );

    const [rejected] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       WHERE c.status IN ('REJECTED', 'HR_REJECTED', 'FINANCE_REJECTED') 
         AND MONTH(c.created_at) = MONTH(CURRENT_DATE()) AND YEAR(c.created_at) = YEAR(CURRENT_DATE()) 
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?))`,
      [targetHrDbId, targetHrDbId]
    );

    const [claimsValue] = await db.promise().query(
      `SELECT COALESCE(SUM(claim_value), 0) AS value
       FROM (
          SELECT c.id,
            MAX(COALESCE(c.admissible_amount, c.hr_recommended_amount, c.amount, 0)) AS claim_value
          FROM claims c
          WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?))
          GROUP BY c.id
       ) x`,
      [targetHrDbId, targetHrDbId]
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
      [targetHrDbId, targetHrDbId]
    );

    // 2. Fetch chart datasets
    // Claims by Status
    const [statusRows] = await db.promise().query(
      `SELECT c.status, COUNT(DISTINCT c.id) AS count 
       FROM claims c 
       WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?)) 
       GROUP BY c.status`,
      [targetHrDbId, targetHrDbId]
    );

    // Claims by Month (current year)
    const [monthRows] = await db.promise().query(
      `SELECT MONTHNAME(c.created_at) AS name, MONTH(c.created_at) AS month_num, COUNT(DISTINCT c.id) AS count 
       FROM claims c 
       WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?)) AND YEAR(c.created_at) = YEAR(CURRENT_DATE())
       GROUP BY MONTHNAME(c.created_at), MONTH(c.created_at) 
       ORDER BY month_num`,
      [targetHrDbId, targetHrDbId]
    );

    // Hospital Distribution
    const [hospRows] = await db.promise().query(
      `SELECT COALESCE(c.hospital_name, h.hospital_name, 'Unknown') AS name, COUNT(DISTINCT c.id) AS count 
       FROM claims c 
       LEFT JOIN hospitals h ON c.hospital_id = h.id
       WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?))
       GROUP BY COALESCE(c.hospital_name, h.hospital_name, 'Unknown')
       ORDER BY count DESC`,
      [targetHrDbId, targetHrDbId]
    );

    // Department Distribution
    const [deptRows] = await db.promise().query(
      `SELECT COALESCE(e.department, 'Unknown') AS name, COUNT(DISTINCT c.id) AS count 
       FROM claims c 
       JOIN employees e ON c.employee_id = e.employee_id
       WHERE (? IS NULL OR (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?))
       GROUP BY COALESCE(e.department, 'Unknown')
       ORDER BY count DESC`,
      [targetHrDbId, targetHrDbId]
    );

    // 3. Fetch active claims workload
    const [workloadClaims] = await db.promise().query(
      `SELECT c.id, c.status, c.claim_type, c.amount, c.created_at, e.name AS employee_name, e.department, COALESCE(c.hospital_name, h.hospital_name, 'N/A') AS hospital_name, m.request_scope
       FROM claims c
       LEFT JOIN ehc_master m ON c.id = m.claim_id
       JOIN employees e ON c.employee_id = e.employee_id
       LEFT JOIN hospitals h ON c.hospital_id = h.id
       WHERE c.status IN ('PENDING', 'WAITING_DOCUMENT_UPLOAD', 'DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING', 'CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED', 'HR_CLARIFICATION_REQUIRED')
         AND (? IS NULL OR (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?))`,
      [targetHrDbId, targetHrDbId]
    );

    // 4. Admin Workload breakdown
    let hrWorkloads = [];
    if (isCtrlAdmin) {
      const [hrRows] = await db.promise().query(
        `SELECT e.employee_id AS hr_id, COUNT(*) AS count
         FROM claims c
         JOIN employees e ON c.assigned_hr_id = e.id
         WHERE c.assigned_hr_id IS NOT NULL
         GROUP BY e.employee_id`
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
router.get('/finance-summary', verifyToken, authorizeRoles('FINANCE_PREPARER', 'ADMIN'), async (req, res) => {
  try {
    await lazyAssignUnassignedFinanceClaims();

    const isCtrlAdmin = req.user.role === 'ADMIN';
    let targetFinanceDbId = null;

    if (isCtrlAdmin) {
      if (req.query.financeId) {
        const [[emp]] = await db.promise().query(
          'SELECT id FROM employees WHERE employee_id = ? OR id = ?',
          [req.query.financeId, req.query.financeId]
        );
        targetFinanceDbId = emp ? emp.id : null;
      }
    } else {
      targetFinanceDbId = req.user.id;
    }

    // 1. Fetch live cards metrics from MySQL
    // - Pending Reviews: count active review queue claims
    const [pendingReviewsQuery] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM claims c 
       WHERE c.status IN ('HR_APPROVED', 'FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED') 
         AND (? IS NULL OR c.assigned_finance_preparer_id = ?)`,
      [targetFinanceDbId, targetFinanceDbId]
    );

    // - Approved Today: claims approved by this preparer today
    const [approvedTodayQuery] = await db.promise().query(
      `SELECT COUNT(DISTINCT claim_id) AS count 
       FROM approvals 
       WHERE approver_role = 'FINANCE_PREPARER' 
         AND (? IS NULL OR approver_id = ?) 
         AND action_taken = 'FINANCE_PREPARER_APPROVED' 
         AND DATE(approved_at) = CURDATE()`,
      [targetFinanceDbId, targetFinanceDbId]
    );

    // - Voucher Generated Today: count vouchers generated today by this preparer
    const [voucherGeneratedTodayQuery] = await db.promise().query(
      `SELECT COUNT(*) AS count 
       FROM vouchers 
       WHERE (? IS NULL OR generated_by = ?) 
         AND DATE(generated_at) = CURDATE()`,
      [targetFinanceDbId, targetFinanceDbId]
    );

    // - Sent to SAP Today: count vouchers sent today by this preparer
    const [sentToSapTodayQuery] = await db.promise().query(
      `SELECT COUNT(DISTINCT claim_id) AS count 
       FROM approvals 
       WHERE approver_role = 'FINANCE_PREPARER' 
         AND (? IS NULL OR approver_id = ?) 
         AND action_taken = 'SENT_TO_SAP' 
         AND DATE(approved_at) = CURDATE()`,
      [targetFinanceDbId, targetFinanceDbId]
    );

    // - Claims Value Today: sum of approved claims today
    const [claimsValueTodayQuery] = await db.promise().query(
      `SELECT COALESCE(SUM(c.admissible_amount), 0) AS value 
       FROM approvals a 
       JOIN claims c ON a.claim_id = c.id 
       WHERE a.approver_role = 'FINANCE_PREPARER' 
         AND (? IS NULL OR a.approver_id = ?) 
         AND a.action_taken = 'FINANCE_PREPARER_APPROVED' 
         AND DATE(a.approved_at) = CURDATE()`,
      [targetFinanceDbId, targetFinanceDbId]
    );

    // - Average Processing Time: time in hours from HR forward to Finance Approval
    const [avgProcessingTimeQuery] = await db.promise().query(
      `SELECT COALESCE(AVG(TIMESTAMPDIFF(HOUR, a1.approved_at, a2.approved_at)), 0) AS avg_hours
       FROM approvals a2
       JOIN approvals a1 ON a2.claim_id = a1.claim_id AND a1.action_taken = 'FORWARDED_TO_FINANCE'
       WHERE a2.action_taken = 'FINANCE_PREPARER_APPROVED'
         AND (? IS NULL OR a2.approver_id = ?)`,
      [targetFinanceDbId, targetFinanceDbId]
    );

    // 2. Fetch Finance Chart datasets (strictly filtered by targetFinanceDbId)
    // Claims by Status
    const [claimsByStatus] = await db.promise().query(
      `SELECT status AS name, COUNT(*) AS value 
       FROM claims 
       WHERE (? IS NULL OR assigned_finance_preparer_id = ?) 
       GROUP BY status`,
      [targetFinanceDbId, targetFinanceDbId]
    );

    // Claims by Month (approval month trend)
    const [claimsByMonth] = await db.promise().query(
      `SELECT MONTHNAME(created_at) AS name, MONTH(created_at) AS month_num, COUNT(*) AS count 
       FROM claims 
       WHERE (? IS NULL OR assigned_finance_preparer_id = ?) AND YEAR(created_at) = YEAR(CURRENT_DATE())
       GROUP BY MONTHNAME(created_at), MONTH(created_at)
       ORDER BY month_num`,
      [targetFinanceDbId, targetFinanceDbId]
    );

    // Hospital Distribution
    const [hospitalDistribution] = await db.promise().query(
      `SELECT COALESCE(hospital_name, 'Unknown') AS name, COUNT(*) AS value 
       FROM claims 
       WHERE (? IS NULL OR assigned_finance_preparer_id = ?)
       GROUP BY COALESCE(hospital_name, 'Unknown')
       ORDER BY value DESC`,
      [targetFinanceDbId, targetFinanceDbId]
    );

    // Department Distribution
    const [departmentDistribution] = await db.promise().query(
      `SELECT e.department AS name, COUNT(*) AS value 
       FROM claims c 
       JOIN employees e ON c.employee_id = e.employee_id
       WHERE (? IS NULL OR c.assigned_finance_preparer_id = ?)
       GROUP BY e.department
       ORDER BY value DESC`,
      [targetFinanceDbId, targetFinanceDbId]
    );

    // Voucher Status Distribution
    const [voucherStatusDistribution] = await db.promise().query(
      `SELECT v.status AS name, COUNT(*) AS value 
       FROM vouchers v
       JOIN claims c ON v.claim_id = c.id
       WHERE (? IS NULL OR c.assigned_finance_preparer_id = ?)
       GROUP BY v.status`,
      [targetFinanceDbId, targetFinanceDbId]
    );

    // 3. Active Claims Workload breakdown for tabular listing
    const [workloadClaims] = await db.promise().query(
      `SELECT c.id, c.status, c.claim_type, c.amount, c.created_at,
              e.name AS employee_name,
              e.department,
              c.hospital_name,
              v.voucher_amount,
              p.paid_amount
       FROM claims c
       JOIN employees e ON c.employee_id = e.employee_id
       LEFT JOIN vouchers v ON c.id = v.claim_id
       LEFT JOIN payments p ON c.id = p.claim_id
       WHERE c.status IN ('HR_APPROVED', 'FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', 'VOUCHER_GENERATED', 'SENT_TO_SAP', 'PAID')
         AND (? IS NULL OR c.assigned_finance_preparer_id = ?)`,
      [targetFinanceDbId, targetFinanceDbId]
    );

    // 4. Finance Preparers dynamic workload overview (Admin or individual view)
    const [financeWorkloads] = await db.promise().query(
      `SELECT 
        e.employee_id AS finance_id,
        e.name AS finance_name,
        COUNT(c.id) AS assigned_claims,
        SUM(CASE WHEN c.status IN ('HR_APPROVED', 'FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED') THEN 1 ELSE 0 END) AS pending_reviews,
        SUM(CASE WHEN c.status = 'VOUCHER_GENERATED' THEN 1 ELSE 0 END) AS generated_vouchers,
        SUM(CASE WHEN c.status = 'SENT_TO_SAP' THEN 1 ELSE 0 END) AS sent_to_sap,
        SUM(CASE WHEN c.status = 'PAID' THEN 1 ELSE 0 END) AS completed_payments
      FROM employees e
      LEFT JOIN claims c ON e.id = c.assigned_finance_preparer_id
      WHERE e.role = 'FINANCE_PREPARER' AND e.is_active = 1
      GROUP BY e.id, e.employee_id, e.name
      ORDER BY finance_id ASC`
    );

    res.json({
      cards: {
        pendingReviews: pendingReviewsQuery[0].count,
        approvedToday: approvedTodayQuery[0].count,
        vouchersGeneratedToday: voucherGeneratedTodayQuery[0].count,
        sentToSapToday: sentToSapTodayQuery[0].count,
        claimsValueToday: parseFloat(claimsValueTodayQuery[0].value),
        avgProcessingTime: parseFloat(avgProcessingTimeQuery[0].avg_hours || 0)
      },
      charts: {
        claimsByStatus,
        claimsByMonth,
        hospitalDistribution,
        departmentDistribution,
        voucherStatusDistribution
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
