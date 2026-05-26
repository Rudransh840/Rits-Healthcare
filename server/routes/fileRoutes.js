const express = require('express');
const path = require('path');
const fs = require('fs');
const upload = require('../middleware/upload');
const File = require('../models/File');
const Employee = require('../models/Employee');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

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

    // Fetch uploader's SBU
    const employee = await Employee.findOne({ empNo: { $regex: new RegExp('^' + req.user.username + '$', 'i') } });

    const newFile = new File({
      filename: req.file.filename,
      filetype: req.file.mimetype,
      uploadedBy: req.user.username,
      filepath: `/uploads/${req.file.filename}`,
      claimAmount: claimAmount ? parseFloat(claimAmount) : 0,
      claimType: claimType || 'MEDICAL_BILL',
      sbu: employee ? employee.sbu : 'N/A',
      status: 'PENDING',
    });

    const savedFile = await newFile.save();
    res.status(201).json({
      message: 'File uploaded and claim registered successfully',
      file: {
        name: savedFile.filename,
        url: savedFile.filepath,
        type: savedFile.filetype,
        size: req.file.size,
      }, // Mirrors ResponseFile DTO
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
    const claims = await File.find({ uploadedBy: req.user.username }).sort({ uploadDate: -1 });
    res.json(claims);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving claims' });
  }
});

/**
 * @route   GET /api/files/pending
 * @desc    Get all pending claims
 * @access  Private (HR, FINANCE, ADMIN)
 */
router.get('/pending', verifyToken, authorizeRoles('HR', 'FINANCE', 'ADMIN'), async (req, res) => {
  try {
    const claims = await File.find({ status: 'PENDING' }).sort({ uploadDate: 1 });
    res.json(claims);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving pending claims' });
  }
});

/**
 * @route   GET /api/files/all
 * @desc    Get all claims (approved, rejected, pending)
 * @access  Private (HR, FINANCE, ADMIN)
 */
router.get('/all', verifyToken, authorizeRoles('HR', 'FINANCE', 'ADMIN'), async (req, res) => {
  try {
    const claims = await File.find().sort({ uploadDate: -1 });
    res.json(claims);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving all claims' });
  }
});

/**
 * @route   PUT /api/files/approve/:id
 * @desc    Approve or Reject reimbursement claim / document
 * @access  Private (HR, FINANCE, ADMIN)
 */
router.put('/approve/:id', verifyToken, authorizeRoles('HR', 'FINANCE', 'ADMIN'), async (req, res) => {
  const { id } = req.params;
  const { status, remarks } = req.body;

  if (!status || !['APPROVED', 'REJECTED'].includes(status.toUpperCase())) {
    return res.status(400).json({ message: 'Invalid status update. Must be APPROVED or REJECTED.' });
  }

  try {
    const claim = await File.findById(id);
    if (!claim) {
      return res.status(404).json({ message: 'Claim document not found' });
    }

    claim.status = status.toUpperCase();
    claim.remarks = remarks || '';
    
    const updatedClaim = await claim.save();
    res.json({ message: `Claim was successfully ${status.toLowerCase()}`, claim: updatedClaim });
  } catch (error) {
    console.error(error);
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
    
    // Check permission: Owner of file or HR/Finance/Admin
    const fileRecord = await File.findOne({ filename });
    if (!fileRecord) {
      return res.status(404).json({ message: 'File record not found' });
    }

    if (req.user.role === 'EMPLOYEE' && fileRecord.uploadedBy !== req.user.username) {
      return res.status(403).json({ message: 'Access Denied: You do not have permissions to view this file' });
    }

    // Send file
    res.sendFile(filePath);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error sending file' });
  }
});

module.exports = router;
