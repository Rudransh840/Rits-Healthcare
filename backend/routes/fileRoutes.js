const { sendEmail } = require('../utils/emailService');
const { generateAuthorizationPDF, cleanupPDF } = require('../services/latexGenerator');
const express = require('express');
const path = require('path');
const fs = require('fs');
const upload = require('../middleware/upload');
const db = require('../config/db');
// const File = require('../models/File'); // Backup
// const Employee = require('../models/Employee'); // Backup
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const { assignNextFinance, lazyAssignUnassignedFinanceClaims } = require('../services/assignmentService');
const notificationService = require('../services/notificationService');
const NOTIFICATION_TYPES = require('../constants/notificationTypes');
const notificationRouteBuilder = require('../utils/notificationRouteBuilder');
const { verifyClaimOwnership } = require('../middleware/claimOwnership');


const router = express.Router();

// Helper to map MySQL claim rows to frontend-compatible objects
const mapClaim = (row, userRole, claimApprovals = [], claimDocs = []) => {
  let frontendStatus = 'PENDING';
  
  if (userRole === 'EMPLOYEE' && row.status === 'HR_CLARIFICATION_REQUIRED') {
    frontendStatus = 'UNDER_INTERNAL_REVIEW';
  } else if (row.status === 'HR_CLARIFICATION_REQUIRED') {
    frontendStatus = 'HR_CLARIFICATION_REQUIRED';
  } else if (row.status === 'CLARIFICATION_REQUIRED') {
    frontendStatus = 'CLARIFICATION_REQUIRED';
  } else if (row.claimType === 'Health Checkup' || row.claim_type === 'Health Checkup') {
    frontendStatus = row.status;
  } else if (userRole === 'HR') {
    if (['HR_APPROVED', 'FINANCE_APPROVED', 'PAID'].includes(row.status)) {
      frontendStatus = 'APPROVED';
    } else if (['HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(row.status)) {
      frontendStatus = 'REJECTED';
    }
  } else {
    if (['PAID', 'APPROVED', 'FINANCE_APPROVED', 'HR_APPROVED'].includes(row.status)) {
      frontendStatus = 'APPROVED';
    } else if (['HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(row.status)) {
      frontendStatus = 'REJECTED';
    }
  }

  // Filter approvals and docs for this specific claim
  const approvalsForClaim = claimApprovals.filter(a => a.claim_id === row.id);
  const docsForClaim = [...claimDocs.filter(d => d.claim_id === row.id)].sort((a, b) => a.id - b.id);

  // Latest clarification response
  const latestResponse = approvalsForClaim.find(a => a.action_taken === 'EMPLOYEE_CLARIFICATION_RESPONDED');
  const employee_clarification_response = latestResponse ? (latestResponse.remarks ? latestResponse.remarks.replace(/^Clarification response:\s*/i, '') : '') : '';
  const clarification_response_date = latestResponse ? latestResponse.approved_at : null;

  // Filter bills & summary reports
  const bills = docsForClaim.filter(d => d.file_name.startsWith('bill-') || d.file_name.startsWith('file-'));
  const summaries = docsForClaim.filter(d => d.file_name.startsWith('summaryReport-'));
  const additionals = docsForClaim.filter(d => d.file_name.startsWith('additionalDoc-'));

  const latest_medical_bill = bills.length > 0 ? bills[bills.length - 1].file_path : (row.document_url || row.filepath || '');
  const original_medical_bill = bills.length > 0 ? bills[0].file_path : (row.document_url || row.filepath || '');

  const latest_summary_report = summaries.length > 0 ? summaries[summaries.length - 1].file_path : (row.summary_report_url || row.summaryReportPath || '');
  const original_summary_report = summaries.length > 0 ? summaries[0].file_path : (row.summary_report_url || row.summaryReportPath || '');

  const additionalDocs = additionals.map(d => ({
    id: d.id,
    file_name: d.file_name,
    file_path: d.file_path,
    uploaded_at: d.uploaded_at
  }));

  return {
    id: row.id,
    _id: row.id,
    employeeDbId: row.employeeDbId || null,
    filename: row.filename || '',
    filetype: row.filetype || 'application/pdf',
    uploadedBy: row.uploadedBy || 'N/A',
    employeeName: row.employeeName || '',
    filepath: latest_medical_bill,
    acknowledgementPath: row.acknowledgementPath || '',
    summaryReportPath: latest_summary_report,
    hospitalName: row.hospitalName || 'N/A',
    spouseName: row.spouseName || 'N/A',
    approvalDate: row.approvalDate || null,
    checkupDate: row.checkup_date ? (typeof row.checkup_date === 'string' ? row.checkup_date.split('T')[0] : new Date(row.checkup_date).toISOString().split('T')[0]) : null,
    claimAmount: row.claimAmount ? parseFloat(row.claimAmount) : 0,
    claimType: row.claimType || 'MEDICAL_BILL',
    status: frontendStatus,
    rawStatus: row.status,
    current_owner: row.current_owner || 'HR',
    remarks: row.remarks || '',
    clarificationRemarks: row.clarification_remarks || '',
    clarification_remarks: row.clarification_remarks || '',
    employee_clarification_response,
    clarification_response_date,
    medical_bill: latest_medical_bill,
    summary_report: latest_summary_report,
    original_medical_bill,
    original_summary_report,
    additional_documents: additionalDocs,
    sbu: row.sbu || 'N/A',
    createdAt: row.createdAt,
    uploadDate: row.uploadDate || row.createdAt,
    employeeAcknowledgement: row.employeeAcknowledgement || 0,
    hrRecommendation: row.hrRecommendation || 0,
    hrRecommendationLetter: row.hrRecommendationLetter || '',
    hrRecommendedAmount: row.hrRecommendedAmount ? parseFloat(row.hrRecommendedAmount) : null,
    hrRemarks: row.hrRemarks || '',
    admissibleAmount: (row.admissibleAmount !== undefined && row.admissibleAmount !== null) ? parseFloat(row.admissibleAmount) : null,
    financeRemarks: row.financeRemarks || '',
    rejectedBy: row.rejected_by || '',
    rejectionReason: row.rejection_reason || '',
    rejectionDate: row.rejection_date || null,
    paymentAmount: (row.paidAmount !== undefined && row.paidAmount !== null) ? parseFloat(row.paidAmount) : null,
    paidAmount: (row.paidAmount !== undefined && row.paidAmount !== null) ? parseFloat(row.paidAmount) : null,
    paymentDestination: row.paymentDestination || 'EMPLOYEE',
    payment_destination: row.paymentDestination || 'EMPLOYEE',
    paidToName: row.paidToName || null,
    paid_to_name: row.paidToName || null,
    voucherNumber: row.voucherNumber || null,
    voucherStatus: row.voucherStatus || null,
    sapReference: row.sapReference || null,
    paymentDate: row.paymentDate || null,
    assigned_hr_id: row.assigned_hr_id || null,
    assigned_finance_id: row.assigned_finance_id || null,
    ehcEmployeeName: row.ehcEmployeeName || '',
    ehcGender: row.ehcGender || '',
    ehcDob: row.ehcDob || '',
    ehcAge: row.ehcAge || '',
    ehcMobile: row.ehcMobile || '',
    ehcDesignation: row.ehcDesignation || '',
    ehcDepartment: row.ehcDepartment || '',
    ehcEmploymentPlacement: row.ehcEmploymentPlacement || '',
    ehcCategory: row.ehcCategory || '',
    ehcPreferredExaminationDate: row.ehcPreferredExaminationDate || '',
    ehcRequestScope: row.ehcRequestScope || '',
    ehcApprovedScope: row.ehcApprovedScope || '',
    ehcYear: row.ehcYear || '',
    ehcRequestDate: row.ehcRequestDate || '',
    hospitalAddress: row.hospitalAddress || 'N/A',
    hospitalValidTill: row.hospitalValidTill || '',
    hospitalCode: row.hospitalCode || '',
    hospitalCity: row.hospitalCity || 'N/A',
    hospitalState: row.hospitalState || 'N/A',
    hospitalCategory: row.hospitalCategory || 'N/A',
    hospitalPhone: row.hospitalPhone || 'N/A',
    hospitalEmpanelled: row.hospitalEmpanelled || 'N/A',
    employeeCode: row.employeeCode || '',
    employeePhone: row.employeePhone || '',
    employeeDob: row.employeeDob || '',
    employeeGender: row.employeeGender || '',
    employeeDepartment: row.employeeDepartment || '',
    employeeEmail: row.employeeEmail || 'N/A',
    employeeIntercom: row.employeeIntercom || 'N/A',
    employeeDateOfJoining: row.employeeDateOfJoining || 'N/A',
    employeeGrade: row.employeeGrade || 'N/A',
    employeeLocation: row.employeeLocation || 'N/A',
    employeeDivision: row.employeeDivision || 'N/A',
    employeeCategory: row.employeeCategory || 'N/A',
    employeeDesignation: row.employeeDesignation || 'N/A',
    ehcIntercomNumber: row.ehcIntercomNumber || 'N/A',
    lastEhcDate: row.lastEhcDate || '',
    dependents: row.dependents || []
  };

  const employeeRecord = {
    designation: row.employeeDesignation || null,
    email: row.employeeEmail || null,
    date_of_joining: row.employeeDateOfJoining || null,
    intercom_number: row.employeeIntercom || null,
    location: row.employeeLocation || null,
    division: row.employeeDivision || null,
    category: row.employeeCategory || null,
    grade: row.employeeGrade || null
  };
  const hospitalRecord = {
    hospital_name: row.hospitalName || null,
    hospital_address: row.hospitalAddress || null,
    hospital_city: row.hospitalCity || null,
    hospital_state: row.hospitalState || null,
    hospital_category: row.hospitalCategory || null,
    hospital_phone: row.hospitalPhone || null,
    hospital_valid_till: row.hospitalValidTill || null,
    hospital_code: row.hospitalCode || null
  };

  console.log("employeeRecord:", employeeRecord);
  console.log("hospitalRecord:", hospitalRecord);
  console.log("apiResponse:", mapped);

  return mapped;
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
      'SELECT id, employee_id, department FROM employees WHERE LOWER(employee_id) = ?',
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
        employee.employee_id,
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
 * @desc    Submit an Executive Health Checkup request (routed straight to HR by setting status to PENDING)
 * @access  Private
 */
router.post('/ehc-request', verifyToken, async (req, res) => {
  try {
    const { hospital, hospitalId } = req.body;

    // Fetch uploader's MySQL employee record
    const [employees] = await db.promise().query(
      'SELECT id, employee_id, department FROM employees WHERE LOWER(employee_id) = ?',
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
        employee.employee_id,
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
        c.clarification_remarks AS clarification_remarks,
        c.spouse_name AS spouseName,
        app.approved_at AS approvalDate,
        COALESCE(c.hospital_name, h.hospital_name, 'N/A') AS hospitalName,
        c.checkup_date AS checkup_date,
        c.employee_acknowledgement AS employeeAcknowledgement,
        c.hr_recommendation AS hrRecommendation,
        c.hr_recommendation_letter AS hrRecommendationLetter,
        c.hr_recommended_amount AS hrRecommendedAmount,
        c.hr_remarks AS hrRemarks,
        c.current_owner AS current_owner,
        c.admissible_amount AS admissibleAmount,
        c.payment_destination AS paymentDestination,
        c.paid_to_name AS paidToName,
        p.paid_amount AS paidAmount,
        c.voucher_number AS voucherNumber,
        v.status AS voucherStatus,
        v.sap_reference AS sapReference,
        v.payment_date AS paymentDate,
        SUBSTRING_INDEX(c.document_url, '/', -1) AS filename,
        m.assigned_hr_id AS assigned_hr_id,
        m.assigned_finance_id AS assigned_finance_id,
        m.request_scope AS ehcRequestScope,
        m.approved_scope AS ehcApprovedScope,
        CASE 
          WHEN c.document_url LIKE '%.pdf' THEN 'application/pdf'
          WHEN c.document_url LIKE '%.png' THEN 'image/png'
          WHEN c.document_url LIKE '%.jpg' OR c.document_url LIKE '%.jpeg' THEN 'image/jpeg'
          ELSE 'application/octet-stream'
        END AS filetype
      FROM claims c
      JOIN employees e ON c.employee_id = e.employee_id
      LEFT JOIN hospitals h ON c.hospital_id = h.id
      LEFT JOIN payments p ON c.id = p.claim_id
      LEFT JOIN vouchers v ON c.id = v.claim_id
      LEFT JOIN ehc_master m ON c.id = m.claim_id
      LEFT JOIN (
        SELECT claim_id, remarks, approved_at 
        FROM approvals 
        WHERE id IN (SELECT MAX(id) FROM approvals GROUP BY claim_id)
      ) app ON c.id = app.claim_id
      WHERE e.employee_id = ?
      ORDER BY c.created_at DESC`,
      [req.user.employee_id]
    );

    console.log("JWT User:", req.user);
    console.log("Employee ID Used:", req.user.employee_id);
    console.log("Claims Found:", rows.length);

    const [approvals] = await db.promise().query(
      `SELECT claim_id, remarks, approved_at 
       FROM approvals 
       WHERE action_taken = 'EMPLOYEE_CLARIFICATION_RESPONDED' 
       ORDER BY id DESC`
    );
    const [documents] = await db.promise().query(
      `SELECT id, claim_id, file_name, file_path, uploaded_at 
       FROM documents 
       ORDER BY id DESC`
    );

    res.json(rows.map(row => mapClaim(row, req.user.role, approvals, documents)));
  } catch (error) {
    console.error('My Claims Fetch Error:', error);
    res.status(500).json({ message: 'Server error retrieving claims' });
  }
});

/**
 * @route   GET /api/files/pending
 * @desc    Get all pending claims based on role (sequential pipeline visibility)
 * @access  Private (HR, FINANCE, ADMIN)
 */
router.get('/pending', verifyToken, authorizeRoles('HR', 'FINANCE_PREPARER', 'ADMIN'), async (req, res) => {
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
        COALESCE(app.remarks, '') AS remarks,
        c.clarification_remarks AS clarification_remarks,
        c.admissible_amount AS admissibleAmount,
        c.finance_remarks AS financeRemarks,
        c.hr_recommended_amount AS hrRecommendedAmount,
        c.hr_remarks AS hrRemarks,
        c.current_owner AS current_owner,
        c.payment_destination AS paymentDestination,
        c.paid_to_name AS paidToName,
        p.paid_amount AS paidAmount,
        c.voucher_number AS voucherNumber,
        v.status AS voucherStatus,
        v.sap_reference AS sapReference,
        v.payment_date AS paymentDate,
        SUBSTRING_INDEX(c.document_url, '/', -1) AS filename,
        hr.employee_id AS assigned_hr_id,
        fin.employee_id AS assigned_finance_id,
        CASE 
          WHEN c.document_url LIKE '%.pdf' THEN 'application/pdf'
          WHEN c.document_url LIKE '%.png' THEN 'image/png'
          WHEN c.document_url LIKE '%.jpg' OR c.document_url LIKE '%.jpeg' THEN 'image/jpeg'
          ELSE 'application/octet-stream'
        END AS filetype,
        m.employee_name AS ehcEmployeeName,
        m.gender AS ehcGender,
        DATE_FORMAT(m.dob, "%Y-%m-%d") AS ehcDob,
        m.age AS ehcAge,
        m.mobile AS ehcMobile,
        m.designation AS ehcDesignation,
        m.department AS ehcDepartment,
        m.employment_placement AS ehcEmploymentPlacement,
        m.category AS ehcCategory,
        DATE_FORMAT(m.preferred_examination_date, "%Y-%m-%d") AS ehcPreferredExaminationDate,
        m.request_scope AS ehcRequestScope,
        m.approved_scope AS ehcApprovedScope,
        m.ehc_year AS ehcYear,
        DATE_FORMAT(m.created_at, "%Y-%m-%d") AS ehcRequestDate,
        m.intercom_number AS ehcIntercomNumber,
        COALESCE(h.hospital_name, c.hospital_name, 'N/A') AS hospitalName,
        COALESCE(h.address, 'N/A') AS hospitalAddress,
        h.valid_till AS hospitalValidTill,
        h.hospital_code AS hospitalCode,
        COALESCE(hc.city_name, c.city, 'N/A') AS hospitalCity,
        COALESCE(hc.state_name, c.state, 'N/A') AS hospitalState,
        NULL AS hospitalCategory,
        h.phone AS hospitalPhone,
        NULL AS hospitalEmpanelled,
        e.employee_id AS employeeCode,
        e.phone AS employeePhone,
        DATE_FORMAT(e.dob, "%Y-%m-%d") AS employeeDob,
        e.gender AS employeeGender,
        e.department AS employeeDepartment,
        e.email AS employeeEmail,
        e.intercom_number AS employeeIntercom,
        DATE_FORMAT(e.date_of_joining, "%Y-%m-%d") AS employeeDateOfJoining,
        e.designation AS employeeDesignation,
        e.location AS employeeLocation,
        e.employment_placement AS employeeDivision,
        e.category AS employeeCategory,
        e.grade AS employeeGrade,
        (SELECT DATE_FORMAT(m2.created_at, "%Y-%m-%d") 
         FROM ehc_master m2 
         WHERE m2.employee_id = e.employee_id AND m2.ehc_year < m.ehc_year 
         ORDER BY m2.ehc_year DESC LIMIT 1) AS lastEhcDate
      FROM claims c
      JOIN employees e ON c.employee_id = e.employee_id
      LEFT JOIN payments p ON c.id = p.claim_id
      LEFT JOIN vouchers v ON c.id = v.claim_id
      LEFT JOIN ehc_master m ON c.id = m.claim_id
      LEFT JOIN hospitals h ON c.hospital_id = h.id
      LEFT JOIN cities hc ON h.city_id = hc.id
      LEFT JOIN employees hr ON c.assigned_hr_id = hr.id
      LEFT JOIN employees fin ON c.assigned_finance_preparer_id = fin.id
      LEFT JOIN (
        SELECT claim_id, remarks 
        FROM approvals 
        WHERE id IN (SELECT MAX(id) FROM approvals GROUP BY claim_id)
      ) app ON c.id = app.claim_id
    `;

    let params = [];
    if (req.user.role === 'ADMIN') {
      // Admins see all non-finalized, non-rejected claims
      query += " WHERE c.status IN ('PENDING', 'HR_VERIFICATION_PENDING', 'HR_APPROVED', 'FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED','FINANCE_APPROVED', 'VOUCHER_GENERATED')";
    } else if (req.user.role === 'HR') {
      // HR sees PENDING and HR_VERIFICATION_PENDING claims (EHC assigned strictly to logged in HR)
      query += " WHERE c.status IN ('PENDING', 'HR_VERIFICATION_PENDING') AND c.created_by != ? AND (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?)";
      params.push(req.user.id, req.user.id);
    } else if (req.user.role === 'FINANCE_PREPARER') {
      // Finance Preparer sees claims assigned to them
      query += " WHERE c.status IN ('HR_APPROVED', 'FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', 'VOUCHER_GENERATED', 'FINANCE_APPROVED') AND c.created_by != ? AND (c.claim_type != 'Health Checkup' OR c.assigned_finance_preparer_id = ?)";
      params.push(req.user.id, req.user.id);
    }

    query += ' ORDER BY c.created_at ASC';

    const [rows] = await db.promise().query(query, params);

    const [approvals] = await db.promise().query(
      `SELECT claim_id, remarks, approved_at 
       FROM approvals 
       WHERE action_taken = 'EMPLOYEE_CLARIFICATION_RESPONDED' 
       ORDER BY id DESC`
    );
    const [documents] = await db.promise().query(
      `SELECT id, claim_id, file_name, file_path, uploaded_at 
       FROM documents 
       ORDER BY id DESC`
    );

    res.json(rows.map(row => mapClaim(row, req.user.role, approvals, documents)));
  } catch (error) {
    console.error('Pending Claims Fetch Error:', error);
    res.status(500).json({ message: 'Server error retrieving pending claims' });
  }
});

/**
 * @route   GET /api/files/hr-dashboard-stats
 * @desc    Live SQL metrics for the HR dashboard summary cards
 * @access  Private (HR, ADMIN)
 *
 * Two separate concerns kept strictly separate:
 *   Queue stats   → claims table  (current workflow position)
 *   Approval stats → approvals table (immutable audit, date-scoped)
 *
 * Workflow facts:
 *   HR approves EHC   → claims.status='WAITING_DOCUMENT_UPLOAD', approvals.action_taken='APPROVED'
 *   HR approves other → claims.status='HR_APPROVED',             approvals.action_taken='APPROVED'
 *   HR rejects        → claims.status='HR_REJECTED',             approvals.action_taken='HR_REJECTED'
 */
router.get('/hr-dashboard-stats', verifyToken, authorizeRoles('HR', 'ADMIN'), async (req, res) => {
  try {
    const isHR = req.user.role === 'HR';
    const hrId = req.user.id;

    let queueQuery, approvalQuery, params;
    console.log("========== HR DASHBOARD ==========");
    console.log(req.user);
    console.log("HR ID:", req.user.id);
    console.log("Employee Code:", req.user.employee_id);
    console.log("=================================");

    if (isHR) {
      // ── Queue stats from claims table ────────────────────────────────────────
      queueQuery = `
        SELECT
          COUNT(*)                                                      AS assignedRequests,
          SUM(status = 'PENDING')                                       AS pendingApprovals,
          SUM(status = 'WAITING_DOCUMENT_UPLOAD')                       AS waitingDocuments,
          SUM(status = 'DOCUMENTS_SUBMITTED')                           AS documentsSubmitted,
          SUM(status = 'EMPLOYEE_CLARIFICATION_REQUIRED')               AS clarificationsRaised
        FROM claims
        WHERE assigned_hr_id = ?
      `;

      // ── Approval stats from approvals table (date-scoped, never touches claims.status) ──
      approvalQuery = `
        SELECT
          COUNT(DISTINCT CASE WHEN action_taken='APPROVED'    THEN claim_id END) AS approvedToday,
          COUNT(DISTINCT CASE WHEN action_taken='HR_REJECTED' THEN claim_id END) AS rejectedToday,
          (SELECT COALESCE(SUM(c.amount), 0)
           FROM approvals a2
           JOIN claims c ON c.id = a2.claim_id
           WHERE a2.approver_id   = ?
             AND a2.approver_role = 'HR'
             AND a2.action_taken  = 'APPROVED'
             AND DATE(a2.approved_at) = CURDATE()) AS claimsValueToday
        FROM approvals
        WHERE approver_id   = ?
          AND approver_role = 'HR'
          AND DATE(approved_at) = CURDATE()
      `;
      params = { queue: [hrId], approval: [hrId, hrId] };

    } else {
      // ADMIN: global view across all HR users
      queueQuery = `
        SELECT
          COUNT(*)                                                      AS assignedRequests,
          SUM(status = 'PENDING')                                       AS pendingApprovals,
          SUM(status = 'WAITING_DOCUMENT_UPLOAD')                       AS waitingDocuments,
          SUM(status = 'DOCUMENTS_SUBMITTED')                           AS documentsSubmitted,
          SUM(status = 'EMPLOYEE_CLARIFICATION_REQUIRED')               AS clarificationsRaised
        FROM claims
      `;
      approvalQuery = `
        SELECT
          COUNT(DISTINCT CASE WHEN action_taken='APPROVED'    THEN claim_id END) AS approvedToday,
          COUNT(DISTINCT CASE WHEN action_taken='HR_REJECTED' THEN claim_id END) AS rejectedToday,
          (SELECT COALESCE(SUM(c.amount), 0)
           FROM approvals a2
           JOIN claims c ON c.id = a2.claim_id
           WHERE a2.approver_role = 'HR'
             AND a2.action_taken  = 'APPROVED'
             AND DATE(a2.approved_at) = CURDATE()) AS claimsValueToday
        FROM approvals
        WHERE approver_role = 'HR'
          AND DATE(approved_at) = CURDATE()
      `;
      params = { queue: [], approval: [] };
    }

    const [[queueRow]] = await db.promise().query(queueQuery, params.queue);
    const [[approvalRow]] = await db.promise().query(approvalQuery, params.approval);

    const cards = {
      assignedRequests:    Number(queueRow.assignedRequests    || 0),
      pendingApprovals:    Number(queueRow.pendingApprovals    || 0),
      waitingDocuments:    Number(queueRow.waitingDocuments    || 0),
      documentsSubmitted:  Number(queueRow.documentsSubmitted  || 0),
      clarificationsRaised:Number(queueRow.clarificationsRaised|| 0),
      approvedToday:       Number(approvalRow.approvedToday    || 0),
      rejectedToday:       Number(approvalRow.rejectedToday    || 0),
      claimsValueToday:    Number(approvalRow.claimsValueToday || 0)
    };

    res.json({
      // Full spec-defined shape
      cards,
      // Flat backward-compat aliases so existing frontend bindings keep working
      pendingCount:     cards.pendingApprovals,
      approvedCount:    cards.approvedToday,
      rejectedCount:    cards.rejectedToday,
      totalClaimsValue: cards.claimsValueToday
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
  const { checkupDate, spouseName, hospitalName, responseRemarks } = req.body;

  // Debug logging
  console.log('[upload-checkup-docs] req.body:', req.body);
  console.log('[upload-checkup-docs] req.files:', req.files ? Object.keys(req.files) : 'none');

  try {
    const [claims] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [id]);
    if (!claims || claims.length === 0) {
      return res.status(404).json({ message: 'Claim document not found' });
    }

    const claim = claims[0];

    // Block uploads unless status is WAITING_DOCUMENT_UPLOAD or CLARIFICATION_REQUIRED / EMPLOYEE_CLARIFICATION_REQUIRED
    if (!['WAITING_DOCUMENT_UPLOAD', 'CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(claim.status)) {
      return res.status(400).json({ message: 'Your Health Checkup request has not yet been approved by HR.' });
    }

    // Verify ownership
    console.log("CLAIM EMPLOYEE:", claim.employee_id);
console.log("REQ USER:", req.user);
    if (claim.employee_id !== req.user.employee_id) {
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

    let targetStatus = 'DOCUMENTS_SUBMITTED';
    let auditAction = null;
    if (['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(claim.status)) {
      targetStatus = 'HR_VERIFICATION_PENDING';
      auditAction = 'EMPLOYEE_CLARIFICATION_RESPONDED';
    }

    // Update claim status, file paths, checkup date, spouse name, custom hospital name, and assign to HR in MySQL
    await db.promise().query(
      `UPDATE claims 
       SET status = ?, 
           document_url = ?, 
           summary_report_url = ?,
           checkup_date = ?,
           spouse_name = ?,
           hospital_name = ?,
           current_owner = 'HR'
       WHERE id = ?`,
      [targetStatus, documentUrl, summaryReportUrl, checkupDate, spouseName || null, hospitalName || null, id]
    );

    // Insert document records in MySQL documents table
    await db.promise().query(
      'INSERT INTO documents (claim_id, file_name, file_path, uploaded_by) VALUES (?, ?, ?, ?), (?, ?, ?, ?)',
      [
        id, billFile.filename, documentUrl, req.user.id,
        id, summaryFile.filename, summaryReportUrl, req.user.id
      ]
    );

    if (auditAction) {
      const auditRemarks = responseRemarks
        ? `Clarification response: ${responseRemarks}`
        : 'Clarification documents submitted by employee.';

      await db.promise().query(
        'INSERT INTO approvals (claim_id, approver_id, approver_role, action_taken, remarks, old_status, new_status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, req.user.id, req.user.role, auditAction, auditRemarks, claim.status, targetStatus]
      );
      await db.promise().query(
        'INSERT INTO audit_logs (employee_id, action, entity_type, entity_id, description) VALUES (?, ?, ?, ?, ?)',
        [req.user.id, auditAction, 'CLAIM', id, auditRemarks]
      );
    }


    if (claim.claim_type === 'Health Checkup' || claim.claimType === 'Health Checkup') {
      const currentYear = new Date().getFullYear();
      await db.promise().query(
        `UPDATE ehc_master SET request_status = ? WHERE employee_id = ? AND (claim_id = ? OR ehc_year = ?)`,
        [targetStatus, claim.employee_id, id, currentYear]
      );
      await db.promise().query(
        `INSERT INTO ehc_status_history (employee_id, ehc_year, status, remarks, action_by, action_role) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [claim.employee_id, currentYear, targetStatus, `Documents uploaded. Status: ${targetStatus}`, req.user.employee_id || req.user.username || 'Employee', 'EMPLOYEE']
      );
    }

    if (claim.assigned_hr_id) {
      const isResubmit = ['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(claim.status);
      notificationService.createNotification({
        recipientId: claim.assigned_hr_id,
        claimId: id,
        notificationType: isResubmit ? NOTIFICATION_TYPES.CLARIFICATION_RESUBMITTED : NOTIFICATION_TYPES.DOCUMENTS_UPLOADED,
        title: isResubmit ? 'Clarification Resubmitted' : 'Documents Uploaded',
        message: `Employee ${req.user.employee_id || req.user.username} ${isResubmit ? 'resubmitted documents' : 'uploaded medical documents'} for claim ID ${id}.`,
        actionUrl: notificationRouteBuilder.buildHrClaimUrl(id)
      });
    }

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
router.post('/forward-to-finance/:id', verifyToken, authorizeRoles('HR', 'ADMIN'), verifyClaimOwnership, upload.single('recommendationLetter'), async (req, res) => {
  const { id } = req.params;
  const { employeeAcknowledgement, hrRecommendation, recommendationAmount, remarks } = req.body;

  try {
    const [claims] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [id]);
    if (!claims || claims.length === 0) {
      return res.status(404).json({ message: 'Claim request not found' });
    }

    const claim = claims[0];
    if (!['DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING'].includes(claim.status)) {
      return res.status(400).json({ message: 'Only claims with status DOCUMENTS_SUBMITTED or HR_VERIFICATION_PENDING can be forwarded.' });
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

    const connection = await db.promise().getConnection();
    try {
      await connection.beginTransaction();

      // Retrieve the claim inside the transaction to lock it and get its current state
      const [claims] = await connection.query('SELECT * FROM claims WHERE id = ? FOR UPDATE', [id]);
      if (!claims || claims.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(404).json({ message: 'Claim request not found' });
      }

      const claim = claims[0];
      if (!['DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING'].includes(claim.status)) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({ message: 'Only claims with status DOCUMENTS_SUBMITTED or HR_VERIFICATION_PENDING can be forwarded.' });
      }

      // Update claim to 'HR_VERIFICATION_PENDING' state first to pass assignNextFinance version check
      await connection.query(
        `UPDATE claims 
         SET status = 'HR_VERIFICATION_PENDING', 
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

      // Call assignNextFinance inside the transaction
      const assignedFinanceDbId = await assignNextFinance(connection, id);

      // Update final target status and current owner
      await connection.query(
        `UPDATE claims 
         SET status = 'FINANCE_REVIEW_PENDING', 
             current_owner = 'FINANCE'
         WHERE id = ?`,
         [id]
      );

      // Insert approval record in MySQL
      await connection.query(
        'INSERT INTO approvals (claim_id, approver_id, approver_role, action_taken, remarks, old_status, new_status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          id,
          req.user.id,
          req.user.role,
          'FORWARDED_TO_FINANCE',
          remarks || 'Forwarded to Finance with recommendation letter.',
          claim.status,
          'FINANCE_REVIEW_PENDING'
        ]
      );

      if (claim.claim_type === 'Health Checkup' || claim.claimType === 'Health Checkup') {
        const [[ehcMaster]] = await connection.query(
          'SELECT employee_id, ehc_year FROM ehc_master WHERE claim_id = ?',
          [id]
        );
        if (ehcMaster) {
          // Dual-write integer ID to ehc_master
          await connection.query(
            `UPDATE ehc_master SET request_status = 'FINANCE_REVIEW_PENDING', assigned_finance_id = ? WHERE claim_id = ?`,
            [assignedFinanceDbId, id]
          );
          await connection.query(
            `INSERT INTO ehc_status_history (employee_id, ehc_year, status, remarks, action_by, action_role) 
             VALUES (?, ?, 'HR_DOCUMENT_VERIFIED', 'HR verified uploaded documents', ?, ?)`,
            [ehcMaster.employee_id, ehcMaster.ehc_year, req.user.username || 'HR', req.user.role]
          );
          await connection.query(
            `INSERT INTO ehc_status_history (employee_id, ehc_year, status, remarks, action_by, action_role) 
             VALUES (?, ?, 'FINANCE_REVIEW_PENDING', ?, ?, ?)`,
            [ehcMaster.employee_id, ehcMaster.ehc_year, remarks || 'Forwarded to Finance with recommendation letter.', req.user.username || 'HR', req.user.role]
          );
        }
      }

      await connection.commit();
      connection.release();
      res.json({ message: 'Claim successfully verified and forwarded to Finance!' });
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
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
router.get('/all', verifyToken, authorizeRoles('HR', 'FINANCE_PREPARER', 'ADMIN'), async (req, res) => {
  try {
    if (req.user.role === 'FINANCE_PREPARER') {
      await lazyAssignUnassignedFinanceClaims();
    }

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
        COALESCE(app.remarks, '') AS remarks,
        c.clarification_remarks AS clarification_remarks,
        c.admissible_amount AS admissibleAmount,
        c.finance_remarks AS financeRemarks,
        c.spouse_name AS spouseName,
        app.approved_at AS approvalDate,
        COALESCE(c.hospital_name, h.hospital_name, 'N/A') AS hospitalName,
        c.checkup_date AS checkup_date,
        c.employee_acknowledgement AS employeeAcknowledgement,
        c.hr_recommendation AS hrRecommendation,
        c.hr_recommendation_letter AS hrRecommendationLetter,
        c.hr_recommended_amount AS hrRecommendedAmount,
        c.hr_remarks AS hrRemarks,
        c.current_owner AS current_owner,
        c.payment_destination AS paymentDestination,
        c.paid_to_name AS paidToName,
        p.paid_amount AS paidAmount,
        c.voucher_number AS voucherNumber,
        v.status AS voucherStatus,
        v.sap_reference AS sapReference,
        v.payment_date AS paymentDate,
        SUBSTRING_INDEX(c.document_url, '/', -1) AS filename,
        hr.employee_id AS assigned_hr_id,
        fin.employee_id AS assigned_finance_id,
        CASE 
          WHEN c.document_url LIKE '%.pdf' THEN 'application/pdf'
          WHEN c.document_url LIKE '%.png' THEN 'image/png'
          WHEN c.document_url LIKE '%.jpg' OR c.document_url LIKE '%.jpeg' THEN 'image/jpeg'
          ELSE 'application/octet-stream'
        END AS filetype,
        m.employee_name AS ehcEmployeeName,
        m.gender AS ehcGender,
        DATE_FORMAT(m.dob, "%Y-%m-%d") AS ehcDob,
        m.age AS ehcAge,
        m.mobile AS ehcMobile,
        m.designation AS ehcDesignation,
        m.department AS ehcDepartment,
        m.employment_placement AS ehcEmploymentPlacement,
        m.category AS ehcCategory,
        DATE_FORMAT(m.preferred_examination_date, "%Y-%m-%d") AS ehcPreferredExaminationDate,
        m.request_scope AS ehcRequestScope,
        m.approved_scope AS ehcApprovedScope,
        m.ehc_year AS ehcYear,
        DATE_FORMAT(m.created_at, "%Y-%m-%d") AS ehcRequestDate,
        m.intercom_number AS ehcIntercomNumber,
        COALESCE(h.address, 'N/A') AS hospitalAddress,
        h.valid_till AS hospitalValidTill,
        h.hospital_code AS hospitalCode,
        COALESCE(hc.city_name, c.city, 'N/A') AS hospitalCity,
        COALESCE(hc.state_name, c.state, 'N/A') AS hospitalState,
        NULL AS hospitalCategory,
        h.phone AS hospitalPhone,
        NULL AS hospitalEmpanelled,
        e.employee_id AS employeeCode,
        e.phone AS employeePhone,
        DATE_FORMAT(e.dob, "%Y-%m-%d") AS employeeDob,
        e.gender AS employeeGender,
        e.department AS employeeDepartment,
        e.email AS employeeEmail,
        e.intercom_number AS employeeIntercom,
        DATE_FORMAT(e.date_of_joining, "%Y-%m-%d") AS employeeDateOfJoining,
        e.designation AS employeeDesignation,
        e.location AS employeeLocation,
        e.employment_placement AS employeeDivision,
        e.category AS employeeCategory,
        e.grade AS employeeGrade,
        (SELECT DATE_FORMAT(m2.created_at, "%Y-%m-%d") 
         FROM ehc_master m2 
         WHERE m2.employee_id = e.employee_id AND m2.ehc_year < m.ehc_year 
         ORDER BY m2.ehc_year DESC LIMIT 1) AS lastEhcDate
      FROM claims c
      JOIN employees e ON c.employee_id = e.employee_id
      LEFT JOIN hospitals h ON c.hospital_id = h.id
      LEFT JOIN cities hc ON h.city_id = hc.id
      LEFT JOIN payments p ON c.id = p.claim_id
      LEFT JOIN vouchers v ON c.id = v.claim_id
      LEFT JOIN ehc_master m ON c.id = m.claim_id
      LEFT JOIN employees hr ON c.assigned_hr_id = hr.id
      LEFT JOIN employees fin ON c.assigned_finance_preparer_id = fin.id
      LEFT JOIN (
        SELECT claim_id, remarks, approved_at 
        FROM approvals 
        WHERE id IN (SELECT MAX(id) FROM approvals GROUP BY claim_id)
      ) app ON c.id = app.claim_id
    `;

    let params = [];
    if (req.user.role === 'HR') {
      // HR sees PENDING, CLARIFICATION_REQUIRED, EMPLOYEE_CLARIFICATION_REQUIRED, HR_CLARIFICATION_REQUIRED, FINANCE_PREPARER_CLARIFICATION_REQUIRED, WAITING_DOCUMENT_UPLOAD, DOCUMENTS_SUBMITTED, HR_VERIFICATION_PENDING, FINANCE_REVIEW_PENDING, and approved/rejected/voucher statuses
      query += " WHERE c.status IN ('PENDING', 'CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED', 'HR_CLARIFICATION_REQUIRED', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', 'WAITING_DOCUMENT_UPLOAD', 'DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING', 'FINANCE_REVIEW_PENDING', 'FINANCE_APPROVED', 'HR_APPROVED', 'VOUCHER_GENERATED', 'SENT_TO_SAP', 'PAID', 'HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED') AND (c.claim_type != 'Health Checkup' OR c.assigned_hr_id = ?)";
      params.push(req.user.id);
    } else if (req.user.role === 'FINANCE_PREPARER') {
      query += " WHERE c.status IN ('HR_APPROVED', 'FINANCE_REVIEW_PENDING','FINANCE_APPROVED', 'VOUCHER_GENERATED', 'SENT_TO_SAP', 'PAID', 'FINANCE_REJECTED', 'CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED', 'HR_CLARIFICATION_REQUIRED', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', 'HR_VERIFICATION_PENDING', 'REJECTED') AND c.assigned_finance_preparer_id = ?";
      params.push(req.user.id);
    }

    console.log("SQL:", query);
    console.log("PARAMS:", params);

    const [rows] = await db.promise().query(query, params);

    // Fetch and group dependents for these claims
    const employeeIds = [...new Set(rows.map(r => r.uploadedBy))];
    let depsMap = {};
    if (employeeIds.length > 0) {
      const [dependents] = await db.promise().query(
        `SELECT d.employee_id, d.name, d.relationship, 
         DATE_FORMAT(d.dob, "%Y-%m-%d") AS dob, d.gender,
         TIMESTAMPDIFF(YEAR, d.dob, CURDATE()) AS age
         FROM dependents d
         WHERE d.employee_id IN (?) AND d.active = 1`,
        [employeeIds]
      );
      depsMap = dependents.reduce((acc, d) => {
        if (!acc[d.employee_id]) acc[d.employee_id] = [];
        acc[d.employee_id].push(d);
        return acc;
      }, {});
    }

    rows.forEach(r => {
      r.dependents = depsMap[r.uploadedBy] || [];
    });

    console.log("ROWS:", rows);

    const [approvals] = await db.promise().query(
      `SELECT claim_id, remarks, approved_at 
       FROM approvals 
       WHERE action_taken = 'EMPLOYEE_CLARIFICATION_RESPONDED' 
       ORDER BY id DESC`
    );
    const [documents] = await db.promise().query(
      `SELECT id, claim_id, file_name, file_path, uploaded_at 
       FROM documents 
       ORDER BY id DESC`
    );

    res.json(rows.map(row => mapClaim(row, req.user.role, approvals, documents)));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving all claims' });
  }
});

/**
 * @route   GET /api/files/claims/:id/history
 * @desc    Get claim audit trail and clarification history
 * @access  Private (Owner, HR, FINANCE_PREPARER,  ADMIN)
 */
router.get('/claims/:id/history', verifyToken, async (req, res) => {
  try {
    const claimId = req.params.id;
    // Check if the user is authorized to view this claim
    const [claimRows] = await db.promise().query('SELECT employee_id FROM claims WHERE id = ?', [claimId]);
    if (claimRows.length === 0) {
      return res.status(404).json({ message: 'Claim not found' });
    }
    
    // Authorization check: Employees can only view their own claim's history
    if (req.user.role === 'EMPLOYEE' && claimRows[0].employee_id !== req.user.employee_id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const [rows] = await db.promise().query(
      `SELECT 
        a.id,
        a.claim_id,
        COALESCE(e.name, 'System') AS action_by,
        a.approver_role AS action_role,
        a.action_taken AS action_type,
        a.remarks,
        a.old_status,
        a.new_status,
        a.approved_at AS timestamp
      FROM approvals a
      LEFT JOIN employees e ON a.approver_id = e.id
      WHERE a.claim_id = ?
      ORDER BY a.approved_at ASC, a.id ASC`,
      [claimId]
    );

    res.json(rows);
  } catch (error) {
    console.error('Fetch Claim History Error:', error);
    res.status(500).json({ message: 'Server error retrieving claim history' });
  }
});

/**
 * @route   PUT /api/files/approve/:id
 * @desc    Approve or Reject reimbursement claim / document (multi-stage pipeline)
 * @access  Private (HR, FINANCE, ADMIN, SBU)
 */
router.put('/approve/:id', verifyToken, authorizeRoles('HR', 'FINANCE_PREPARER', 'ADMIN'), verifyClaimOwnership, async (req, res) => {
  const { id } = req.params;
  const { status, remarks } = req.body;
  const effectiveRole = (req.body.role === 'EMPLOYEE' && ['HR', 'ADMIN'].includes(req.user.role)) ? 'EMPLOYEE' : req.user.role;

  if (effectiveRole === 'FINANCE_PREPARER' && ['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(status.toUpperCase())) {
    return res.status(403).json({
      message: 'Finance Preparer cannot request clarification from employees'
    });
  }

  const allowedStatuses = ['APPROVED', 'REJECTED', 'CLARIFICATION_REQUIRED', 'FORWARD', 'RETURN_TO_PREPARER', 'PAID', 'HR_CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', 'FINANCE_REVIEW_PENDING', 'HR_VERIFICATION_PENDING', 'HR_REJECTED', 'FINANCE_REJECTED', 'VOUCHER_GENERATED'];
  if (!allowedStatuses.includes(status.toUpperCase())) {
    return res.status(400).json({
      message: 'Invalid status update.'
    });
  }

  const isClarification = ['CLARIFICATION_REQUIRED', 'HR_CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED'].includes(status.toUpperCase());
  if (isClarification) {
    if (!remarks || !remarks.trim()) {
      return res.status(400).json({
        message: 'Remarks/clarification instructions are mandatory.'
      });
    }
  }

  const isRejection = ['REJECTED', 'HR_REJECTED', 'FINANCE_REJECTED'].includes(status.toUpperCase());
  if (isRejection) {
    if (!remarks || !remarks.trim()) {
      return res.status(400).json({
        message: 'Rejection reason is required.'
      });
    }
    if (remarks.trim().length < 10) {
      return res.status(400).json({
        message: 'Rejection remarks must be at least 10 characters long.'
      });
    }
  }

  const connection = await db.promise().getConnection();
  try {
    await connection.beginTransaction();

    const [claims] = await connection.query('SELECT * FROM claims WHERE id = ? FOR UPDATE', [id]);
    if (!claims || claims.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ message: 'Claim document not found' });
    }

    const claim = claims[0];
    const isCreator = claim.created_by === req.user.id || claim.employee_id === req.user.employee_id;

    if (isCreator) {
      if (effectiveRole === 'HR' || effectiveRole === 'ADMIN' || effectiveRole === 'FINANCE_PREPARER') {
        await connection.rollback();
        connection.release();
        return res.status(400).json({ message: 'You cannot approve your own claim.' });
      } 
    }

    // Resolve payment destination and names for potential payment release
    const paymentDest = (req.body.payment_destination || 'EMPLOYEE').toUpperCase();
    
    // Fetch employee name and database id
    const [[empRow]] = await connection.query(
      'SELECT id, name FROM employees WHERE employee_id = ?',
      [claim.employee_id]
    );
    const employeeName = empRow ? empRow.name : 'Employee';

    // Fetch hospital name
    let hospitalName = claim.hospital_name;
    if (!hospitalName && claim.hospital_id) {
      const [[hospRow]] = await connection.query(
        'SELECT hospital_name FROM hospitals WHERE id = ?',
        [claim.hospital_id]
      );
      if (hospRow) hospitalName = hospRow.hospital_name;
    }
    if (!hospitalName) hospitalName = 'Assigned Hospital';

    const paidToName = paymentDest === 'HOSPITAL' ? hospitalName : employeeName;

    // Lookup approver name
    let approverName = req.user.username;
    const [[approverRow]] = await connection.query(
      'SELECT name FROM employees WHERE id = ?',
      [req.user.id]
    );
    if (approverRow && approverRow.name) {
      approverName = approverRow.name;
    }

    // Sequential multi-stage workflow transitions
    let newDbStatus = claim.status;
    let auditAction = status.toUpperCase();

    if (effectiveRole === 'FINANCE_PREPARER') {
      if (!['FORWARD', 'APPROVED', 'FINANCE_APPROVED', 'HR_CLARIFICATION_REQUIRED', 'REJECTED', 'FINANCE_REJECTED', 'PAID'].includes(status.toUpperCase())) {
        await connection.rollback();
        connection.release();
        return res.status(403).json({ message: 'Forbidden: Finance Preparer cannot perform this action.' });
      }
      if (status.toUpperCase() === 'HR_CLARIFICATION_REQUIRED') {
        newDbStatus = 'HR_CLARIFICATION_REQUIRED';
        auditAction = 'FINANCE_PREPARER_CLARIFICATION_REQUESTED';
      } else if (['REJECTED', 'FINANCE_REJECTED'].includes(status.toUpperCase())) {
        newDbStatus = 'FINANCE_REJECTED';
        auditAction = 'FINANCE_REJECTED';
      } else if (status.toUpperCase() === 'PAID') {
        if (!['VOUCHER_GENERATED', 'FINANCE_APPROVED'].includes(claim.status)) {
          await connection.rollback();
          connection.release();
          return res.status(400).json({ message: 'Payment can only be released for claims in VOUCHER_GENERATED or FINANCE_APPROVED status.' });
        }
        newDbStatus = 'PAID';
        auditAction = 'PAYMENT_RELEASED';
      } else {
        newDbStatus = 'VOUCHER_GENERATED';
        auditAction = 'FINANCE_PREPARER_APPROVED';
      }
    }
    else if (effectiveRole === 'HR' || effectiveRole === 'ADMIN') {
      if (status.toUpperCase() === 'APPROVED') {
        if (claim.claim_type === 'Health Checkup') {
          newDbStatus = 'WAITING_DOCUMENT_UPLOAD';
        } else {
          newDbStatus = 'HR_APPROVED';
        }
        auditAction = 'APPROVED';
      } else if (status.toUpperCase() === 'FINANCE_APPROVED') {
        newDbStatus = 'FINANCE_APPROVED';
        auditAction = 'FINANCE_APPROVED';
      } else if (status.toUpperCase() === 'PAID') {
        if (!['VOUCHER_GENERATED', 'FINANCE_APPROVED'].includes(claim.status)) {
          await connection.rollback();
          connection.release();
          return res.status(400).json({ message: 'Payment can only be released for claims in VOUCHER_GENERATED or FINANCE_APPROVED status.' });
        }
        newDbStatus = 'PAID';
        auditAction = 'PAYMENT_RELEASED';
      } else if (['REJECTED', 'HR_REJECTED'].includes(status.toUpperCase())) {
        newDbStatus = 'HR_REJECTED';
        auditAction = 'HR_REJECTED';
      } else if (status.toUpperCase() === 'FINANCE_REVIEW_PENDING') {
        newDbStatus = 'FINANCE_REVIEW_PENDING';
        auditAction = 'HR_RESOLVED';
      } else if (['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(status.toUpperCase())) {
        newDbStatus = 'EMPLOYEE_CLARIFICATION_REQUIRED';
        auditAction = 'EMPLOYEE_CLARIFICATION_REQUESTED';
      } else {
        await connection.rollback();
        connection.release();
        return res.status(400).json({ message: 'Invalid action for HR.' });
      }
    }
    else {
      // Catch-all or Employee resubmit
      if (['HR_VERIFICATION_PENDING'].includes(status.toUpperCase())) {
        newDbStatus = status.toUpperCase();
        auditAction = 'EMPLOYEE_CLARIFICATION_RESPONDED';
      } else {
        await connection.rollback();
        connection.release();
        return res.status(400).json({ message: 'Invalid action.' });
      }
    }

    let updateQuery = 'UPDATE claims SET status = ?';
    let updateParams = [newDbStatus];

    if (['HR_CLARIFICATION_REQUIRED', 'CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED'].includes(newDbStatus)) {
      updateQuery += ', clarification_remarks = ?';
      updateParams.push(remarks);
    }

    if (newDbStatus === 'HR_REJECTED' || newDbStatus === 'FINANCE_REJECTED') {
      updateQuery += ', rejected_by = ?, rejection_reason = ?, rejection_date = CURRENT_TIMESTAMP';
      updateParams.push(approverName, remarks);
    }

    if (effectiveRole === 'HR' || effectiveRole === 'ADMIN') {
      updateQuery += ', hr_verified_by = ?';
      updateParams.push(req.user.id);
    } else if (['FINANCE_PREPARER'].includes(effectiveRole)) {
      updateQuery += ', finance_verified_by = ?';
      updateParams.push(req.user.id);
    }

    if (effectiveRole === 'FINANCE_PREPARER') {
      const admAmt = req.body.admissible_amount !== undefined && req.body.admissible_amount !== null ? parseFloat(req.body.admissible_amount) : null;
      updateQuery += ', admissible_amount = ?, finance_remarks = ?';
      updateParams.push(admAmt, remarks || '');
    }

    // AUTOMATIC VOUCHER GENERATION LOGIC
    let voucherNumber = null;
    let voucherId = null;
    if (newDbStatus === 'VOUCHER_GENERATED') {
      // 1. Check whether the claim already has a linked voucher
      const [existingVouchers] = await connection.query(
        'SELECT id, voucher_number FROM vouchers WHERE claim_id = ? FOR UPDATE',
        [id]
      );

      if (existingVouchers && existingVouchers.length > 0) {
        // Reuse existing voucher
        voucherNumber = existingVouchers[0].voucher_number;
        voucherId = existingVouchers[0].id;
      } else {
        // Generate unique voucher number: VCH-YYYY-EMPID
        const year = new Date().getFullYear();
        if (!claim.employee_id) {
          await connection.rollback();
          connection.release();
          return res.status(400).json({ message: 'Employee ID missing while generating voucher' });
        }
        voucherNumber = `VCH-${year}-${claim.employee_id}`;

        // Get details
        const admAmt = req.body.admissible_amount !== undefined && req.body.admissible_amount !== null ? parseFloat(req.body.admissible_amount) : null;
        const amount = admAmt !== null ? admAmt : (claim.admissible_amount || claim.hr_recommended_amount || claim.amount || 0);
        
        // Payee name
        let payeeName = req.body.paid_to_name || claim.paid_to_name;
        if (!payeeName) {
          payeeName = paidToName;
        }

        // Create voucher record with full financial snapshot
        const [voucherInsert] = await connection.query(
          `INSERT INTO vouchers (
            claim_id, voucher_number, voucher_amount, payment_destination, payee_name, 
            status, generated_by, remarks, employee_id, employee_name, 
            hospital_name, approved_amount, claim_amount, finance_preparer, 
            voucher_status, generated_by_finance_id
          ) VALUES (?, ?, ?, ?, ?, 'GENERATED', ?, ?, ?, ?, ?, ?, ?, ?, 'GENERATED', ?)`,
          [
            id, 
            voucherNumber, 
            amount, 
            paymentDest, 
            payeeName, 
            req.user.id, 
            remarks || 'Voucher automatically generated.',
            claim.employee_id,
            employeeName,
            hospitalName,
            amount,
            claim.amount,
            approverName,
            req.user.employee_id
          ]
        );
        voucherId = voucherInsert.insertId;
      }
    }

    if (voucherNumber) {
      updateQuery += ', voucher_number = ?, voucher_id = ?';
      updateParams.push(voucherNumber, voucherId);
    }

    let nextOwner = 'HR'; // default
    if (['EMPLOYEE_CLARIFICATION_REQUIRED', 'CLARIFICATION_REQUIRED', 'WAITING_DOCUMENT_UPLOAD'].includes(newDbStatus)) {
      nextOwner = 'EMPLOYEE';
    } else if (['FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', 'HR_APPROVED', 'VOUCHER_GENERATED'].includes(newDbStatus)) {
      nextOwner = 'FINANCE';
    } else if (['HR_CLARIFICATION_REQUIRED', 'HR_VERIFICATION_PENDING', 'PENDING', 'DOCUMENTS_SUBMITTED'].includes(newDbStatus)) {
      nextOwner = 'HR';
    } else if (['HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED', 'FINANCE_APPROVED', 'PAID'].includes(newDbStatus)) {
      nextOwner = 'NONE';
    }

    updateQuery += ', current_owner = ?';
    updateParams.push(nextOwner);

    if (newDbStatus === 'PAID') {
      updateQuery += ', payment_destination = ?, paid_to_name = ?';
      updateParams.push(paymentDest, paidToName);
    }

    updateQuery += ' WHERE id = ?';
    updateParams.push(id);

    // Update claim status and details
    await connection.query(updateQuery, updateParams);

    // Update EHC Master request_status & timeline if EHC claim
    if (claim.claim_type === 'Health Checkup' || claim.claimType === 'Health Checkup') {
      const validEhcStatuses = [
        'REQUEST_RAISED',
        'HR_APPROVED',
        'WAITING_DOCUMENT_UPLOAD',
        'DOCUMENTS_SUBMITTED',
        'HR_DOCUMENT_VERIFIED',
        'FINANCE_REVIEW_PENDING',
        'VOUCHER_GENERATED',
        'SENT_TO_SAP',
        'PAID',
        'HR_REJECTED',
        'EMPLOYEE_CLARIFICATION_REQUIRED'
      ];
      if (validEhcStatuses.includes(newDbStatus)) {
        const [[ehcMaster]] = await connection.query(
          'SELECT employee_id, ehc_year, request_status FROM ehc_master WHERE claim_id = ?',
          [id]
        );
        if (ehcMaster) {
          if (ehcMaster.request_status !== newDbStatus) {
            let approvedScopeVal = req.body.approvedScope || null;
            if (newDbStatus === 'WAITING_DOCUMENT_UPLOAD' && !approvedScopeVal) {
              const [[ehcRec]] = await connection.query('SELECT request_scope FROM ehc_master WHERE claim_id = ?', [id]);
              if (ehcRec) {
                approvedScopeVal = ehcRec.request_scope;
              }
            }
            if (approvedScopeVal) {
              await connection.query(
                `UPDATE ehc_master SET request_status = ?, approved_scope = ? WHERE claim_id = ?`,
                [newDbStatus, approvedScopeVal, id]
              );
            } else {
              await connection.query(
                `UPDATE ehc_master SET request_status = ? WHERE claim_id = ?`,
                [newDbStatus, id]
              );
            }
          }

          let shouldInsert = true;
          let timelineRemarks = remarks || `Status updated to ${newDbStatus}`;

          if (newDbStatus === 'WAITING_DOCUMENT_UPLOAD') {
            await connection.query(
              `INSERT INTO ehc_status_history (employee_id, ehc_year, status, remarks, action_by, action_role) 
               VALUES (?, ?, 'HR_APPROVED', 'HR approved EHC request', ?, ?)`,
              [ehcMaster.employee_id, ehcMaster.ehc_year, req.user.username || 'HR', req.user.role]
            );
          } else if (newDbStatus === 'PAID') {
            timelineRemarks = 'Payment released successfully';
            const [existingPaid] = await connection.query(
              "SELECT id FROM ehc_status_history WHERE employee_id = ? AND ehc_year = ? AND status = 'PAID'",
              [ehcMaster.employee_id, ehcMaster.ehc_year]
            );
            if (existingPaid.length > 0) {
              shouldInsert = false;
            }
          }

          if (shouldInsert) {
            await connection.query(
              `INSERT INTO ehc_status_history (employee_id, ehc_year, status, remarks, action_by, action_role) 
               VALUES (?, ?, ?, ?, ?, ?)`,
              [ehcMaster.employee_id, ehcMaster.ehc_year, newDbStatus, timelineRemarks, req.user.username || 'HR', req.user.role]
            );
          }
        }
      }
    }

    // Update voucher status when payment is released
    let vId = null;
    let vNum = null;
    if (newDbStatus === 'PAID') {
      const [voucherRows] = await connection.query(
        'SELECT id, voucher_number FROM vouchers WHERE claim_id = ?',
        [id]
      );
      if (voucherRows && voucherRows.length > 0) {
        vId = voucherRows[0].id;
        vNum = voucherRows[0].voucher_number;
        await connection.query(
          "UPDATE vouchers SET status = 'PAYMENT_RELEASED', payment_date = CURRENT_TIMESTAMP WHERE id = ?",
          [vId]
        );
      }
    }

    let approvalRemarks = remarks || '';
    let auditLogDescription = remarks || `Action ${auditAction} performed by ${req.user.role}`;

    if (auditAction === 'FINANCE_PREPARER_APPROVED') {
      const admAmt = req.body.admissible_amount !== undefined && req.body.admissible_amount !== null ? parseFloat(req.body.admissible_amount) : null;
      const submittedAmt = parseFloat(claim.amount || 0);
      const admissibleAmt = admAmt !== null ? admAmt : submittedAmt;
      const deductionAmt = submittedAmt - admissibleAmt;
      
      const structuredMsg = `Verification Approved. Submitted: ₹${submittedAmt}, Admissible: ₹${admissibleAmt}, Deduction: ₹${deductionAmt}. Remarks: ${remarks || ''}`;
      approvalRemarks = structuredMsg;
      auditLogDescription = structuredMsg;
    }

    // Format detailed audit logs/remarks for voucher generation and payment release
    if (newDbStatus === 'VOUCHER_GENERATED') {
      const structuredRemarks = `Voucher Generated. Voucher ID: ${voucherId}, Voucher Number: ${voucherNumber}, Released By: ${req.user.username}, Destination: ${paymentDest}, Timestamp: ${new Date().toISOString()}`;
      approvalRemarks = structuredRemarks;
      auditLogDescription = structuredRemarks;
    } else if (newDbStatus === 'PAID') {
      const structuredRemarks = `Payment Released. Voucher ID: ${vId || 'N/A'}, Voucher Number: ${vNum || 'N/A'}, Released By: ${req.user.username}, Destination: ${paymentDest}, Timestamp: ${new Date().toISOString()}`;
      approvalRemarks = structuredRemarks;
      auditLogDescription = structuredRemarks;
    }

    // Insert approval record
    await connection.query(
      'INSERT INTO approvals (claim_id, approver_id, approver_role, action_taken, remarks, old_status, new_status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        id,
        req.user.id,
        req.user.role,
        auditAction,
        approvalRemarks,
        claim.status,
        newDbStatus
      ]
    );

    // Insert into compliance audit_logs
    await connection.query(
      'INSERT INTO audit_logs (employee_id, action, entity_type, entity_id, description) VALUES (?, ?, ?, ?, ?)',
      [
        req.user.id,
        auditAction,
        'CLAIM',
        id,
        auditLogDescription
      ]
    );

    // Payments Integration: Record payment transaction details
    if (newDbStatus === 'PAID') {
      const [existingPayments] = await connection.query(
        'SELECT id FROM payments WHERE claim_id = ?',
        [id]
      );
      if (!existingPayments || existingPayments.length === 0) {
        const transactionRef = 'TXN' + Math.floor(100000 + Math.random() * 900000);
        const paidAmount = claim.hr_recommended_amount || claim.admissible_amount || claim.amount || 0;
        await connection.query(
          'INSERT INTO payments (claim_id, paid_amount, payment_status, transaction_ref, payment_destination, paid_to_name) VALUES (?, ?, ?, ?, ?, ?)',
          [
            id,
            paidAmount,
            'PAID',
            transactionRef,
            paymentDest,
            paidToName
          ]
        );
      }
    }

    // Commit dynamic database updates transaction successfully
    await connection.commit();
    connection.release();

    // ─── EHC Approval Email Notifications + PDF Authorization Letters ────────────
    // Execute after transaction commits. Failed emails should not roll back the approval.
    if (
      (effectiveRole === 'HR' || effectiveRole === 'ADMIN') &&
      claim.claim_type === 'Health Checkup' &&
      newDbStatus === 'WAITING_DOCUMENT_UPLOAD'
    ) {
      try {
        const [[hospital]] = await db.promise().query(
          'SELECT hospital_name, email, contact_person, address FROM hospitals WHERE id = ?',
          [claim.hospital_id]
        );
        const [[employee]] = await db.promise().query(
          'SELECT id, name, email, department, employee_id, designation FROM employees WHERE employee_id = ?',
          [claim.employee_id]
        );

        const approvalDate = new Date().toLocaleDateString('en-IN', {
          day: '2-digit', month: 'long', year: 'numeric'
        });
        const claimRef = `EHC-${String(claim.id).padStart(6, '0')}`;
        const hospitalNameResolved = (hospital && hospital.hospital_name) || claim.hospital_name || 'Assigned Hospital';
        const hospitalAddr = (hospital && hospital.address) || '';

        const [[ehcMasterRec]] = await db.promise().query(
          'SELECT approved_scope, request_scope FROM ehc_master WHERE claim_id = ?',
          [claim.id]
        );
        const ehcApprovedScope = ehcMasterRec ? (ehcMasterRec.approved_scope || ehcMasterRec.request_scope || 'SELF') : 'SELF';

        const pdfBaseOpts = {
          claimRef,
          approvalDate,
          employeeName: employee ? employee.name : 'RITES Employee',
          employeeId: employee ? employee.employee_id : '',
          designation: employee ? (employee.designation || '') : '',
          department: employee ? (employee.department || '') : '',
          spouseName: claim.spouse_name || '',
          hospitalName: hospitalNameResolved,
          hospitalAddress: hospitalAddr,
          contactPerson: hospital ? (hospital.contact_person || '') : '',
          hrOfficerName: approverName,
          ehcApprovedScope: ehcApprovedScope,
        };

        let empPdf = null;
        let hospPdf = null;

        try {
          // Generate Employee PDF if recipient email exists
          if (employee && employee.email) {
            empPdf = await generateAuthorizationPDF({ ...pdfBaseOpts, templateType: 'EMPLOYEE' });

            if (!empPdf || !empPdf.filePath) {
              throw new Error('Authorization Letter generation returned invalid PDF details for employee.');
            }

            if (!fs.existsSync(empPdf.filePath)) {
              throw new Error(`PDF file does not exist at: ${empPdf.filePath}`);
            }
          }

          // Generate Hospital PDF if recipient email exists
          if (hospital && hospital.email) {
            hospPdf = await generateAuthorizationPDF({ ...pdfBaseOpts, templateType: 'HOSPITAL' });

            if (!hospPdf || !hospPdf.filePath) {
              throw new Error('Authorization Letter generation returned invalid PDF details for hospital.');
            }

            if (!fs.existsSync(hospPdf.filePath)) {
              throw new Error(`PDF file does not exist at: ${hospPdf.filePath}`);
            }
          }

          // Send Employee email if PDF was successfully generated
          if (empPdf) {
            console.log('Sending employee email...');
            const employeeEmailSent = await sendEmail(
              employee.email,
              `Executive Health Checkup Approved – Authorization Letter (${claimRef})`,
              `<p>Dear <strong>${employee.name}</strong>,</p>
<p>Your Executive Health Checkup request has been approved by HR.</p>
<p>Please find attached the official RITES Authorization Letter for your visit to the empanelled hospital.</p>
<p>After completion of the health checkup, please upload the required documents through the <strong>RITES Healthcare portal</strong>.</p>
<br/>
<p>Regards,<br/><strong>${approverName}</strong><br/>HR Department – RITES Healthcare</p>`,
              [{ filename: empPdf.filename, path: empPdf.filePath }]
            );

            if (!employeeEmailSent) {
              console.error(`sendMail() failed for employee email: ${employee.email}`);
              throw new Error(`Email sending to employee failed: ${employee.email}`);
            }

            console.log('Employee email sent successfully.');

            await db.promise().query(
              'INSERT INTO approvals (claim_id, approver_id, approver_role, action_taken, remarks) VALUES (?, ?, ?, ?, ?)',
              [id, req.user.id, req.user.role, 'EMAIL_SENT_EMPLOYEE',
               `Authorization letter emailed to employee: ${employee.email} (with PDF attachment)`]
            );
          }

          // Send Hospital email if PDF was successfully generated
          if (hospPdf) {
            console.log('Sending hospital email...');
            const hospitalEmailSent = await sendEmail(
              hospital.email,
              `Executive Health Checkup – Authorization Letter (${claimRef})`,
              `<p>Dear ${hospital.contact_person || 'Sir/Madam'},</p>
<p>Please find attached the official RITES Authorization Letter for the approved Executive Health Checkup.</p>
<p>Kindly arrange the checkup for the employee as per the details in the attached letter and hand over the medical reports to the employee upon completion.</p>
<br/>
<p>Regards,<br/><strong>${approverName}</strong><br/>HR Department – RITES Healthcare</p>`,
              [{ filename: hospPdf.filename, path: hospPdf.filePath }]
            );

            if (!hospitalEmailSent) {
              console.error(`sendMail() failed for hospital email: ${hospital.email}`);
              throw new Error(`Email sending to hospital failed: ${hospital.email}`);
            }

            console.log('Hospital email sent successfully.');

            await db.promise().query(
              'INSERT INTO approvals (claim_id, approver_id, approver_role, action_taken, remarks) VALUES (?, ?, ?, ?, ?)',
              [id, req.user.id, req.user.role, 'EMAIL_SENT_HOSPITAL',
               `Authorization letter emailed to hospital: ${hospital.email} (with PDF attachment)`]
            );
          }

          if (!empPdf && !hospPdf) {
            console.log('No valid recipient emails found. Skipping EHC authorization PDF generation and emailing.');
          }

        } finally {
          console.log('Cleaning temporary EHC authorization files...');
          if (empPdf && empPdf.filePath) {
            cleanupPDF(empPdf.filePath);
          }
          if (hospPdf && hospPdf.filePath) {
            cleanupPDF(hospPdf.filePath);
          }
        }
      } catch (emailErr) {
        console.error('[EHC] Email/PDF notification error:', emailErr.message);
        if (emailErr.stack) {
          console.error('Stack trace:', emailErr.stack);
        }
        return res.status(500).json({ message: emailErr.message || 'Email/PDF notification error' });
      }
    }

    // Trigger Workflow Notifications
    if (empRow && empRow.id) {
      const employeeDbId = empRow.id;

      if ((effectiveRole === 'HR' || effectiveRole === 'ADMIN') && ['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(newDbStatus)) {
        notificationService.createNotification({
          recipientId: employeeDbId,
          claimId: id,
          notificationType: NOTIFICATION_TYPES.HR_CLARIFICATION,
          title: 'Clarification Required',
          message: `HR requested clarification on claim ID ${id}. Remarks: ${remarks}`,
          actionUrl: notificationRouteBuilder.buildEmployeeClarificationUrl(id)
        });
      }

      if (effectiveRole === 'FINANCE_PREPARER' && newDbStatus === 'HR_CLARIFICATION_REQUIRED') {
        notificationService.createNotification({
          recipientId: employeeDbId,
          claimId: id,
          notificationType: NOTIFICATION_TYPES.FINANCE_CLARIFICATION,
          title: 'Clarification Requested by Finance',
          message: `Finance Preparer requested clarification on claim ID ${id}. Remarks: ${remarks}`,
          actionUrl: notificationRouteBuilder.buildEmployeeClarificationUrl(id)
        });
      }

      if (effectiveRole === 'FINANCE_PREPARER' && newDbStatus === 'VOUCHER_GENERATED') {
        notificationService.createNotification({
          recipientId: employeeDbId,
          claimId: id,
          notificationType: NOTIFICATION_TYPES.CLAIM_APPROVED,
          title: 'Claim Approved by Finance',
          message: `Your claim ID ${id} was verified and approved by Finance.`,
          actionUrl: notificationRouteBuilder.buildEmployeeClaimUrl(id)
        });

        notificationService.createNotification({
          recipientId: employeeDbId,
          claimId: id,
          notificationType: NOTIFICATION_TYPES.VOUCHER_GENERATED,
          title: 'Voucher Generated',
          message: `Voucher ${voucherNumber || 'N/A'} has been generated for claim ID ${id}.`,
          actionUrl: notificationRouteBuilder.buildEmployeeClaimUrl(id)
        });
      }

      if (effectiveRole === 'FINANCE_PREPARER' && newDbStatus === 'FINANCE_REJECTED') {
        notificationService.createNotification({
          recipientId: employeeDbId,
          claimId: id,
          notificationType: NOTIFICATION_TYPES.CLAIM_REJECTED,
          title: 'Claim Rejected by Finance',
          message: `Your claim ID ${id} was rejected by Finance. Reason: ${remarks}`,
          actionUrl: notificationRouteBuilder.buildEmployeeClaimUrl(id)
        });
      }

      if (newDbStatus === 'PAID') {
        notificationService.createNotification({
          recipientId: employeeDbId,
          claimId: id,
          notificationType: NOTIFICATION_TYPES.PAYMENT_RELEASED,
          title: 'Payment Released',
          message: `Payment has been released for claim ID ${id}.`,
          actionUrl: notificationRouteBuilder.buildEmployeeClaimUrl(id)
        });
      }
    }

    return res.json({
      message: `Claim was successfully ${status.toLowerCase()}`,
      claim: {
        id: claim.id,
        _id: claim.id,
        status: status.toUpperCase(),
        remarks: remarks || ''
      }
    });

  } catch (error) {
    await connection.rollback();
    connection.release();
    console.error('Approve Claim Error:', error);
    return res.status(500).json({ message: 'Server error updating claim' });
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

    // Check permission: Owner of file or HR/Finance/Admin
    const [rows] = await db.promise().query(
      `SELECT c.*, e.employee_id AS uploadedBy 
       FROM claims c
       JOIN employees e ON c.employee_id = e.employee_id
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

/**
 * @route   GET /api/files/claims/:id
 * @desc    Get details of a single claim
 * @access  Private (Owner, HR, Finance, Admin)
 */
router.get('/claims/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.promise().query(
      `SELECT c.*, e.employee_id AS uploadedBy,
        m.employee_name AS ehcEmployeeName,
        m.gender AS ehcGender,
        DATE_FORMAT(m.dob, "%Y-%m-%d") AS ehcDob,
        m.age AS ehcAge,
        m.mobile AS ehcMobile,
        m.designation AS ehcDesignation,
        m.department AS ehcDepartment,
        m.employment_placement AS ehcEmploymentPlacement,
        m.category AS ehcCategory,
        DATE_FORMAT(m.preferred_examination_date, "%Y-%m-%d") AS ehcPreferredExaminationDate,
        m.request_scope AS ehcRequestScope,
        m.approved_scope AS ehcApprovedScope,
        m.ehc_year AS ehcYear,
        DATE_FORMAT(m.created_at, "%Y-%m-%d") AS ehcRequestDate,
        m.intercom_number AS ehcIntercomNumber,
        COALESCE(h.hospital_name, c.hospital_name, 'N/A') AS hospitalName,
        COALESCE(h.address, 'N/A') AS hospitalAddress,
        h.valid_till AS hospitalValidTill,
        h.hospital_code AS hospitalCode,
        COALESCE(hc.city_name, c.city, 'N/A') AS hospitalCity,
        COALESCE(hc.state_name, c.state, 'N/A') AS hospitalState,
        NULL AS hospitalCategory,
        h.phone AS hospitalPhone,
        NULL AS hospitalEmpanelled,
        e.employee_id AS employeeCode,
        e.phone AS employeePhone,
        DATE_FORMAT(e.dob, "%Y-%m-%d") AS employeeDob,
        e.gender AS employeeGender,
        e.department AS employeeDepartment,
        e.email AS employeeEmail,
        e.intercom_number AS employeeIntercom,
        DATE_FORMAT(e.date_of_joining, "%Y-%m-%d") AS employeeDateOfJoining,
        e.designation AS employeeDesignation,
        e.location AS employeeLocation,
        e.employment_placement AS employeeDivision,
        e.category AS employeeCategory,
        e.grade AS employeeGrade,
        (SELECT DATE_FORMAT(m2.created_at, "%Y-%m-%d") 
         FROM ehc_master m2 
         WHERE m2.employee_id = e.employee_id AND m2.ehc_year < m.ehc_year 
         ORDER BY m2.ehc_year DESC LIMIT 1) AS lastEhcDate
       FROM claims c
       JOIN employees e ON c.employee_id = e.employee_id
       LEFT JOIN ehc_master m ON c.id = m.claim_id
       LEFT JOIN hospitals h ON c.hospital_id = h.id
       LEFT JOIN cities hc ON h.city_id = hc.id
       WHERE c.id = ?`,
      [id]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: 'Claim not found' });
    }

    const claim = rows[0];

    // Enforce role-based access check
    if (req.user.role === 'EMPLOYEE' && claim.uploadedBy.toLowerCase() !== req.user.username.toLowerCase()) {
      return res.status(403).json({ message: 'Access Denied: You do not have permission to view this claim' });
    }

    // Fetch employee's dependants
    const [deps] = await db.promise().query(
      `SELECT d.name, d.relationship, 
       DATE_FORMAT(d.dob, "%Y-%m-%d") AS dob, d.gender, 
       TIMESTAMPDIFF(YEAR, d.dob, CURDATE()) AS age
       FROM dependents d
       JOIN employees e ON d.employee_id = e.employee_id
       WHERE e.employee_id = ? AND d.active = 1`,
      [claim.uploadedBy]
    );
    claim.dependents = deps;

    const mapped = mapClaim(claim, req.user.role);
    res.json({ ...claim, ...mapped });
  } catch (error) {
    console.error('Fetch claim detail error:', error);
    res.status(500).json({ message: 'Server error retrieving claim details' });
  }
});

module.exports = router;
