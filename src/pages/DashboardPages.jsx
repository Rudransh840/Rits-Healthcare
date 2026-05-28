import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  LinearProgress,
  Button,
  Avatar,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  Alert,
  Snackbar,
  CircularProgress,
  Divider,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  IconButton,
  Tooltip,
  Stack,
} from '@mui/material';
import {
  Search,
  CheckCircle,
  Cancel,
  Receipt,
  FilePresent,
  CalendarMonth,
  LocalHospital,
  Warning,
  People,
  TrendingUp,
  AccountBalanceWallet,
  Edit,
  Visibility,
  Analytics,
  Close,
  History,
  FactCheck,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiClient } from '../services/authService';
import authService from '../services/authService';

// Helper for currency formatting
const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

// ─────────────────────────────────────────────────────────────────────────────
// ── 1. EMPLOYEE DASHBOARD ────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const empNo = authService.getEmpNo() || 'employee';
        
        // Try calling real API
        let empRes, claimRes;
        try {
          empRes = await apiClient.get(`/api/employees/profile/${empNo}`);
          claimRes = await apiClient.get('/api/files/my-claims');
          setProfile(empRes.data);
          setClaims(claimRes.data);
        } catch (apiErr) {
          console.warn('API connection offline, using mock data.');
          // Mock data fallback
          const mockEmps = JSON.parse(localStorage.getItem('hc_mock_employees')) || [];
          const foundEmp = mockEmps.find(e => e.empNo.toLowerCase() === empNo.toLowerCase());
          if (foundEmp) {
            setProfile(foundEmp);
          } else {
            setProfile({
              empNo: 'employee',
              name: authService.getName() || 'Rahul Verma',
              designation: 'Senior Systems Engineer',
              sbu: authService.getSbu() || 'OPS',
              dob: '1980-05-15', // Make over 40 for testing age warning
              profileCompleted: 85,
              bloodGroup: 'O+',
              medicalHistory: ['Hypertension (Mild) - Diagnosed 2024', 'Dust Allergy'],
            });
          }
          setClaims([
            { _id: '1', filename: 'prescription-sample.pdf', filetype: 'application/pdf', claimAmount: 4500, claimType: 'PRESCRIPTION', status: 'PENDING', uploadDate: new Date() },
            { _id: '2', filename: 'dental-bill-2026.png', filetype: 'image/png', claimAmount: 8500, claimType: 'MEDICAL_BILL', status: 'APPROVED', remarks: 'Approved after verification.', uploadDate: new Date() },
          ]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Employee Portal">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress color="primary" /></Box>
      </DashboardLayout>
    );
  }

  const approvedSum = claims.filter(c => c.status === 'APPROVED').reduce((sum, c) => sum + c.claimAmount, 0);
  const pendingSum = claims.filter(c => c.status === 'PENDING').reduce((sum, c) => sum + c.claimAmount, 0);

  const calculateAge = (dobString) => {
    if (!dobString) return 0;
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return 0;
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  };

  const age = profile?.dob ? calculateAge(profile.dob) : 0;

  return (
    <DashboardLayout title="Employee Portal">
      <Grid container spacing={3}>
        {age >= 40 && (
          <Grid item xs={12}>
            <Alert
              severity="warning"
              variant="filled"
              icon={<Warning sx={{ fontSize: 22 }} />}
              sx={{
                borderRadius: '8px',
                fontWeight: 600,
                background: 'linear-gradient(135deg, #DD6B20 0%, #C05621 100%)',
                boxShadow: '0 4px 12px rgba(221, 107, 32, 0.2)',
                py: 1.5,
              }}
            >
              Mandatory Annual Medical Examination Notice: As per RITES Enterprise Medical Policy, all employees aged 40 and above are required to undergo a comprehensive health assessment. Please schedule your checkup or submit your latest report.
            </Alert>
          </Grid>
        )}
        {/* Profile and Completeness Panel */}
        <Grid item xs={12} md={5}>
          <Card sx={{ background: 'linear-gradient(135deg, #0A3D62 0%, #1A5276 100%)', color: '#fff', height: '100%' }}>
            <CardContent sx={{ p: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, mb: 3.5 }}>
                <Avatar sx={{ bgcolor: '#17A589', width: 68, height: 68, fontSize: '1.8rem', border: '3px solid rgba(255,255,255,0.2)' }}>
                  {profile?.name?.charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant="h5" sx={{ fontFamily: '"IBM Plex Serif", Georgia, serif', fontWeight: 700 }}>
                    {profile?.name}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mt: 0.5 }}>
                    {profile?.designation} ({profile?.sbu})
                  </Typography>
                </Box>
              </Box>

              <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)', mb: 3 }} />

              <Box sx={{ mb: 4 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>
                    Medical Profile Completeness
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: '#17A589' }}>
                    {profile?.profileCompleted || 45}%
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={profile?.profileCompleted || 45}
                  sx={{
                    height: 10,
                    borderRadius: 5,
                    bgcolor: 'rgba(255,255,255,0.1)',
                    '& .MuiLinearProgress-bar': { bgcolor: '#17A589' }
                  }}
                />
              </Box>

              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button variant="contained" onClick={() => navigate('/employee/profile')} sx={{ bgcolor: '#17A589', '&:hover': { bgcolor: '#148F77' }, flex: 1 }}>
                  Update Profile
                </Button>
                <Button variant="outlined" onClick={() => navigate('/employee/upload-bills')} sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)', '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.05)' }, flex: 1 }}>
                  Submit Claim
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Claim Statistics Grid */}
        <Grid item xs={12} md={7}>
          <Grid container spacing={3}>
            {/* Approved Claims */}
            <Grid item xs={12} sm={6}>
              <Card sx={{ background: '#fff', borderLeft: '5px solid #1E8449' }}>
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Reimbursement Paid
                      </Typography>
                      <Typography variant="h4" sx={{ fontWeight: 800, color: '#1E8449', mt: 1 }}>
                        {formatCurrency(approvedSum)}
                      </Typography>
                    </Box>
                    <Avatar sx={{ bgcolor: '#E8F8F5', color: '#1E8449' }}><AccountBalanceWallet /></Avatar>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            {/* Pending Claims */}
            <Grid item xs={12} sm={6}>
              <Card sx={{ background: '#fff', borderLeft: '5px solid #B7770D' }}>
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Pending Approval
                      </Typography>
                      <Typography variant="h4" sx={{ fontWeight: 800, color: '#B7770D', mt: 1 }}>
                        {formatCurrency(pendingSum)}
                      </Typography>
                    </Box>
                    <Avatar sx={{ bgcolor: '#FEF9E7', color: '#B7770D' }}><Receipt /></Avatar>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            {/* Medical History */}
            <Grid item xs={12}>
              <Card sx={{ background: '#fff' }}>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <LocalHospital sx={{ color: '#17A589' }} /> Medical Logs & History
                  </Typography>
                  {profile?.medicalHistory?.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">No existing medical conditions listed.</Typography>
                  ) : (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {profile?.medicalHistory?.map((med, idx) => (
                        <Chip key={idx} label={med} variant="outlined" sx={{ borderColor: '#E5E7EB', color: '#566573', fontWeight: 500 }} />
                      ))}
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Grid>

        {/* Upcoming Checkups & Dynamic Claims List */}
        <Grid item xs={12} md={6}>
          <Card sx={{ background: '#fff', height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                <CalendarMonth sx={{ color: '#0A3D62' }} /> Upcoming Checkups & Appointments
              </Typography>
              <List sx={{ p: 0 }}>
                <ListItem sx={{ px: 0, py: 1.5 }}>
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: '#EAF2F8', color: '#0A3D62' }}><LocalHospital /></Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary="Annual Health Assessment"
                    secondary="RITES Dispensary, Gurugram | Date: 12th June 2026 (10:00 AM)"
                    primaryTypographyProps={{ fontWeight: 600, fontSize: '0.9rem' }}
                  />
                  <Chip label="Confirmed" size="small" sx={{ bg: '#EBF5FB', color: '#2874A6', fontWeight: 600 }} />
                </ListItem>
                <Divider />
                <ListItem sx={{ px: 0, py: 1.5 }}>
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: '#EBF5FB', color: '#2874A6' }}><CalendarMonth /></Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary="Cardiology Review (Follow-up)"
                    secondary="Fortis Hospital, Noida | Date: 28th June 2026 (02:30 PM)"
                    primaryTypographyProps={{ fontWeight: 600, fontSize: '0.9rem' }}
                  />
                  <Chip label="Pending Confirmation" size="small" sx={{ bg: '#FDEDEC', color: '#C0392B', fontWeight: 600 }} />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Claims Directory */}
        <Grid item xs={12} md={6}>
          <Card sx={{ background: '#fff', height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Receipt sx={{ color: '#17A589' }} /> Recent Reimbursements
              </Typography>
              <TableContainer sx={{ border: 'none' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, color: '#566573' }}>File / Claim</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#566573' }}>Amount</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#566573' }}>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {claims.map((claim) => (
                      <TableRow key={claim._id} hover>
                        <TableCell sx={{ fontSize: '0.82rem', fontWeight: 500 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <FilePresent sx={{ fontSize: 16, color: '#7F8C8D' }} />
                            {claim.filename.length > 20 ? claim.filename.substring(0, 17) + '...' : claim.filename}
                          </Box>
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.82rem', fontWeight: 600 }}>{formatCurrency(claim.claimAmount)}</TableCell>
                        <TableCell>
                          <Chip
                            label={claim.status}
                            size="small"
                            sx={{
                              height: 20,
                              fontSize: '0.65rem',
                              fontWeight: 700,
                              background: claim.status === 'APPROVED' ? '#E8F8F5' : claim.status === 'PENDING' ? '#FEF9E7' : '#FADBD8',
                              color: claim.status === 'APPROVED' ? '#1E8449' : claim.status === 'PENDING' ? '#B7770D' : '#C0392B',
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 2. HR DASHBOARD ──────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HrDashboard = () => {
  const [employees, setEmployees] = useState([]);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedSbu, setSelectedSbu] = useState('');
  const [loading, setLoading] = useState(true);

  // Approvals dialog (Profile reviews)
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewEmp, setReviewEmp] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        let empRes, statsRes;
        try {
          empRes = await apiClient.get('/api/employees');
          statsRes = await apiClient.get('/api/employees/stats');
          setEmployees(empRes.data);
          setStats(statsRes.data);
        } catch (apiErr) {
          console.warn('API Connection offline. Using mock HR datasets.');
          setEmployees([
            { empNo: '100234', name: 'Rahul Verma', designation: 'Senior Systems Engineer', sbu: 'OPS', placeOfPosting: 'Gurugram HQ', phoneNo: '+91 98765 43210', email: 'rahul.verma@rites.com', bloodGroup: 'O+', profileCompleted: 85 },
            { empNo: '100456', name: 'Priya Sharma', designation: 'Joint General Manager (HR)', sbu: 'HR', placeOfPosting: 'Gurugram HQ', phoneNo: '+91 99999 88888', email: 'priya.sharma@rites.com', bloodGroup: 'A+', profileCompleted: 95 },
            { empNo: '100789', name: 'Neha Gupta', designation: 'Deputy General Manager (Finance)', sbu: 'FIN', placeOfPosting: 'Gurugram HQ', phoneNo: '+91 88888 77777', email: 'neha.gupta@rites.com', bloodGroup: 'B+', profileCompleted: 90 },
            { empNo: '100112', name: 'Vikram Singh', designation: 'Manager (Mfg)', sbu: 'MFG', placeOfPosting: 'Mumbai Office', phoneNo: '+91 77777 55555', email: 'vikram.singh@rites.com', bloodGroup: 'AB-', profileCompleted: 60 }
          ]);
          setStats({
            totalEmployees: 4,
            disabledCount: 0,
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleReviewClick = (emp) => {
    setReviewEmp(emp);
    setReviewOpen(true);
  };

  const handleApproveProfile = () => {
    // Approve profile changes logic
    setReviewOpen(false);
  };

  // Filter employees
  const filteredEmployees = employees.filter(e => {
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase()) ||
                        e.empNo.includes(search) ||
                        e.email.toLowerCase().includes(search.toLowerCase());
    const matchSbu = selectedSbu === '' || e.sbu === selectedSbu;
    return matchSearch && matchSbu;
  });

  if (loading) {
    return (
      <DashboardLayout title="Human Resources Portal">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress /></Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Human Resources Portal">
      <Grid container spacing={3}>
        {/* Statistics Panels */}
        <Grid item xs={12} sm={4}>
          <Card sx={{ background: '#fff', borderLeft: '5px solid #0A3D62' }}>
            <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: '#EAF2F8', color: '#0A3D62', width: 50, height: 50 }}><People /></Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>Total Registered Employees</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#0A3D62', mt: 0.5 }}>{stats?.totalEmployees || 0}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card sx={{ background: '#fff', borderLeft: '5px solid #17A589' }}>
            <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: '#E8F8F5', color: '#17A589', width: 50, height: 50 }}><TrendingUp /></Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>Avg. Profile Score</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#17A589', mt: 0.5 }}>82%</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card sx={{ background: '#fff', borderLeft: '5px solid #C0392B' }}>
            <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: '#FDEDEC', color: '#C0392B', width: 50, height: 50 }}><Warning /></Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>Disability Cases</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#C0392B', mt: 0.5 }}>{stats?.disabledCount || 0}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Directory Controls */}
        <Grid item xs={12}>
          <Card sx={{ background: '#fff', p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0A3D62">
                Employee Master Records (EmpData)
              </Typography>
              
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <TextField
                  placeholder="Search Employee No, Name..."
                  size="small"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search sx={{ color: 'text.secondary', fontSize: 18 }} />
                      </InputAdornment>
                    )
                  }}
                  sx={{ width: 240 }}
                />

                <FormControl size="small" sx={{ width: 140 }}>
                  <InputLabel>SBU Unit</InputLabel>
                  <Select value={selectedSbu} label="SBU Unit" onChange={(e) => setSelectedSbu(e.target.value)}>
                    <MenuItem value="">All SBUs</MenuItem>
                    <MenuItem value="OPS">Operations (OPS)</MenuItem>
                    <MenuItem value="HR">Human Resources</MenuItem>
                    <MenuItem value="FIN">Finance (FIN)</MenuItem>
                    <MenuItem value="IT">IT Infrastructure</MenuItem>
                    <MenuItem value="MFG">Manufacturing</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </Box>

            {/* Records Table */}
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 3 }}>
              <Table>
                <TableHead sx={{ bgcolor: '#F9FAFB' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Emp No</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Name</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Designation</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>SBU</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Posting Place</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Blood Group</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Profile Complete</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }} align="center">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredEmployees.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                        <Typography color="text.secondary">No matching employees found.</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredEmployees.map((emp) => (
                      <TableRow key={emp.empNo} hover>
                        <TableCell sx={{ fontWeight: 700, color: '#2C3E50' }}>{emp.empNo}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{emp.name}</TableCell>
                        <TableCell>{emp.designation}</TableCell>
                        <TableCell><Chip label={emp.sbu} size="small" sx={{ bgcolor: '#EAF2F8', color: '#2874A6', fontWeight: 600 }} /></TableCell>
                        <TableCell>{emp.placeOfPosting}</TableCell>
                        <TableCell><Chip label={emp.bloodGroup || 'N/A'} size="small" sx={{ bgcolor: '#FDEDEC', color: '#C0392B', fontWeight: 700 }} /></TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Box sx={{ flex: 1, minWidth: 60 }}>
                              <LinearProgress variant="determinate" value={emp.profileCompleted || 50} sx={{ height: 6, borderRadius: 3, bgcolor: '#EAEDED', '& .MuiLinearProgress-bar': { bgcolor: (emp.profileCompleted || 50) > 80 ? '#1E8449' : '#B7770D' } }} />
                            </Box>
                            <Typography variant="caption" fontWeight={700}>{emp.profileCompleted || 50}%</Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="center">
                          <Button size="small" startIcon={<Visibility />} onClick={() => handleReviewClick(emp)} sx={{ color: '#0A3D62', textTransform: 'none', fontWeight: 600 }}>
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>
      </Grid>

      {/* Review Dialog */}
      <Dialog open={reviewOpen} onClose={() => setReviewOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: '#0A3D62', borderBottom: '1px solid #E5E7EB' }}>
          HR Review - Employee #{reviewEmp?.empNo}
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <Avatar sx={{ bgcolor: '#17A589', width: 50, height: 50 }}>{reviewEmp?.name.charAt(0)}</Avatar>
            <Box>
              <Typography variant="subtitle1" fontWeight={700}>{reviewEmp?.name}</Typography>
              <Typography variant="body2" color="text.secondary">{reviewEmp?.designation} | {reviewEmp?.sbu} Unit</Typography>
            </Box>
          </Box>
          <Grid container spacing={2}>
            <Grid item xs={6}><Typography variant="caption" color="text.secondary">Contact Phone</Typography><Typography variant="body2" fontWeight={600}>{reviewEmp?.phoneNo || 'N/A'}</Typography></Grid>
            <Grid item xs={6}><Typography variant="caption" color="text.secondary">Corporate Email</Typography><Typography variant="body2" fontWeight={600}>{reviewEmp?.email || 'N/A'}</Typography></Grid>
            <Grid item xs={6}><Typography variant="caption" color="text.secondary">Place of Posting</Typography><Typography variant="body2" fontWeight={600}>{reviewEmp?.placeOfPosting || 'N/A'}</Typography></Grid>
            <Grid item xs={6}><Typography variant="caption" color="text.secondary">Blood Group</Typography><Typography variant="body2" fontWeight={600}>{reviewEmp?.bloodGroup || 'N/A'}</Typography></Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid #E5E7EB' }}>
          <Button onClick={() => setReviewOpen(false)} variant="outlined" color="secondary">Cancel</Button>
          <Button onClick={handleApproveProfile} variant="contained" sx={{ bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' } }}>Approve Updates</Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 3. FINANCE DASHBOARD ─────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const FinanceDashboard = () => {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  // Approval flow dialog
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [actionRemarks, setActionRemarks] = useState('');
  
  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        let claimRes;
        try {
          claimRes = await apiClient.get('/api/files/all');
          setClaims(claimRes.data);
        } catch (apiErr) {
          console.warn('API Connection offline, using mock financial logs.');
          setClaims([
            { _id: '1', filename: 'reimbursement_prescription.pdf', filetype: 'application/pdf', uploadedBy: 'employee', claimAmount: 4500, claimType: 'PRESCRIPTION', status: 'PENDING', sbu: 'OPS', uploadDate: new Date() },
            { _id: '2', filename: 'bill_may_2026.png', filetype: 'image/png', uploadedBy: 'employee', claimAmount: 8500, claimType: 'MEDICAL_BILL', status: 'APPROVED', remarks: 'Approved after verification.', sbu: 'OPS', uploadDate: new Date() },
            { _id: '3', filename: 'mri_scan_report.pdf', filetype: 'application/pdf', uploadedBy: '100456', claimAmount: 12000, claimType: 'LAB_REPORT', status: 'PENDING', sbu: 'HR', uploadDate: new Date() },
          ]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleActionClick = (claim) => {
    setSelectedClaim(claim);
    setActionRemarks('');
    setOpenDialog(true);
  };

  const handleProcessClaim = async (newStatus) => {
    if (!selectedClaim) return;
    
    try {
      // Try real update API
      try {
        await apiClient.put(`/api/files/approve/${selectedClaim._id}`, {
          status: newStatus,
          remarks: actionRemarks,
        });
      } catch (apiErr) {
        console.warn('API connection offline, processing claim locally.');
      }
      
      // Update local state
      setClaims(claims.map(c => c._id === selectedClaim._id ? { ...c, status: newStatus, remarks: actionRemarks } : c));
      setToastMsg(`Claim reimbursement was successfully ${newStatus.toLowerCase()}.`);
      setToastOpen(true);
    } catch (err) {
      console.error(err);
    } finally {
      setOpenDialog(false);
    }
  };

  const pendingClaims = claims.filter(c => c.status === 'PENDING');
  const approvedClaims = claims.filter(c => c.status === 'APPROVED');
  const totalApprovedSum = approvedClaims.reduce((sum, c) => sum + c.claimAmount, 0);

  if (loading) {
    return (
      <DashboardLayout title="Finance Portal">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress /></Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Finance Portal">
      <Grid container spacing={3}>
        {/* Statistics Panels */}
        <Grid item xs={12} sm={4}>
          <Card sx={{ background: '#fff', borderLeft: '5px solid #B7770D' }}>
            <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: '#FEF9E7', color: '#B7770D', width: 50, height: 50 }}><Receipt /></Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>Pending Claims</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#B7770D', mt: 0.5 }}>{pendingClaims.length}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card sx={{ background: '#fff', borderLeft: '5px solid #1E8449' }}>
            <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: '#E8F8F5', color: '#1E8449', width: 50, height: 50 }}><CheckCircle /></Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>Total Reimbursed</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#1E8449', mt: 0.5 }}>{formatCurrency(totalApprovedSum)}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card sx={{ background: '#fff', borderLeft: '5px solid #0A3D62' }}>
            <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: '#EAF2F8', color: '#0A3D62', width: 50, height: 50 }}><Analytics /></Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>Total Claims Audited</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#0A3D62', mt: 0.5 }}>{claims.length}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Reimbursement List */}
        <Grid item xs={12}>
          <Card sx={{ background: '#fff', p: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 2.5 }}>
              Medical Reimbursements Approval Queue
            </Typography>

            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 3 }}>
              <Table>
                <TableHead sx={{ bgcolor: '#F9FAFB' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Employee ID</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Claim Category</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Filename / Attachment</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Amount</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>SBU Unit</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }} align="center">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {claims.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                        <Typography color="text.secondary">No reimbursement claims registered in systems.</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    claims.map((claim) => (
                      <TableRow key={claim._id} hover>
                        <TableCell sx={{ fontSize: '0.82rem' }}>{new Date(claim.uploadDate).toLocaleDateString()}</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>{claim.uploadedBy.toUpperCase()}</TableCell>
                        <TableCell sx={{ fontSize: '0.82rem' }}><Chip label={claim.claimType} size="small" sx={{ fontSize: '0.62rem', fontWeight: 600 }} /></TableCell>
                        <TableCell sx={{ fontSize: '0.82rem' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <FilePresent sx={{ fontSize: 16, color: '#2980B9' }} />
                            {/* eslint-disable-next-line jsx-a11y/anchor-is-valid */}
                            <a href="#" style={{ textDecoration: 'none', color: '#2980B9', fontWeight: 600 }}>{claim.filename}</a>
                          </Box>
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#2C3E50' }}>{formatCurrency(claim.claimAmount)}</TableCell>
                        <TableCell><Chip label={claim.sbu || 'OPS'} size="small" sx={{ bg: '#EAF2F8', color: '#2874A6', fontSize: '0.65rem' }} /></TableCell>
                        <TableCell>
                          <Chip
                            label={claim.status}
                            size="small"
                            sx={{
                              height: 22,
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              background: claim.status === 'APPROVED' ? '#E8F8F5' : claim.status === 'PENDING' ? '#FEF9E7' : '#FADBD8',
                              color: claim.status === 'APPROVED' ? '#1E8449' : claim.status === 'PENDING' ? '#B7770D' : '#C0392B',
                            }}
                          />
                        </TableCell>
                        <TableCell align="center">
                          {claim.status === 'PENDING' ? (
                            <Button variant="contained" size="small" onClick={() => handleActionClick(claim)} sx={{ bgcolor: '#0A3D62', textTransform: 'none', py: 0.5, px: 1.5, fontSize: '0.78rem', '&:hover': { bgcolor: '#082b47' } }}>
                              Review
                            </Button>
                          ) : (
                            <Typography variant="caption" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>Audited</Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>
      </Grid>

      {/* Process Reimbursement Claim Modal */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: '#0A3D62', borderBottom: '1px solid #E5E7EB' }}>
          Evaluate Reimbursement
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="caption" color="text.secondary">Submitted By</Typography>
            <Typography variant="body2" fontWeight={600}>{selectedClaim?.uploadedBy.toUpperCase()}</Typography>
          </Box>
          <Box sx={{ mb: 3 }}>
            <Typography variant="caption" color="text.secondary">Requested Amount</Typography>
            <Typography variant="h6" fontWeight={700} color="#C0392B">{formatCurrency(selectedClaim?.claimAmount)}</Typography>
          </Box>
          <TextField
            fullWidth
            label="Approver Audit Remarks"
            multiline
            rows={3}
            value={actionRemarks}
            onChange={(e) => setActionRemarks(e.target.value)}
            placeholder="Specify reason for approval or rejection..."
          />
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid #E5E7EB', display: 'flex', gap: 1.5 }}>
          <Button onClick={() => setOpenDialog(false)} variant="outlined" sx={{ flex: 1 }}>Cancel</Button>
          <Button onClick={() => handleProcessClaim('REJECTED')} variant="contained" color="error" startIcon={<Cancel />} sx={{ flex: 1 }}>Reject</Button>
          <Button onClick={() => handleProcessClaim('APPROVED')} variant="contained" color="success" startIcon={<CheckCircle />} sx={{ flex: 1 }}>Approve</Button>
        </DialogActions>
      </Dialog>

      {/* Toast message notifications */}
      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)} sx={{ width: '100%' }}>{toastMsg}</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 4. ADMIN DASHBOARD ───────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const AdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Edit Role Flow
  const [editUser, setEditUser] = useState(null);
  const [newRole, setNewRole] = useState('');
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        let userRes, statsRes;
        try {
          userRes = await apiClient.get('/api/admin/users');
          statsRes = await apiClient.get('/api/admin/stats');
          setUsers(userRes.data);
          setStats(statsRes.data);
        } catch (apiErr) {
          console.warn('API connection offline, loading mock admin metrics.');
          setUsers([
            { _id: '1', username: 'admin', role: 'ADMIN', active: true, employeeName: 'Arjun Mehta', sbu: 'IT', designation: 'General Manager (IT)' },
            { _id: '2', username: 'hr.user', role: 'HR', active: true, employeeName: 'Priya Sharma', sbu: 'HR', designation: 'Joint GM (HR)' },
            { _id: '3', username: 'employee', role: 'EMPLOYEE', active: true, employeeName: 'Rahul Verma', sbu: 'OPS', designation: 'Senior Systems Engineer' },
            { _id: '4', username: 'finance', role: 'FINANCE', active: true, employeeName: 'Neha Gupta', sbu: 'FIN', designation: 'Deputy GM (Finance)' },
          ]);
          setStats({
            totalUsers: 4,
            activeUsers: 4,
            totalClaims: 3,
            pendingClaims: 2,
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleActiveToggle = async (userId, currentActive) => {
    try {
      const nextActive = !currentActive;
      try {
        await apiClient.put(`/api/admin/users/${userId}/active`, { active: nextActive });
      } catch (apiErr) {
        console.warn('Offline. Toggling user locally.');
      }
      setUsers(users.map(u => u._id === userId ? { ...u, active: nextActive } : u));
    } catch (err) {
      console.error(err);
    }
  };

  const handleRoleEditClick = (user) => {
    setEditUser(user);
    setNewRole(user.role);
    setRoleDialogOpen(true);
  };

  const handleSaveRole = async () => {
    if (!editUser) return;
    try {
      try {
        await apiClient.put(`/api/admin/users/${editUser._id}/role`, { role: newRole });
      } catch (apiErr) {
        console.warn('Offline. Updating user role locally.');
      }
      setUsers(users.map(u => u._id === editUser._id ? { ...u, role: newRole } : u));
    } catch (err) {
      console.error(err);
    } finally {
      setRoleDialogOpen(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="System Administration">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress /></Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="System Administration">
      <Grid container spacing={3}>
        {/* Analytics counts cards */}
        <Grid item xs={12} sm={3}>
          <Card sx={{ background: '#fff', borderLeft: '5px solid #0A3D62' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>Total Users</Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#0A3D62', mt: 1 }}>{stats?.totalUsers || 0}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={3}>
          <Card sx={{ background: '#fff', borderLeft: '5px solid #1E8449' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>Active Profiles</Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#1E8449', mt: 1 }}>{stats?.activeUsers || 0}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={3}>
          <Card sx={{ background: '#fff', borderLeft: '5px solid #B7770D' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>Total Claims File</Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#B7770D', mt: 1 }}>{stats?.totalClaims || 0}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={3}>
          <Card sx={{ background: '#fff', borderLeft: '5px solid #C0392B' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>Pending Claims</Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#C0392B', mt: 1 }}>{stats?.pendingClaims || 0}</Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* User Account Manager Table */}
        <Grid item xs={12}>
          <Card sx={{ background: '#fff', p: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 2.5 }}>
              User Role & Account Credentials Management
            </Typography>

            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 3 }}>
              <Table>
                <TableHead sx={{ bgcolor: '#F9FAFB' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Username</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Linked Employee Profile</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>SBU</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Designation</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Access Role</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Active Account</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }} align="center">Settings</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user._id} hover>
                      <TableCell sx={{ fontWeight: 700, color: '#2C3E50' }}>{user.username.toUpperCase()}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{user.employeeName}</TableCell>
                      <TableCell><Chip label={user.sbu} size="small" sx={{ bg: '#EAF2F8', color: '#2874A6', fontWeight: 600 }} /></TableCell>
                      <TableCell>{user.designation}</TableCell>
                      <TableCell>
                        <Chip
                          label={user.role}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            bgcolor: user.role === 'ADMIN' ? '#FDEDEC' : user.role === 'HR' ? '#F5EEF8' : user.role === 'FINANCE' ? '#FEF9E7' : '#EAF2F8',
                            color: user.role === 'ADMIN' ? '#C0392B' : user.role === 'HR' ? '#6C3483' : user.role === 'FINANCE' ? '#B7770D' : '#2874A6',
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={user.active}
                          onChange={() => handleActiveToggle(user._id, user.active)}
                          color="primary"
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="center">
                        <IconButton size="small" onClick={() => handleRoleEditClick(user)} sx={{ color: '#0A3D62' }}>
                          <Edit sx={{ fontSize: 18 }} />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>
      </Grid>

      {/* Change Role Modal */}
      <Dialog open={roleDialogOpen} onClose={() => setRoleDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: '#0A3D62', borderBottom: '1px solid #E5E7EB' }}>
          Change Account Role
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="caption" color="text.secondary">Username</Typography>
            <Typography variant="body2" fontWeight={600}>{editUser?.username.toUpperCase()}</Typography>
          </Box>
          <FormControl fullWidth size="small">
            <InputLabel>Designated Role</InputLabel>
            <Select value={newRole} label="Designated Role" onChange={(e) => setNewRole(e.target.value)}>
              <MenuItem value="EMPLOYEE">EMPLOYEE</MenuItem>
              <MenuItem value="HR">HR MANAGER</MenuItem>
              <MenuItem value="FINANCE">FINANCE AUDITOR</MenuItem>
              <MenuItem value="ADMIN">ADMINISTRATOR</MenuItem>
              <MenuItem value="SBU">SBU HEAD</MenuItem>
              <MenuItem value="HOSPITAL">HOSPITAL STAFF</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid #E5E7EB' }}>
          <Button onClick={() => setRoleDialogOpen(false)} variant="outlined">Cancel</Button>
          <Button onClick={handleSaveRole} variant="contained" sx={{ bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' } }}>Save Changes</Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 5. OTHER ROLES FALLBACKS (SBU & HOSPITAL) ────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const SbuDashboard = () => {
  const [claims, setClaims] = useState([]);
  const [logs, setLogs] = useState([]);
  
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('ALL');
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [openModal, setOpenModal] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });
  const [page, setPage] = useState(0);
  const rowsPerPage = 5;

  useEffect(() => {
    let savedClaims = localStorage.getItem('hc_sbu_claims');
    if (!savedClaims) {
      const initial = [
        { id: 'REQ-1002', empId: '100234', name: 'Rahul Verma', type: 'Health Checkup', hospital: 'Fortis Gurugram', amount: 4500, date: '2026-05-25', status: 'PENDING', priority: 'HIGH', remarks: '', summary: 'Annual preventive health assessment. Includes blood panels, ECG, and general physical examination.', documents: [{ name: 'health_package_invoice.pdf', size: '1.2 MB' }] },
        { id: 'REQ-1005', empId: '100789', name: 'Neha Gupta', type: 'Medical Bill Reimburse', hospital: 'Max Saket', amount: 8500, date: '2026-05-24', status: 'PENDING', priority: 'HIGH', remarks: '', summary: 'Emergency treatment for acute gastroenteritis. Claim covers laboratory investigations and IV fluid administration.', documents: [{ name: 'max_hospital_discharge_summary.pdf', size: '3.4 MB' }] },
        { id: 'REQ-0994', empId: '100112', name: 'Vikram Singh', type: 'Lab Report Review', hospital: 'Medanta Medicity', amount: 3500, date: '2026-05-20', status: 'APPROVED', priority: 'MEDIUM', remarks: 'Department submission approved.', summary: 'Cardiology review and diagnostic lab report review (Lipid profile + HbA1c).', documents: [{ name: 'medanta_lab_report.pdf', size: '2.1 MB' }] },
        { id: 'REQ-0991', empId: '100854', name: 'Priyanka Sen', type: 'Medical Bill Reimburse', hospital: 'Apollo Indraprastha', amount: 12400, date: '2026-05-18', status: 'REJECTED', priority: 'LOW', remarks: 'Duplicate bill submission.', summary: 'Outpatient dental consult. Mismatching bill date.', documents: [{ name: 'apollo_invoice_duplicate.pdf', size: '1.8 MB' }] },
        { id: 'REQ-0988', empId: '100902', name: 'Arjun Mehta', type: 'Health Checkup', hospital: 'Sir Ganga Ram Hospital', amount: 6000, date: '2026-05-15', status: 'PENDING', priority: 'MEDIUM', remarks: '', summary: 'Executive health evaluation. Routine checkup package.', documents: [{ name: 'ganga_ram_health_invoice.pdf', size: '1.5 MB' }] }
      ];
      localStorage.setItem('hc_sbu_claims', JSON.stringify(initial));
      savedClaims = JSON.stringify(initial);
    }
    setClaims(JSON.parse(savedClaims));

    let savedLogs = localStorage.getItem('hc_sbu_logs');
    if (!savedLogs) {
      const initialLogs = [
        { id: 1, text: 'Medical bill submitted by Neha Gupta', time: '1 day ago' },
        { id: 2, text: 'Health Checkup requested by Rahul Verma', time: '2 days ago' },
        { id: 3, text: 'Reimbursement request of Vikram Singh approved', time: '3 days ago' },
      ];
      localStorage.setItem('hc_sbu_logs', JSON.stringify(initialLogs));
      savedLogs = JSON.stringify(initialLogs);
    }
    setLogs(JSON.parse(savedLogs));
  }, []);

  const saveClaims = (updated) => {
    setClaims(updated);
    localStorage.setItem('hc_sbu_claims', JSON.stringify(updated));
  };

  const addLog = (text) => {
    const newLog = {
      id: Date.now(),
      text,
      time: 'Just now'
    };
    const updated = [newLog, ...logs];
    setLogs(updated);
    localStorage.setItem('hc_sbu_logs', JSON.stringify(updated));
  };

  const handleAction = (claimId, newStatus) => {
    const updated = claims.map(c => 
      c.id === claimId 
        ? { ...c, status: newStatus, remarks: remarks } 
        : c
    );
    saveClaims(updated);

    const target = claims.find(c => c.id === claimId);
    addLog(`${target.name} claim request marked ${newStatus.toLowerCase()} by SBU Manager`);
    
    setToast({
      open: true,
      message: `Claim ${claimId} successfully ${newStatus.toLowerCase()}.`,
      severity: newStatus === 'APPROVED' ? 'success' : 'error'
    });
    setOpenModal(false);
  };

  const totalSubmissions = claims.length;
  const pendingCount = claims.filter(c => c.status === 'PENDING').length;
  const approvedCount = claims.filter(c => c.status === 'APPROVED').length;
  const rejectedCount = claims.filter(c => c.status === 'REJECTED').length;

  const filteredClaims = claims.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.id.toLowerCase().includes(search.toLowerCase());
    
    let matchesFilter = true;
    if (filterMode === 'PENDING') matchesFilter = c.status === 'PENDING';
    else if (filterMode === 'APPROVED') matchesFilter = c.status === 'APPROVED';
    else if (filterMode === 'REJECTED') matchesFilter = c.status === 'REJECTED';
    else if (filterMode === 'HIGH_PRIORITY') matchesFilter = c.priority === 'HIGH';
    
    return matchesSearch && matchesFilter;
  });

  const displayClaims = filterMode === 'RECENT' 
    ? [...filteredClaims].sort((a,b) => b.date.localeCompare(a.date))
    : filteredClaims;

  const paginatedClaims = displayClaims.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  return (
    <DashboardLayout title="SBU Manager Portal">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        
        {/* Banner */}
        <Box 
          sx={{ 
            background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', 
            borderRadius: 3, 
            p: 3, 
            color: '#FFFFFF', 
            border: '1px solid rgba(255,255,255,0.08)' 
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>SBU Manager Approval Center</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
            Review pending healthcare checkup and medical bill reimbursement requests submitted by your business unit employees.
          </Typography>
        </Box>

        {/* Overview Stats Cards */}
        <Grid container spacing={3}>
          {[
            { title: 'Pending SBU Approvals', value: pendingCount, icon: <Warning sx={{ fontSize: 24, color: '#D35400' }} />, color: '#FEF9E7', border: 'rgba(211,84,0,0.15)' },
            { title: 'Approved Today', value: approvedCount, icon: <CheckCircle sx={{ fontSize: 24, color: '#27AE60' }} />, color: '#E8F8F5', border: 'rgba(39,174,96,0.15)' },
            { title: 'Rejected Claims', value: rejectedCount, icon: <Cancel sx={{ fontSize: 24, color: '#C0392B' }} />, color: '#FADBD8', border: 'rgba(192,57,43,0.15)' },
            { title: 'Total Department Submissions', value: totalSubmissions, icon: <People sx={{ fontSize: 24, color: '#0A3D62' }} />, color: '#EAF2F8', border: 'rgba(10,61,98,0.15)' },
          ].map((item, idx) => (
            <Grid item xs={12} sm={6} md={3} key={idx}>
              <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', boxShadow: '0 2px 10px rgba(0,0,0,0.01)', transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-2px)' } }}>
                <CardContent sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ width: 44, height: 44, borderRadius: 2.5, bgcolor: item.color, border: `1px solid ${item.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {item.icon}
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', textTransform: 'uppercase' }}>{item.title}</Typography>
                    <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.25 }}>{item.value}</Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Main Workstation Split Layout */}
        <Grid container spacing={3.5}>
          
          {/* SBU Table */}
          <Grid item xs={12} lg={8.5}>
            <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
              
              {/* Table controls */}
              <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>Active Claims Purview</Typography>
                  
                  <TextField
                    placeholder="Search by Employee or Request ID..."
                    size="small"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    InputProps={{ startAdornment: <InputAdornment position="start"><Search sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
                    sx={{ width: 280 }}
                  />
                </Box>

                {/* Filter Chips */}
                <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
                  {[
                    { label: 'All Requests', val: 'ALL' },
                    { label: 'Pending Reviews', val: 'PENDING' },
                    { label: 'Approved Claims', val: 'APPROVED' },
                    { label: 'Rejected Claims', val: 'REJECTED' },
                    { label: 'High Priority', val: 'HIGH_PRIORITY' },
                    { label: 'Recent Submissions', val: 'RECENT' },
                  ].map((chip) => (
                    <Chip
                      key={chip.val}
                      label={chip.label}
                      onClick={() => setFilterMode(chip.val)}
                      variant={filterMode === chip.val ? 'filled' : 'outlined'}
                      size="small"
                      sx={{
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        bgcolor: filterMode === chip.val ? '#0A3D62' : 'transparent',
                        color: filterMode === chip.val ? '#fff' : 'text.primary',
                        borderColor: 'rgba(0,0,0,0.12)',
                        '&:hover': { bgcolor: filterMode === chip.val ? '#061E30' : 'rgba(0,0,0,0.04)' }
                      }}
                    />
                  ))}
                </Stack>
              </Box>

              {/* Table */}
              <TableContainer>
                <Table size="medium">
                  <TableHead sx={{ bgcolor: '#0A1E36' }}>
                    <TableRow>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Request ID</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Employee</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Type</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Hospital</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Value</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Submitted Date</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Status</TableCell>
                      <TableCell align="center" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedClaims.length > 0 ? (
                      paginatedClaims.map((row) => (
                        <TableRow key={row.id} hover>
                          <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{row.id}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{row.name}</TableCell>
                          <TableCell>{row.type}</TableCell>
                          <TableCell>{row.hospital}</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>{formatCurrency(row.amount)}</TableCell>
                          <TableCell>{row.date}</TableCell>
                          <TableCell>
                            <Chip
                              label={row.status}
                              size="small"
                              sx={{
                                height: 20,
                                fontSize: '0.64rem',
                                fontWeight: 800,
                                bgcolor: row.status === 'APPROVED' ? '#E8F8F5' : row.status === 'PENDING' ? '#FEF9E7' : '#FADBD8',
                                color: row.status === 'APPROVED' ? '#1E8449' : row.status === 'PENDING' ? '#B7770D' : '#C0392B',
                              }}
                            />
                          </TableCell>
                          <TableCell align="center">
                            <Stack direction="row" spacing={1} justifyContent="center">
                              <Tooltip title="View Details Modal">
                                <IconButton 
                                  size="small" 
                                  onClick={() => { setSelectedClaim(row); setRemarks(row.remarks || ''); setOpenModal(true); }}
                                  sx={{ color: '#0A3D62', bgcolor: 'rgba(10,61,98,0.04)' }}
                                >
                                  <Visibility sx={{ fontSize: 16 }} />
                                </IconButton>
                              </Tooltip>

                              {row.status === 'PENDING' && (
                                <>
                                  <Button 
                                    size="small" 
                                    variant="outlined" 
                                    color="success" 
                                    onClick={() => handleAction(row.id, 'APPROVED')} 
                                    sx={{ py: 0.25, fontSize: '0.7rem', textTransform: 'none', minWidth: 60 }}
                                  >
                                    Approve
                                  </Button>
                                  <Button 
                                    size="small" 
                                    variant="outlined" 
                                    color="error" 
                                    onClick={() => handleAction(row.id, 'REJECTED')} 
                                    sx={{ py: 0.25, fontSize: '0.7rem', textTransform: 'none', minWidth: 60 }}
                                  >
                                    Reject
                                  </Button>
                                </>
                              )}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                          <Typography variant="body2" color="text.secondary">No requests found under this filter option.</Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Table pagination */}
              <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end', gap: 1.5, alignItems: 'center', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                <Typography variant="caption" color="text.secondary">
                  Page {page + 1} of {Math.ceil(displayClaims.length / rowsPerPage) || 1}
                </Typography>
                <Button 
                  size="small" 
                  disabled={page === 0} 
                  onClick={() => setPage(page - 1)}
                  sx={{ textTransform: 'none' }}
                >
                  Previous
                </Button>
                <Button 
                  size="small" 
                  disabled={(page + 1) * rowsPerPage >= displayClaims.length} 
                  onClick={() => setPage(page + 1)}
                  sx={{ textTransform: 'none' }}
                >
                  Next
                </Button>
              </Box>

            </Card>
          </Grid>

          {/* SBU Recent Activity panel */}
          <Grid item xs={12} lg={3.5}>
            <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
              <Box sx={{ p: 2.5, bgcolor: '#F8FAFC', borderBottom: '1px solid rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <History sx={{ color: '#0A3D62' }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>Recent Activity Trail</Typography>
              </Box>
              
              <CardContent sx={{ p: 2 }}>
                <List disablePadding>
                  {logs.slice(0, 5).map((log, index) => (
                    <React.Fragment key={log.id}>
                      <ListItem alignItems="flex-start" sx={{ px: 1, py: 1.5 }}>
                        <ListItemAvatar sx={{ minWidth: 40 }}>
                          <Avatar sx={{ width: 30, height: 30, bgcolor: 'rgba(10,61,98,0.08)', color: '#0A3D62' }}>
                            <FactCheck sx={{ fontSize: 16 }} />
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={log.text}
                          primaryTypographyProps={{ fontSize: '0.78rem', fontWeight: 600, color: '#2C3E50', lineHeight: 1.35 }}
                          secondary={log.time}
                          secondaryTypographyProps={{ fontSize: '0.68rem', color: 'text.secondary', sx: { mt: 0.5 } }}
                        />
                      </ListItem>
                      {index < logs.length - 1 && index < 4 && <Divider variant="inset" component="li" sx={{ ml: 5 }} />}
                    </React.Fragment>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>

        </Grid>
      </Box>

      {/* SBU Evaluation Modal */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} fullWidth maxWidth="sm">
        {selectedClaim && (
          <>
            <DialogTitle sx={{ bgcolor: '#0A1E36', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Evaluate Claim Submission: {selectedClaim.id}</Typography>
              <IconButton size="small" onClick={() => setOpenModal(false)} sx={{ color: '#fff' }}><Close sx={{ fontSize: 18 }} /></IconButton>
            </DialogTitle>
            
            <DialogContent sx={{ p: 3, mt: 1.5 }}>
              <Stack spacing={3}>
                
                {/* Employee details panel */}
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}>Employee Details</Typography>
                  <Grid container spacing={1.5} sx={{ bgcolor: '#F8FAFC', p: 2, borderRadius: 2, border: '1px solid rgba(0,0,0,0.04)' }}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Name</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{selectedClaim.name}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Employee ID</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>#{selectedClaim.empId}</Typography>
                    </Grid>
                  </Grid>
                </Box>

                {/* Medical Summary */}
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>Reimbursement Description</Typography>
                  <Typography variant="body2" sx={{ lineHeight: 1.5, color: '#34495E' }}>
                    {selectedClaim.summary}
                  </Typography>
                </Box>

                {/* Claim details */}
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}>Claim Particulars</Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Reimbursement Value</Typography>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#C0392B' }}>{formatCurrency(selectedClaim.amount)}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Empanelled Institution</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{selectedClaim.hospital}</Typography>
                    </Grid>
                  </Grid>
                </Box>

                {/* Supporting documents */}
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}>Uploaded Supporting Sheets</Typography>
                  <Stack spacing={1}>
                    {selectedClaim.documents && selectedClaim.documents.map((doc, idx) => (
                      <Box key={idx} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 1.25, border: '1px solid rgba(0,0,0,0.08)', borderRadius: 1.5, bgcolor: '#FFFFFF' }}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <FilePresent sx={{ color: '#0A3D62', fontSize: 18 }} />
                          <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.78rem' }}>{doc.name} ({doc.size})</Typography>
                        </Stack>
                        <Button size="small" variant="text" sx={{ textTransform: 'none', fontSize: '0.72rem', fontWeight: 700, color: '#008080' }}>Preview Document</Button>
                      </Box>
                    ))}
                  </Stack>
                </Box>

                {/*remarks */}
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}>SBU Auditor Remarks</Typography>
                  <TextField
                    fullWidth
                    placeholder="Enter approval reasons or rejection remarks..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    multiline
                    rows={2}
                    size="small"
                  />
                </Box>

              </Stack>
            </DialogContent>

            <Divider />

            <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC' }}>
              <Button onClick={() => setOpenModal(false)} variant="outlined" color="primary" sx={{ textTransform: 'none', borderRadius: 1.5 }}>
                Close
              </Button>
              {selectedClaim.status === 'PENDING' && (
                <>
                  <Button 
                    onClick={() => handleAction(selectedClaim.id, 'REJECTED')} 
                    variant="contained" 
                    color="error" 
                    sx={{ textTransform: 'none', borderRadius: 1.5, px: 2.5 }}
                  >
                    Reject Submission
                  </Button>
                  <Button 
                    onClick={() => handleAction(selectedClaim.id, 'APPROVED')} 
                    variant="contained" 
                    color="success" 
                    sx={{ textTransform: 'none', borderRadius: 1.5, px: 3, bgcolor: '#27AE60', '&:hover': { bgcolor: '#219653' } }}
                  >
                    Approve Submission
                  </Button>
                </>
              )}
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Toast popup */}
      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast(t => ({ ...t, open: false }))}>
        <Alert severity={toast.severity} onClose={() => setToast(t => ({ ...t, open: false }))} sx={{ fontWeight: 600 }}>
          {toast.message}
        </Alert>
      </Snackbar>

    </DashboardLayout>
  );
};

export const HospitalDashboard = () => (
  <DashboardLayout title="Hospital Staff Portal">
    <Paper sx={{ p: 6, borderRadius: 3, textAlign: 'center' }}>
      <Typography variant="h5" color="#0A3D62" fontWeight={700} gutterBottom>
        Hospital Integration Hub
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Direct interface with verified hospital networks for processing health checkups and direct billing.
      </Typography>
    </Paper>
  </DashboardLayout>
);
