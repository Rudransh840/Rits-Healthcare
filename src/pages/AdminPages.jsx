import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Checkbox,
  FormControlLabel,
  Divider,
  Alert,
  Snackbar,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tabs,
  Tab,
  Switch,
  InputAdornment,
  Stepper,
  Step,
  StepLabel,
  CircularProgress,
} from '@mui/material';
import {
  Save,
  Clear,
  Close,
  Search,
  CloudUpload,
  People,
  PersonAdd,
  LockReset,
  Shield,
  VpnKey,
  Print,
  Email,
  FileDownload,
  CheckCircle,
  Cancel,
  ContactMail,
  AdminPanelSettings,
  LocalHospital,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import CompanyLogo from '../components/CompanyLogo';
import authService from '../services/authService';

// Helper for formatting Currency
const formatCurrency = (val) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val);

// ─────────────────────────────────────────────────────────────────────────────
// ── 1. ONBOARD EMPLOYEE PAGE (Add Employee Form) ─────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const OnboardEmployeePage = () => {
  const [form, setForm] = useState({
    empNo: '',
    name: '',
    email: '',
    password: '', // Custom password option
    phoneNo: '',
    department: 'IT',
    sbu: 'OPS',
    designation: 'Engineer',
    maleFemale: 'Male',
    dob: '',
    doj: '',
    bloodGroup: 'O+',
    placeOfPosting: 'Gurugram',
    reportingManager: '',
    empType: 'Regular',
    role: 'EMPLOYEE',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [successModal, setSuccessModal] = useState(false);
  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: '' });
  };

  const handleReset = () => {
    setForm({
      empNo: '',
      name: '',
      email: '',
      password: '', // Reset custom password
      phoneNo: '',
      department: 'IT',
      sbu: 'OPS',
      designation: 'Engineer',
      maleFemale: 'Male',
      dob: '',
      doj: '',
      bloodGroup: 'O+',
      placeOfPosting: 'Gurugram',
      reportingManager: '',
      empType: 'Regular',
      role: 'EMPLOYEE',
    });
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Simple validation
    const valErrors = {};
    if (!form.empNo.trim()) valErrors.empNo = 'Employee ID is required';
    if (!form.name.trim()) valErrors.name = 'Full Name is required';
    if (!form.email.trim()) valErrors.email = 'Official Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) valErrors.email = 'Invalid email address';
    
    if (Object.keys(valErrors).length > 0) {
      setErrors(valErrors);
      return;
    }

    setLoading(true);
    try {
      const res = await authService.onboardEmployee(form);
      setCreatedCredentials(res);
      setSuccessModal(true);
      handleReset();
    } catch (err) {
      setToast({
        open: true,
        msg: err.message || 'Error onboarding employee. Check if ID already exists.',
        severity: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const emailTemplate = createdCredentials ? `
Subject: RITES Healthcare Portal - Account Onboarding Successful

Dear ${form.name || 'Employee'},

Welcome to the Rail India Technical & Economic Service (RITES) Enterprise Health Portal. Your corporate employee onboarding and healthcare access setup has been completed successfully by the System Administrator.

Please find your secure corporate credentials for accessing the internal portal:

* Portal Login URL: ${window.location.origin}/login
* Assigned Employee ID (Username): ${createdCredentials.empNo}
* Secure Temporary Password: ${createdCredentials.tempPassword}

Security Instructions:
1. Upon logging in for the first time, you will be forced to change your temporary password for compliance with RITES IT Cyber Security Policies.
2. You will be prompted to register two security verification questions and complete your corporate health records profile (dependants, blood group, emergency contacts).

For system helpdesk support, please email healthdesk@rites.gov.in.

Regards,
IT Admin Desk,
RITES Healthcare - Ministry of Railways, Govt of India.
` : '';

  const handlePrintCredentials = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>RITES Onboarding Credentials Letter</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; color: #333; line-height: 1.5; }
            .header { text-align: center; border-bottom: 2px solid #0A3D62; padding-bottom: 15px; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #0A3D62; }
            .subtitle { font-size: 12px; text-transform: uppercase; color: #7f8c8d; }
            .title { text-align: center; font-size: 18px; margin-bottom: 30px; font-weight: bold; color: #0056B3; }
            .credentials { background: #f8f9fa; border: 1px dashed #bdc3c7; padding: 20px; border-radius: 4px; margin: 20px 0; }
            .instructions { font-size: 13px; color: #555; }
            .footer { margin-top: 50px; border-top: 1px solid #eee; padding-top: 15px; font-size: 11px; text-align: center; color: #999; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo">RITES HEALTHCARE SYSTEM</div>
            <div class="subtitle">A Govt. of India Enterprise · Ministry of Railways</div>
          </div>
          <div class="title">OFFICIAL ACCESS ONBOARDING VOUCHER</div>
          <p>Dear System User,</p>
          <p>Your secure corporate user credentials for RITES Healthcare Management Portal have been created by the IT Administration. Use these credentials to access your employee benefits, checkup vouchers, and reimbursement ledgers.</p>
          
          <div class="credentials">
            <strong>Employee Access Details:</strong><br/><br/>
            <table>
              <tr><td width="200"><strong>Employee Code:</strong></td><td>${createdCredentials?.empNo}</td></tr>
              <tr><td><strong>Assigned Role:</strong></td><td>${createdCredentials?.role}</td></tr>
              <tr><td><strong>Temporary Password:</strong></td><td><code style="font-size:14px; background:#fff; padding:2px 6px; border:1px solid #ddd;">${createdCredentials?.tempPassword}</code></td></tr>
            </table>
          </div>
          
          <div class="instructions">
            <strong>Critical Security Directives:</strong>
            <ol>
              <li>This generated temporary password is valid for single use and forced reset.</li>
              <li>You are strictly prohibited from sharing these internal corporate credentials with external personnel under the IT Act, 2000.</li>
              <li>Always verify that the session connection is secure (marked by the green badge) before authenticating.</li>
            </ol>
          </div>
          
          <div class="footer">
            Generated on ${new Date().toLocaleString()} by System Administrator. All session trails are recorded for compliance.
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <DashboardLayout title="Employee Enrollment Form">
      <Card variant="outlined">
        <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3', display: 'flex', alignItems: 'center', gap: 1 }}>
          <PersonAdd sx={{ fontSize: 20 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
            New Corporate Employee Enrollment Workflow
          </Typography>
        </Box>
        <CardContent sx={{ p: 3 }}>
          <form onSubmit={handleSubmit}>
            <Typography variant="subtitle2" color="#0A3D62" sx={{ mb: 2, fontWeight: 700, borderBottom: '1px solid #BDC3C7', pb: 0.5 }}>
              Onboarding Particulars & Core Directory Fields
            </Typography>

            <Grid container spacing={2.5} sx={{ mb: 4 }}>
              <Grid item xs={12} sm={3}>
                <TextField
                  label="Employee ID"
                  name="empNo"
                  placeholder="e.g. RTS-10254"
                  value={form.empNo}
                  onChange={handleChange}
                  error={!!errors.empNo}
                  helperText={errors.empNo}
                  fullWidth
                  size="small"
                  required
                />
              </Grid>
              <Grid item xs={12} sm={5}>
                <TextField
                  label="Employee Full Name"
                  name="name"
                  placeholder="Enter full name..."
                  value={form.name}
                  onChange={handleChange}
                  error={!!errors.name}
                  helperText={errors.name}
                  fullWidth
                  size="small"
                  required
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Official Email"
                  name="email"
                  type="email"
                  placeholder="e.g. employee@rites.gov.in"
                  value={form.email}
                  onChange={handleChange}
                  error={!!errors.email}
                  helperText={errors.email}
                  fullWidth
                  size="small"
                  required
                />
              </Grid>

              <Grid item xs={12} sm={3}>
                <TextField
                  label="Phone Number"
                  name="phoneNo"
                  placeholder="Enter mobile..."
                  value={form.phoneNo}
                  onChange={handleChange}
                  fullWidth
                  size="small"
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Department</InputLabel>
                  <Select name="department" value={form.department} label="Department" onChange={handleChange}>
                    <MenuItem value="IT">IT & Software</MenuItem>
                    <MenuItem value="HR">Human Resources</MenuItem>
                    <MenuItem value="FIN">Finance & Treasury</MenuItem>
                    <MenuItem value="ENG">Civil & Rail Projects</MenuItem>
                    <MenuItem value="OPS">Operations & SBU</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>SBU Unit</InputLabel>
                  <Select name="sbu" value={form.sbu} label="SBU Unit" onChange={handleChange}>
                    <MenuItem value="OPS">Operations (OPS)</MenuItem>
                    <MenuItem value="MFG">Manufacturing (MFG)</MenuItem>
                    <MenuItem value="INFRA">Infrastructure (INFRA)</MenuItem>
                    <MenuItem value="CONS">Consultancy (CONS)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField
                  label="Designation"
                  name="designation"
                  placeholder="e.g. Systems Manager"
                  value={form.designation}
                  onChange={handleChange}
                  fullWidth
                  size="small"
                />
              </Grid>

              <Grid item xs={12} sm={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Gender</InputLabel>
                  <Select name="maleFemale" value={form.maleFemale} label="Gender" onChange={handleChange}>
                    <MenuItem value="Male">Male</MenuItem>
                    <MenuItem value="Female">Female</MenuItem>
                    <MenuItem value="Other">Other</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField
                  label="Date of Birth"
                  name="dob"
                  type="date"
                  value={form.dob}
                  onChange={handleChange}
                  fullWidth
                  size="small"
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField
                  label="Date of Joining"
                  name="doj"
                  type="date"
                  value={form.doj}
                  onChange={handleChange}
                  fullWidth
                  size="small"
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Blood Group</InputLabel>
                  <Select name="bloodGroup" value={form.bloodGroup} label="Blood Group" onChange={handleChange}>
                    <MenuItem value="O+">O+</MenuItem>
                    <MenuItem value="O-">O-</MenuItem>
                    <MenuItem value="A+">A+</MenuItem>
                    <MenuItem value="A-">A-</MenuItem>
                    <MenuItem value="B+">B+</MenuItem>
                    <MenuItem value="B-">B-</MenuItem>
                    <MenuItem value="AB+">AB+</MenuItem>
                    <MenuItem value="AB-">AB-</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField
                  label="Place of Posting"
                  name="placeOfPosting"
                  value={form.placeOfPosting}
                  onChange={handleChange}
                  fullWidth
                  size="small"
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Reporting Manager Name"
                  name="reportingManager"
                  placeholder="e.g. Arjun Mehta"
                  value={form.reportingManager}
                  onChange={handleChange}
                  fullWidth
                  size="small"
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Employment Type</InputLabel>
                  <Select name="empType" value={form.empType} label="Employment Type" onChange={handleChange}>
                    <MenuItem value="Regular">Regular / Permanent</MenuItem>
                    <MenuItem value="Contractual">Contractual Officer</MenuItem>
                    <MenuItem value="Deputation">Railways Deputation</MenuItem>
                    <MenuItem value="Consultant">Adviser Consultant</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small" required>
                  <InputLabel>System Security Role</InputLabel>
                  <Select name="role" value={form.role} label="System Security Role" onChange={handleChange}>
                    <MenuItem value="EMPLOYEE">Regular Employee</MenuItem>
                    <MenuItem value="HR">HR Administrator</MenuItem>
                    <MenuItem value="FINANCE">Finance Auditor</MenuItem>
                    <MenuItem value="HOSPITAL">Approved Hospital Staff</MenuItem>
                    <MenuItem value="ADMIN">System Administrator</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField
                  label="Initial Password"
                  name="password"
                  type="password"
                  placeholder="Leave blank to auto-generate..."
                  value={form.password}
                  onChange={handleChange}
                  fullWidth
                  size="small"
                  helperText="Leave blank for random auto-generation"
                />
              </Grid>
            </Grid>

            <Divider sx={{ mb: 3 }} />

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button
                type="button"
                variant="outlined"
                color="primary"
                startIcon={<Clear />}
                onClick={handleReset}
                size="small"
                sx={{ borderRadius: 1 }}
                disabled={loading}
              >
                Reset Enrollment
              </Button>
              <Button
                type="submit"
                variant="contained"
                color="secondary"
                startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <Save />}
                size="small"
                sx={{ borderRadius: 1, px: 4 }}
                disabled={loading}
              >
                Onboard Employee
              </Button>
            </Box>
          </form>
        </CardContent>
      </Card>

      {/* ── ONBOARDING SUCCESS MODAL ── */}
      <Dialog
        open={successModal}
        maxWidth="md"
        fullWidth
        onClose={() => setSuccessModal(false)}
        aria-labelledby="success-modal-title"
      >
        <DialogTitle sx={{ bgcolor: '#1E8449', color: '#fff', py: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
          <CheckCircle sx={{ fontSize: 22 }} />
          <Typography variant="h6" sx={{ fontSize: '1rem', fontWeight: 700 }}>
            Employee Access Created Successfully
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          {createdCredentials && (
            <Box>
              <Alert severity="success" sx={{ mb: 3 }}>
                Account successfully initialized on RITES Health Center database! Temporary access keys have been compiled below.
              </Alert>

              <Typography variant="subtitle2" color="#0A3D62" sx={{ fontWeight: 700, mb: 1 }}>
                Generated Corporate Credentials Voucher:
              </Typography>
              <Box sx={{ bgcolor: '#F8FAFC', border: '1px dashed #BDC3C7', p: 2, borderRadius: 1, mb: 3 }}>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">PORTAL ACCESS ID (USERNAME)</Typography>
                    <Typography variant="body1" fontWeight={700} color="#0A3D62">{createdCredentials.empNo}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">TEMPORARY PASSWORD ACCESS KEY</Typography>
                    <Typography variant="body1" fontWeight={700} color="#C0392B" sx={{ bgcolor: '#fff', px: 1, py: 0.25, border: '1px solid #E2E8F0', borderRadius: '3px', display: 'inline-block', fontFamily: 'monospace' }}>
                      {createdCredentials.tempPassword}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">ASSIGNED SECURITY GROUP ROLE</Typography>
                    <Typography variant="body1" fontWeight={700}>{createdCredentials.role}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">PORTAL LOGIN URL</Typography>
                    <Typography variant="body2" color="#0056B3" fontWeight={600}>{window.location.origin}/login</Typography>
                  </Grid>
                </Grid>
              </Box>

              <Tabs defaultValue={0} sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
                <Tab label="Print Onboarding Letter" icon={<Print sx={{ fontSize: 16 }} />} iconPosition="start" />
                <Tab label="Welcome Notification Email" icon={<Email sx={{ fontSize: 16 }} />} iconPosition="start" />
              </Tabs>

              {/* Box 1: Printable layout preview */}
              <Box sx={{ border: '1px solid #E2E8F0', p: 3, maxHeight: '200px', overflowY: 'auto', bgcolor: '#fff', mb: 2.5 }}>
                <Typography sx={{ fontStyle: 'italic', color: 'text.secondary', fontSize: '0.78rem' }}>
                  Printable corporate memo template loaded. Click "Print Access Letter" to dispatch physical onboarding paper to employee posting station.
                </Typography>
                <Divider sx={{ my: 1.5 }} />
                <Typography variant="body2" fontWeight={700} color="#0A3D62">
                  RITES HEALTHCARE SYSTEM - Ministry of Railways, Government of India
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  Rail India Technical & Economic Service Portal Onboarding
                </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  This official access voucher confirms that employee #{createdCredentials.empNo} is successfully registered inside the health benefits master.
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid #E2E8F0', bgcolor: '#F8FAFC' }}>
          <Button variant="outlined" color="primary" onClick={() => setSuccessModal(false)} size="small">
            Close Dialog
          </Button>
          <Button variant="contained" color="secondary" startIcon={<Print />} onClick={handlePrintCredentials} size="small">
            Print Access Letter
          </Button>
          <Button
            variant="contained"
            color="primary"
            startIcon={<Email />}
            onClick={() => {
              navigator.clipboard.writeText(emailTemplate);
              setToast({ open: true, msg: 'Welcome Email Template copied to clipboard!', severity: 'success' });
            }}
            size="small"
          >
            Copy Notification Email
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 2. BULK IMPORT SYSTEM PAGE ───────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const BulkImportPage = () => {
  const [csvContent, setCsvContent] = useState('');
  const [employeesPreview, setEmployeesPreview] = useState([]);
  const [failedRows, setFailedRows] = useState([]);
  const [successSummary, setSuccessSummary] = useState(null);
  const [validationError, setValidationError] = useState('');
  const [loading, setLoading] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);

  const sampleTemplate = `Employee ID,Name,Email,Department,Designation,SBU,Phone Number
RTS-12501,Sunil Deshmukh,sunil.d@rites.gov.in,Engineering,Senior Director,INFRA,+91 99999 88881
RTS-12502,Amrita Rao,amrita.rao@rites.gov.in,IT,Project Lead,CONS,+91 99999 88882
RTS-12503,Rohan Chhabra,rohan.c@rites.gov.in,Operations,Manager,OPS,+91 99999 88883
`;

  const handleDownloadSample = () => {
    const blob = new Blob([sampleTemplate], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', 'rites_employees_sample_template.csv');
    a.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target.result;
      setCsvContent(text);
      parseCSV(text);
    };
    reader.readAsText(file);
  };

  const parseCSV = (text) => {
    setValidationError('');
    setSuccessSummary(null);
    setFailedRows([]);

    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    if (lines.length < 2) {
      setValidationError('CSV file is empty or missing headers');
      return;
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    
    // Check required columns
    const idIdx = headers.findIndex(h => h.includes('id') || h.includes('code'));
    const nameIdx = headers.findIndex(h => h.includes('name'));
    const emailIdx = headers.findIndex(h => h.includes('email'));
    const deptIdx = headers.findIndex(h => h.includes('dept') || h.includes('department'));
    const desIdx = headers.findIndex(h => h.includes('desig') || h.includes('designation'));
    const sbuIdx = headers.findIndex(h => h.includes('sbu'));
    const phoneIdx = headers.findIndex(h => h.includes('phone') || h.includes('number'));

    if (idIdx === -1 || nameIdx === -1 || emailIdx === -1) {
      setValidationError('CSV must contain Employee ID, Name, and Email headers');
      return;
    }

    const previewList = [];
    const duplicates = new Set();

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map(c => c.trim());
      const empNo = cols[idIdx];
      const name = cols[nameIdx];
      const email = cols[emailIdx];

      if (!empNo || !name || !email) {
        continue;
      }

      if (duplicates.has(empNo.toLowerCase())) {
        continue; // duplicate in CSV itself
      }
      duplicates.add(empNo.toLowerCase());

      previewList.push({
        empNo,
        name,
        email,
        department: deptIdx !== -1 ? cols[deptIdx] : 'IT',
        designation: desIdx !== -1 ? cols[desIdx] : 'Engineer',
        sbu: sbuIdx !== -1 ? cols[sbuIdx] : 'OPS',
        phoneNo: phoneIdx !== -1 ? cols[phoneIdx] : '',
      });
    }

    setEmployeesPreview(previewList);
  };

  const handleProcessImport = async () => {
    if (employeesPreview.length === 0) return;
    setLoading(true);
    try {
      const res = await authService.bulkImportEmployees(employeesPreview);
      setSuccessSummary(res);
      setFailedRows(res.failures || []);
      setEmployeesPreview([]);
      setToastOpen(true);
    } catch (err) {
      setValidationError('Server failed to process bulk onboarding array');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout title="Bulk Account Enrollment Portal">
      <Grid container spacing={3}>
        {/* CSV Drag-and-Drop and sample downloader */}
        <Grid item xs={12} md={4}>
          <Card variant="outlined">
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3', display: 'flex', alignItems: 'center', gap: 1 }}>
              <CloudUpload sx={{ fontSize: 18 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                Bulk CSV Enrollment Desk
              </Typography>
            </Box>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="body2" sx={{ color: '#4A5568', mb: 3, lineHeight: 1.45 }}>
                Admins can onboard dozens of RITES employees simultaneously. Prepare a CSV spreadsheet matching the required headers to initiate batch user creation.
              </Typography>

              {/* Sample Downloader Button */}
              <Button
                variant="outlined"
                color="primary"
                fullWidth
                startIcon={<FileDownload />}
                onClick={handleDownloadSample}
                sx={{ mb: 3, borderRadius: 1 }}
              >
                Download Sample CSV Layout
              </Button>

              {/* File input uploader */}
              <Box
                sx={{
                  p: 3,
                  border: '2px dashed #BDC3C7',
                  borderRadius: 1,
                  textAlign: 'center',
                  bgcolor: '#F8FAFC',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="file"
                  id="csv-file-picker"
                  accept=".csv"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
                <label htmlFor="csv-file-picker" style={{ cursor: 'pointer', display: 'block' }}>
                  <CloudUpload sx={{ fontSize: 42, color: '#7F8C8D', mb: 1 }} />
                  <Typography variant="body2" fontWeight={700} color="#0A3D62">
                    Click to select CSV File
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                    File size limit up to 10MB
                  </Typography>
                </label>
              </Box>

              {validationError && (
                <Alert severity="error" variant="outlined" sx={{ mt: 2.5 }}>
                  {validationError}
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* CSV Preview and batch execution ledger */}
        <Grid item xs={12} md={8}>
          {employeesPreview.length > 0 && (
            <Card variant="outlined">
              <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                  Awaiting Enrollment Batch Preview: {employeesPreview.length} Employees
                </Typography>
                <Button
                  variant="contained"
                  color="secondary"
                  size="small"
                  onClick={handleProcessImport}
                  startIcon={loading ? <CircularProgress size={14} color="inherit" /> : <Save />}
                  disabled={loading}
                >
                  Process Onboarding Batch
                </Button>
              </Box>
              <TableContainer component={Paper} elevation={0} sx={{ maxHeight: '350px' }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, py: 1 }}>Employee ID</TableCell>
                      <TableCell sx={{ fontWeight: 700, py: 1 }}>Full Name</TableCell>
                      <TableCell sx={{ fontWeight: 700, py: 1 }}>Email Address</TableCell>
                      <TableCell sx={{ fontWeight: 700, py: 1 }}>SBU</TableCell>
                      <TableCell sx={{ fontWeight: 700, py: 1 }}>Designation</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {employeesPreview.map((emp, idx) => (
                      <TableRow key={idx} hover>
                        <TableCell sx={{ fontWeight: 700, py: 0.8, fontSize: '0.76rem' }}>{emp.empNo}</TableCell>
                        <TableCell sx={{ fontWeight: 600, py: 0.8 }}>{emp.name}</TableCell>
                        <TableCell sx={{ py: 0.8, fontSize: '0.74rem' }}>{emp.email}</TableCell>
                        <TableCell sx={{ py: 0.8 }}>{emp.sbu}</TableCell>
                        <TableCell sx={{ py: 0.8 }}>{emp.designation}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Card>
          )}

          {successSummary && (
            <Card variant="outlined">
              <Box sx={{ bgcolor: '#1E8449', color: '#fff', p: 1.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                  Batch Execution Complete Summary
                </Typography>
              </Box>
              <CardContent sx={{ p: 3 }}>
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={4}>
                    <Typography variant="caption" color="text.secondary">TOTAL PROCESSED ROWS</Typography>
                    <Typography variant="h5" fontWeight={800}>{successSummary.totalProcessed}</Typography>
                  </Grid>
                  <Grid item xs={4}>
                    <Typography variant="caption" color="text.secondary">SUCCESSFUL ENROLLMENTS</Typography>
                    <Typography variant="h5" fontWeight={800} color="#1E8449">{successSummary.successCount}</Typography>
                  </Grid>
                  <Grid item xs={4}>
                    <Typography variant="caption" color="text.secondary">FAILED ONBOARDINGS</Typography>
                    <Typography variant="h5" fontWeight={800} color="#C0392B">{successSummary.failedCount}</Typography>
                  </Grid>
                </Grid>

                {successSummary.successes && successSummary.successes.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" color="#0A3D62" sx={{ fontWeight: 700, mb: 1 }}>
                      Dispatched User Credentials Log:
                    </Typography>
                    <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #BDC3C7', maxHeight: '180px' }}>
                      <Table size="small" stickyHeader>
                        <TableHead>
                          <TableRow>
                            <TableCell sx={{ fontWeight: 700, bgcolor: '#F4F6F7' }}>Employee ID</TableCell>
                            <TableCell sx={{ fontWeight: 700, bgcolor: '#F4F6F7' }}>Temporary Password</TableCell>
                            <TableCell sx={{ fontWeight: 700, bgcolor: '#F4F6F7' }}>Access Email Status</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {successSummary.successes.map((s, idx) => (
                            <TableRow key={idx}>
                              <TableCell sx={{ fontWeight: 700, fontSize: '0.74rem' }}>{s.empNo}</TableCell>
                              <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600, color: '#C0392B' }}>{s.tempPassword}</TableCell>
                              <TableCell><Chip label="Email Ready" size="small" color="success" sx={{ fontSize: '0.58rem', height: 16, borderRadius: 1 }} /></TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}

                {failedRows.length > 0 && (
                  <Box>
                    <Typography variant="subtitle2" color="#C0392B" sx={{ fontWeight: 700, mb: 1 }}>
                      Rejected Records & Errors:
                    </Typography>
                    <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #F5C6CB', maxHeight: '180px' }}>
                      <Table size="small" stickyHeader>
                        <TableHead>
                          <TableRow>
                            <TableCell sx={{ fontWeight: 700, bgcolor: '#F8D7DA', color: '#721C24' }}>Row Employee ID</TableCell>
                            <TableCell sx={{ fontWeight: 700, bgcolor: '#F8D7DA', color: '#721C24' }}>Name Particulars</TableCell>
                            <TableCell sx={{ fontWeight: 700, bgcolor: '#F8D7DA', color: '#721C24' }}>Reason of Rejection</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {failedRows.map((f, idx) => (
                            <TableRow key={idx}>
                              <TableCell sx={{ fontWeight: 700, fontSize: '0.74rem' }}>{f.empNo}</TableCell>
                              <TableCell>{f.name}</TableCell>
                              <TableCell sx={{ color: '#C0392B', fontWeight: 600, fontSize: '0.74rem' }}>{f.reason}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}
              </CardContent>
            </Card>
          )}

          {employeesPreview.length === 0 && !successSummary && (
            <Box
              sx={{
                border: '1.5px dashed #BDC3C7',
                borderRadius: '8px',
                py: 10,
                textAlign: 'center',
                bgcolor: '#FFFFFF',
              }}
            >
              <People sx={{ fontSize: 64, color: '#BDC3C7', mb: 2 }} />
              <Typography sx={{ color: '#7F8C8D', fontWeight: 600, fontSize: '0.86rem' }}>
                No active CSV batch loaded. Choose files inside the onboarding desk to preview records here.
              </Typography>
            </Box>
          )}
        </Grid>
      </Grid>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)}>
          Bulk accounts successfully initialized on RITES records!
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 3. EMPLOYEE DIRECTORY & PASSWORD RESET PAGE ──────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const EmployeeDirectoryPage = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [activeTab, setActiveTab] = useState(0); // Tabs: 0: All, 1: Pending Verification, 2: Active, 3: Inactive
  const [loading, setLoading] = useState(false);

  // Modals state
  const [resetModal, setResetModal] = useState(false);
  const [resetCredentials, setResetCredentials] = useState(null);
  const [roleModal, setRoleModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [newRole, setNewRole] = useState('EMPLOYEE');

  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await authService.getUsersList();
      setUsers(data);
    } catch (err) {
      setToast({ open: true, msg: 'Error pulling employee accounts from master', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleActive = async (userObj) => {
    const nextActive = !userObj.active;
    try {
      await authService.toggleUserActive(userObj._id, userObj.username, nextActive);
      setUsers(users.map(u => u._id === userObj._id ? { ...u, active: nextActive } : u));
      setToast({ open: true, msg: `Account ${userObj.username} successfully ${nextActive ? 'activated' : 'deactivated'}.`, severity: 'success' });
    } catch (err) {
      setToast({ open: true, msg: err.message || 'Error toggling account status', severity: 'error' });
    }
  };

  const handleOpenReset = (userObj) => {
    setSelectedUser(userObj);
    setResetModal(true);
    setResetCredentials(null);
  };

  const handleProcessReset = async () => {
    if (!selectedUser) return;
    try {
      const res = await authService.resetUserPassword(selectedUser._id, selectedUser.username);
      setResetCredentials(res);
      setToast({ open: true, msg: 'Employee login credentials re-initialized successfully.', severity: 'success' });
    } catch (err) {
      setToast({ open: true, msg: 'Failed to reset credentials', severity: 'error' });
    }
  };

  const handleOpenRole = (userObj) => {
    setSelectedUser(userObj);
    setNewRole(userObj.role);
    setRoleModal(true);
  };

  const handleSaveRole = async () => {
    if (!selectedUser) return;
    try {
      await authService.updateUserRole(selectedUser._id, selectedUser.username, newRole);
      setUsers(users.map(u => u._id === selectedUser._id ? { ...u, role: newRole.toUpperCase() } : u));
      setRoleModal(false);
      setToast({ open: true, msg: 'User role updated successfully', severity: 'success' });
    } catch (err) {
      setToast({ open: true, msg: 'Failed to update user security group', severity: 'error' });
    }
  };

  // Filters logic
  const filteredUsers = users.filter((u) => {
    // Search filter
    const matchesSearch =
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.employeeName.toLowerCase().includes(search.toLowerCase()) ||
      u.sbu.toLowerCase().includes(search.toLowerCase());

    // Role filter
    const matchesRole = roleFilter === 'ALL' || u.role.toUpperCase() === roleFilter.toUpperCase();

    // Tab Status filter
    let matchesTab = true;
    if (activeTab === 1) matchesTab = u.firstLogin === true; // Pending Verification
    else if (activeTab === 2) matchesTab = u.active === true && u.firstLogin === false; // Active
    else if (activeTab === 3) matchesTab = u.active === false; // Inactive

    return matchesSearch && matchesRole && matchesTab;
  });

  return (
    <DashboardLayout title="Employee Directory Master Ledger">
      <Card variant="outlined" sx={{ mb: 4 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: '#F8FAFC', px: 2 }}>
          <Tabs value={activeTab} onChange={(e, val) => setActiveTab(val)}>
            <Tab label="All Accounts Log" sx={{ fontSize: '0.8rem', py: 1.5 }} />
            <Tab label="Pending Verification (First Login)" sx={{ fontSize: '0.8rem', py: 1.5 }} />
            <Tab label="Active Users" sx={{ fontSize: '0.8rem', py: 1.5 }} />
            <Tab label="Inactive Accounts" sx={{ fontSize: '0.8rem', py: 1.5 }} />
          </Tabs>
        </Box>

        <Box sx={{ p: 2, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between', bgcolor: '#FFFFFF' }}>
          {/* Search */}
          <TextField
            placeholder="Search by Employee ID, Name, or SBU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: <Search sx={{ color: '#BDC3C7', mr: 1, fontSize: 18 }} />,
            }}
            sx={{ width: { xs: '100%', md: '340px' } }}
          />

          {/* Role Filter */}
          <FormControl size="small" sx={{ width: 180 }}>
            <InputLabel>Filter by Role</InputLabel>
            <Select value={roleFilter} label="Filter by Role" onChange={(e) => setRoleFilter(e.target.value)}>
              <MenuItem value="ALL">All Roles</MenuItem>
              <MenuItem value="EMPLOYEE">Employees</MenuItem>
              <MenuItem value="HR">HR Admin</MenuItem>
              <MenuItem value="FINANCE">Finance Auditors</MenuItem>
              <MenuItem value="HOSPITAL">Hospitals Staff</MenuItem>
              <MenuItem value="ADMIN">System Admins</MenuItem>
            </Select>
          </FormControl>
        </Box>

        <TableContainer component={Paper} elevation={0}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#F4F6F7' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Employee ID</TableCell>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Full Name</TableCell>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Department / SBU</TableCell>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Security Role</TableCell>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Account Status</TableCell>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Profile Progress</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, py: 1.2 }}>Voucher Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Refreshing directory ledger...</Typography>
                  </TableCell>
                </TableRow>
              ) : filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <Typography variant="body2" color="text.secondary">No matching employee records found</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((u) => (
                  <TableRow key={u._id} hover>
                    <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>{u.username.toUpperCase()}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{u.employeeName}</TableCell>
                    <TableCell sx={{ fontSize: '0.78rem' }}>{u.designation} ({u.sbu})</TableCell>
                    <TableCell>
                      <Chip
                        label={u.role}
                        size="small"
                        sx={{
                          height: 18,
                          fontSize: '0.58rem',
                          fontWeight: 800,
                          bgcolor: u.role === 'ADMIN' ? '#FDEDEC' : u.role === 'HR' ? '#EAF2F8' : u.role === 'FINANCE' ? '#FEF9E7' : '#E8F8F5',
                          color: u.role === 'ADMIN' ? '#C0392B' : u.role === 'HR' ? '#0056B3' : u.role === 'FINANCE' ? '#B7770D' : '#17A589',
                          borderRadius: 1,
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Switch
                          size="small"
                          checked={u.active}
                          onChange={() => handleToggleActive(u)}
                          color="secondary"
                        />
                        <Typography variant="caption" fontWeight={600} color={u.active ? '#1E8449' : '#C0392B'}>
                          {u.active ? 'ACTIVE' : 'LOCKED'}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="caption" fontWeight={700}>
                          {u.firstLogin ? '15%' : '75%'}
                        </Typography>
                        <Chip
                          label={u.firstLogin ? 'FIRST LOGIN PENDING' : 'COMPLETED'}
                          size="small"
                          sx={{ fontSize: '0.55rem', height: 16, borderRadius: 1 }}
                          color={u.firstLogin ? 'warning' : 'success'}
                        />
                      </Box>
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                        <Button
                          variant="outlined"
                          color="primary"
                          size="small"
                          onClick={() => handleOpenRole(u)}
                          sx={{ py: 0.25, fontSize: '0.68rem', borderRadius: 1 }}
                        >
                          Edit Role
                        </Button>
                        <Button
                          variant="outlined"
                          color="secondary"
                          size="small"
                          onClick={() => handleOpenReset(u)}
                          startIcon={<LockReset />}
                          sx={{ py: 0.25, fontSize: '0.68rem', borderRadius: 1 }}
                        >
                          Reset Pass
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* ── RESET PASSWORD CREDENTIAL MODAL ── */}
      <Dialog open={resetModal} onClose={() => setResetModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ bgcolor: '#0056B3', color: '#fff', py: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
          <LockReset />
          <Typography variant="h6" sx={{ fontSize: '1rem', fontWeight: 700 }}>
            Re-Arm Temporary Credentials
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          {selectedUser && (
            <Box>
              <Typography variant="body2" sx={{ mb: 2 }}>
                Confirm resetting password for employee <strong>{selectedUser.employeeName} (ID: {selectedUser.username.toUpperCase()})</strong>.
              </Typography>

              {!resetCredentials ? (
                <Alert severity="warning">
                  This action immediately locks out their current password and forces a single-use credentials reset wizard on their next login session.
                </Alert>
              ) : (
                <Box>
                  <Alert severity="success" sx={{ mb: 2.5 }}>
                    Secure password reset complete! Copy the temporary credential to dispatch.
                  </Alert>
                  <Box sx={{ bgcolor: '#F8FAFC', border: '1px dashed #BDC3C7', p: 2, borderRadius: 1 }}>
                    <Typography variant="caption" color="text.secondary" display="block">TEMPORARY GENERATED PASSWORD</Typography>
                    <Typography variant="body1" fontWeight={800} color="#C0392B" sx={{ fontFamily: 'monospace', bgcolor: '#fff', px: 1, py: 0.25, border: '1px solid #E2E8F0', borderRadius: '3px', display: 'inline-block', fontSize: '1.1rem', mt: 0.5 }}>
                      {resetCredentials.tempPassword}
                    </Typography>
                  </Box>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC', borderTop: '1px solid #E2E8F0' }}>
          <Button variant="outlined" color="primary" onClick={() => setResetModal(false)} size="small">
            Cancel
          </Button>
          {!resetCredentials ? (
            <Button variant="contained" color="secondary" onClick={handleProcessReset} size="small">
              Generate Reset Key
            </Button>
          ) : (
            <Button
              variant="contained"
              color="primary"
              onClick={() => {
                navigator.clipboard.writeText(`RITES Healthcare Temporary Access Reset Credentials:\nEmployee ID: ${selectedUser.username.toUpperCase()}\nTemporary Password: ${resetCredentials.tempPassword}`);
                setToast({ open: true, msg: 'Credentials copied to clipboard!', severity: 'success' });
              }}
              size="small"
            >
              Copy Credentials
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* ── CHANGE ROLE MODAL ── */}
      <Dialog open={roleModal} onClose={() => setRoleModal(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ bgcolor: '#0A3D62', color: '#fff', py: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
          <AdminPanelSettings />
          <Typography variant="h6" sx={{ fontSize: '1.02rem', fontWeight: 700 }}>
            Reassign Portal Access Role
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          {selectedUser && (
            <Box sx={{ pt: 1.5 }}>
              <Typography variant="body2" sx={{ mb: 3 }}>
                Adjust portal permissions and access authorization for employee <strong>{selectedUser.employeeName}</strong>.
              </Typography>

              <FormControl fullWidth size="small">
                <InputLabel>Security Group Role</InputLabel>
                <Select value={newRole} label="Security Group Role" onChange={(e) => setNewRole(e.target.value)}>
                  <MenuItem value="EMPLOYEE">Regular Employee</MenuItem>
                  <MenuItem value="HR">HR Coordinator</MenuItem>
                  <MenuItem value="FINANCE">Finance Auditor</MenuItem>
                  <MenuItem value="HOSPITAL">Approved Hospital Staff</MenuItem>
                  <MenuItem value="ADMIN">System Administrator</MenuItem>
                </Select>
              </FormControl>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC', borderTop: '1px solid #E2E8F0' }}>
          <Button variant="outlined" color="primary" onClick={() => setRoleModal(false)} size="small">
            Cancel
          </Button>
          <Button variant="contained" color="secondary" onClick={handleSaveRole} size="small">
            Reassign Role
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 4. ACCESS CONTROL / ROLE MANAGEMENT PERMISSIONS MATRIX ───────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const AccessControlPage = () => {
  const permissionsMatrix = [
    { module: 'Request Health Checkup Vouchers', employee: true, hr: true, finance: true, hospital: false, admin: true },
    { module: 'Reimbursement Claims File Uploader', employee: true, hr: true, finance: true, hospital: false, admin: true },
    { module: 'Checkup Applications Verification Audit', employee: false, hr: true, finance: false, hospital: false, admin: true },
    { module: 'Auditor Reimbursements Bill Ledger Calculation', employee: false, hr: false, finance: true, hospital: false, admin: true },
    { module: 'Empanelled Hospital Network Directory Master', employee: false, hr: false, finance: false, hospital: false, admin: true },
    { module: 'Patient Admissions Eligibility Checker & Verification', employee: false, hr: false, finance: false, hospital: true, admin: true },
    { module: 'Diagnostics Medical PDF Reports Uploading', employee: false, hr: false, finance: false, hospital: true, admin: true },
    { module: 'Onboard Single / Bulk Employees Accounts Creation', employee: false, hr: false, finance: false, hospital: false, admin: true },
  ];

  return (
    <DashboardLayout title="Access Control & Security Policy Matrix">
      <Card variant="outlined">
        <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3', display: 'flex', alignItems: 'center', gap: 1 }}>
          <Shield sx={{ fontSize: 18 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
            RITES Security Group Permission Access Map
          </Typography>
        </Box>
        <TableContainer component={Paper} elevation={0}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#F4F6F7' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Module Feature</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, py: 1.2 }}>Employee</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, py: 1.2 }}>HR Admin</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, py: 1.2 }}>Finance</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, py: 1.2 }}>Hospital Staff</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, py: 1.2 }}>SysAdmin</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {permissionsMatrix.map((item, idx) => (
                <TableRow key={idx} hover>
                  <TableCell sx={{ fontWeight: 700, py: 1.2 }}>{item.module}</TableCell>
                  <TableCell align="center">
                    <Chip label={item.employee ? 'Allowed' : 'Denied'} size="small" color={item.employee ? 'success' : 'default'} sx={{ fontSize: '0.58rem', height: 16 }} />
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={item.hr ? 'Allowed' : 'Denied'} size="small" color={item.hr ? 'success' : 'default'} sx={{ fontSize: '0.58rem', height: 16 }} />
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={item.finance ? 'Allowed' : 'Denied'} size="small" color={item.finance ? 'success' : 'default'} sx={{ fontSize: '0.58rem', height: 16 }} />
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={item.hospital ? 'Allowed' : 'Denied'} size="small" color={item.hospital ? 'success' : 'default'} sx={{ fontSize: '0.58rem', height: 16 }} />
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={item.admin ? 'Super' : 'Denied'} size="small" color={item.admin ? 'secondary' : 'default'} sx={{ fontSize: '0.58rem', height: 16 }} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 5. FIRST LOGIN FORCED PASSWORD RESET & PROFILE SETUP WIZARD ─────────────
// ─────────────────────────────────────────────────────────────────────────────
export const FirstLoginWizardPage = () => {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);

  // User & Profile States
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [address, setAddress] = useState('');

  // Emergency Contact States
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyRelation, setEmergencyRelation] = useState('Spouse');
  const [emergencyPhone, setEmergencyPhone] = useState('');

  // Dependants States
  const [dependants, setDependants] = useState([]);
  const [depName, setDepName] = useState('');
  const [depRel, setDepRel] = useState('Spouse');
  const [depDob, setDepDob] = useState('');
  const [depGender, setDepGender] = useState('Male');

  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' });
  const [loading, setLoading] = useState(false);

  const steps = [
    'Change Password',
    'Personal Profile',
    'Emergency Contact',
    'Add Dependants'
  ];

  // Load existing details on mount
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await authService.getCurrentUser();
        if (data?.employeeDetails) {
          setEmail(data.employeeDetails.email || '');
          setPhone(data.employeeDetails.phoneNo || '');
          setDob(data.employeeDetails.dob || '');
          setGender(data.employeeDetails.gender || 'Male');
          setBloodGroup(data.employeeDetails.bloodGroup || 'O+');
          setAddress(data.employeeDetails.address || '');
          
          if (data.employeeDetails.emergencyContact && data.employeeDetails.emergencyContact.length > 0) {
            setEmergencyName(data.employeeDetails.emergencyContact[0].name || '');
            setEmergencyRelation(data.employeeDetails.emergencyContact[0].relation || 'Spouse');
            setEmergencyPhone(data.employeeDetails.emergencyContact[0].phoneNo || '');
          }
          
          if (data.employeeDetails.dependantDetails && data.employeeDetails.dependantDetails.length > 0) {
            setDependants(data.employeeDetails.dependantDetails.map(d => ({
              name: d.name,
              relation: d.relation || d.relationship || 'Spouse',
              dob: d.dob || '',
              gender: d.gender || 'Male'
            })));
          }
        }
      } catch (err) {
        console.error('Error fetching current user in wizard:', err);
      }
    };
    fetchUser();
  }, []);

  const handleNext = () => {
    // Step 1: Password Validation
    if (activeStep === 0) {
      if (!newPassword || newPassword.length < 8) {
        setToast({ open: true, msg: 'Password must be at least 8 characters long.', severity: 'error' });
        return;
      }
      if (newPassword !== confirmPassword) {
        setToast({ open: true, msg: 'Passwords do not match. Please verify.', severity: 'error' });
        return;
      }
    }

    // Step 2: Personal Profile Validation
    if (activeStep === 1) {
      if (!phone.trim()) {
        setToast({ open: true, msg: 'Please provide a valid phone number.', severity: 'error' });
        return;
      }
      if (!dob) {
        setToast({ open: true, msg: 'Please select your Date of Birth.', severity: 'error' });
        return;
      }
      if (!gender) {
        setToast({ open: true, msg: 'Please select your gender.', severity: 'error' });
        return;
      }
      if (!bloodGroup) {
        setToast({ open: true, msg: 'Please select your blood group.', severity: 'error' });
        return;
      }
      if (!address.trim()) {
        setToast({ open: true, msg: 'Please provide your home address.', severity: 'error' });
        return;
      }
    }

    // Step 3: Emergency Contact Validation
    if (activeStep === 2) {
      if (!emergencyName.trim()) {
        setToast({ open: true, msg: 'Please enter emergency contact name.', severity: 'error' });
        return;
      }
      if (!emergencyRelation) {
        setToast({ open: true, msg: 'Please select relationship to emergency contact.', severity: 'error' });
        return;
      }
      if (!emergencyPhone.trim()) {
        setToast({ open: true, msg: 'Please enter emergency contact phone number.', severity: 'error' });
        return;
      }
    }

    // Finalize on last step
    if (activeStep === steps.length - 1) {
      handleFinalizeSetup();
      return;
    }

    setActiveStep((prev) => prev + 1);
  };

  const handleAddDependant = () => {
    if (!depName.trim()) {
      setToast({ open: true, msg: 'Please enter family member name.', severity: 'error' });
      return;
    }
    if (!depDob) {
      setToast({ open: true, msg: 'Please enter family member date of birth.', severity: 'error' });
      return;
    }
    setDependants([...dependants, { name: depName, relation: depRel, dob: depDob, gender: depGender }]);
    setDepName('');
    setDepDob('');
    setDepGender('Male');
    setDepRel('Spouse');
  };

  const handleRemoveDependant = (idx) => {
    setDependants(dependants.filter((_, i) => i !== idx));
  };

  const handleFinalizeSetup = async () => {
    setLoading(true);
    try {
      const payload = {
        username: authService.getUsername(),
        newPassword,
        email,
        phone,
        dob,
        gender,
        bloodGroup,
        address,
        emergencyContact: [{ name: emergencyName, relation: emergencyRelation, phoneNo: emergencyPhone }],
        dependants,
        medicalHistory: ['Completed initial enrollment healthcare wizard']
      };

      await authService.completeFirstLogin(payload);
      
      // Update first login state to enable entry
      localStorage.setItem('hc_firstLogin', 'false');
      
      setToast({ open: true, msg: 'Profile finalized successfully! Redirecting...', severity: 'success' });
      
      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1500);

    } catch (err) {
      console.error('Finalize onboarding failed:', err);
      setToast({ 
        open: true, 
        msg: err.response?.data?.message || 'Failed to complete onboarding workflow. Please try again.', 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: '#F8FAFC',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 2, md: 4 },
        fontFamily: '"IBM Plex Sans", sans-serif',
      }}
    >
      <Box sx={{ mb: 4 }}>
        <CompanyLogo size="large" variant="full" />
      </Box>

      <Card variant="outlined" sx={{ width: '100%', maxWidth: '700px', borderRadius: 3, boxShadow: '0 10px 35px rgba(10, 61, 98, 0.06)' }}>
        <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 3, borderBottom: '3px solid #17A589', textAlign: 'center' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '0.6px', textTransform: 'uppercase' }}>
            FIRST-TIME LOGIN SECURITY & ONBOARDING
          </Typography>
          <Typography variant="caption" sx={{ color: '#E2E8F0', display: 'block', mt: 0.75, fontSize: '0.78rem' }}>
            Establish access credentials & set up your corporate healthcare master profile.
          </Typography>
        </Box>

        <Box sx={{ width: '100%', py: 3.5, px: 2, borderBottom: '1px solid #E2E8F0', bgcolor: '#F8FAFC' }}>
          <Stepper activeStep={activeStep} alternativeLabel size="small">
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0A3D62' }}>{label}</span>
                </StepLabel>
              </Step>
            ))}
          </Stepper>
        </Box>

        <CardContent sx={{ p: { xs: 3, sm: 5 } }}>
          {/* STEP 1: PASSWORD RESET */}
          {activeStep === 0 && (
            <Box>
              <Alert severity="warning" sx={{ mb: 4, borderRadius: 2, fontSize: '0.78rem' }}>
                Your employee account is currently secured with a temporary system-generated password. For IT compliance and account protection, you must choose a secure personal password now.
              </Alert>

              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <TextField
                    label="Choose New Password"
                    type="password"
                    fullWidth
                    size="medium"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    helperText="Minimum length: 8 characters"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <VpnKey sx={{ color: '#0A3D62', fontSize: 20 }} />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Confirm New Password"
                    type="password"
                    fullWidth
                    size="medium"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockReset sx={{ color: '#0A3D62', fontSize: 20 }} />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>
              </Grid>
            </Box>
          )}

          {/* STEP 2: PERSONAL PROFILE */}
          {activeStep === 1 && (
            <Box>
              <Typography variant="subtitle2" color="#0A3D62" sx={{ fontWeight: 700, mb: 3, borderBottom: '1px solid #E2E8F0', pb: 1, fontSize: '0.9rem' }}>
                Employee Information details
              </Typography>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Official Email Address"
                    type="email"
                    fullWidth
                    size="small"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    helperText="For official communications"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Mobile Number"
                    fullWidth
                    size="small"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    helperText="For emergency and contact alerts"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Date of Birth"
                    type="date"
                    fullWidth
                    size="small"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    required
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
                <Grid item xs={12} sm={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Gender</InputLabel>
                    <Select value={gender} label="Gender" onChange={(e) => setGender(e.target.value)}>
                      <MenuItem value="Male">Male</MenuItem>
                      <MenuItem value="Female">Female</MenuItem>
                      <MenuItem value="Other">Other</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Blood Group</InputLabel>
                    <Select value={bloodGroup} label="Blood Group" onChange={(e) => setBloodGroup(e.target.value)}>
                      <MenuItem value="A+">A+</MenuItem>
                      <MenuItem value="A-">A-</MenuItem>
                      <MenuItem value="B+">B+</MenuItem>
                      <MenuItem value="B-">B-</MenuItem>
                      <MenuItem value="AB+">AB+</MenuItem>
                      <MenuItem value="AB-">AB-</MenuItem>
                      <MenuItem value="O+">O+</MenuItem>
                      <MenuItem value="O-">O-</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Residential Address"
                    multiline
                    rows={2}
                    fullWidth
                    size="small"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  />
                </Grid>
              </Grid>
            </Box>
          )}

          {/* STEP 3: EMERGENCY CONTACT */}
          {activeStep === 2 && (
            <Box>
              <Typography variant="subtitle2" color="#0A3D62" sx={{ fontWeight: 700, mb: 3, borderBottom: '1px solid #E2E8F0', pb: 1, fontSize: '0.9rem' }}>
                Primary Emergency Contact Profile
              </Typography>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Contact Full Name"
                    fullWidth
                    size="small"
                    value={emergencyName}
                    onChange={(e) => setEmergencyName(e.target.value)}
                    required
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Relationship</InputLabel>
                    <Select value={emergencyRelation} label="Relationship" onChange={(e) => setEmergencyRelation(e.target.value)}>
                      <MenuItem value="Spouse">Spouse</MenuItem>
                      <MenuItem value="Father">Father</MenuItem>
                      <MenuItem value="Mother">Mother</MenuItem>
                      <MenuItem value="Brother">Brother</MenuItem>
                      <MenuItem value="Sister">Sister</MenuItem>
                      <MenuItem value="Daughter">Daughter</MenuItem>
                      <MenuItem value="Son">Son</MenuItem>
                      <MenuItem value="Friend">Friend</MenuItem>
                      <MenuItem value="Other">Other</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Contact Phone Number"
                    fullWidth
                    size="small"
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    required
                  />
                </Grid>
              </Grid>
            </Box>
          )}

          {/* STEP 4: DEPENDANTS LIST */}
          {activeStep === 3 && (
            <Box>
              <Alert severity="info" sx={{ mb: 3.5, borderRadius: 2, fontSize: '0.78rem' }}>
                Add your legal family dependants. Onboarded dependants will instantly qualify for cashless executive medical appointments under RITES healthcare policies.
              </Alert>

              <Typography variant="subtitle2" color="#0A3D62" sx={{ fontWeight: 700, mb: 2, fontSize: '0.9rem' }}>
                Empanell Family Member Details
              </Typography>
              <Grid container spacing={2} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={4}>
                  <TextField label="Full Name" size="small" fullWidth value={depName} onChange={(e) => setDepName(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={2.5}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Relation</InputLabel>
                    <Select value={depRel} label="Relation" onChange={(e) => setDepRel(e.target.value)}>
                      <MenuItem value="Spouse">Spouse</MenuItem>
                      <MenuItem value="Son">Son</MenuItem>
                      <MenuItem value="Daughter">Daughter</MenuItem>
                      <MenuItem value="Father">Father</MenuItem>
                      <MenuItem value="Mother">Mother</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={3.5}>
                  <TextField type="date" label="Date of Birth" size="small" fullWidth value={depDob} onChange={(e) => setDepDob(e.target.value)} InputLabelProps={{ shrink: true }} />
                </Grid>
                <Grid item xs={12} sm={2}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Gender</InputLabel>
                    <Select value={depGender} label="Gender" onChange={(e) => setDepGender(e.target.value)}>
                      <MenuItem value="Male">Male</MenuItem>
                      <MenuItem value="Female">Female</MenuItem>
                      <MenuItem value="Other">Other</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Button variant="contained" color="secondary" size="small" onClick={handleAddDependant} sx={{ py: 0.8, px: 3, fontWeight: 700 }}>
                    + Add Family Member
                  </Button>
                </Grid>
              </Grid>

              {dependants.length > 0 && (
                <TableContainer component={Paper} variant="outlined" sx={{ border: '1px solid #E2E8F0', borderRadius: 2, maxHeight: '220px' }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, py: 1, color: '#0A3D62' }}>Name</TableCell>
                        <TableCell sx={{ fontWeight: 700, py: 1, color: '#0A3D62' }}>Relation</TableCell>
                        <TableCell sx={{ fontWeight: 700, py: 1, color: '#0A3D62' }}>Date of Birth</TableCell>
                        <TableCell sx={{ fontWeight: 700, py: 1, color: '#0A3D62' }}>Gender</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, py: 1, color: '#0A3D62' }}>Action</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {dependants.map((dep, idx) => (
                        <TableRow key={idx} hover>
                          <TableCell sx={{ py: 1, fontWeight: 600 }}>{dep.name}</TableCell>
                          <TableCell sx={{ py: 1 }}>{dep.relation}</TableCell>
                          <TableCell sx={{ py: 1 }}>{dep.dob}</TableCell>
                          <TableCell sx={{ py: 1 }}>{dep.gender}</TableCell>
                          <TableCell align="center" sx={{ py: 1 }}>
                            <Button 
                              variant="outlined" 
                              color="error" 
                              size="small" 
                              onClick={() => handleRemoveDependant(idx)}
                              sx={{ 
                                textTransform: 'capitalize', 
                                py: 0.25, 
                                px: 1, 
                                minWidth: 0, 
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                borderRadius: 1
                              }}
                            >
                              Remove
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          )}

          <Divider sx={{ my: 4.5 }} />

          {/* Action Navigation Buttons */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Button
              variant="outlined"
              color="primary"
              onClick={() => setActiveStep((prev) => Math.max(0, prev - 1))}
              disabled={activeStep === 0 || loading}
              size="medium"
              sx={{ px: 3, borderRadius: 1.5, fontWeight: 700 }}
            >
              Previous Step
            </Button>
            <Button
              variant="contained"
              color="secondary"
              onClick={handleNext}
              disabled={loading}
              startIcon={loading && <CircularProgress size={16} color="inherit" />}
              size="medium"
              sx={{ 
                px: 4, 
                borderRadius: 1.5, 
                fontWeight: 700,
                background: 'linear-gradient(135deg, #0A3D62 0%, #17A589 100%)',
                boxShadow: '0 4px 12px rgba(10,61,98,0.15)',
                transition: 'all 0.25s ease',
                '&:hover': {
                  background: 'linear-gradient(135deg, #061E30 0%, #0E6655 100%)',
                }
              }}
            >
              {activeStep === steps.length - 1 ? (loading ? 'Saving Setup...' : 'Finalize Profile') : 'Next Step'}
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Snackbar open={toast.open} autoHideDuration={5000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })} sx={{ borderRadius: 2, boxShadow: '0 4px 15px rgba(0,0,0,0.15)' }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
};
