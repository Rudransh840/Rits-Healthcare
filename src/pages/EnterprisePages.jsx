import React, { useState, useEffect } from 'react';
import cityService from '../services/cityService';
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
  Drawer,
  Avatar,
  Tooltip,
  InputAdornment,
  Stack,
} from '@mui/material';
import {
  Save,
  Clear,
  Close,
  AssignmentTurnedIn,
  Search,
  CloudUpload,
  Receipt,
  FilePresent,
  TrendingUp,
  CheckCircle,
  Cancel,
  ArrowBack,
  Event,
  FilterList,
  FileDownload,
  Visibility,
  LocalHospital,
  People,
  AccountBalanceWallet,
  OpenInNew,
  HourglassEmpty,
  ReportProblem,
  HelpOutlined,
} from '@mui/icons-material';
import DashboardLayout from '../layouts/DashboardLayout';
import authService, { apiClient } from '../services/authService';

// Helper for formatting Currency
const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

// ─────────────────────────────────────────────────────────────────────────────
// ── 1. EXECUTIVE HEALTH CHECKUP REQUEST PAGE ─────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const CheckupRequestPage = () => {
  const name = authService.getName() || 'Rahul Verma';
  const empNo = authService.getEmpNo() || '100234';
  const sbu = authService.getSbu() || 'OPS';

  const [division, setDivision] = useState('IT & Software');
  const [mobile, setMobile] = useState('+91 98765 43210');
  const [state, setState] = useState('Haryana');
  const [city, setCity] = useState('Gurugram');
  const [hospital, setHospital] = useState('Fortis Hospital, Sector 44');
  const [disclaimer, setDisclaimer] = useState(false);

  // Dependants list in form loaded from backend
  const [dependants, setDependants] = useState([]);

  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await apiClient.get(`/api/employees/${empNo}/dependants`);
        if (res.data && Array.isArray(res.data)) {
          setDependants(res.data.map(d => ({
            name: d.name,
            relation: d.relationship || 'Spouse',
            dob: d.dob ? d.dob.split('T')[0] : '',
            gender: d.gender || '',
            selected: false
          })));
        } else {
          setDependants([]);
        }
      } catch (err) {
        console.error('Error fetching dependants:', err);
        setDependants([]);
      }
    };
    fetchMe();
  }, [empNo]);

  const [toastOpen, setToastOpen] = useState(false);

  const handleCheckboxChange = (idx) => {
    setDependants(dependants.map((dep, i) => i === idx ? { ...dep, selected: !dep.selected } : dep));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!disclaimer) return;
    setToastOpen(true);
  };

  return (
    <DashboardLayout title="Executive Health Checkup Request Form">
      <Card variant="outlined">
        <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
            Submit Health Checkup Application Form
          </Typography>
        </Box>
        <CardContent sx={{ p: 3 }}>
          <form onSubmit={handleSubmit}>
            <Typography variant="subtitle2" color="#0A3D62" sx={{ mb: 1.5, fontWeight: 700, borderBottom: '1px solid #BDC3C7', pb: 0.5 }}>
              Employee Details (EmpData Master)
            </Typography>

            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={3}>
                <TextField label="Employee Code" value={empNo.toUpperCase()} fullWidth size="small" disabled InputProps={{ sx: { bgcolor: '#F4F6F7' } }} />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField label="Employee Name" value={name} fullWidth size="small" disabled InputProps={{ sx: { bgcolor: '#F4F6F7' } }} />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField label="Designation" value="Senior Systems Engineer" fullWidth size="small" disabled InputProps={{ sx: { bgcolor: '#F4F6F7' } }} />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField label="SBU Unit" value={sbu} fullWidth size="small" disabled InputProps={{ sx: { bgcolor: '#F4F6F7' } }} />
              </Grid>
            </Grid>

            <Typography variant="subtitle2" color="#0A3D62" sx={{ mb: 1.5, fontWeight: 700, borderBottom: '1px solid #BDC3C7', pb: 0.5 }}>
              Application Metadata Details
            </Typography>

            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={6}>
                <TextField label="Current Division/Project Location" value={division} onChange={(e) => setDivision(e.target.value)} fullWidth size="small" required />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Contact Mobile Number" value={mobile} onChange={(e) => setMobile(e.target.value)} fullWidth size="small" required />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small" required>
                  <InputLabel>State</InputLabel>
                  <Select value={state} label="State" onChange={(e) => setState(e.target.value)}>
                    <MenuItem value="Haryana">Haryana</MenuItem>
                    <MenuItem value="Delhi">Delhi</MenuItem>
                    <MenuItem value="Maharashtra">Maharashtra</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small" required>
                  <InputLabel>City</InputLabel>
                  <Select value={city} label="City" onChange={(e) => setCity(e.target.value)}>
                    <MenuItem value="Gurugram">Gurugram</MenuItem>
                    <MenuItem value="New Delhi">New Delhi</MenuItem>
                    <MenuItem value="Mumbai">Mumbai</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small" required>
                  <InputLabel>Empanelled Hospital Selector</InputLabel>
                  <Select value={hospital} label="Empanelled Hospital Selector" onChange={(e) => setHospital(e.target.value)}>
                    <MenuItem value="Fortis Hospital, Sector 44">Fortis Hospital, Sector 44</MenuItem>
                    <MenuItem value="Max Healthcare, Gurugram">Max Healthcare, Gurugram</MenuItem>
                    <MenuItem value="Medanta Medicity, Sector 38">Medanta Medicity, Sector 38</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            <Typography variant="subtitle2" color="#0A3D62" sx={{ mb: 1.5, fontWeight: 700, borderBottom: '1px solid #BDC3C7', pb: 0.5 }}>
              Select Dependants for Joint Checkup
            </Typography>

            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #BDC3C7', borderRadius: 1, mb: 3 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F4F6F7' }}>
                  <TableRow>
                    <TableCell width="60px" sx={{ fontWeight: 700, py: 1 }}>Select</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Dependant Name</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Relationship</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>DOB</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Gender</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {dependants.map((dep, idx) => (
                    <TableRow key={idx} hover>
                      <TableCell sx={{ py: 0.5 }}>
                        <Checkbox checked={dep.selected} onChange={() => handleCheckboxChange(idx)} size="small" />
                      </TableCell>
                      <TableCell sx={{ py: 0.5, fontWeight: 600 }}>{dep.name}</TableCell>
                      <TableCell sx={{ py: 0.5 }}>{dep.relation}</TableCell>
                      <TableCell sx={{ py: 0.5 }}>{dep.dob}</TableCell>
                      <TableCell sx={{ py: 0.5 }}>{dep.gender}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <FormControlLabel
              control={<Checkbox checked={disclaimer} onChange={(e) => setDisclaimer(e.target.checked)} required size="small" />}
              label={
                <Typography variant="caption" color="text.secondary">
                  I hereby declare that all particulars filled in this medical checkup request form are correct, and matching our master registers. False logs are subject to disciplinary action.
                </Typography>
              }
              sx={{ mb: 3.5, display: 'flex', alignItems: 'flex-start' }}
            />

            <Divider sx={{ mb: 2 }} />

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button type="button" variant="outlined" color="primary" startIcon={<Clear />} size="small" sx={{ borderRadius: 1 }}>
                Reset Form
              </Button>
              <Button type="submit" variant="contained" color="secondary" startIcon={<AssignmentTurnedIn />} disabled={!disclaimer} size="small" sx={{ borderRadius: 1, px: 3 }}>
                Submit Request
              </Button>
            </Box>
          </form>
        </CardContent>
      </Card>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)}>
          Executive Health Checkup request successfully registered and routed to HR division!
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 2. ADD HOSPITAL PAGE ─────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const AddHospitalPage = () => {
  const [hospId, setHospId] = useState('H-202611');
  const [hospName, setHospName] = useState('');
  const [address, setAddress] = useState('');
  
  // Dynamic fields
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [rateCat, setRateCat] = useState('CGHS_DELHI_2024');
  const [validUpto, setValidUpto] = useState('2028-12-31');
  const [remarks, setRemarks] = useState('');

  const [toastOpen, setToastOpen] = useState(false);

  // Dynamic Cities & States Loading Catalog
  const [citiesList, setCitiesList] = useState([]);

  useEffect(() => {
    const fetchCities = async () => {
      console.log('[DEBUG] Dynamic cities list requested by AddHospitalPage...');
      try {
        const data = await cityService.getCities();
        setCitiesList(data);
        
        // Populate initial state and city dynamically
        const uniqueStatesList = [...new Set(data.map(c => c.stateName))].sort();
        if (uniqueStatesList.length > 0) {
          const initialState = uniqueStatesList.includes('Delhi') ? 'Delhi' : uniqueStatesList[0];
          setState(initialState);
          
          const filteredCities = data.filter(c => c.stateName === initialState && c.status === 'ACTIVE');
          if (filteredCities.length > 0) {
            setCity(filteredCities[0].cityName);
          }
        }
      } catch (err) {
        console.error('[DEBUG] Failed to fetch cities catalog:', err.message);
      }
    };
    fetchCities();
  }, []);

  const handleStateChange = (selectedState) => {
    setState(selectedState);
    const filtered = citiesList.filter(c => c.stateName === selectedState && c.status === 'ACTIVE');
    if (filtered.length > 0) {
      setCity(filtered[0].cityName);
    } else {
      setCity('');
    }
  };

  // Unique active states from the loaded database list
  const uniqueStates = [...new Set(citiesList.map(c => c.stateName))].sort();

  // Active cities matching the selected state
  const activeCitiesForState = citiesList
    .filter(c => c.stateName === state && c.status === 'ACTIVE')
    .sort((a, b) => a.cityName.localeCompare(b.cityName));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!hospName || !pincode) return;
    setToastOpen(true);
  };

  return (
    <DashboardLayout title="Hospital Empanelment Master Form">
      <Card variant="outlined">
        <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
            Add Empanelled Healthcare Facility
          </Typography>
        </Box>
        <CardContent sx={{ p: 3 }}>
          <form onSubmit={handleSubmit}>
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={3}>
                <TextField label="Hospital ID" value={hospId} onChange={(e) => setHospId(e.target.value)} fullWidth size="small" required InputProps={{ sx: { fontWeight: 700 } }} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Hospital Name" value={hospName} onChange={(e) => setHospName(e.target.value)} fullWidth size="small" required />
              </Grid>
              <Grid item xs={12} sm={3}>
                <FormControl fullWidth size="small" required>
                  <InputLabel>Empanelled Rates Category</InputLabel>
                  <Select value={rateCat} label="Empanelled Rates Category" onChange={(e) => setRateCat(e.target.value)}>
                    <MenuItem value="CGHS_DELHI_2024">CGHS Delhi Rates (2024)</MenuItem>
                    <MenuItem value="RITES_STANDARD">RITES Internal Schedule</MenuItem>
                    <MenuItem value="NON_NABH_PANEL">Non-NABH Base Rates</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField label="Complete Street Address" value={address} onChange={(e) => setAddress(e.target.value)} fullWidth size="small" multiline rows={2} required />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Remarks / Empanelment Notes" value={remarks} onChange={(e) => setRemarks(e.target.value)} fullWidth size="small" multiline rows={2} />
              </Grid>

              <Grid item xs={12} sm={3}>
                <FormControl fullWidth size="small" required>
                  <InputLabel>State</InputLabel>
                  <Select value={state} label="State" onChange={(e) => handleStateChange(e.target.value)}>
                    {uniqueStates.length > 0 ? (
                      uniqueStates.map(st => (
                        <MenuItem key={st} value={st}>{st}</MenuItem>
                      ))
                    ) : (
                      <MenuItem value="" disabled>No States Found</MenuItem>
                    )}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={3}>
                <FormControl fullWidth size="small" required>
                  <InputLabel>City</InputLabel>
                  <Select value={city} label="City" onChange={(e) => setCity(e.target.value)}>
                    {activeCitiesForState.length > 0 ? (
                      activeCitiesForState.map(c => (
                        <MenuItem key={c._id} value={c.cityName}>{c.cityName}</MenuItem>
                      ))
                    ) : (
                      <MenuItem value="" disabled>No Active Cities</MenuItem>
                    )}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField label="Pincode" value={pincode} onChange={(e) => setPincode(e.target.value)} fullWidth size="small" required />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField label="Valid Empanelment Upto" type="date" value={validUpto} onChange={(e) => setValidUpto(e.target.value)} fullWidth size="small" required InputLabelProps={{ shrink: true }} />
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField label="Contact Person Name" value={contactName} onChange={(e) => setContactName(e.target.value)} fullWidth size="small" required />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="Official Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} fullWidth size="small" required />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="Contact numbers (Mobile/Desk)" value={phone} onChange={(e) => setPhone(e.target.value)} fullWidth size="small" required />
              </Grid>
            </Grid>

            <Divider sx={{ my: 3 }} />

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button type="button" variant="outlined" color="primary" startIcon={<Clear />} size="small" sx={{ borderRadius: 1 }}>
                Reset Details
              </Button>
              <Button type="submit" variant="contained" color="secondary" startIcon={<Save />} size="small" sx={{ borderRadius: 1, px: 3.5 }}>
                Save Empanelled Hospital
              </Button>
            </Box>
          </form>
        </CardContent>
      </Card>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)}>
          Facility record successfully logged inside Hospital Master directory.
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 3. APPROVE/REJECT REQUEST PAGE ───────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const ApproveRejectPage = () => {
  const [requests, setRequests] = useState([
    {
      id: 'REQ-1002',
      empId: '100234',
      name: 'Rahul Verma',
      designation: 'Senior Systems Engineer',
      type: 'Health Checkup',
      hospital: 'Fortis Gurugram',
      amount: 4500,
      date: '2026-05-25',
      status: 'PENDING',
      priority: 'HIGH',
      summary: 'Annual preventive health assessment. Includes blood panels, ECG, and general physical examination.',
      attachments: [{ name: 'health_package_invoice.pdf', size: '1.2 MB' }]
    },
    {
      id: 'REQ-1005',
      empId: '100789',
      name: 'Neha Gupta',
      designation: 'Technical Lead',
      type: 'Medical Bill Reimburse',
      hospital: 'Max Saket',
      amount: 8500,
      date: '2026-05-24',
      status: 'PENDING',
      priority: 'HIGH',
      summary: 'Emergency treatment for acute gastroenteritis. Claim covers laboratory investigations and IV fluid administration.',
      attachments: [{ name: 'max_hospital_discharge_summary.pdf', size: '3.4 MB' }, { name: 'pharmacy_receipt_max.pdf', size: '840 KB' }]
    },
    {
      id: 'REQ-0994',
      empId: '100112',
      name: 'Vikram Singh',
      designation: 'Assistant Manager',
      type: 'Lab Report Review',
      hospital: 'Medanta Medicity',
      amount: 0,
      date: '2026-05-20',
      status: 'APPROVED',
      priority: 'MEDIUM',
      summary: 'Cardiology review and diagnostic lab report review (Lipid profile + HbA1c).',
      attachments: [{ name: 'medanta_lab_report.pdf', size: '2.1 MB' }]
    },
    {
      id: 'REQ-0991',
      empId: '100854',
      name: 'Priyanka Sen',
      designation: 'HR Coordinator',
      type: 'Medical Bill Reimburse',
      hospital: 'Apollo Indraprastha',
      amount: 12400,
      date: '2026-05-18',
      status: 'REJECTED',
      priority: 'LOW',
      summary: 'Claim rejected due to duplicate bill submission for outpatient dental consult.',
      attachments: [{ name: 'apollo_invoice_duplicate.pdf', size: '1.8 MB' }]
    },
    {
      id: 'REQ-0988',
      empId: '100902',
      name: 'Arjun Mehta',
      designation: 'Principal Architect',
      type: 'Health Checkup',
      hospital: 'Sir Ganga Ram Hospital',
      amount: 6000,
      date: '2026-05-15',
      status: 'UNDER REVIEW',
      priority: 'MEDIUM',
      summary: 'Executive health evaluation. Pending verification of original diagnostic invoices from SBU head.',
      attachments: [{ name: 'ganga_ram_health_invoice.pdf', size: '1.5 MB' }]
    }
  ]);

  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterHospital, setFilterHospital] = useState('ALL');
  const [filterDate, setFilterDate] = useState('');
  const [remarks, setRemarks] = useState('');
  const [selectedReq, setSelectedReq] = useState(null);

  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);

  const handleAction = (status) => {
    if (!selectedReq) return;
    setRequests(requests.map(r => r.id === selectedReq.id ? { ...r, status } : r));
    setToastMsg(`Application ${selectedReq.id} has been successfully updated to ${status.toLowerCase()}.`);
    setToastOpen(true);
    setSelectedReq(null);
    setRemarks('');
  };

  const handleExport = () => {
    setToastMsg("Exporting approval reports to Excel/PDF format...");
    setToastOpen(true);
  };

  // Stats Calculations
  const pendingRequestsCount = requests.filter(r => r.status === 'PENDING').length;
  const approvedTodayCount = requests.filter(r => r.status === 'APPROVED').length;
  const rejectedRequestsCount = requests.filter(r => r.status === 'REJECTED').length;
  const totalClaimsValue = requests.reduce((acc, curr) => acc + curr.amount, 0);

  // Categorized List filters
  const filteredRequests = requests.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(search.toLowerCase()) ||
                          r.empId.includes(search) ||
                          r.id.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = filterCategory === 'ALL' || r.type === filterCategory;
    const matchesStatus = filterStatus === 'ALL' || r.status === filterStatus;
    const matchesHospital = filterHospital === 'ALL' || r.hospital === filterHospital;
    const matchesDate = !filterDate || r.date === filterDate;
    return matchesSearch && matchesCategory && matchesStatus && matchesHospital && matchesDate;
  });

  return (
    <DashboardLayout title="Reimbursement & Checkup Approval Panel">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        
        {/* 1. TOP HERO SECTION */}
        <Box
          sx={{
            background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)',
            borderRadius: 3,
            p: { xs: 3, md: 4 },
            color: '#FFFFFF',
            boxShadow: '0 8px 32px 0 rgba(10, 30, 54, 0.15)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            gap: 2,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Subtle Glow Effect */}
          <Box
            sx={{
              position: 'absolute',
              top: '-50%',
              right: '-20%',
              width: '300px',
              height: '300px',
              background: 'radial-gradient(circle, rgba(0, 128, 128, 0.25) 0%, rgba(0,0,0,0) 70%)',
              pointerEvents: 'none',
            }}
          />

          <Box>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
              <ArrowBack sx={{ fontSize: 18, color: 'rgba(255,255,255,0.6)', cursor: 'pointer', '&:hover': { color: '#fff' } }} onClick={() => alert("Navigating back to master control panel...")} />
              <Typography variant="h5" sx={{ fontWeight: 800, tracking: '-0.5px' }}>
                HR Approval Center
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
              Manage employee reimbursement and health checkup approvals
            </Typography>
          </Box>

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems={{ xs: 'flex-start', sm: 'center' }}>
            <Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', display: 'block', textTransform: 'uppercase', fontWeight: 700, letterSpacing: 0.5 }}>
                Pending Queue
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#F39C12' }}>
                {pendingRequestsCount} Request{pendingRequestsCount !== 1 ? 's' : ''}
              </Typography>
            </Box>

            <Divider orientation="vertical" flexItem sx={{ display: { xs: 'none', md: 'block' }, borderColor: 'rgba(255,255,255,0.1)' }} />

            <Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', display: 'block', textTransform: 'uppercase', fontWeight: 700, letterSpacing: 0.5 }}>
                Current Date
              </Typography>
              <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                <Event sx={{ fontSize: 14 }} />
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                </Typography>
              </Stack>
            </Box>

            <Box
              sx={{
                bgcolor: 'rgba(46, 204, 113, 0.1)',
                border: '1px solid rgba(46, 204, 113, 0.3)',
                borderRadius: 2,
                px: 1.5,
                py: 0.5,
                display: 'flex',
                alignItems: 'center',
                gap: 1
              }}
            >
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  bgcolor: '#2ECC71',
                  borderRadius: '50%',
                  animation: 'pulse 1.8s infinite ease-in-out',
                  '@keyframes pulse': {
                    '0%': { transform: 'scale(0.95)', boxShadow: '0 0 0 0 rgba(46, 204, 113, 0.7)' },
                    '70%': { transform: 'scale(1.1)', boxShadow: '0 0 0 5px rgba(46, 204, 113, 0)' },
                    '100%': { transform: 'scale(0.95)', boxShadow: '0 0 0 0 rgba(46, 204, 113, 0)' }
                  }
                }}
              />
              <Typography variant="caption" sx={{ color: '#2ECC71', fontWeight: 700, letterSpacing: 0.5, textTransform: 'uppercase' }}>
                System Operational
              </Typography>
            </Box>
          </Stack>
        </Box>

        {/* 2. STATISTICS CARDS */}
        <Grid container spacing={3}>
          {[
            {
              title: 'Pending Requests',
              value: pendingRequestsCount,
              icon: <HourglassEmpty sx={{ fontSize: 24, color: '#D35400' }} />,
              color: '#FEF9E7',
              borderColor: 'rgba(211, 84, 0, 0.15)',
              trend: 'Requires Action',
              trendColor: '#D35400'
            },
            {
              title: 'Approved Today',
              value: approvedTodayCount,
              icon: <CheckCircle sx={{ fontSize: 24, color: '#27AE60' }} />,
              color: '#E8F8F5',
              borderColor: 'rgba(39, 174, 96, 0.15)',
              trend: 'Live updates',
              trendColor: '#27AE60'
            },
            {
              title: 'Rejected Requests',
              value: rejectedRequestsCount,
              icon: <Cancel sx={{ fontSize: 24, color: '#C0392B' }} />,
              color: '#FADBD8',
              borderColor: 'rgba(192, 57, 43, 0.15)',
              trend: 'Audited log',
              trendColor: '#C0392B'
            },
            {
              title: 'Total Claims Value',
              value: totalClaimsValue > 0 ? formatCurrency(totalClaimsValue) : 'N/A',
              icon: <AccountBalanceWallet sx={{ fontSize: 24, color: '#008080' }} />,
              color: '#E0F2F1',
              borderColor: 'rgba(0, 128, 128, 0.15)',
              trend: 'Cumulative Ledger',
              trendColor: '#008080'
            }
          ].map((card, idx) => (
            <Grid item xs={12} sm={6} xl={3} key={idx}>
              <Card
                variant="outlined"
                sx={{
                  borderRadius: 3,
                  borderColor: 'rgba(0,0,0,0.08)',
                  boxShadow: '0 2px 12px rgba(0,0,0,0.02)',
                  transition: 'transform 0.22s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.22s ease',
                  '&:hover': {
                    transform: 'translateY(-5px)',
                    boxShadow: '0 12px 28px rgba(10,30,54,0.06)'
                  }
                }}
              >
                <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                      {card.title}
                    </Typography>
                    <Box
                      sx={{
                        width: 42,
                        height: 42,
                        borderRadius: 2.5,
                        bgcolor: card.color,
                        border: `1px solid ${card.borderColor}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {card.icon}
                    </Box>
                  </Stack>
                  
                  <Typography variant="h4" sx={{ fontWeight: 800, mb: 1, letterSpacing: '-1px', color: '#0A1E36' }}>
                    {card.value}
                  </Typography>

                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <TrendingUp sx={{ fontSize: 13, color: card.trendColor }} />
                    <Typography variant="caption" sx={{ color: card.trendColor, fontWeight: 700 }}>
                      {card.trend}
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* 3. SEARCH + FILTER BAR */}
        <Card
          variant="outlined"
          sx={{
            borderRadius: 3,
            borderColor: 'rgba(0,0,0,0.08)',
            boxShadow: '0 2px 12px rgba(0,0,0,0.02)',
            bgcolor: '#FFFFFF',
            p: 2.5
          }}
        >
          <Grid container spacing={2} alignItems="center">
            
            {/* Search field */}
            <Grid item xs={12} md={3.5}>
              <TextField
                fullWidth
                placeholder="Search by ID, name, or employee code..."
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
              />
            </Grid>

            {/* Category Dropdown */}
            <Grid item xs={6} sm={4} md={1.7}>
              <FormControl fullWidth size="small">
                <InputLabel sx={{ fontSize: '0.85rem' }}>Category</InputLabel>
                <Select
                  value={filterCategory}
                  label="Category"
                  onChange={(e) => setFilterCategory(e.target.value)}
                  sx={{ fontSize: '0.82rem' }}
                >
                  <MenuItem value="ALL" sx={{ fontSize: '0.82rem' }}>All Categories</MenuItem>
                  <MenuItem value="Health Checkup" sx={{ fontSize: '0.82rem' }}>Health Checkup</MenuItem>
                  <MenuItem value="Medical Bill Reimburse" sx={{ fontSize: '0.82rem' }}>Medical Bill</MenuItem>
                  <MenuItem value="Lab Report Review" sx={{ fontSize: '0.82rem' }}>Lab Report</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            {/* Status Dropdown */}
            <Grid item xs={6} sm={4} md={1.7}>
              <FormControl fullWidth size="small">
                <InputLabel sx={{ fontSize: '0.85rem' }}>Status</InputLabel>
                <Select
                  value={filterStatus}
                  label="Status"
                  onChange={(e) => setFilterStatus(e.target.value)}
                  sx={{ fontSize: '0.82rem' }}
                >
                  <MenuItem value="ALL" sx={{ fontSize: '0.82rem' }}>All Statuses</MenuItem>
                  <MenuItem value="PENDING" sx={{ fontSize: '0.82rem' }}>Pending</MenuItem>
                  <MenuItem value="APPROVED" sx={{ fontSize: '0.82rem' }}>Approved</MenuItem>
                  <MenuItem value="REJECTED" sx={{ fontSize: '0.82rem' }}>Rejected</MenuItem>
                  <MenuItem value="UNDER REVIEW" sx={{ fontSize: '0.82rem' }}>Under Review</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            {/* Hospital Dropdown */}
            <Grid item xs={6} sm={4} md={1.7}>
              <FormControl fullWidth size="small">
                <InputLabel sx={{ fontSize: '0.85rem' }}>Hospital</InputLabel>
                <Select
                  value={filterHospital}
                  label="Hospital"
                  onChange={(e) => setFilterHospital(e.target.value)}
                  sx={{ fontSize: '0.82rem' }}
                >
                  <MenuItem value="ALL" sx={{ fontSize: '0.82rem' }}>All Hospitals</MenuItem>
                  <MenuItem value="Fortis Gurugram" sx={{ fontSize: '0.82rem' }}>Fortis Gurugram</MenuItem>
                  <MenuItem value="Max Saket" sx={{ fontSize: '0.82rem' }}>Max Saket</MenuItem>
                  <MenuItem value="Medanta Medicity" sx={{ fontSize: '0.82rem' }}>Medanta Medicity</MenuItem>
                  <MenuItem value="Sir Ganga Ram Hospital" sx={{ fontSize: '0.82rem' }}>Sir Ganga Ram</MenuItem>
                  <MenuItem value="Apollo Indraprastha" sx={{ fontSize: '0.82rem' }}>Apollo Delhi</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            {/* Date Input */}
            <Grid item xs={6} sm={6} md={1.7}>
              <TextField
                fullWidth
                type="date"
                size="small"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ '& .MuiInputBase-input': { fontSize: '0.82rem' } }}
              />
            </Grid>

            {/* Export Report button */}
            <Grid item xs={12} sm={6} md={1.7}>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<FileDownload sx={{ fontSize: 16 }} />}
                onClick={handleExport}
                sx={{
                  height: 38,
                  borderColor: 'rgba(10,30,54,0.15)',
                  color: '#0A3D62',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  textTransform: 'none',
                  '&:hover': {
                    borderColor: '#0A3D62',
                    bgcolor: 'rgba(10,61,98,0.02)'
                  }
                }}
              >
                Export
              </Button>
            </Grid>

          </Grid>
        </Card>

        {/* 4. REDESIGNED TABLE */}
        <Card
          variant="outlined"
          sx={{
            borderRadius: 3,
            borderColor: 'rgba(0,0,0,0.08)',
            boxShadow: '0 2px 12px rgba(0,0,0,0.02)',
            bgcolor: '#FFFFFF',
            overflow: 'hidden'
          }}
        >
          <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <FilterList sx={{ color: '#0A3D62', fontSize: 18 }} />
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>
                Application Evaluation List
              </Typography>
            </Stack>
            <Chip
              label={`${filteredRequests.length} Record${filteredRequests.length !== 1 ? 's' : ''} Found`}
              size="small"
              sx={{ bgcolor: '#F4F6F7', color: '#2C3E50', fontWeight: 600, fontSize: '0.72rem' }}
            />
          </Box>

          <TableContainer sx={{ maxHeight: 520, overflow: 'auto' }}>
            <Table size="medium" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ bgcolor: '#0A1E36', color: '#FFFFFF', fontWeight: 700, py: 1.5, fontSize: '0.78rem' }}>Request ID</TableCell>
                  <TableCell sx={{ bgcolor: '#0A1E36', color: '#FFFFFF', fontWeight: 700, py: 1.5, fontSize: '0.78rem' }}>Employee</TableCell>
                  <TableCell sx={{ bgcolor: '#0A1E36', color: '#FFFFFF', fontWeight: 700, py: 1.5, fontSize: '0.78rem' }}>Category</TableCell>
                  <TableCell sx={{ bgcolor: '#0A1E36', color: '#FFFFFF', fontWeight: 700, py: 1.5, fontSize: '0.78rem' }}>Hospital</TableCell>
                  <TableCell sx={{ bgcolor: '#0A1E36', color: '#FFFFFF', fontWeight: 700, py: 1.5, fontSize: '0.78rem' }}>Amount</TableCell>
                  <TableCell sx={{ bgcolor: '#0A1E36', color: '#FFFFFF', fontWeight: 700, py: 1.5, fontSize: '0.78rem' }}>Date</TableCell>
                  <TableCell sx={{ bgcolor: '#0A1E36', color: '#FFFFFF', fontWeight: 700, py: 1.5, fontSize: '0.78rem' }}>Status</TableCell>
                  <TableCell sx={{ bgcolor: '#0A1E36', color: '#FFFFFF', fontWeight: 700, py: 1.5, fontSize: '0.78rem' }}>Priority</TableCell>
                  <TableCell align="center" sx={{ bgcolor: '#0A1E36', color: '#FFFFFF', fontWeight: 700, py: 1.5, fontSize: '0.78rem' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredRequests.length > 0 ? (
                  filteredRequests.map((req) => (
                    <TableRow
                      key={req.id}
                      hover
                      sx={{
                        '&:hover': { bgcolor: 'rgba(10,61,98,0.015)' },
                        transition: 'background-color 0.15s ease',
                        cursor: 'pointer'
                      }}
                      onClick={() => setSelectedReq(req)}
                    >
                      {/* Req ID */}
                      <TableCell sx={{ fontWeight: 700, color: '#0A3D62', fontSize: '0.8rem' }}>
                        {req.id}
                      </TableCell>

                      {/* Employee initials avatar and stacking details */}
                      <TableCell>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Avatar
                            sx={{
                              width: 32,
                              height: 32,
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              bgcolor: req.status === 'APPROVED' ? '#27AE60' : req.status === 'PENDING' ? '#D35400' : req.status === 'REJECTED' ? '#C0392B' : '#008080',
                              color: '#fff'
                            }}
                          >
                            {req.name.split(' ').map(n => n[0]).join('')}
                          </Avatar>
                          <Box>
                            <Typography sx={{ fontWeight: 700, color: '#2C3E50', fontSize: '0.82rem', lineHeight: 1.2 }}>
                              {req.name}
                            </Typography>
                            <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
                              {req.designation || 'Specialist'} • ID: #{req.empId}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>

                      {/* Category */}
                      <TableCell sx={{ fontSize: '0.8rem', color: '#34495E', fontWeight: 500 }}>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <People sx={{ fontSize: 13, color: '#7F8C8D' }} />
                          <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>{req.type}</Typography>
                        </Stack>
                      </TableCell>

                      {/* Hospital */}
                      <TableCell sx={{ fontSize: '0.8rem', color: '#34495E' }}>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <LocalHospital sx={{ fontSize: 13, color: '#E74C3C' }} />
                          <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>{req.hospital}</Typography>
                        </Stack>
                      </TableCell>

                      {/* Amount */}
                      <TableCell sx={{ fontWeight: 800, color: '#2C3E50', fontSize: '0.82rem' }}>
                        {req.amount > 0 ? formatCurrency(req.amount) : (
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontStyle: 'italic', fontWeight: 500 }}>Nil/Review</Typography>
                        )}
                      </TableCell>

                      {/* Date */}
                      <TableCell sx={{ fontSize: '0.8rem', color: '#7F8C8D' }}>
                        {new Date(req.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </TableCell>

                      {/* Status */}
                      <TableCell>
                        <Chip
                          label={req.status}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '0.66rem',
                            fontWeight: 800,
                            bgcolor: req.status === 'APPROVED' ? '#E8F8F5' : req.status === 'PENDING' ? '#FEF9E7' : req.status === 'REJECTED' ? '#FADBD8' : '#EBF5FB',
                            color: req.status === 'APPROVED' ? '#1E8449' : req.status === 'PENDING' ? '#B7770D' : req.status === 'REJECTED' ? '#C0392B' : '#2980B9',
                            borderRadius: 1.5,
                            border: '1px solid',
                            borderColor: req.status === 'APPROVED' ? 'rgba(30,132,73,0.1)' : req.status === 'PENDING' ? 'rgba(183,119,13,0.1)' : req.status === 'REJECTED' ? 'rgba(192,57,43,0.1)' : 'rgba(41,128,185,0.1)'
                          }}
                        />
                      </TableCell>

                      {/* Priority Badge */}
                      <TableCell>
                        <Chip
                          label={req.priority || 'MEDIUM'}
                          size="small"
                          sx={{
                            height: 18,
                            fontSize: '0.62rem',
                            fontWeight: 700,
                            bgcolor: (req.priority || 'MEDIUM') === 'HIGH' ? '#FDEDEC' : (req.priority || 'MEDIUM') === 'MEDIUM' ? '#FDF2E9' : '#F2F4F4',
                            color: (req.priority || 'MEDIUM') === 'HIGH' ? '#C0392B' : (req.priority || 'MEDIUM') === 'MEDIUM' ? '#D35400' : '#7F8C8D',
                            borderRadius: 1,
                          }}
                        />
                      </TableCell>

                      {/* Actions */}
                      <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="contained"
                          size="small"
                          startIcon={<Visibility sx={{ fontSize: 13 }} />}
                          onClick={() => setSelectedReq(req)}
                          sx={{
                            py: 0.5,
                            px: 1.5,
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            bgcolor: '#0A3D62',
                            borderRadius: 1.5,
                            textTransform: 'none',
                            '&:hover': { bgcolor: '#0056B3' }
                          }}
                        >
                          Evaluate
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                      <HelpOutlined sx={{ fontSize: 36, color: '#BDC3C7', mb: 1 }} />
                      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
                        No records match the active criteria.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>

        {/* 5. DYNAMIC EVALUATION DRAWERS MODAL */}
        <Drawer
          anchor="right"
          open={Boolean(selectedReq)}
          onClose={() => { setSelectedReq(null); setRemarks(''); }}
          PaperProps={{
            sx: {
              width: { xs: '100%', sm: 460 },
              borderLeft: '1px solid rgba(0,0,0,0.08)',
              boxShadow: '-8px 0 32px rgba(10,30,54,0.1)'
            }
          }}
        >
          {selectedReq && (
            <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#FFFFFF' }}>
              
              {/* Drawer Title Header */}
              <Box sx={{ bgcolor: '#0A1E36', color: '#FFFFFF', px: 3, py: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="subtitle2" sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: 0.5 }}>
                    Claim Review Console
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    Evaluate: {selectedReq.id}
                  </Typography>
                </Box>
                <IconButton size="small" onClick={() => { setSelectedReq(null); setRemarks(''); }} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.08)', '&:hover': { bgcolor: 'rgba(255,255,255,0.15)' } }}>
                  <Close sx={{ fontSize: 16 }} />
                </IconButton>
              </Box>

              {/* Drawer Content Panel Body */}
              <Box sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
                
                {/* 1. Applicant Specs Card */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, pb: 3.5, borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                  <Avatar
                    sx={{
                      width: 54,
                      height: 54,
                      fontSize: '1.25rem',
                      fontWeight: 700,
                      bgcolor: '#0056B3',
                      color: '#fff',
                      boxShadow: '0 4px 10px rgba(0,86,179,0.15)'
                    }}
                  >
                    {selectedReq.name.split(' ').map(n => n[0]).join('')}
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#2C3E50' }}>
                      {selectedReq.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                      {selectedReq.designation || 'Engineer'} • Unit OPS
                    </Typography>
                    <Typography variant="caption" sx={{ bgcolor: '#F4F6F7', px: 1, py: 0.25, borderRadius: 1, color: '#7F8C8D', fontWeight: 600, display: 'inline-block', mt: 0.5 }}>
                      Emp ID: #{selectedReq.empId}
                    </Typography>
                  </Box>
                </Box>

                {/* 2. Medical Summary */}
                <Box sx={{ mt: 3 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0A3D62', mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <LocalHospital sx={{ fontSize: 15, color: '#E74C3C' }} /> Treatment Summary
                  </Typography>
                  <Box sx={{ p: 2, bgcolor: '#F9FAFB', borderRadius: 2.5, border: '1px solid rgba(0,0,0,0.04)' }}>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5, fontSize: '0.82rem' }}>
                      {selectedReq.summary || 'Employee requested corporate health checkup/reimbursement benefits. Diagnostic assessment at certified empaneled medical facility.'}
                    </Typography>
                  </Box>
                </Box>

                {/* 3. Claims Ledger Invoice Items */}
                <Box sx={{ mt: 3.5 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0A3D62', mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Receipt sx={{ fontSize: 15, color: '#008080' }} /> Ledger Invoices & Attachments
                  </Typography>
                  
                  <Box sx={{ p: 2, bgcolor: '#F9FAFB', borderRadius: 2.5, border: '1px solid rgba(0,0,0,0.04)', mb: 2 }}>
                    <Stack spacing={1}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="caption" color="text.secondary">Facility Consultation Fees</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>{selectedReq.amount > 0 ? formatCurrency(selectedReq.amount * 0.7) : 'N/A'}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="caption" color="text.secondary">Diagnostic Pathology & Scans</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>{selectedReq.amount > 0 ? formatCurrency(selectedReq.amount * 0.2) : 'N/A'}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="caption" color="text.secondary">Consumables & Admin Charges</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>{selectedReq.amount > 0 ? formatCurrency(selectedReq.amount * 0.1) : 'N/A'}</Typography>
                      </Box>
                      <Divider sx={{ my: 0.5 }} />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" sx={{ fontWeight: 800, color: '#0A3D62' }}>Subtotal Value</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 800, color: '#C0392B' }}>{selectedReq.amount > 0 ? formatCurrency(selectedReq.amount) : 'N/A'}</Typography>
                      </Box>
                    </Stack>
                  </Box>

                  {/* Attachment File lists */}
                  <Stack spacing={1.5}>
                    {(selectedReq.attachments || [{ name: 'medical_invoice.pdf', size: '1.5 MB' }]).map((file, idx) => (
                      <Paper
                        key={idx}
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          borderRadius: 2,
                          bgcolor: '#FFFFFF',
                          borderColor: 'rgba(0,0,0,0.06)'
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <FilePresent sx={{ color: '#0056B3', fontSize: 22 }} />
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem', color: '#2C3E50', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {file.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {file.size}
                            </Typography>
                          </Box>
                        </Box>
                        <Tooltip title="Preview PDF Attachment">
                          <IconButton
                            size="small"
                            sx={{ color: '#0056B3', bgcolor: 'rgba(0,86,179,0.05)', '&:hover': { bgcolor: 'rgba(0,86,179,0.1)' } }}
                            onClick={() => alert(`Simulating invoice PDF rendering drawer for: ${file.name}`)}
                          >
                            <OpenInNew sx={{ fontSize: 13 }} />
                          </IconButton>
                        </Tooltip>
                      </Paper>
                    ))}
                  </Stack>
                </Box>

                {/* 4. Review Remarks Box */}
                <Box sx={{ mt: 3.5 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0A3D62', mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <ReportProblem sx={{ fontSize: 15, color: '#D35400' }} /> Audit Evaluation Remarks
                  </Typography>
                  <TextField
                    fullWidth
                    label="HR Auditor Remarks"
                    placeholder="Provide audit notes, query flags, or approval reasons..."
                    multiline
                    rows={4}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    size="small"
                    required
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Box>

              </Box>

              {/* Drawer Action Bottom Section Bar */}
              <Box sx={{ px: 3, py: 2.5, borderTop: '1px solid rgba(0,0,0,0.06)', bgcolor: '#F9FAFB' }}>
                <Grid container spacing={2}>
                  
                  {/* Reject Request */}
                  <Grid item xs={4}>
                    <Button
                      fullWidth
                      variant="outlined"
                      color="error"
                      onClick={() => handleAction('REJECTED')}
                      sx={{
                        py: 1,
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        textTransform: 'none',
                        borderRadius: 2,
                        borderColor: 'rgba(192,57,43,0.3)',
                        '&:hover': { bgcolor: '#FDEDEC', borderColor: '#C0392B' }
                      }}
                    >
                      Reject
                    </Button>
                  </Grid>

                  {/* Request Clarification (Under Review) */}
                  <Grid item xs={4}>
                    <Button
                      fullWidth
                      variant="outlined"
                      onClick={() => handleAction('UNDER REVIEW')}
                      sx={{
                        py: 1,
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        textTransform: 'none',
                        borderRadius: 2,
                        color: '#2980B9',
                        borderColor: 'rgba(41,128,185,0.3)',
                        '&:hover': { bgcolor: '#EBF5FB', borderColor: '#2980B9' }
                      }}
                    >
                      Clarify
                    </Button>
                  </Grid>

                  {/* Approve Request */}
                  <Grid item xs={4}>
                    <Button
                      fullWidth
                      variant="contained"
                      onClick={() => handleAction('APPROVED')}
                      sx={{
                        py: 1,
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        textTransform: 'none',
                        borderRadius: 2,
                        bgcolor: '#27AE60',
                        '&:hover': { bgcolor: '#219653' }
                      }}
                    >
                      Approve
                    </Button>
                  </Grid>

                </Grid>
              </Box>

            </Box>
          )}
        </Drawer>

      </Box>

      {/* Dynamic Alerts Toast */}
      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" variant="filled" onClose={() => setToastOpen(false)} sx={{ fontWeight: 600 }}>
          {toastMsg}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 4. UPLOAD BILL PAGE ──────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const UploadBillPage = () => {
  const [file, setFile] = useState(null);
  const [category, setCategory] = useState('MEDICAL_BILL');
  const [amount, setAmount] = useState('');
  const [uploading, setUploading] = useState(false);

  const [claims, setClaims] = useState([
    { _id: '1', filename: 'prescription-sample.pdf', filetype: 'application/pdf', claimAmount: 4500, claimType: 'PRESCRIPTION', status: 'PENDING', uploadDate: new Date() },
    { _id: '2', filename: 'dental-bill-2026.png', filetype: 'image/png', claimAmount: 8500, claimType: 'MEDICAL_BILL', status: 'APPROVED', uploadDate: new Date() },
  ]);

  const [toastOpen, setToastOpen] = useState(false);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    await new Promise(r => setTimeout(r, 1200)); // simulate delay
    
    setClaims([{
      _id: Date.now().toString(),
      filename: file.name,
      filetype: file.type,
      claimAmount: parseFloat(amount) || 0,
      claimType: category,
      status: 'PENDING',
      uploadDate: new Date()
    }, ...claims]);

    setUploading(false);
    setFile(null);
    setAmount('');
    setToastOpen(true);
  };

  return (
    <DashboardLayout title="Employee Reimbursement Bills Upload Hub">
      <Grid container spacing={3}>
        {/* FILE UPLOAD INPUT MODULE */}
        <Grid item xs={12} md={5}>
          <Card variant="outlined">
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                Invoice & Attachment Upload
              </Typography>
            </Box>
            <CardContent sx={{ p: 3 }}>
              <form onSubmit={handleUploadSubmit}>
                
                {/* File picker */}
                <Box sx={{ p: 3, border: '2px dashed #BDC3C7', borderRadius: 1, textAlign: 'center', bgcolor: '#F9FAFB', cursor: 'pointer', mb: 2.5 }}>
                  <input type="file" id="file-picker-input" style={{ display: 'none' }} onChange={handleFileChange} accept=".pdf,.png,.jpg,.jpeg" />
                  <label htmlFor="file-picker-input" style={{ cursor: 'pointer', display: 'block' }}>
                    <CloudUpload sx={{ fontSize: 36, color: '#7F8C8D', mb: 1 }} />
                    {file ? (
                      <Typography variant="body2" fontWeight={600} color="#0A3D62">
                        {file.name} ({Math.round(file.size / 1024)} KB)
                      </Typography>
                    ) : (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Click here to select healthcare claim file (PDF/JPEG up to 5MB)
                      </Typography>
                    )}
                  </label>
                </Box>

                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={12}>
                    <FormControl fullWidth size="small" required>
                      <InputLabel>Claim Document Category</InputLabel>
                      <Select value={category} label="Claim Document Category" onChange={(e) => setCategory(e.target.value)}>
                        <MenuItem value="PRESCRIPTION">Doctor Prescription</MenuItem>
                        <MenuItem value="MEDICAL_BILL">Medical Invoice Bill</MenuItem>
                        <MenuItem value="LAB_REPORT">Lab Diagnostics Report</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}>
                    <TextField label="Claim Value (INR)" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} fullWidth size="small" required placeholder="Specify invoice value..." />
                  </Grid>
                </Grid>

                <Button type="submit" fullWidth variant="contained" disabled={uploading || !file} sx={{ bgcolor: '#0A3D62', borderRadius: 1, py: 1, fontWeight: 700 }}>
                  {uploading ? 'Processing File...' : 'Submit Claim File'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </Grid>

        {/* SUBMITTED CLAIMS ARCHIVE TABLE */}
        <Grid item xs={12} md={7}>
          <Card variant="outlined">
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                Your Submitted Invoices & Receipts
              </Typography>
            </Box>
            <TableContainer component={Paper} elevation={0}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F4F6F7' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Attachment</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Category</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Value</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {claims.map((claim) => (
                    <TableRow key={claim._id} hover>
                      <TableCell sx={{ fontSize: '0.78rem', py: 0.8 }}>{new Date(claim.uploadDate).toLocaleDateString()}</TableCell>
                      <TableCell sx={{ fontSize: '0.78rem', fontWeight: 600, color: '#0056B3', py: 0.8 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <FilePresent sx={{ fontSize: 14 }} />
                          {claim.filename}
                        </Box>
                      </TableCell>
                      <TableCell><Chip label={claim.claimType} size="small" sx={{ fontSize: '0.62rem', height: 18, borderRadius: 1 }} /></TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{formatCurrency(claim.claimAmount)}</TableCell>
                      <TableCell sx={{ py: 0.8 }}>
                        <Chip
                          label={claim.status}
                          size="small"
                          sx={{
                            height: 18,
                            fontSize: '0.62rem',
                            fontWeight: 700,
                            bgcolor: claim.status === 'APPROVED' ? '#E8F8F5' : claim.status === 'PENDING' ? '#FEF9E7' : '#FADBD8',
                            color: claim.status === 'APPROVED' ? '#1E8449' : claim.status === 'PENDING' ? '#B7770D' : '#C0392B',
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
        <Alert severity="success" onClose={() => setToastOpen(false)}>
          Claim invoice uploaded successfully! Track status in side ledger.
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 5. FINANCE PREPARE BILL PAGE ─────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const PrepareBillPage = () => {
  const [billItems, setBillItems] = useState([
    { id: 1, desc: 'Consultation & Diagnostics Fees', submitted: 1500, admissible: 1500 },
    { id: 2, desc: 'Prescription Drugs (Empanelled Scale)', submitted: 3000, admissible: 2400 }, // deduction
    { id: 3, desc: 'Lab Tests (CBC, ECG Panel)', submitted: 4000, admissible: 4000 },
  ]);

  const [taxRate, setTaxRate] = useState(5);
  const [toastOpen, setToastOpen] = useState(false);

  const handleAdmissibleChange = (id, val) => {
    setBillItems(billItems.map(item => item.id === id ? { ...item, admissible: parseFloat(val) || 0 } : item));
  };

  const totalSubmitted = billItems.reduce((sum, item) => sum + item.submitted, 0);
  const totalAdmissible = billItems.reduce((sum, item) => sum + item.admissible, 0);
  const deductionAmount = totalSubmitted - totalAdmissible;
  const taxDeducted = (totalAdmissible * taxRate) / 100;
  const finalReimbursement = totalAdmissible - taxDeducted;

  const handleFinalize = () => {
    setToastOpen(true);
  };

  return (
    <DashboardLayout title="Finance Bill Preparation & Auditor Panel">
      <Grid container spacing={3}>
        {/* ITEM CALCULATION LEDGER SPREADSHEET */}
        <Grid item xs={12} md={8}>
          <Card variant="outlined">
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                Itemized Audit Spreadsheet: Employee #100234
              </Typography>
            </Box>
            <TableContainer component={Paper} elevation={0}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F4F6F7' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Item Description</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Submitted Amount</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Admissible Amount (Audit)</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Deduction</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {billItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell sx={{ fontWeight: 600, fontSize: '0.8rem' }}>{item.desc}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{formatCurrency(item.submitted)}</TableCell>
                      <TableCell>
                        <TextField
                          type="number"
                          value={item.admissible}
                          onChange={(e) => handleAdmissibleChange(item.id, e.target.value)}
                          size="small"
                          InputProps={{ sx: { height: 28, fontSize: '0.78rem', width: 120, fontWeight: 700 } }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#C0392B' }}>
                        {formatCurrency(item.submitted - item.admissible)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>

        {/* LEDGER SUMMARY BILL TICKET */}
        <Grid item xs={12} md={4}>
          <Card variant="outlined">
            <Box sx={{ bgcolor: '#0056B3', color: '#fff', p: 1.5, borderBottom: '2px solid #004085' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                Final Reimbursement Voucher Summary
              </Typography>
            </Box>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="caption" color="text.secondary">Total Submitted claims:</Typography>
                <Typography variant="body2" fontWeight={700}>{formatCurrency(totalSubmitted)}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="caption" color="text.secondary">Admissible audit value:</Typography>
                <Typography variant="body2" fontWeight={700} color="#1E8449">{formatCurrency(totalAdmissible)}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="caption" color="text.secondary">Audited Deductions:</Typography>
                <Typography variant="body2" fontWeight={700} color="#C0392B">{formatCurrency(deductionAmount)}</Typography>
              </Box>

              <Divider sx={{ my: 1.5 }} />

              <Grid container spacing={1.5} sx={{ mb: 2 }}>
                <Grid item xs={6} sx={{ display: 'flex', alignItems: 'center' }}>
                  <Typography variant="caption" color="text.secondary">TDS Deduction (%):</Typography>
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    type="number"
                    value={taxRate}
                    onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                    size="small"
                    InputProps={{ sx: { height: 26, fontSize: '0.78rem', fontWeight: 700 } }}
                  />
                </Grid>
              </Grid>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="caption" color="text.secondary">TDS Amount Value:</Typography>
                <Typography variant="body2" fontWeight={700} color="#C0392B">{formatCurrency(taxDeducted)}</Typography>
              </Box>

              <Divider sx={{ my: 1.5 }} />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', bgcolor: '#F4F6F7', p: 1, border: '1px solid #BDC3C7', mb: 3 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0A3D62' }}>Net Disbursed Amt:</Typography>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0A3D62' }}>{formatCurrency(finalReimbursement)}</Typography>
              </Box>

              <Button fullWidth variant="contained" color="secondary" onClick={handleFinalize} size="small" sx={{ py: 1, borderRadius: 1, fontWeight: 700 }}>
                Prepare & Issue Voucher
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)}>
          Reimbursement voucher finalized successfully and issued to treasury division.
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};
