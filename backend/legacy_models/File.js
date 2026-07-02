const mongoose = require('mongoose');

const FileSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true,
  },
  filetype: {
    type: String,
    required: true,
  },
  uploadDate: {
    type: Date,
    default: Date.now,
  },
  uploadedBy: {
    type: String, // Username of the uploader
    required: true,
  },
  filepath: {
    type: String,
    required: true,
  },
  
  // Dynamic fields for MERN health reimbursement portal
  claimAmount: {
    type: Number,
    default: 0,
  },
  claimType: {
    type: String,
    enum: ['PRESCRIPTION', 'MEDICAL_BILL', 'LAB_REPORT', 'HEALTHCARE_DOC'],
    default: 'MEDICAL_BILL',
  },
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'PENDING',
  },
  remarks: {
    type: String,
    default: '',
  },
  sbu: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('File', FileSchema);
