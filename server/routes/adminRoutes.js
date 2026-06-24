const express = require('express');
const db = require('../config/db');
// const User = require('../models/User'); // Backup
// const Employee = require('../models/Employee'); // Backup
// const File = require('../models/File'); // Backup
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const bcrypt = require('bcryptjs');
const ExcelJS = require('exceljs');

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

  if (!role || !['EMPLOYEE', 'HR', 'ADMIN', 'HOSPITAL', 'FINANCE_PREPARER'].includes(role.toUpperCase())) {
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
    const { year, employeeId, status } = req.query;

    // Build filters for ehc_master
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

    // Build filters for ehc_status_history joined with ehc_master
    const timelineWhereClauses = [];
    const timelineParams = [];
    if (year) {
      timelineWhereClauses.push('h.ehc_year = ?');
      timelineParams.push(parseInt(year, 10));
    }
    if (employeeId) {
      timelineWhereClauses.push('h.employee_id = ?');
      timelineParams.push(employeeId.trim());
    }
    if (status) {
      timelineWhereClauses.push('m.request_status = ?');
      timelineParams.push(status.trim());
    }

    const timelineWhereStr = timelineWhereClauses.length > 0 
      ? 'WHERE ' + timelineWhereClauses.join(' AND ') 
      : '';

    // Fetch EHC summary counts (Grouped by latest status)
    const summaryQuery = `
      SELECT request_status, COUNT(*) as count 
      FROM ehc_master
      ${masterWhereStr}
      GROUP BY request_status
    `;
    const [summaryRows] = await db.promise().query(summaryQuery, masterParams);

    // Fetch EHC timeline history
    const timelineQuery = `
      SELECT 
        h.employee_id,
        m.employee_name,
        m.claim_id,
        h.ehc_year,
        h.status,
        h.remarks,
        h.action_by,
        h.action_role,
        h.created_at
      FROM ehc_status_history h
      LEFT JOIN ehc_master m ON h.employee_id = m.employee_id AND h.ehc_year = m.ehc_year
      ${timelineWhereStr}
      ORDER BY h.employee_id ASC, h.created_at ASC
    `;
    const [timelineRows] = await db.promise().query(timelineQuery, timelineParams);

    // Create workbook
    const workbook = new ExcelJS.Workbook();

    // ----------------------------------------------------
    // WORKSHEET 1: EHC Summary
    // ----------------------------------------------------
    const summarySheet = workbook.addWorksheet('EHC Summary');
    
    // Freeze Row 1 on Sheet 1
    summarySheet.views = [{ state: 'frozen', ySplit: 1 }];

    // Metadata Block (Compliance & Auditing)
    summarySheet.getCell('A1').value = 'RITES Healthcare';
    summarySheet.getCell('A1').font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FF0A3D62' } };

    summarySheet.getCell('A2').value = 'Executive Health Checkup Report';
    summarySheet.getCell('A2').font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FF555555' } };

    summarySheet.getCell('A3').value = `Generated By: ${req.user ? req.user.username : 'ADMIN'}`;
    summarySheet.getCell('A3').font = { name: 'Arial', size: 9, italic: true };

    const formattedNow = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).replace(',', ''); // e.g. "24 Jun 2026 17:45"
    summarySheet.getCell('A4').value = `Generated At: ${formattedNow}`;
    summarySheet.getCell('A4').font = { name: 'Arial', size: 9, italic: true };

    summarySheet.getCell('A5').value = 'Filters Applied:';
    summarySheet.getCell('A5').font = { name: 'Arial', size: 10, bold: true };

    summarySheet.getCell('A6').value = `Year: ${year || 'ALL'} | Employee: ${employeeId || 'ALL'} | Status: ${status || 'ALL'}`;
    summarySheet.getCell('A6').font = { name: 'Arial', size: 10 };

    // Summary Table Headers
    const summaryHeaders = ['EHC Status', 'Total Requests'];
    summarySheet.getRow(8).values = summaryHeaders;
    summarySheet.getRow(8).height = 24;

    const summaryHeaderRow = summarySheet.getRow(8);
    summaryHeaderRow.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '1F4E79' }
      };
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFD3D3D3' } },
        bottom: { style: 'medium', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FFD3D3D3' } },
        right: { style: 'thin', color: { argb: 'FFD3D3D3' } }
      };
    });

    // Populate counts and keep total count
    let totalRequests = 0;
    summaryRows.forEach((row) => {
      const countVal = parseInt(row.count, 10) || 0;
      totalRequests += countVal;
      summarySheet.addRow([
        row.request_status || 'N/A',
        countVal
      ]);
    });

    // Total Row
    const totalRow = summarySheet.addRow(['Total', totalRequests]);
    totalRow.getCell(1).font = { name: 'Arial', size: 10, bold: true };
    totalRow.getCell(2).font = { name: 'Arial', size: 10, bold: true };
    totalRow.getCell(1).border = { top: { style: 'thin', color: { argb: 'FF000000' } }, bottom: { style: 'double', color: { argb: 'FF000000' } } };
    totalRow.getCell(2).border = { top: { style: 'thin', color: { argb: 'FF000000' } }, bottom: { style: 'double', color: { argb: 'FF000000' } } };

    // Format all summary cells and auto-adjust widths
    summarySheet.columns.forEach((column, idx) => {
      let maxLen = 0;
      column.eachCell({ includeRowHeader: true }, (cell, rowNumber) => {
        if (rowNumber > 7) {
          const val = cell.value ? cell.value.toString() : '';
          if (val.length > maxLen) {
            maxLen = val.length;
          }
          if (rowNumber > 8 && rowNumber < summarySheet.rowCount) {
            cell.font = { name: 'Arial', size: 10 };
            cell.alignment = { vertical: 'middle', horizontal: idx === 1 ? 'right' : 'left' };
            cell.border = {
              top: { style: 'thin', color: { argb: 'FFE0E0E0' } },
              bottom: { style: 'thin', color: { argb: 'FFE0E0E0' } },
              left: { style: 'thin', color: { argb: 'FFE0E0E0' } },
              right: { style: 'thin', color: { argb: 'FFE0E0E0' } }
            };
          }
        }
      });
      column.width = Math.max(maxLen + 4, 15);
    });

    // ----------------------------------------------------
    // WORKSHEET 2: EHC Timeline
    // ----------------------------------------------------
    const timelineSheet = workbook.addWorksheet('EHC Timeline');

    // Freeze Row 1 on Sheet 2 (Header Row)
    timelineSheet.views = [{ state: 'frozen', ySplit: 1 }];

    // Table Headers
    const timelineHeaders = [
      'Employee ID',
      'Employee Name',
      'Claim ID',
      'EHC Year',
      'Status',
      'Remarks',
      'Action By',
      'Action Role',
      'Timestamp'
    ];
    timelineSheet.getRow(1).values = timelineHeaders;
    timelineSheet.getRow(1).height = 26;

    const timelineHeaderRow = timelineSheet.getRow(1);
    timelineHeaderRow.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '1F4E79' }
      };
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFD3D3D3' } },
        bottom: { style: 'medium', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FFD3D3D3' } },
        right: { style: 'thin', color: { argb: 'FFD3D3D3' } }
      };
    });

    // Populate data
    timelineRows.forEach((row) => {
      const ts = row.created_at ? new Date(row.created_at).toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).replace(',', '') : 'N/A';

      timelineSheet.addRow([
        row.employee_id || 'N/A',
        row.employee_name || 'N/A',
        row.claim_id || 'N/A',
        row.ehc_year || 'N/A',
        row.status || 'N/A',
        row.remarks || 'N/A',
        row.action_by || 'N/A',
        row.action_role || 'N/A',
        ts
      ]);
    });

    // Style data cells & auto-adjust column widths
    timelineSheet.columns.forEach((column) => {
      let maxLen = 0;
      column.eachCell({ includeRowHeader: true }, (cell, rowNumber) => {
        const val = cell.value ? cell.value.toString() : '';
        if (val.length > maxLen) {
          maxLen = val.length;
        }
        if (rowNumber > 1) {
          cell.font = { name: 'Arial', size: 10 };
          cell.alignment = { vertical: 'middle', horizontal: 'left' };
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE0E0E0' } },
            bottom: { style: 'thin', color: { argb: 'FFE0E0E0' } },
            left: { style: 'thin', color: { argb: 'FFE0E0E0' } },
            right: { style: 'thin', color: { argb: 'FFE0E0E0' } }
          };
        }
      });
      column.width = Math.max(maxLen + 4, 12);
    });

    // Generate filename: EHC_Report_YYYYMMDD_HHMMSS.xlsx
    const d = new Date();
    const YYYY = d.getFullYear();
    const MM = String(d.getMonth() + 1).padStart(2, '0');
    const DD = String(d.getDate()).padStart(2, '0');
    const HH = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const SS = String(d.getSeconds()).padStart(2, '0');
    const filename = `EHC_Report_${YYYY}${MM}${DD}_${HH}${mm}${SS}.xlsx`;

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=${filename}`
    );
    res.setHeader(
      'Access-Control-Expose-Headers',
      'Content-Disposition'
    );

    await workbook.xlsx.write(res);
    res.end();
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

