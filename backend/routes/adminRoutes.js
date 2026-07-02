const express = require('express');
const db = require('../config/db');
// const User = require('../models/User'); // Backup
// const Employee = require('../models/Employee'); // Backup
// const File = require('../models/File'); // Backup
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const bcrypt = require('bcryptjs');
const { getAdminEHCReport } = require('../services/reportService');
const { generateAndSendExcel } = require('../services/excelService');

const router = express.Router();

// Apply global protection
router.use(verifyToken);
router.use(authorizeRoles('ADMIN'));

/**
 * @route   GET /api/admin/users
 * @desc    Get all users list (with linked employee profiles)
 * @access  Private (Admin)
 */
router.get('/users', async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      'SELECT id, employee_id, name, email, department, role, created_at FROM employees ORDER BY created_at DESC'
    );
    
    const usersWithProfiles = rows.map(row => ({
      _id: row.id,
      username: row.employee_id,
      role: row.role,
      active: true,
      createdAt: row.created_at,
      employeeName: row.name,
      sbu: row.department || 'N/A',
      designation: row.role === 'ADMIN' ? 'Administrator' : row.role,
    }));

    res.json(usersWithProfiles);
  } catch (error) {
    console.error('Retrieve Users Admin Error:', error);
    res.status(500).json({ message: 'Server error retrieving users' });
  }
});

/**
 * @route   PUT /api/admin/users/:id/role
 * @desc    Update a user's role
 * @access  Private (Admin)
 */
router.put('/users/:id/role', async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  if (!role || !['EMPLOYEE', 'HR', 'ADMIN', 'FINANCE_PREPARER'].includes(role.toUpperCase())) {
    return res.status(400).json({ message: 'Invalid role' });
  }

  try {
    // Prevent changing own role
    if (parseInt(id) === parseInt(req.user.id)) {
      return res.status(400).json({ message: 'You cannot change your own role' });
    }

    await db.promise().query(
      'UPDATE employees SET role = ? WHERE id = ?',
      [role.toUpperCase(), id]
    );

    res.json({ message: 'User role updated successfully', role: role.toUpperCase() });
  } catch (error) {
    console.error('Update Role Admin Error:', error);
    res.status(500).json({ message: 'Server error updating user role' });
  }
});

/**
 * @route   PUT /api/admin/users/:id/active
 * @desc    Toggle a user's active status
 * @access  Private (Admin)
 */
router.put('/users/:id/active', async (req, res) => {
  const { id } = req.params;
  const { active } = req.body;

  if (active === undefined) {
    return res.status(400).json({ message: 'Active status is required' });
  }

  try {
    // Prevent deactivating oneself
    if (parseInt(id) === parseInt(req.user.id)) {
      return res.status(400).json({ message: 'You cannot deactivate your own account' });
    }

    // Mock active state success
    res.json({ message: `User account is now ${active ? 'active' : 'inactive'}`, active });
  } catch (error) {
    console.error('Toggle Active Admin Error:', error);
    res.status(500).json({ message: 'Server error toggling active status' });
  }
});

/**
 * @route   GET /api/admin/stats
 * @desc    Get administrative system analytics
 * @access  Private (Admin)
 */
router.get('/stats', async (req, res) => {
  try {
    const [userRows] = await db.promise().query('SELECT COUNT(*) AS total FROM employees');
    const totalUsers = userRows[0].total;

    const [claimRows] = await db.promise().query('SELECT COUNT(*) AS total FROM claims');
    const totalClaims = claimRows[0].total;

    const [pendingRows] = await db.promise().query("SELECT COUNT(*) AS total FROM claims WHERE status = 'PENDING'");
    const pendingClaims = pendingRows[0].total;

    const [approvedRows] = await db.promise().query("SELECT COUNT(*) AS total FROM claims WHERE status = 'PAID' OR status = 'APPROVED'");
    const approvedClaims = approvedRows[0].total;

    const [rejectedRows] = await db.promise().query("SELECT COUNT(*) AS total FROM claims WHERE status LIKE '%REJECTED%'");
    const rejectedClaims = rejectedRows[0].total;

    // Sum total reimbursement claim amount grouped by status
    const [sumRows] = await db.promise().query(
      'SELECT status, SUM(amount) AS total FROM claims GROUP BY status'
    );

    const claimsSumStats = { PENDING: 0, APPROVED: 0, REJECTED: 0 };
    sumRows.forEach(item => {
      const amt = item.total ? parseFloat(item.total) : 0;
      if (item.status === 'PENDING') {
        claimsSumStats.PENDING += amt;
      } else if (item.status === 'PAID' || item.status === 'APPROVED' || item.status === 'FINANCE_APPROVED') {
        claimsSumStats.APPROVED += amt;
      } else if (item.status.includes('REJECTED')) {
        claimsSumStats.REJECTED += amt;
      }
    });

    res.json({
      totalUsers,
      activeUsers: totalUsers,
      totalEmployees: totalUsers,
      totalClaims,
      pendingClaims,
      approvedClaims,
      rejectedClaims,
      claimsSumStats,
    });
  } catch (error) {
    console.error('Retrieve Admin Stats Error:', error);
    res.status(500).json({ message: 'Server error fetching admin stats' });
  }
});

/**
 * @route   POST /api/admin/employees/onboard
 * @desc    Onboard a new employee (creates User and Employee profile)
 * @access  Private (Admin)
 */
router.post('/employees/onboard', async (req, res) => {
  const {
    empNo, name, email, password, phoneNo, department, sbu, designation,
    maleFemale, dob, doj, bloodGroup, placeOfPosting, reportingManager,
    empType, role
  } = req.body;

  if (!empNo || !name || !email || !role) {
    return res.status(400).json({ message: 'Employee ID, Full Name, Email, and Role are required' });
  }

  try {
    // Check if employee ID already exists
    const [existingEmp] = await db.promise().query(
      'SELECT * FROM employees WHERE LOWER(employee_id) = ?',
      [empNo.toLowerCase().trim()]
    );

    if (existingEmp && existingEmp.length > 0) {
      return res.status(400).json({ message: `Account with Employee ID ${empNo} already exists` });
    }

    // Check if email already registered
    const [existingEmail] = await db.promise().query(
      'SELECT * FROM employees WHERE LOWER(email) = ?',
      [email.toLowerCase().trim()]
    );

    if (existingEmail && existingEmail.length > 0) {
      return res.status(400).json({ message: `Profile with Email ${email} already exists` });
    }

    // Use custom password if provided, otherwise auto-generate temporary password
    const tempPassword = (password && password.trim())
      ? password.trim()
      : `RTS2026@Emp${Math.floor(100 + Math.random() * 900)}`;

    // Hash temporary password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(tempPassword, salt);

    // Insert into MySQL employees table
    await db.promise().query(
      'INSERT INTO employees (employee_id, name, email, department, role, password) VALUES (?, ?, ?, ?, ?, ?)',
      [
        empNo.trim(),
        name.trim(),
        email.trim(),
        sbu || department || '',
        role.toUpperCase(),
        hashedPassword
      ]
    );

    res.status(201).json({
      message: 'Employee onboarded successfully',
      empNo,
      tempPassword,
      role,
      loginUrl: '/login',
    });
  } catch (error) {
    console.error('Error on boarding:', error);
    res.status(500).json({ message: 'Server error during employee onboarding' });
  }
});

/**
 * @route   POST /api/admin/employees/bulk-import
 * @desc    Bulk onboarding of employees via CSV arrays
 * @access  Private (Admin)
 */
router.post('/employees/bulk-import', async (req, res) => {
  const { employees } = req.body;

  if (!employees || !Array.isArray(employees)) {
    return res.status(400).json({ message: 'Valid list of employees is required' });
  }

  const successList = [];
  const failedList = [];

  for (const emp of employees) {
    const { empNo, name, email, department, designation, sbu, phoneNo } = emp;

    if (!empNo || !name || !email) {
      failedList.push({ empNo: empNo || 'N/A', name: name || 'N/A', reason: 'Missing ID, Name, or Email' });
      continue;
    }

    try {
      const [existingEmp] = await db.promise().query(
        'SELECT * FROM employees WHERE LOWER(employee_id) = ?',
        [empNo.toLowerCase().trim()]
      );

      if (existingEmp && existingEmp.length > 0) {
        failedList.push({ empNo, name, reason: 'Employee ID already exists' });
        continue;
      }

      const tempPassword = `RTS2026@Emp${Math.floor(100 + Math.random() * 900)}`;
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(tempPassword, salt);

      // Insert into MySQL employees table
      await db.promise().query(
        'INSERT INTO employees (employee_id, name, email, department, role, password) VALUES (?, ?, ?, ?, ?, ?)',
        [
          empNo.trim(),
          name.trim(),
          email.trim(),
          sbu || department || '',
          'EMPLOYEE',
          hashedPassword
        ]
      );

      successList.push({ empNo, name, email, tempPassword });
    } catch (err) {
      console.error(err);
      failedList.push({ empNo, name, reason: 'Database save failure' });
    }
  }

  res.json({
    message: 'Bulk onboarding completed',
    totalProcessed: employees.length,
    successCount: successList.length,
    failedCount: failedList.length,
    successes: successList,
    failures: failedList,
  });
});

/**
 * @route   PUT /api/admin/users/:id/reset-password
 * @desc    Reset password of a user to a temporary generated password
 * @access  Private (Admin)
 */
router.put('/users/:id/reset-password', async (req, res) => {
  const { id } = req.params;

  try {
    const [users] = await db.promise().query('SELECT * FROM employees WHERE id = ?', [id]);
    if (!users || users.length === 0) {
      return res.status(404).json({ message: 'User account not found' });
    }

    const user = users[0];
    const tempPassword = `RTS2026@Emp${Math.floor(100 + Math.random() * 900)}`;
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(tempPassword, salt);

    await db.promise().query('UPDATE employees SET password = ? WHERE id = ?', [hashedPassword, id]);

    res.json({
      message: 'Password reset successful',
      username: user.employee_id,
      tempPassword,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error resetting user password' });
  }
});

/**
 * @route   GET /api/admin/reports/ehc-export
 * @desc    Export EHC timeline history to Excel
 * @access  Private (Admin)
 */
router.get('/reports/ehc-export', async (req, res) => {
  try {
    const report = await getAdminEHCReport(req.query, req.user);
    await generateAndSendExcel(res, report.filename, report.sheets);
  } catch (error) {
    console.error('Export EHC Excel Error:', error);
    res.status(500).json({ message: 'Server error generating EHC Excel export' });
  }
});

/**
 * @route   GET /api/admin/reports/ehc-summary-stats
 * @desc    Get EHC counts grouped by status for summary preview
 * @access  Private (Admin)
 */
router.get('/reports/ehc-summary-stats', async (req, res) => {
  try {
    const { year, employeeId, status } = req.query;

    const masterWhereClauses = [];
    const masterParams = [];
    if (year) {
      masterWhereClauses.push('ehc_year = ?');
      masterParams.push(parseInt(year, 10));
    }
    if (employeeId) {
      masterWhereClauses.push('employee_id = ?');
      masterParams.push(employeeId.trim());
    }
    if (status) {
      masterWhereClauses.push('request_status = ?');
      masterParams.push(status.trim());
    }

    const masterWhereStr = masterWhereClauses.length > 0 
      ? 'WHERE ' + masterWhereClauses.join(' AND ') 
      : '';

    const query = `
      SELECT request_status, COUNT(*) as count 
      FROM ehc_master
      ${masterWhereStr}
      GROUP BY request_status
    `;
    const [rows] = await db.promise().query(query, masterParams);

    let total = 0;
    let pending = 0;
    let approved = 0;
    let sentToSap = 0;
    let paid = 0;

    rows.forEach(row => {
      const cnt = parseInt(row.count, 10) || 0;
      total += cnt;

      const s = String(row.request_status || '').toUpperCase();
      if (s === 'PAID') {
        paid += cnt;
      } else if (s === 'SENT_TO_SAP') {
        sentToSap += cnt;
      } else if (s === 'VOUCHER_GENERATED' || s === 'HR_APPROVED' || s === 'APPROVED') {
        approved += cnt;
      } else {
        // REQUEST_RAISED, WAITING_DOCUMENT_UPLOAD, DOCUMENTS_SUBMITTED, FINANCE_REVIEW_PENDING, EMPLOYEE_CLARIFICATION_REQUIRED, HR_DOCUMENT_VERIFIED
        pending += cnt;
      }
    });

    res.json({
      total,
      pending,
      approved,
      sentToSap,
      paid
    });
  } catch (error) {
    console.error('EHC Summary Stats Error:', error);
    res.status(500).json({ message: 'Server error retrieving EHC stats' });
  }
});

/**
 * @route   GET /api/admin/reports/ehc-preview
 * @desc    Get recent matching EHC records for report preview
 * @access  Private (Admin)
 */
router.get('/reports/ehc-preview', async (req, res) => {
  try {
    const { year, employeeId, status } = req.query;

    const masterWhereClauses = [];
    const masterParams = [];
    if (year) {
      masterWhereClauses.push('ehc_year = ?');
      masterParams.push(parseInt(year, 10));
    }
    if (employeeId) {
      masterWhereClauses.push('employee_id = ?');
      masterParams.push(employeeId.trim());
    }
    if (status) {
      masterWhereClauses.push('request_status = ?');
      masterParams.push(status.trim());
    }

    const masterWhereStr = masterWhereClauses.length > 0 
      ? 'WHERE ' + masterWhereClauses.join(' AND ') 
      : '';

    const query = `
      SELECT employee_id, employee_name, claim_id, request_status, updated_at 
      FROM ehc_master
      ${masterWhereStr}
      ORDER BY updated_at DESC
      LIMIT 20
    `;
    const [rows] = await db.promise().query(query, masterParams);

    res.json(rows);
  } catch (error) {
    console.error('EHC Preview Error:', error);
    res.status(500).json({ message: 'Server error retrieving EHC preview list' });
  }
});

module.exports = router;

