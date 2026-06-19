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

module.exports = router;
