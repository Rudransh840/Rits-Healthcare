const { sendEmail } = require('../utils/emailService');
const express = require('express');
const path = require('path');
const fs = require('fs');
const upload = require('../middleware/upload');
const db = require('../config/db');
// const File = require('../models/File'); // Backup
// const Employee = require('../models/Employee'); // Backup
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Helper to map MySQL claim rows to frontend-compatible objects
const mapClaim = (row, userRole) => {
  let frontendStatus = 'PENDING';
  
  if (row.claimType === 'Health Checkup' || row.claim_type === 'Health Checkup') {
    frontendStatus = row.status;
  } else if (userRole === 'HR') {
    if (row.status === 'SBU_APPROVED') {
      frontendStatus = 'PENDING';
    } else if (['HR_APPROVED', 'FINANCE_APPROVED', 'PAID'].includes(row.status)) {
      frontendStatus = 'APPROVED';
    } else if (['HR_REJECTED', 'SBU_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(row.status)) {
      frontendStatus = 'REJECTED';
    }
  } else if (userRole === 'SBU') {
    if (row.status === 'PENDING') {
      frontendStatus = 'PENDING';
    } else if (['SBU_APPROVED', 'HR_APPROVED', 'FINANCE_APPROVED', 'PAID'].includes(row.status)) {
      frontendStatus = 'APPROVED';
    } else if (['SBU_REJECTED', 'HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(row.status)) {
      frontendStatus = 'REJECTED';
    }
  } else {
    if (['PAID', 'APPROVED', 'FINANCE_APPROVED', 'HR_APPROVED', 'SBU_APPROVED'].includes(row.status)) {
      frontendStatus = 'APPROVED';
    } else if (['HR_REJECTED', 'SBU_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(row.status)) {
      frontendStatus = 'REJECTED';
    }
  }

  return {
    id: row.id,
    _id: row.id,
    employeeDbId: row.employeeDbId || null,
    filename: row.filename || '',
    filetype: row.filetype || 'application/pdf',
    uploadedBy: row.uploadedBy || 'N/A',
    employeeName: row.employeeName || '',
    filepath: row.filepath || '',
    acknowledgementPath: row.acknowledgementPath || '',
    summaryReportPath: row.summaryReportPath || '',
    hospitalName: row.hospitalName || 'N/A',
    spouseName: row.spouseName || 'N/A',
    approvalDate: row.approvalDate || null,
    checkupDate: row.checkup_date ? (typeof row.checkup_date === 'string' ? row.checkup_date.split('T')[0] : new Date(row.checkup_date).toISOString().split('T')[0]) : null,
    claimAmount: row.claimAmount ? parseFloat(row.claimAmount) : 0,
    claimType: row.claimType || 'MEDICAL_BILL',
    status: frontendStatus,
    rawStatus: row.status,
    remarks: row.remarks || '',
    sbu: row.sbu || 'N/A',
    createdAt: row.createdAt,
    uploadDate: row.uploadDate || row.createdAt,
    employeeAcknowledgement: row.employeeAcknowledgement || 0,
    hrRecommendation: row.hrRecommendation || 0,
    hrRecommendationLetter: row.hrRecommendationLetter || '',
    hrRecommendedAmount: row.hrRecommendedAmount ? parseFloat(row.hrRecommendedAmount) : null,
    hrRemarks: row.hrRemarks || ''
  };
};

/**
 * @route   POST /api/files/upload
 * @desc    Upload prescription, medical bill or report and record claim
 * @access  Private (Owner/Employee)
 */
router.post('/upload', verifyToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { claimAmount, claimType } = req.body;

    // Fetch uploader's MySQL record
    const [employees] = await db.promise().query(
      'SELECT id, department FROM employees WHERE LOWER(employee_id) = ?',
      [req.user.username.toLowerCase()]
    );

    if (!employees || employees.length === 0) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const employee = employees[0];
    const filepath = `/uploads/${req.file.filename}`;

    // Insert into claims table
    const [claimResult] = await db.promise().query(
      'INSERT INTO claims (employee_id, claim_type, amount, status, document_url, created_by) VALUES (?, ?, ?, ?, ?, ?)',
      [
        employee.id,
        claimType || 'MEDICAL_BILL',
        claimAmount ? parseFloat(claimAmount) : 0,
        'PENDING',
        filepath,
        employee.id
      ]
    );

    const claimId = claimResult.insertId;

    // Insert into documents table
    await db.promise().query(
      'INSERT INTO documents (claim_id, file_name, file_path, uploaded_by) VALUES (?, ?, ?, ?)',
      [
        claimId,
        req.file.filename,
        filepath,
        employee.id
      ]
    );

    res.status(201).json({
      message: 'File uploaded and claim registered successfully',
      file: {
        name: req.file.filename,
        url: filepath,
        type: req.file.mimetype,
        size: req.file.size,
      },
    });
  } catch (error) {
    console.error('File Upload Error:', error.message);
    res.status(500).json({ message: error.message || 'Server error uploading file' });
  }

});

/**
 * @route   POST /api/files/ehc-request
 * @desc    Submit an Executive Health Checkup request (routed straight to HR by setting status to SBU_APPROVED)
 * @access  Private
 */
router.post('/ehc-request', verifyToken, async (req, res) => {
  try {
    const { hospital, hospitalId } = req.body;

    // Fetch uploader's MySQL employee record
    const [employees] = await db.promise().query(
      'SELECT id, department FROM employees WHERE LOWER(employee_id) = ?',
      [req.user.username.toLowerCase()]
    );

    if (!employees || employees.length === 0) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const employee = employees[0];

    // Determine hospital_id and hospital_name dynamically
    let finalHospitalId = hospitalId || null;
    let finalHospitalName = hospital || '';

    if (finalHospitalId) {
      const [hospRows] = await db.promise().query(
        'SELECT hospital_name FROM hospitals WHERE id = ?',
        [finalHospitalId]
      );
      if (hospRows && hospRows.length > 0) {
        finalHospitalName = hospRows[0].hospital_name;
      }
    } else if (finalHospitalName) {
      const [hospRows] = await db.promise().query(
        'SELECT id, hospital_name FROM hospitals WHERE hospital_name LIKE ?',
        [`%${finalHospitalName}%`]
      );
      if (hospRows && hospRows.length > 0) {
        finalHospitalId = hospRows[0].id;
        finalHospitalName = hospRows[0].hospital_name;
      }
    }

    // Insert EHC request claim into claims table.
    // Set status to 'PENDING' directly so it goes straight to HR.
    // Set fixed EHC amount to 8000.00.
    const [claimResult] = await db.promise().query(
      'INSERT INTO claims (employee_id, claim_type, amount, status, document_url, created_by, hospital_id, hospital_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        employee.id,
        'Health Checkup',
        8000.00,
        'PENDING',
        '', // Initial submit has no uploaded files
        employee.id,
        finalHospitalId,
        finalHospitalName
      ]
    );

    res.status(201).json({
      message: 'Executive Health Checkup request successfully registered and routed to HR division!',
      claimId: claimResult.insertId
    });
  } catch (error) {
    console.error('EHC Request Error:', error.message);
    res.status(500).json({ message: error.message || 'Server error creating checkup request' });
  }
});

/**
 * @route   GET /api/files/my-claims
 * @desc    Get all claims submitted by currently logged in user
 * @access  Private
 */
router.get('/my-claims', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      `SELECT 
        c.id AS id,
        c.employee_id AS employeeDbId,
        c.claim_type AS claimType,
        c.amount AS claimAmount,
        c.status AS status,
        c.document_url AS filepath,
        c.acknowledgement_url AS acknowledgementPath,
        c.summary_report_url AS summaryReportPath,
        c.created_at AS createdAt,
        c.created_at AS uploadDate,
        e.employee_id AS uploadedBy,
        e.name AS employeeName,
        e.department AS sbu,
        COALESCE(app.remarks, '') AS remarks,
        c.spouse_name AS spouseName,
        app.approved_at AS approvalDate,
        COALESCE(c.hospital_name, h.hospital_name, 'N/A') AS hospitalName,
        c.checkup_date AS checkup_date,
        c.employee_acknowledgement AS employeeAcknowledgement,
        c.hr_recommendation AS hrRecommendation,
        c.hr_recommendation_letter AS hrRecommendationLetter,
        c.hr_recommended_amount AS hrRecommendedAmount,
        c.hr_remarks AS hrRemarks,
        SUBSTRING_INDEX(c.document_url, '/', -1) AS filename,
        CASE 
          WHEN c.document_url LIKE '%.pdf' THEN 'application/pdf'
          WHEN c.document_url LIKE '%.png' THEN 'image/png'
          WHEN c.document_url LIKE '%.jpg' OR c.document_url LIKE '%.jpeg' THEN 'image/jpeg'
          ELSE 'application/octet-stream'
        END AS filetype
      FROM claims c
      JOIN employees e ON c.employee_id = e.id
      LEFT JOIN hospitals h ON c.hospital_id = h.id
      LEFT JOIN (
        SELECT claim_id, remarks, approved_at 
        FROM approvals 
        WHERE id IN (SELECT MAX(id) FROM approvals GROUP BY claim_id)
      ) app ON c.id = app.claim_id
      WHERE e.id = ?
      ORDER BY c.created_at DESC`,
      [req.user.id]
    );

    res.json(rows.map(row => mapClaim(row, req.user.role)));
  } catch (error) {
    console.error('My Claims Fetch Error:', error);
    res.status(500).json({ message: 'Server error retrieving claims' });
  }
});

/**
 * @route   GET /api/files/pending
 * @desc    Get all pending claims based on role (sequential pipeline visibility)
 * @access  Private (HR, FINANCE, ADMIN, SBU)
 */
router.get('/pending', verifyToken, authorizeRoles('HR', 'FINANCE', 'ADMIN', 'SBU'), async (req, res) => {
  try {
    let query = `
      SELECT 
        c.id AS id,
        c.employee_id AS employeeDbId,
        c.claim_type AS claimType,
        c.amount AS claimAmount,
        c.status AS status,
        c.document_url AS filepath,
        c.created_at AS createdAt,
        c.created_at AS uploadDate,
        e.employee_id AS uploadedBy,
        e.name AS employeeName,
        e.department AS sbu,
        COALESCE(app.remarks, '') AS remarks,
        SUBSTRING_INDEX(c.document_url, '/', -1) AS filename,
        CASE 
          WHEN c.document_url LIKE '%.pdf' THEN 'application/pdf'
          WHEN c.document_url LIKE '%.png' THEN 'image/png'
          WHEN c.document_url LIKE '%.jpg' OR c.document_url LIKE '%.jpeg' THEN 'image/jpeg'
          ELSE 'application/octet-stream'
        END AS filetype
      FROM claims c
      JOIN employees e ON c.employee_id = e.id
      LEFT JOIN (
        SELECT claim_id, remarks 
        FROM approvals 
        WHERE id IN (SELECT MAX(id) FROM approvals GROUP BY claim_id)
      ) app ON c.id = app.claim_id
    `;

    let params = [];
    if (req.user.role === 'ADMIN') {
      // Admins see all non-finalized, non-rejected claims
      query += " WHERE c.status IN ('PENDING', 'SBU_APPROVED', 'HR_APPROVED')";
    } else if (req.user.role === 'SBU') {
      // SBU only sees PENDING claims from their own department
      const [empRows] = await db.promise().query('SELECT department FROM employees WHERE id = ?', [req.user.id]);
      const userDept = empRows && empRows.length > 0 ? empRows[0].department : '';
      query += ' WHERE c.status = ? AND e.department = ?';
      params.push('PENDING', userDept);
    } else if (req.user.role === 'HR') {
      // HR only sees PENDING claims (SBU stage is removed)
      query += ' WHERE c.status = ?';
      params.push('PENDING');
    } else if (req.user.role === 'FINANCE') {
      // Finance only sees HR_APPROVED claims
      query += ' WHERE c.status = ?';
      params.push('HR_APPROVED');
    }

    query += ' ORDER BY c.created_at ASC';

    const [rows] = await db.promise().query(query, params);
    res.json(rows.map(row => mapClaim(row, req.user.role)));
  } catch (error) {
    console.error('Pending Claims Fetch Error:', error);
    res.status(500).json({ message: 'Server error retrieving pending claims' });
  }
});

/**
 * @route   GET /api/files/hr-dashboard-stats
 * @desc    Get counts and totals for HR dashboard stats
 * @access  Private (HR, ADMIN)
 */
router.get('/hr-dashboard-stats', verifyToken, authorizeRoles('HR', 'ADMIN'), async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT 
        COALESCE(SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END), 0) as pendingCount,
        COALESCE(SUM(CASE WHEN status IN ('HR_APPROVED', 'PAID') THEN 1 ELSE 0 END), 0) as approvedCount,
        COALESCE(SUM(CASE WHEN status IN ('HR_REJECTED', 'REJECTED') THEN 1 ELSE 0 END), 0) as rejectedCount,
        COALESCE(SUM(amount), 0) as totalClaimsValue
      FROM claims
    `);

    const stats = rows[0];
    res.json({
      pendingCount: Number(stats.pendingCount),
      approvedCount: Number(stats.approvedCount),
      rejectedCount: Number(stats.rejectedCount),
      totalClaimsValue: Number(stats.totalClaimsValue)
    });
  } catch (error) {
    console.error('HR Dashboard Stats Fetch Error:', error);
    res.status(500).json({ message: 'Server error retrieving HR dashboard statistics' });
  }
});

/**
 * @route   POST /api/files/upload-checkup-docs/:id
 * @desc    Upload checkup documents (Acknowledgement, Bill, Summary Report)
 * @access  Private
 */
router.post('/upload-checkup-docs/:id', verifyToken, upload.fields([
  { name: 'bill', maxCount: 1 },
  { name: 'summaryReport', maxCount: 1 }
]), async (req, res) => {
  const { id } = req.params;
  const { checkupDate, spouseName, hospitalName } = req.body;
  try {
    const [claims] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [id]);
    if (!claims || claims.length === 0) {
      return res.status(404).json({ message: 'Claim document not found' });
    }

    const claim = claims[0];

    // Block uploads unless status = WAITING_DOCUMENT_UPLOAD
    if (claim.status !== 'WAITING_DOCUMENT_UPLOAD') {
      return res.status(400).json({ message: 'Your Health Checkup request has not yet been approved by HR.' });
    }

    // Verify ownership
    if (claim.employee_id !== req.user.id) {
      return res.status(403).json({ message: 'Access Denied: You do not have permissions for this action' });
    }

    if (!checkupDate) {
      return res.status(400).json({ message: 'Checkup completion date is required!' });
    }

    const checkupDateObj = new Date(checkupDate);
    if (isNaN(checkupDateObj.getTime())) {
      return res.status(400).json({ message: 'Invalid checkup completion date format!' });
    }

    if (checkupDateObj > new Date()) {
      return res.status(400).json({ message: 'Checkup completion date cannot be in the future!' });
    }

    if (!req.files || !req.files.bill || !req.files.summaryReport) {
      return res.status(400).json({ message: 'Both Medical Bill and Summary Report are required!' });
    }

    const billFile = req.files.bill[0];
    const summaryFile = req.files.summaryReport[0];

    const documentUrl = `/uploads/${billFile.filename}`;
    const summaryReportUrl = `/uploads/${summaryFile.filename}`;

    // Update claim status, file paths, checkup date, spouse name, and custom hospital name in MySQL
    await db.promise().query(
      `UPDATE claims 
       SET status = 'DOCUMENTS_SUBMITTED', 
           document_url = ?, 
           summary_report_url = ?,
           checkup_date = ?,
           spouse_name = ?,
           hospital_name = ?
       WHERE id = ?`,
      [documentUrl, summaryReportUrl, checkupDate, spouseName || null, hospitalName || null, id]
    );

    // Insert document records in MySQL documents table
    await db.promise().query(
      'INSERT INTO documents (claim_id, file_name, file_path, uploaded_by) VALUES (?, ?, ?, ?), (?, ?, ?, ?)',
      [
        id, billFile.filename, documentUrl, claim.employee_id,
        id, summaryFile.filename, summaryReportUrl, claim.employee_id
      ]
    );

    res.json({ message: 'Documents successfully uploaded and submitted for HR verification!' });
  } catch (error) {
    console.error('Checkup Docs Upload Error:', error);
    res.status(500).json({ message: error.message || 'Server error uploading checkup documents' });
  }
});

/**
 * @route   POST /api/files/forward-to-finance/:id
 * @desc    Verify and forward EHC documents to Finance
 * @access  Private (HR, ADMIN)
 */
router.post('/forward-to-finance/:id', verifyToken, authorizeRoles('HR', 'ADMIN'), upload.single('recommendationLetter'), async (req, res) => {
  const { id } = req.params;
  const { employeeAcknowledgement, hrRecommendation, recommendationAmount, remarks } = req.body;

  try {
    const [claims] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [id]);
    if (!claims || claims.length === 0) {
      return res.status(404).json({ message: 'Claim request not found' });
    }

    const claim = claims[0];
    if (claim.status !== 'DOCUMENTS_SUBMITTED') {
      return res.status(400).json({ message: 'Only claims with status DOCUMENTS_SUBMITTED can be forwarded.' });
    }

    if (employeeAcknowledgement !== 'true' || hrRecommendation !== 'true') {
      return res.status(400).json({ message: 'Both checkboxes must be checked!' });
    }

    if (!recommendationAmount || isNaN(parseFloat(recommendationAmount))) {
      return res.status(400).json({ message: 'Recommendation amount is required and must be numeric!' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'HR Recommendation Letter (PDF) is required!' });
    }

    const recommendationLetterPath = `/uploads/${req.file.filename}`;

    // Update claim record in MySQL
    await db.promise().query(
      `UPDATE claims 
       SET status = 'FINANCE_REVIEW_PENDING', 
           employee_acknowledgement = 1,
           hr_recommendation = 1,
           hr_recommendation_letter = ?,
           hr_recommended_amount = ?,
           hr_remarks = ?,
           hr_verified_by = ?
       WHERE id = ?`,
      [
        recommendationLetterPath,
        parseFloat(recommendationAmount),
        remarks || '',
        req.user.id,
        id
      ]
    );

    // Insert approval record in MySQL
    await db.promise().query(
      'INSERT INTO approvals (claim_id, approver_id, approver_role, action_taken, remarks) VALUES (?, ?, ?, ?, ?)',
      [
        id,
        req.user.id,
        req.user.role,
        'FORWARDED_TO_FINANCE',
        remarks || 'Forwarded to Finance with recommendation letter.'
      ]
    );

    res.json({ message: 'Claim successfully verified and forwarded to Finance!' });
  } catch (error) {
    console.error('Forward to Finance Error:', error);
    res.status(500).json({ message: error.message || 'Server error forwarding claim to Finance' });
  }
});

/**
 * @route   GET /api/files/all
 * @desc    Get all claims (approved, rejected, pending)
 * @access  Private (HR, FINANCE, ADMIN, SBU)
 */
router.get('/all', verifyToken, authorizeRoles('HR', 'FINANCE', 'ADMIN', 'SBU'), async (req, res) => {
  try {
    let query = `
      SELECT 
        c.id AS id,
        c.employee_id AS employeeDbId,
        c.claim_type AS claimType,
        c.amount AS claimAmount,
        c.status AS status,
        c.document_url AS filepath,
        c.acknowledgement_url AS acknowledgementPath,
        c.summary_report_url AS summaryReportPath,
        c.created_at AS createdAt,
        c.created_at AS uploadDate,
        e.employee_id AS uploadedBy,
        e.name AS employeeName,
        e.department AS sbu,
        COALESCE(app.remarks, '') AS remarks,
        c.spouse_name AS spouseName,
        app.approved_at AS approvalDate,
        COALESCE(c.hospital_name, h.hospital_name, 'N/A') AS hospitalName,
        c.checkup_date AS checkup_date,
        c.employee_acknowledgement AS employeeAcknowledgement,
        c.hr_recommendation AS hrRecommendation,
        c.hr_recommendation_letter AS hrRecommendationLetter,
        c.hr_recommended_amount AS hrRecommendedAmount,
        c.hr_remarks AS hrRemarks,
        SUBSTRING_INDEX(c.document_url, '/', -1) AS filename,
        CASE 
          WHEN c.document_url LIKE '%.pdf' THEN 'application/pdf'
          WHEN c.document_url LIKE '%.png' THEN 'image/png'
          WHEN c.document_url LIKE '%.jpg' OR c.document_url LIKE '%.jpeg' THEN 'image/jpeg'
          ELSE 'application/octet-stream'
        END AS filetype
      FROM claims c
      JOIN employees e ON c.employee_id = e.id
      LEFT JOIN hospitals h ON c.hospital_id = h.id
      LEFT JOIN (
        SELECT claim_id, remarks, approved_at 
        FROM approvals 
        WHERE id IN (SELECT MAX(id) FROM approvals GROUP BY claim_id)
      ) app ON c.id = app.claim_id
    `;

    let params = [];
    if (req.user.role === 'SBU') {
      const [empRows] = await db.promise().query('SELECT department FROM employees WHERE id = ?', [req.user.id]);
      const userDept = empRows && empRows.length > 0 ? empRows[0].department : '';
      query += ' WHERE c.status = ? AND e.department = ?';
      params.push('PENDING', userDept);
    } else if (req.user.role === 'HR') {
      // HR sees PENDING, CLARIFICATION_REQUIRED, WAITING_DOCUMENT_UPLOAD, DOCUMENTS_SUBMITTED, FINANCE_REVIEW_PENDING, and approved/rejected statuses
      query += " WHERE c.status IN ('PENDING', 'CLARIFICATION_REQUIRED', 'WAITING_DOCUMENT_UPLOAD', 'DOCUMENTS_SUBMITTED', 'FINANCE_REVIEW_PENDING', 'HR_APPROVED', 'FINANCE_APPROVED', 'PAID', 'HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED')";
    } else if (req.user.role === 'FINANCE') {
      query += " WHERE c.status IN ('HR_APPROVED', 'FINANCE_REVIEW_PENDING', 'PAID', 'FINANCE_REJECTED', 'CLARIFICATION_REQUIRED')";
    }

    console.log("SQL:", query);
    console.log("PARAMS:", params);

    const [rows] = await db.promise().query(query, params);

    console.log("ROWS:", rows);
    res.json(rows.map(row => mapClaim(row, req.user.role)));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving all claims' });
  }
});

/**
 * @route   PUT /api/files/approve/:id
 * @desc    Approve or Reject reimbursement claim / document (multi-stage pipeline)
 * @access  Private (HR, FINANCE, ADMIN, SBU)
 */
router.put('/approve/:id', verifyToken, authorizeRoles('HR', 'FINANCE', 'ADMIN', 'SBU'), async (req, res) => {
  const { id } = req.params;
  const { status, remarks } = req.body;

  if (!['APPROVED', 'REJECTED', 'CLARIFICATION_REQUIRED'].includes(status)) {
    return res.status(400).json({
      message: 'Invalid status update.'
    });
  }

  try {
    const [claims] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [id]);
    if (!claims || claims.length === 0) {
      return res.status(404).json({ message: 'Claim document not found' });
    }

    const claim = claims[0];
    const isCreator = claim.created_by === req.user.id || claim.employee_id === req.user.id;
    const effectiveRole = req.body.role || req.user.role;

    if (isCreator) {
      if (effectiveRole === 'SBU') {
        return res.status(400).json({ message: 'You cannot approve your own claim.' });
      } else if (effectiveRole === 'HR' || effectiveRole === 'ADMIN') {
        return res.status(400).json({ message: 'You cannot approve your own claim.' });
      } else if (effectiveRole === 'FINANCE') {
        return res.status(400).json({ message: 'You cannot process payment for your own claim.' });
      }
    }

    // Sequential multi-stage workflow transitions
    let newDbStatus = claim.status;

    if (status.toUpperCase() === 'REJECTED') {
      if (effectiveRole === 'HR') newDbStatus = 'HR_REJECTED';
      else if (effectiveRole === 'SBU') newDbStatus = 'SBU_REJECTED';
      else if (effectiveRole === 'FINANCE') newDbStatus = 'FINANCE_REJECTED';
      else newDbStatus = 'REJECTED';
    }
    else if (status.toUpperCase() === 'CLARIFICATION_REQUIRED') {
      newDbStatus = 'CLARIFICATION_REQUIRED';
    }
    else if (status.toUpperCase() === 'APPROVED') {
      if (effectiveRole === 'HR' || effectiveRole === 'ADMIN') {
        if (claim.claim_type === 'Health Checkup') {
          newDbStatus = 'WAITING_DOCUMENT_UPLOAD';
        } else {
          newDbStatus = 'HR_APPROVED';
        }
      }
      else if (effectiveRole === 'SBU') newDbStatus = 'SBU_APPROVED';
      else if (effectiveRole === 'FINANCE') {
        if (claim.claim_type === 'Health Checkup') {
          newDbStatus = 'FINANCE_APPROVED';
        } else {
          newDbStatus = 'PAID';
        }
      }
    }

    let updateQuery = 'UPDATE claims SET status = ?';
    let updateParams = [newDbStatus];

    if (effectiveRole === 'SBU') {
      updateQuery += ', sbu_verified_by = ?';
      updateParams.push(req.user.id);
    } else if (effectiveRole === 'HR' || effectiveRole === 'ADMIN') {
      updateQuery += ', hr_verified_by = ?';
      updateParams.push(req.user.id);
    } else if (effectiveRole === 'FINANCE') {
      updateQuery += ', finance_verified_by = ?';
      updateParams.push(req.user.id);
    }

    updateQuery += ' WHERE id = ?';
    updateParams.push(id);

    // Update claim status and approver identity in MySQL
    await db.promise().query(updateQuery, updateParams);
    // Send EHC approval emails
if (
  (effectiveRole === 'HR' || effectiveRole === 'ADMIN') &&
  claim.claim_type === 'Health Checkup' &&
  newDbStatus === 'WAITING_DOCUMENT_UPLOAD'
) {

  const [employeeRows] = await db.promise().query(
    `SELECT name, email
     FROM employees
     WHERE id = ?`,
    [claim.employee_id]
  );

  const [hospitalRows] = await db.promise().query(
    `SELECT hospital_name, email, contact_person
     FROM hospitals
     WHERE id = ?`,
    [claim.hospital_id]
  );

  if (employeeRows.length > 0) {
    const employee = employeeRows[0];

    await sendEmail(
      employee.email,
      'Executive Health Checkup Approved',
      `
      <h2>Executive Health Checkup Approved</h2>
      <p>Dear ${employee.name},</p>

      <p>Your Executive Health Checkup request has been approved by HR.</p>

      <p>Please visit the selected hospital and complete your health checkup.</p>

      <p>After completion, upload:</p>

      <ul>
        <li>Medical Bill</li>
        <li>Summary Report</li>
      </ul>

      <p>Regards,<br/>RITES Healthcare</p>
      `
    );
  }

  if (hospitalRows.length > 0 && hospitalRows[0].email) {
    const hospital = hospitalRows[0];

    await sendEmail(
      hospital.email,
      'Executive Health Checkup Authorization',
      `
      <h2>Executive Health Checkup Authorization</h2>

      <p>Dear ${hospital.contact_person || 'Hospital Team'},</p>

      <p>A RITES employee has been authorized for Executive Health Checkup.</p>

      <p>Please conduct the checkup and provide the necessary reports and billing documents.</p>

      <p>Regards,<br/>RITES Healthcare</p>
      `
    );
  }
}

    // Insert approval record in MySQL
    await db.promise().query(
      'INSERT INTO approvals (claim_id, approver_id, approver_role, action_taken, remarks) VALUES (?, ?, ?, ?, ?)',
      [
        id,
        req.user.id,
        req.user.role,
        status.toUpperCase(),
        remarks || ''
      ]
    );

    // Payments Integration: If Finance approved, record the payment transaction details
    if (req.user.role === 'FINANCE' && status.toUpperCase() === 'APPROVED') {
      const transactionRef = 'TXN' + Math.floor(100000 + Math.random() * 900000);
      const paidAmount = claim.claim_type === 'Health Checkup' ? (claim.hr_recommended_amount || claim.amount) : claim.amount;
      await db.promise().query(
        'INSERT INTO payments (claim_id, paid_amount, payment_status, transaction_ref) VALUES (?, ?, ?, ?)',
        [
          id,
          paidAmount,
          'PAID',
          transactionRef
        ]
      );
    }

    res.json({
      message: `Claim was successfully ${status.toLowerCase()}`,
      claim: {
        id: claim.id,
        _id: claim.id,
        status: status.toUpperCase(),
        remarks: remarks || ''
      }
    });
  } catch (error) {
    console.error('Approve Claim Error:', error);
    res.status(500).json({ message: 'Server error updating claim' });
  }
});

/**
 * @route   GET /api/files/view/:filename
 * @desc    Stream the uploaded file securely
 * @access  Private
 */
router.get('/view/:filename', verifyToken, async (req, res) => {
  const { filename } = req.params;
  const filePath = path.join(__dirname, '../uploads', filename);

  try {
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found on server' });
    }

    // Check permission: Owner of file or HR/Finance/Admin/SBU
    const [rows] = await db.promise().query(
      `SELECT c.*, e.employee_id AS uploadedBy 
       FROM claims c
       JOIN employees e ON c.employee_id = e.id
       WHERE c.document_url LIKE ? 
          OR c.acknowledgement_url LIKE ? 
          OR c.summary_report_url LIKE ? 
          OR c.hr_recommendation_letter LIKE ?`,
      [`%/${filename}`, `%/${filename}`, `%/${filename}`, `%/${filename}`]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: 'File record not found' });
    }

    const fileRecord = rows[0];

    if (req.user.role === 'EMPLOYEE' && fileRecord.uploadedBy !== req.user.username) {
      return res.status(403).json({ message: 'Access Denied: You do not have permissions to view this file' });
    }

    res.sendFile(filePath);
  } catch (error) {
    console.error('File View Error:', error);
    res.status(500).json({ message: 'Server error sending file' });
  }
});

module.exports = router;
