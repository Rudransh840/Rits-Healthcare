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
const mapClaim = (row) => {
  let frontendStatus = 'PENDING';
  if (row.status === 'PAID' || row.status === 'APPROVED' || row.status === 'FINANCE_APPROVED') {
    frontendStatus = 'APPROVED';
  } else if (['HR_REJECTED', 'SBU_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(row.status)) {
    frontendStatus = 'REJECTED';
  }
  
  return {
    id: row.id,
    _id: row.id,
    filename: row.filename || '',
    filetype: row.filetype || 'application/pdf',
    uploadedBy: row.uploadedBy || 'N/A',
    filepath: row.filepath || '',
    claimAmount: row.claimAmount ? parseFloat(row.claimAmount) : 0,
    claimType: row.claimType || 'MEDICAL_BILL',
    status: frontendStatus,
    rawStatus: row.status,
    remarks: row.remarks || '',
    sbu: row.sbu || 'N/A',
    createdAt: row.createdAt,
    uploadDate: row.uploadDate || row.createdAt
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
      'INSERT INTO claims (employee_id, claim_type, amount, status, document_url) VALUES (?, ?, ?, ?, ?)',
      [
        employee.id,
        claimType || 'MEDICAL_BILL',
        claimAmount ? parseFloat(claimAmount) : 0,
        'PENDING',
        filepath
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
 * @route   GET /api/files/my-claims
 * @desc    Get all claims submitted by currently logged in user
 * @access  Private
 */
router.get('/my-claims', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      `SELECT 
        c.id AS id,
        c.claim_type AS claimType,
        c.amount AS claimAmount,
        c.status AS status,
        c.document_url AS filepath,
        c.created_at AS createdAt,
        c.created_at AS uploadDate,
        e.employee_id AS uploadedBy,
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
      WHERE e.id = ?
      ORDER BY c.created_at DESC`,
      [req.user.id]
    );

    res.json(rows.map(mapClaim));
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
    // HR sees PENDING; SBU sees HR_APPROVED; FINANCE sees SBU_APPROVED
    let statusFilter = 'PENDING';
    if (req.user.role === 'SBU') {
      statusFilter = 'HR_APPROVED';
    } else if (req.user.role === 'FINANCE') {
      statusFilter = 'SBU_APPROVED';
    }

    let query = `
      SELECT 
        c.id AS id,
        c.claim_type AS claimType,
        c.amount AS claimAmount,
        c.status AS status,
        c.document_url AS filepath,
        c.created_at AS createdAt,
        c.created_at AS uploadDate,
        e.employee_id AS uploadedBy,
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
      query += " WHERE c.status IN ('PENDING', 'HR_APPROVED', 'SBU_APPROVED')";
    } else {
      query += ' WHERE c.status = ?';
      params.push(statusFilter);
    }

    query += ' ORDER BY c.created_at ASC';

    const [rows] = await db.promise().query(query, params);
    res.json(rows.map(mapClaim));
  } catch (error) {
    console.error('Pending Claims Fetch Error:', error);
    res.status(500).json({ message: 'Server error retrieving pending claims' });
  }
});

/**
 * @route   GET /api/files/all
 * @desc    Get all claims (approved, rejected, pending)
 * @access  Private (HR, FINANCE, ADMIN, SBU)
 */
router.get('/all', verifyToken, authorizeRoles('HR', 'FINANCE', 'ADMIN', 'SBU'), async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      `SELECT 
        c.id AS id,
        c.claim_type AS claimType,
        c.amount AS claimAmount,
        c.status AS status,
        c.document_url AS filepath,
        c.created_at AS createdAt,
        c.created_at AS uploadDate,
        e.employee_id AS uploadedBy,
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
      ORDER BY c.created_at DESC`
    );

    res.json(rows.map(mapClaim));
  } catch (error) {
    console.error('All Claims Fetch Error:', error);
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

  if (!status || !['APPROVED', 'REJECTED'].includes(status.toUpperCase())) {
    return res.status(400).json({ message: 'Invalid status update. Must be APPROVED or REJECTED.' });
  }

  try {
    const [claims] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [id]);
    if (!claims || claims.length === 0) {
      return res.status(404).json({ message: 'Claim document not found' });
    }

    const claim = claims[0];
    let newDbStatus = claim.status;

    // Sequential multi-stage workflow transitions
    if (status.toUpperCase() === 'REJECTED') {
      if (req.user.role === 'HR') newDbStatus = 'HR_REJECTED';
      else if (req.user.role === 'SBU') newDbStatus = 'SBU_REJECTED';
      else if (req.user.role === 'FINANCE') newDbStatus = 'FINANCE_REJECTED';
      else newDbStatus = 'REJECTED';
    } else {
      // APPROVED transition
      if (req.user.role === 'HR') newDbStatus = 'HR_APPROVED';
      else if (req.user.role === 'SBU') newDbStatus = 'SBU_APPROVED';
      else if (req.user.role === 'FINANCE') newDbStatus = 'PAID'; // Automatically marked as PAID on Finance approval
    }

    // Update claim status in MySQL
    await db.promise().query('UPDATE claims SET status = ? WHERE id = ?', [newDbStatus, id]);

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
      await db.promise().query(
        'INSERT INTO payments (claim_id, paid_amount, payment_status, transaction_ref) VALUES (?, ?, ?, ?)',
        [
          id,
          claim.amount,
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
       WHERE c.document_url LIKE ?`,
      [`%/${filename}`]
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
