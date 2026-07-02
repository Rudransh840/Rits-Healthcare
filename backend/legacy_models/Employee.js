const mongoose = require('mongoose');

const DependantSchema = new mongoose.Schema({
  name: { type: String, required: true },
  relation: { type: String, required: true },
  dob: { type: String },
  gender: { type: String },
});

const EmergencyContactSchema = new mongoose.Schema({
  name: { type: String, required: true },
  relation: { type: String, required: true },
  phoneNo: { type: String, required: true },
});

const EmployeeSchema = new mongoose.Schema({
  empNo: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  designation: { type: String, default: '' },
  curDiscipline: { type: String, default: '' },
  oldDiscipline: { type: String, default: '' },
  dob: { type: String, default: '' },
  doj: { type: String, default: '' },
  payScaleDate: { type: String, default: '' },
  sbu: { type: String, default: '' },
  vertical: { type: String, default: '' },
  verticalHead: { type: String, default: '' },
  director: { type: String, default: '' },
  sbuHead: { type: String, default: '' },
  placeOfPosting: { type: String, default: '' },
  empType: { type: String, default: '' },
  category: { type: String, default: '' },
  qualification: { type: String, default: '' },
  phoneNo: { type: String, default: '' },
  email: { type: String, default: '' },
  cluster: { type: String, default: '' },
  region: { type: String, default: '' },
  sector: { type: String, default: '' },
  personnelArea: { type: String, default: '' },
  businessArea: { type: String, default: '' },
  maleFemale: { type: String, default: '' },
  disable: { type: String, default: 'No' },
  percentageOfDisability: { type: String, default: '' },
  categoryOfDisability: { type: String, default: '' },
  bloodGroup: { type: String, default: '' },
  fatherName: { type: String, default: '' },
  spouseName: { type: String, default: '' },
  payScaleType: { type: String, default: '' },
  payScale: { type: String, default: '' },
  basicPay: { type: String, default: '' },
  permanentAddress: { type: String, default: '' },
  correspondenceAddress: { type: String, default: '' },
  gratuityDate: { type: String, default: '' },
  exServiceMan: { type: String, default: 'No' },
  functionalOfClassification: { type: String, default: '' },
  exServiceManRemark: { type: String, default: '' },
  payScaleGrade: { type: String, default: '' },
  sanctionStatus: { type: String, default: '' },
  religion: { type: String, default: '' },
  additionalQualification: { type: String, default: '' },
  dateofRetirement: { type: String, default: '' },
  modeofInduction: { type: String, default: '' },
  pan: { type: String, default: '' },
  
  // Custom healthcare/MERN dashboard related fields
  dependantDetails: [DependantSchema],
  emergencyContact: [EmergencyContactSchema],
  medicalHistory: {
    type: [String],
    default: [],
  },
  profileCompleted: {
    type: Number,
    default: 45, // percentage
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Employee', EmployeeSchema);
