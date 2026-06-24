const express = require('express');
const db = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/analytics/hr
 * @desc    Get real database-driven HR reports and analytics
 * @access  Private (HR, ADMIN)
 */
router.get('/hr', verifyToken, authorizeRoles('HR', 'ADMIN'), async (req, res) => {
  try {
    // 1. Fetch claims count grouped by status
    const [statusRows] = await db.promise().query('SELECT status, COUNT(*) AS count FROM claims GROUP BY status');
    
    let totalApproved = 0;
    let pendingRequests = 0;
    let rejectedCount = 0;

    statusRows.forEach(row => {
      const status = row.status ? row.status.toUpperCase() : '';
      const count = parseInt(row.count || 0);
      
      if (['PAID', 'APPROVED', 'HR_APPROVED', 'FINANCE_APPROVED'].includes(status)) {
        totalApproved += count;
      } else if (status === 'PENDING') {
        pendingRequests += count;
      } else if (status.includes('REJECTED')) {
        rejectedCount += count;
      }
    });

    const processedCount = totalApproved + rejectedCount;
    let approvalRate = 100.0;
    let rejectionRate = 0.0;
    
    if (processedCount > 0) {
      approvalRate = parseFloat(((totalApproved / processedCount) * 100).toFixed(1));
      rejectionRate = parseFloat(((rejectedCount / processedCount) * 100).toFixed(1));
    }

    // 2. Fetch department-wise reimbursement claims distribution
    const [deptRows] = await db.promise().query(`
      SELECT e.department, COUNT(c.id) AS count
      FROM claims c
      JOIN employees e ON c.employee_id = e.employee_id
      GROUP BY e.department
    `);

    // Ensure we also fetch any departments that currently have 0 claims to show in dynamic distribution
    const [allDepts] = await db.promise().query(
      'SELECT DISTINCT department FROM employees WHERE department IS NOT NULL AND department != ""'
    );

    const deptMap = {};
    allDepts.forEach(d => {
      deptMap[d.department] = 0;
    });
    deptRows.forEach(row => {
      if (row.department) {
        deptMap[row.department] = parseInt(row.count || 0);
      }
    });

    const totalDeptClaims = Object.values(deptMap).reduce((sum, val) => sum + val, 0);
    const deptColors = ['#0A3D62', '#008080', '#2980B9', '#1E8449', '#E67E22', '#8E44AD'];
    
    const departmentDistribution = Object.entries(deptMap).map(([name, count], index) => {
      const pct = totalDeptClaims > 0 ? Math.round((count / totalDeptClaims) * 100) : 0;
      return {
        name,
        value: pct,
        count,
        color: deptColors[index % deptColors.length]
      };
    });

    // 3. Fetch hospital utilization from actual claim records
    const [hospRows] = await db.promise().query(`
      SELECT h.hospital_name, COUNT(c.id) AS claim_count
      FROM hospitals h
      LEFT JOIN claims c ON h.id = c.hospital_id
      GROUP BY h.id, h.hospital_name
      ORDER BY claim_count DESC
    `);

    const totalHospClaims = hospRows.reduce((sum, r) => sum + parseInt(r.claim_count || 0), 0);
    const hospColors = ['#0A3D62', '#008080', '#2980B9', '#1E8449', '#D35400', '#2C3E50'];

    const hospitalUtilization = hospRows.map((row, index) => {
      const count = parseInt(row.claim_count || 0);
      const pct = totalHospClaims > 0 ? Math.round((count / totalHospClaims) * 100) : 0;
      return {
        name: row.hospital_name,
        claims: `${count} claim${count !== 1 ? 's' : ''}`,
        pct,
        color: hospColors[index % hospColors.length]
      };
    });

    // 4. Fetch Year-to-Date claims value
    const [ytdRows] = await db.promise().query(
      'SELECT COALESCE(SUM(amount), 0) AS ytdClaimsValue FROM claims WHERE YEAR(created_at) = YEAR(CURDATE())'
    );
    const ytdClaimsValue = Number(ytdRows[0].ytdClaimsValue);

    res.json({
      totalApproved,
      pendingRequests,
      approvalRate,
      rejectionRate,
      departmentDistribution,
      hospitalUtilization,
      ytdClaimsValue
    });

  } catch (error) {
    console.error('Retrieve HR Analytics Error:', error);
    res.status(500).json({ message: 'Server error retrieving HR analytics data' });
  }
});

/**
 * @route   GET /api/analytics/employee-summary
 * @desc    Get real-time database-driven claims and EHC summary for logged-in employee
 * @access  Private (EMPLOYEE, HR, SBU, FINANCE, ADMIN)
 */
router.get('/employee-summary', verifyToken, async (req, res) => {
  try {
    const employeeId = req.user.employee_id;

    // Fetch all claims for the employee
    const [claims] = await db.promise().query(
      'SELECT id, status, claim_type FROM claims WHERE employee_id = ?',
      [employeeId]
    );

    // Fetch all EHC master records for the employee
    const [ehcRecords] = await db.promise().query(
      'SELECT claim_id, request_status FROM ehc_master WHERE employee_id = ?',
      [employeeId]
    );

    // Map to keep track of processed claims by claim_id to prevent double counting
    const countedClaimIds = new Set();
    let total = 0;
    let approved = 0;
    let pending = 0;
    let rejected = 0;
    let actionRequired = 0;

    const processStatus = (statusVal) => {
      if (!statusVal) return;
      const status = statusVal.toUpperCase();
      total++;
      if (['APPROVED', 'PAID', 'FINANCE_APPROVED', 'REIMBURSED', 'COMPLETED', 'VOUCHER_GENERATED', 'SENT_TO_SAP'].includes(status)) {
        approved++;
      } else if (['HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(status)) {
        rejected++;
      } else if (['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(status)) {
        actionRequired++;
      } else {
        pending++;
      }
    };

    // First process all claims from claims table
    claims.forEach(c => {
      countedClaimIds.add(c.id);
      processStatus(c.status);
    });

    // Then process any EHC master records that do not have a claim_id or whose claim_id wasn't in claims table
    ehcRecords.forEach(r => {
      if (!r.claim_id || !countedClaimIds.has(r.claim_id)) {
        processStatus(r.request_status);
      }
    });

    return res.json({
      total,
      approved,
      pending,
      rejected,
      actionRequired
    });
  } catch (error) {
    console.error('Retrieve Employee Summary Error:', error);
    return res.status(500).json({ message: 'Server error retrieving employee summary' });
  }
});

/**
 * @route   GET /api/analytics/hr-dashboard
 * @desc    Get real-time database-driven HR dashboard summary
 * @access  Private (HR, ADMIN)
 */
router.get('/hr-dashboard', verifyToken, authorizeRoles('HR', 'ADMIN'), async (req, res) => {
  try {
    const hrId = req.user.employee_id;

    // 1. Fetch claims matching HR filter
    const [claims] = await db.promise().query(
      `SELECT c.id, c.status, c.claim_type, c.amount, c.created_at, e.department, h.hospital_name
       FROM claims c
       JOIN employees e ON c.employee_id = e.employee_id
       LEFT JOIN hospitals h ON c.hospital_id = h.id
       LEFT JOIN ehc_master m ON c.id = m.claim_id
       WHERE (c.claim_type != 'Health Checkup' OR m.assigned_hr_id = ?)`,
      [hrId]
    );

    // Calculate cards
    let assignedRequests = 0;
    let pendingApprovals = 0;
    let waitingDocuments = 0;
    let clarificationsRaised = 0;
    let approvedThisMonth = 0;
    let rejectedThisMonth = 0;

    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    claims.forEach(c => {
      const status = c.status ? c.status.toUpperCase() : '';
      const claimDate = new Date(c.created_at);
      const isCurrentMonth = claimDate.getMonth() === currentMonth && claimDate.getFullYear() === currentYear;

      if (c.claim_type === 'Health Checkup') {
        assignedRequests++;
      }

      if (['PENDING', 'HR_VERIFICATION_PENDING'].includes(status)) {
        pendingApprovals++;
      } else if (status === 'WAITING_DOCUMENT_UPLOAD') {
        waitingDocuments++;
      } else if (['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(status)) {
        clarificationsRaised++;
      }

      if (['APPROVED', 'PAID', 'FINANCE_APPROVED', 'REIMBURSED', 'COMPLETED', 'VOUCHER_GENERATED', 'SENT_TO_SAP', 'HR_APPROVED'].includes(status)) {
        if (isCurrentMonth) approvedThisMonth++;
      } else if (['HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(status)) {
        if (isCurrentMonth) rejectedThisMonth++;
      }
    });

    // 2. Chart: Claims by Status
    const statusMap = {};
    claims.forEach(c => {
      statusMap[c.status] = (statusMap[c.status] || 0) + 1;
    });
    const claimsByStatus = Object.entries(statusMap).map(([name, value]) => ({ name, value }));

    // 3. Chart: Claims by Month (current year)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthMap = {};
    monthNames.forEach(m => { monthMap[m] = 0; });
    claims.forEach(c => {
      const d = new Date(c.created_at);
      if (d.getFullYear() === currentYear) {
        monthMap[monthNames[d.getMonth()]]++;
      }
    });
    const claimsByMonth = Object.entries(monthMap).map(([name, count]) => ({ name, count }));

    // 4. Chart: Hospital Distribution
    const hospMap = {};
    claims.forEach(c => {
      if (c.hospital_name) {
        hospMap[c.hospital_name] = (hospMap[c.hospital_name] || 0) + 1;
      }
    });
    const hospitalDistribution = Object.entries(hospMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 5);

    // 5. Chart: Department Distribution
    const deptMap = {};
    claims.forEach(c => {
      if (c.department) {
        deptMap[c.department] = (deptMap[c.department] || 0) + 1;
      }
    });
    const departmentDistribution = Object.entries(deptMap).map(([name, value]) => ({ name, value }));

    // 6. Workload Section: Grouped claims
    const workloadMap = {
      REQUEST_RAISED: 0,
      WAITING_DOCUMENT_UPLOAD: 0,
      DOCUMENTS_SUBMITTED: 0,
      HR_VERIFICATION_PENDING: 0,
      CLARIFICATION_REQUIRED: 0
    };
    claims.forEach(c => {
      let status = c.status ? c.status.toUpperCase() : '';
      if (status === 'PENDING' && c.claim_type === 'Health Checkup') {
        status = 'REQUEST_RAISED';
      }
      if (status === 'EMPLOYEE_CLARIFICATION_REQUIRED') {
        status = 'CLARIFICATION_REQUIRED';
      }
      if (workloadMap[status] !== undefined) {
        workloadMap[status]++;
      }
    });
    const workload = Object.entries(workloadMap).map(([name, count]) => ({ name, count }));

    return res.json({
      cards: {
        assignedRequests,
        pendingApprovals,
        waitingDocuments,
        clarificationsRaised,
        approvedThisMonth,
        rejectedThisMonth
      },
      charts: {
        claimsByStatus,
        claimsByMonth,
        hospitalDistribution,
        departmentDistribution
      },
      workload
    });

  } catch (error) {
    console.error('Retrieve HR Dashboard Error:', error);
    return res.status(500).json({ message: 'Server error retrieving HR dashboard analytics' });
  }
});

/**
 * @route   GET /api/analytics/finance-dashboard
 * @desc    Get real-time database-driven Finance dashboard summary
 * @access  Private (FINANCE_PREPARER, FINANCE_CHECKER, ADMIN)
 */
router.get('/finance-dashboard', verifyToken, authorizeRoles('FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN'), async (req, res) => {
  try {
    const financeId = req.user.employee_id;

    // Fetch claims, joining vouchers, payments and ehc_master
    const [claims] = await db.promise().query(
      `SELECT c.id, c.status, c.claim_type, c.amount, c.created_at, h.hospital_name,
              v.voucher_amount, v.status AS voucher_status, v.generated_at AS voucher_date,
              p.paid_amount, p.payment_date
       FROM claims c
       LEFT JOIN hospitals h ON c.hospital_id = h.id
       LEFT JOIN ehc_master m ON c.id = m.claim_id
       LEFT JOIN vouchers v ON c.id = v.claim_id
       LEFT JOIN payments p ON c.id = p.claim_id
       WHERE (c.claim_type != 'Health Checkup' OR m.assigned_finance_id = ?)`,
      [financeId]
    );

    // Calculate cards
    let pendingReviews = 0;
    let vouchersGenerated = 0;
    let sentToSap = 0;
    let paymentsReleased = 0;
    let totalPaymentValue = 0;

    const currentYear = new Date().getFullYear();

    claims.forEach(c => {
      const status = c.status ? c.status.toUpperCase() : '';
      const voucherStatus = c.voucher_status ? c.voucher_status.toUpperCase() : '';

      if (['HR_APPROVED', 'FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', 'FINANCE_CHECKER_PENDING'].includes(status)) {
        pendingReviews++;
      }

      if (c.voucher_amount) {
        vouchersGenerated++;
      }

      if (status === 'SENT_TO_SAP' || voucherStatus === 'SENT_TO_SAP') {
        sentToSap++;
      }

      if (status === 'PAID' || voucherStatus === 'PAID' || c.paid_amount) {
        paymentsReleased++;
        totalPaymentValue += Number(c.paid_amount || c.voucher_amount || 0);
      }
    });

    // Charts data:
    // 1. Monthly Payment Trend
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const paymentTrendMap = {};
    monthNames.forEach(m => { paymentTrendMap[m] = 0; });
    claims.forEach(c => {
      if (c.payment_date) {
        const d = new Date(c.payment_date);
        if (d.getFullYear() === currentYear) {
          paymentTrendMap[monthNames[d.getMonth()]] += Number(c.paid_amount || 0);
        }
      }
    });
    const monthlyPaymentTrend = Object.entries(paymentTrendMap).map(([name, amount]) => ({ name, amount }));

    // 2. Voucher Generation Trend (count of vouchers by month)
    const voucherTrendMap = {};
    monthNames.forEach(m => { voucherTrendMap[m] = 0; });
    claims.forEach(c => {
      if (c.voucher_date) {
        const d = new Date(c.voucher_date);
        if (d.getFullYear() === currentYear) {
          voucherTrendMap[monthNames[d.getMonth()]]++;
        }
      }
    });
    const voucherGenerationTrend = Object.entries(voucherTrendMap).map(([name, count]) => ({ name, count }));

    // 3. Hospital Payment Distribution
    const hospMap = {};
    claims.forEach(c => {
      if (c.hospital_name && c.paid_amount) {
        hospMap[c.hospital_name] = (hospMap[c.hospital_name] || 0) + Number(c.paid_amount);
      }
    });
    const hospitalPaymentDistribution = Object.entries(hospMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 5);

    // 4. Workload Section: Grouped claims
    const workloadMap = {
      FINANCE_REVIEW_PENDING: 0,
      VOUCHER_GENERATED: 0,
      SENT_TO_SAP: 0,
      PAID: 0
    };
    claims.forEach(c => {
      const status = c.status ? c.status.toUpperCase() : '';
      if (['HR_APPROVED', 'FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', 'FINANCE_CHECKER_PENDING'].includes(status)) {
        workloadMap.FINANCE_REVIEW_PENDING++;
      } else if (status === 'VOUCHER_GENERATED') {
        workloadMap.VOUCHER_GENERATED++;
      } else if (status === 'SENT_TO_SAP') {
        workloadMap.SENT_TO_SAP++;
      } else if (status === 'PAID') {
        workloadMap.PAID++;
      }
    });
    const workload = Object.entries(workloadMap).map(([name, count]) => ({ name, count }));

    return res.json({
      cards: {
        pendingReviews,
        vouchersGenerated,
        sentToSap,
        paymentsReleased,
        totalPaymentValue
      },
      charts: {
        monthlyPaymentTrend,
        voucherGenerationTrend,
        hospitalPaymentDistribution
      },
      workload
    });

  } catch (error) {
    console.error('Retrieve Finance Dashboard Error:', error);
    return res.status(500).json({ message: 'Server error retrieving Finance dashboard analytics' });
  }
});

module.exports = router;
