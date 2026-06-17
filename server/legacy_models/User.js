const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
  active: {
    type: Boolean,
    default: true,
  },
  role: {
    type: String,
    required: true,
    enum: ['EMPLOYEE', 'HR', 'FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN', 'HOSPITAL'],
    uppercase: true,
  },
  token: {
    type: String,
    default: '',
  },
  firstLogin: {
    type: Boolean,
    default: true,
  },
  securityQuestions: [{
    question: { type: String },
    answer: { type: String }
  }],
}, {
  timestamps: true,
});

module.exports = mongoose.model('User', UserSchema);
