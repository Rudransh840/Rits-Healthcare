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
  Avatar,
  Divider,
  Alert,
  Snackbar,
  LinearProgress,
  CircularProgress,
} from '@mui/material';
import {
  AssignmentTurnedIn,
  Search,
  CloudUpload,
  Receipt,
  FilePresent,
  CalendarMonth,
  LocalHospital,
  Warning,
  People,
  TrendingUp,
  AccountBalanceWallet,
  Settings,
  Folder,
  VerifiedUser,
  Schedule,
  CheckCircle,
  Cancel,
} from '@mui/icons-material';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiClient } from '../services/authService';

const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

// ─────────────────────────────────────────────────────────────────────────────
// ── 1. HOSPITAL DASHBOARD ────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HospitalDashboard = () => {
  const [toastOpen, setToastOpen] = useState(false);

  const stats = [
    { label: "Today's Checkups", count: 8, icon: <CalendarMonth />, color: "#0A3D62", bg: "#EAF2F8" },
    { label: "Pending Requests", count: 12, icon: <People />, color: "#B7770D", bg: "#FEF9E7" },
    { label: "Pending Bills", count: 15, icon: <Receipt />, color: "#2874A6", bg: "#EBF5FB" },
    { label: "Completed Reports", count: 48, icon: <Folder />, color: "#1E8449", bg: "#E8F8F5" },
    { label: "Approved Claims", count: 32, icon: <VerifiedUser />, color: "#1E8449", bg: "#E8F8F5" },
    { label: "Rejected Claims", count: 2, icon: <Warning />, color: "#C0392B", bg: "#FDEDEC" }
  ];

  return (
    <DashboardLayout title="Hospital Integration Dashboard">
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        {stats.map((stat, idx) => (
          <Grid item xs={12} sm={4} md={2} key={idx}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                <Avatar sx={{ bgcolor: stat.bg, color: stat.color, width: 44, height: 44, mb: 1 }}>
                  {stat.icon}
                </Avatar>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', height: 32, overflow: 'hidden', lineHeight: 1.2 }}>
                  {stat.label}
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: stat.color, mt: 0.5 }}>
                  {stat.count}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Card variant="outlined">
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Recent Patient Admissions (RITES Staff)</Typography>
            </Box>
            <TableContainer component={Paper} elevation={0}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F4F6F7' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Emp ID</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Employee Name</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Category</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Time Slot</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Assigned Doctor</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow hover>
                    <TableCell sx={{ fontWeight: 700 }}>100234</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Rahul Verma</TableCell>
                    <TableCell>Executive Health</TableCell>
                    <TableCell>10:00 AM</TableCell>
                    <TableCell>Dr. Anita Rao</TableCell>
                  </TableRow>
                  <TableRow hover>
                    <TableCell sx={{ fontWeight: 700 }}>100789</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Neha Gupta</TableCell>
                    <TableCell>Cardiac Review</TableCell>
                    <TableCell>11:30 AM</TableCell>
                    <TableCell>Dr. Rajesh Sharma</TableCell>
                  </TableRow>
                  <TableRow hover>
                    <TableCell sx={{ fontWeight: 700 }}>100112</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Vikram Singh</TableCell>
                    <TableCell>Diagnostics</TableCell>
                    <TableCell>02:00 PM</TableCell>
                    <TableCell>Dr. Anita Rao</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Hospital Empanelment Profile</Typography>
            </Box>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" gutterBottom>
                Fortis Hospital, Sector 44
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                Empanelled Network ID: **HOSP-FORTIS-09**
              </Typography>
              <Divider sx={{ my: 1.5 }} />
              <Typography variant="caption" color="text.secondary" display="block">Approved Rates Schedule</Typography>
              <Typography variant="body2" fontWeight={600} gutterBottom>CGHS Delhi Rates (NABH Accredited)</Typography>
              
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1.5 }}>Active Agreement Upto</Typography>
              <Typography variant="body2" fontWeight={600} color="#1E8449">31st December 2028</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 2. EMPLOYEE VERIFICATION PAGE ────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HospitalVerifyPage = () => {
  const [empId, setEmpId] = useState('');
  const [employee, setEmployee] = useState(null);
  const [searched, setSearched] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearched(true);
    if (empId === 'employee' || empId === '100234') {
      setEmployee({
        empNo: '100234',
        name: 'Rahul Verma',
        sbu: 'OPS',
        designation: 'Senior Systems Engineer',
        dependantsAllowed: 'Yes (3 Dependants Empanelled)',
        eligibilityStatus: 'ELIGIBLE',
        bloodGroup: 'O+',
        previousCheckups: 'Annual Checkup on 14-May-2025'
      });
    } else {
      setEmployee(null);
    }
  };

  return (
    <DashboardLayout title="RITES Employee Policy Verification">
      <Card variant="outlined" sx={{ mb: 3 }}>
        <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Search Employee Healthcare Record</Typography>
        </Box>
        <CardContent sx={{ p: 3 }}>
          <form onSubmit={handleSearch}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                fullWidth
                label="Enter RITES Employee Code / Email"
                placeholder="e.g. 100234 or employee"
                value={empId}
                onChange={(e) => setEmpId(e.target.value)}
                size="small"
                required
              />
              <Button type="submit" variant="contained" color="secondary" startIcon={<Search />} size="small" sx={{ px: 4 }}>
                Verify
              </Button>
            </Box>
          </form>
        </CardContent>
      </Card>

      {searched && (
        employee ? (
          <Card variant="outlined">
            <Box sx={{ bgcolor: '#1E8449', color: '#fff', p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Employee Eligibility Verified</Typography>
              <Chip label="ACTIVE POLICY" size="small" color="success" sx={{ fontWeight: 700, borderRadius: 1 }} />
            </Box>
            <CardContent sx={{ p: 3 }}>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">Employee Code</Typography>
                  <Typography variant="body2" fontWeight={700}>{employee.empNo}</Typography>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">Full Name</Typography>
                  <Typography variant="body2" fontWeight={700}>{employee.name}</Typography>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">Corporate SBU Unit</Typography>
                  <Typography variant="body2" fontWeight={700}>{employee.sbu}</Typography>
                </Grid>

                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">Designation</Typography>
                  <Typography variant="body2" fontWeight={600}>{employee.designation}</Typography>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">Blood Group</Typography>
                  <Typography variant="body2" fontWeight={700} color="#C0392B">{employee.bloodGroup}</Typography>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">Family dependants Empanelled</Typography>
                  <Typography variant="body2" fontWeight={600} color="#1E8449">{employee.dependantsAllowed}</Typography>
                </Grid>

                <Grid item xs={12} sm={8}>
                  <Typography variant="caption" color="text.secondary">Previous Policy History</Typography>
                  <Typography variant="body2" fontWeight={600}>{employee.previousCheckups}</Typography>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">Checkup Eligibility Status</Typography>
                  <Typography variant="body2" fontWeight={700} color="#1E8449">ELIGIBLE FOR DUAL EXECUTIVE HEALTH ASSESSMENT</Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        ) : (
          <Alert severity="error" variant="outlined" sx={{ borderRadius: 1 }}>
            Employee record not found or inactive. Please verify Code or contact RITES corporate Helpdesk.
          </Alert>
        )
      )}
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 3. HEALTH CHECKUP REQUESTS PAGE ──────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HospitalRequestsPage = () => {
  const [requests, setRequests] = useState([
    { id: '1', name: 'Rahul Verma', empId: '100234', dept: 'IT Systems', date: '2026-06-12', status: 'PENDING', doctor: 'Awaiting Doctor' },
    { id: '2', name: 'Neha Gupta', empId: '100789', dept: 'Finance', date: '2026-06-15', status: 'APPROVED', doctor: 'Dr. Anita Rao' },
    { id: '3', name: 'Vikram Singh', empId: '100112', dept: 'Mfg Ops', date: '2026-06-10', status: 'SCHEDULED', doctor: 'Dr. Rajesh Sharma' },
  ]);

  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const handleAction = (id, action) => {
    let nextStatus = '';
    if (action === 'APPROVE') nextStatus = 'APPROVED';
    if (action === 'REJECT') nextStatus = 'REJECTED';
    if (action === 'COMPLETE') nextStatus = 'COMPLETED';

    setRequests(requests.map(r => r.id === id ? { ...r, status: nextStatus } : r));
    setToastMsg(`Application successfully marked as ${nextStatus.toLowerCase()}.`);
    setToastOpen(true);
  };

  return (
    <DashboardLayout title="Health Checkup Application Tracker">
      <Card variant="outlined">
        <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>RITES Employee Health Checkup Requests Ledger</Typography>
        </Box>
        <TableContainer component={Paper} elevation={0}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#F4F6F7' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Employee Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Employee ID</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Department</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Proposed Date</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Assigned Doctor</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {requests.map((req) => (
                <TableRow key={req.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{req.name}</TableCell>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>{req.empId}</TableCell>
                  <TableCell>{req.dept}</TableCell>
                  <TableCell sx={{ fontSize: '0.78rem' }}>{req.date}</TableCell>
                  <TableCell>
                    <Chip
                      label={req.status}
                      size="small"
                      sx={{
                        height: 18,
                        fontSize: '0.62rem',
                        fontWeight: 700,
                        bgcolor: req.status === 'APPROVED' || req.status === 'COMPLETED' ? '#E8F8F5' : req.status === 'PENDING' ? '#FEF9E7' : '#FADBD8',
                        color: req.status === 'APPROVED' || req.status === 'COMPLETED' ? '#1E8449' : req.status === 'PENDING' ? '#B7770D' : '#C0392B',
                        borderRadius: 1,
                      }}
                    />
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.78rem', fontWeight: 600 }}>{req.doctor}</TableCell>
                  <TableCell align="center">
                    {req.status === 'PENDING' && (
                      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                        <Button variant="contained" size="small" color="success" onClick={() => handleAction(req.id, 'APPROVE')} sx={{ fontSize: '0.68rem', py: 0.25 }}>Approve</Button>
                        <Button variant="contained" size="small" color="error" onClick={() => handleAction(req.id, 'REJECT')} sx={{ fontSize: '0.68rem', py: 0.25 }}>Reject</Button>
                      </Box>
                    )}
                    {req.status === 'SCHEDULED' && (
                      <Button variant="contained" size="small" color="primary" onClick={() => handleAction(req.id, 'COMPLETE')} sx={{ fontSize: '0.68rem', py: 0.25 }}>Mark Completed</Button>
                    )}
                    {req.status !== 'PENDING' && req.status !== 'SCHEDULED' && (
                      <Typography variant="caption" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>Processed</Typography>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)}>{toastMsg}</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 4. APPOINTMENT MANAGEMENT PAGE ───────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HospitalAppointmentsPage = () => {
  const [doctor, setDoctor] = useState('Dr. Anita Rao');
  const [date, setDate] = useState('2026-06-12');
  const [time, setTime] = useState('10:00');
  
  const [appointments, setAppointments] = useState([
    { id: 1, name: 'Rahul Verma', empId: '100234', doctor: 'Dr. Anita Rao', dateTime: '2026-06-12 at 10:00 AM', status: 'ACTIVE' }
  ]);

  const [toastOpen, setToastOpen] = useState(false);

  const handleSchedule = (e) => {
    e.preventDefault();
    setAppointments([
      ...appointments,
      {
        id: Date.now(),
        name: 'Neha Gupta',
        empId: '100789',
        doctor,
        dateTime: `${date} at ${time}`,
        status: 'ACTIVE'
      }
    ]);
    setToastOpen(true);
  };

  return (
    <DashboardLayout title="Hospital Appointment Scheduler">
      <Grid container spacing={3}>
        {/* Scheduler Form */}
        <Grid item xs={12} md={5}>
          <Card variant="outlined">
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Schedule Appointment Slot</Typography>
            </Box>
            <CardContent sx={{ p: 3 }}>
              <form onSubmit={handleSchedule}>
                <Grid container spacing={2.5}>
                  <Grid item xs={12}>
                    <FormControl fullWidth size="small" required>
                      <InputLabel>Assign Medical Doctor</InputLabel>
                      <Select value={doctor} label="Assign Medical Doctor" onChange={(e) => setDoctor(e.target.value)}>
                        <MenuItem value="Dr. Anita Rao">Dr. Anita Rao (Consulting Physician)</MenuItem>
                        <MenuItem value="Dr. Rajesh Sharma">Dr. Rajesh Sharma (Cardiologist)</MenuItem>
                        <MenuItem value="Dr. M.K. Sen">Dr. M.K. Sen (Radiologist)</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}>
                    <TextField 
                      label="Proposed Checkup Date" 
                      type="date" 
                      value={date} 
                      onChange={(e) => setDate(e.target.value)} 
                      fullWidth 
                      size="small" 
                      required 
                      slotProps={{
                        inputLabel: {
                          shrink: true,
                        },
                      }}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField 
                      label="Timeslot Slot" 
                      type="time" 
                      value={time} 
                      onChange={(e) => setTime(e.target.value)} 
                      fullWidth 
                      size="small" 
                      required 
                      slotProps={{
                        inputLabel: {
                          shrink: true,
                        },
                      }}
                    />
                  </Grid>
                </Grid>
                <Button type="submit" fullWidth variant="contained" color="secondary" startIcon={<Schedule />} sx={{ mt: 3, py: 1, borderRadius: 1 }}>
                  Schedule Appointment
                </Button>
              </form>
            </CardContent>
          </Card>
        </Grid>

        {/* Scheduled Appointments Table */}
        <Grid item xs={12} md={7}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Scheduled Diagnostic Sessions List</Typography>
            </Box>
            <TableContainer component={Paper} elevation={0}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F4F6F7' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Employee Name</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Doctor Assigned</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Schedule Details</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {appointments.map((app) => (
                    <TableRow key={app.id} hover>
                      <TableCell sx={{ fontWeight: 600 }}>{app.name} (#{app.empId})</TableCell>
                      <TableCell sx={{ fontSize: '0.78rem', fontWeight: 600 }}>{app.doctor}</TableCell>
                      <TableCell sx={{ fontSize: '0.78rem' }}>{app.dateTime}</TableCell>
                      <TableCell><Chip label={app.status} size="small" color="success" sx={{ fontSize: '0.62rem', height: 18, borderRadius: 1 }} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>
      </Grid>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)}>Session appointment slot registered successfully!</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 5. MEDICAL REPORTS MODULE ────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HospitalReportsPage = () => {
  const [file, setFile] = useState(null);
  const [empId, setEmpId] = useState('100234');
  const [reportType, setReportType] = useState('HEALTHCARE_REPORT');
  const [uploading, setUploading] = useState(false);

  const [reports, setReports] = useState([
    { id: 1, empId: '100234', name: 'Rahul Verma', type: 'Annual Health Assessment PDF', filename: 'report-rahul-2025.pdf', uploadDate: '15-May-2025' }
  ]);

  const [toastOpen, setToastOpen] = useState(false);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUploadReport = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    await new Promise(r => setTimeout(r, 1200)); // simulate delay
    
    setReports([
      {
        id: Date.now(),
        empId,
        name: empId === '100234' ? 'Rahul Verma' : 'Employee',
        type: reportType === 'HEALTHCARE_REPORT' ? 'Annual Health Checkup PDF' : 'Lab Diagnostic Report PDF',
        filename: file.name,
        uploadDate: new Date().toLocaleDateString()
      },
      ...reports
    ]);

    setUploading(false);
    setFile(null);
    setToastOpen(true);
  };

  return (
    <DashboardLayout title="RITES Employee Medical Diagnostics Reports Upload Center">
      <Grid container spacing={3}>
        {/* Report Uploader container */}
        <Grid item xs={12} md={5}>
          <Card variant="outlined">
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Upload Patient Diagnostic Report</Typography>
            </Box>
            <CardContent sx={{ p: 3 }}>
              <form onSubmit={handleUploadReport}>
                <Box sx={{ p: 3, border: '2px dashed #BDC3C7', borderRadius: 1, textAlign: 'center', bgcolor: '#F9FAFB', mb: 2.5 }}>
                  <input type="file" id="report-picker-input" style={{ display: 'none' }} onChange={handleFileChange} accept=".pdf,.png,.jpg" />
                  <label htmlFor="report-picker-input" style={{ cursor: 'pointer', display: 'block' }}>
                    <CloudUpload sx={{ fontSize: 36, color: '#7F8C8D', mb: 1 }} />
                    {file ? (
                      <Typography variant="body2" fontWeight={600} color="#0A3D62">
                        {file.name} ({Math.round(file.size / 1024)} KB)
                      </Typography>
                    ) : (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Select medical file / diagnostic report (PDF/JPEG up to 5MB)
                      </Typography>
                    )}
                  </label>
                </Box>

                <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
                  <Grid item xs={12}>
                    <TextField label="Employee Code / ID" value={empId} onChange={(e) => setEmpId(e.target.value)} fullWidth size="small" required />
                  </Grid>
                  <Grid item xs={12}>
                    <FormControl fullWidth size="small" required>
                      <InputLabel>Diagnostic Type</InputLabel>
                      <Select value={reportType} label="Diagnostic Type" onChange={(e) => setReportType(e.target.value)}>
                        <MenuItem value="HEALTHCARE_REPORT">Annual Comprehensive Health Checkup PDF</MenuItem>
                        <MenuItem value="LAB_DIAGNOSTIC">Specialized Lab Diagnostic / Scan Report</MenuItem>
                        <MenuItem value="PRESCRIPTION">Hospital Doctor Prescription Sheet</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>

                <Button type="submit" fullWidth variant="contained" disabled={uploading || !file} sx={{ bgcolor: '#0A3D62', borderRadius: 1, py: 1, fontWeight: 700 }}>
                  {uploading ? 'Uploading Reports...' : 'Upload Medical Report'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </Grid>

        {/* Reports Archive Directory list */}
        <Grid item xs={12} md={7}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>RITES Patient Diagnostic History Dossier</Typography>
            </Box>
            <TableContainer component={Paper} elevation={0}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F4F6F7' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Patient Name</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Report Type</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Filename</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {reports.map((rep) => (
                    <TableRow key={rep.id} hover>
                      <TableCell sx={{ fontSize: '0.78rem' }}>{rep.uploadDate}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{rep.name} (#{rep.empId})</TableCell>
                      <TableCell sx={{ fontSize: '0.78rem' }}>{rep.type}</TableCell>
                      <TableCell sx={{ fontSize: '0.78rem', fontWeight: 600, color: '#0056B3' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <FilePresent sx={{ fontSize: 14 }} />
                          <a href="#" style={{ textDecoration: 'none', color: '#0056B3' }}>{rep.filename}</a>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>
      </Grid>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)}>Medical diagnostic reports uploaded and attached to employee portal dossier successfully!</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 6. BILLING WORKFLOW PAGE (UPLOAD BILLS & STATUS) ─────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HospitalUploadBillsPage = () => {
  const [file, setFile] = useState(null);
  const [empId, setEmpId] = useState('100234');
  const [amount, setAmount] = useState('');
  const [treatment, setTreatment] = useState('Comprehensive Annual Health Screening Package');
  const [uploading, setUploading] = useState(false);

  const [bills, setBills] = useState([
    { id: 'BILL-1002', empId: '100234', treatment: 'Annual Medical Screening', amount: 4500, date: '2026-05-25', status: 'PENDING', remarks: 'Awaiting HR validation' },
    { id: 'BILL-0995', empId: '100789', name: 'Neha Gupta', treatment: 'Executive Diagnostics package', amount: 8500, date: '2026-05-24', status: 'HR_VERIFIED', remarks: 'Sent to Finance division for payment' }
  ]);

  const [toastOpen, setToastOpen] = useState(false);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleBillSubmit = async (e) => {
    e.preventDefault();
    if (!file || !amount) return;

    setUploading(true);
    await new Promise(r => setTimeout(r, 1200)); // simulate delay

    setBills([
      {
        id: 'BILL-' + Math.floor(1000 + Math.random() * 9000),
        empId,
        treatment,
        amount: parseFloat(amount),
        date: new Date().toLocaleDateString(),
        status: 'PENDING',
        remarks: 'Awaiting HR policy verification'
      },
      ...bills
    ]);

    setUploading(false);
    setFile(null);
    setAmount('');
    setToastOpen(true);
  };

  return (
    <DashboardLayout title="Hospital Corporate Invoicing & Billing Module">
      <Grid container spacing={3}>
        {/* Bill submission Form */}
        <Grid item xs={12} md={5}>
          <Card variant="outlined">
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Direct Corporate Invoicing Form</Typography>
            </Box>
            <CardContent sx={{ p: 3 }}>
              <form onSubmit={handleBillSubmit}>
                <Box sx={{ p: 3, border: '2px dashed #BDC3C7', borderRadius: 1, textAlign: 'center', bgcolor: '#F9FAFB', mb: 2.5 }}>
                  <input type="file" id="bill-file-picker" style={{ display: 'none' }} onChange={handleFileChange} accept=".pdf,.png,.jpg" />
                  <label htmlFor="bill-file-picker" style={{ cursor: 'pointer', display: 'block' }}>
                    <CloudUpload sx={{ fontSize: 36, color: '#7F8C8D', mb: 1 }} />
                    {file ? (
                      <Typography variant="body2" fontWeight={600} color="#0A3D62">
                        {file.name} ({Math.round(file.size / 1024)} KB)
                      </Typography>
                    ) : (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Upload invoice document (PDF up to 5MB)
                      </Typography>
                    )}
                  </label>
                </Box>

                <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
                  <Grid item xs={12}>
                    <TextField label="Employee ID Code" value={empId} onChange={(e) => setEmpId(e.target.value)} fullWidth size="small" required />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField label="Treatment / Diagnostics description" value={treatment} onChange={(e) => setTreatment(e.target.value)} fullWidth size="small" multiline rows={2} required />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField label="Invoice Amount (INR)" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} fullWidth size="small" required />
                  </Grid>
                </Grid>

                <Button type="submit" fullWidth variant="contained" disabled={uploading || !file} sx={{ bgcolor: '#0A3D62', borderRadius: 1, py: 1, fontWeight: 700 }}>
                  {uploading ? 'Submitting Invoice...' : 'Submit Direct Corporate Invoice'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </Grid>

        {/* Invoice tracking Ledger */}
        <Grid item xs={12} md={7}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Direct Billing Claim Tracker Ledger</Typography>
            </Box>
            <TableContainer component={Paper} elevation={0}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F4F6F7' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Bill ID</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Emp ID</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Treatment Description</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Bill Amount</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Workflow Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {bills.map((b) => (
                    <TableRow key={b.id} hover>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>{b.id}</TableCell>
                      <TableCell sx={{ fontSize: '0.78rem' }}>{b.empId}</TableCell>
                      <TableCell sx={{ fontSize: '0.8rem' }}>{b.treatment}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{formatCurrency(b.amount)}</TableCell>
                      <TableCell>
                        <Chip
                          label={b.status}
                          size="small"
                          sx={{
                            height: 18,
                            fontSize: '0.62rem',
                            fontWeight: 700,
                            bgcolor: b.status === 'HR_VERIFIED' ? '#EBF5FB' : b.status === 'PENDING' ? '#FEF9E7' : '#FADBD8',
                            color: b.status === 'HR_VERIFIED' ? '#2874A6' : b.status === 'PENDING' ? '#B7770D' : '#C0392B',
                            borderRadius: 1,
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>
      </Grid>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)}>Direct corporate invoice successfully logged inside billing database workflow!</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 7. APPROVED HOSPITALS LISTING ────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HospitalEmpanelledPage = () => {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchHospitals = async () => {
      try {
        setLoading(true);
        const res = await apiClient.get('/api/hospitals');
        const mapped = (res.data || []).map(h => ({
          name: h.hospital_name,
          city: h.cityName || 'N/A',
          contact: h.contact_person || 'N/A',
          rates: 'CGHS Delhi Rates',
          validTill: h.valid_till || 'N/A',
          status: 'ACTIVE'
        }));
        setHospitals(mapped);
      } catch (err) {
        console.error('Error fetching hospitals directory:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHospitals();
  }, []);

  return (
    <DashboardLayout title="Empanelled Approved Hospital Network Directory">
      <Card variant="outlined">
        <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Approved Empanelled Corporate Network</Typography>
        </Box>
        <TableContainer component={Paper} elevation={0}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#F4F6F7' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Hospital Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>City</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Contact Administrator</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Approved Corporate Rates Scale</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Empanelment Valid Till</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={32} />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                      Loading hospitals directory from database...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : hospitals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <Typography color="text.secondary">No empanelled hospitals found in database.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                hospitals.map((h, idx) => (
                  <TableRow key={idx} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{h.name}</TableCell>
                    <TableCell>{h.city}</TableCell>
                    <TableCell>{h.contact}</TableCell>
                    <TableCell><Chip label={h.rates} size="small" sx={{ fontSize: '0.65rem' }} /></TableCell>
                    <TableCell sx={{ fontSize: '0.78rem' }}>{h.validTill}</TableCell>
                    <TableCell><Chip label={h.status} size="small" color="success" sx={{ fontSize: '0.62rem', height: 18, borderRadius: 1 }} /></TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 8. ANALYTICS PAGE ────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HospitalAnalyticsPage = () => {
  return (
    <DashboardLayout title="Hospital Diagnostics Statistics & Trends">
      <Grid container spacing={3}>
        {/* Simple custom styled chart blocks for monthly metrics */}
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Monthly Health Checkups Volume (2026)</Typography>
            </Box>
            <CardContent sx={{ p: 3 }}>
              {/* Graphical vertical indicators bar representation */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', height: 180, pt: 2 }}>
                {[
                  { month: 'Jan', val: 45 },
                  { month: 'Feb', val: 65 },
                  { month: 'Mar', val: 80 },
                  { month: 'Apr', val: 50 },
                  { month: 'May', val: 95 }
                ].map((item, idx) => (
                  <Box key={idx} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                    <Box sx={{ height: `${item.val}%`, width: 24, bgcolor: '#0056B3', borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
                    <Typography variant="caption" sx={{ mt: 1, fontWeight: 600 }}>{item.month}</Typography>
                    <Typography variant="caption" color="text.secondary">{item.val}</Typography>
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Corporate Billing Approval Ratio (Direct Claims)</Typography>
            </Box>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, py: 1.5 }}>
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="caption" fontWeight={600}>Approved Claims Rate (Finance final release)</Typography>
                    <Typography variant="caption" fontWeight={700} color="#1E8449">92.5%</Typography>
                  </Box>
                  <LinearProgress variant="determinate" value={92.5} sx={{ height: 10, borderRadius: 5, bgcolor: '#EAEDED', '& .MuiLinearProgress-bar': { bgcolor: '#1E8449' } }} />
                </Box>
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="caption" fontWeight={600}>Pending HR Eligibility Audits</Typography>
                    <Typography variant="caption" fontWeight={700} color="#B7770D">6.8%</Typography>
                  </Box>
                  <LinearProgress variant="determinate" value={6.8} sx={{ height: 10, borderRadius: 5, bgcolor: '#EAEDED', '& .MuiLinearProgress-bar': { bgcolor: '#B7770D' } }} />
                </Box>
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="caption" fontWeight={600}>Rejections / Policy mismatches</Typography>
                    <Typography variant="caption" fontWeight={700} color="#C0392B">0.7%</Typography>
                  </Box>
                  <LinearProgress variant="determinate" value={0.7} sx={{ height: 10, borderRadius: 5, bgcolor: '#EAEDED', '& .MuiLinearProgress-bar': { bgcolor: '#C0392B' } }} />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 9. MOCK SETTINGS / PROFILE PAGE ──────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HospitalSettingsPage = () => {
  const [toastOpen, setToastOpen] = useState(false);

  return (
    <DashboardLayout title="Hospital portal Settings & System integration parameters">
      <Card variant="outlined">
        <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Hospital Administrator Settings</Typography>
        </Box>
        <CardContent sx={{ p: 3 }}>
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6}>
              <TextField label="Hospital Empanelled Title" value="Fortis Hospital Gurugram" fullWidth size="small" disabled />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Empanelled Code ID" value="HOSP-FORTIS-09" fullWidth size="small" disabled />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Assigned System Administrator Username" value="hospital" fullWidth size="small" disabled />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Empanelment Agreement Level" value="NABH Accredited Multi-Specialty" fullWidth size="small" disabled />
            </Grid>
          </Grid>
          <Button variant="contained" color="secondary" onClick={() => setToastOpen(true)} size="small" sx={{ borderRadius: 1 }}>
            Save Integration Parameters
          </Button>
        </CardContent>
      </Card>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)}>Integration configurations saved successfully.</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};
