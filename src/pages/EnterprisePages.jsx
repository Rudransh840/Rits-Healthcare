import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import cityService from '../services/cityService';
import hospitalService from '../services/hospitalService';
import { ClaimDetailsDialog } from '../components/ClaimTimeline';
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
  LinearProgress,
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
  AttachMoney,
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
  const [empDetails, setEmpDetails] = useState({
    name: authService.getName() || 'Rahul Verma',
    empNo: authService.getEmpNo() || '100234',
    designation: 'Senior Systems Engineer',
    sbu: authService.getSbu() || 'OPS',
    phoneNo: '',
  });

  const empNo = empDetails.empNo;
  const name = empDetails.name;
  const sbu = empDetails.sbu;

  const [mobile, setMobile] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [hospitalName, setHospitalName] = useState('');
  const [selectedHospitalId, setSelectedHospitalId] = useState('');
  const [hospitalsList, setHospitalsList] = useState([]);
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
    if (empNo) {
      fetchMe();
    }
  }, [empNo]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1. Fetch Profile Details
        const meRes = await apiClient.get('/api/auth/me');
        let currentMobile = '';
        if (meRes.data && meRes.data.employeeDetails) {
          const det = meRes.data.employeeDetails;
          setEmpDetails({
            name: det.name || '',
            empNo: det.empNo || '',
            designation: det.designation || '',
            sbu: det.sbu || det.department || '',
            phoneNo: det.phoneNo || '',
          });
          currentMobile = det.phoneNo || '';
          setMobile(currentMobile);
        }

        // 2. Fetch Hospitals List
        const hospRes = await apiClient.get('/api/hospitals');
        if (hospRes.data && Array.isArray(hospRes.data)) {
          setHospitalsList(hospRes.data);
          if (hospRes.data.length > 0) {
            const firstHosp = hospRes.data[0];
            setSelectedHospitalId(firstHosp.id);
            setHospitalName(firstHosp.hospital_name);
            setState(firstHosp.stateName || '');
            setCity(firstHosp.cityName || '');
          }
        }
      } catch (err) {
        console.error('Error fetching data for EHC Form:', err);
      }
    };
    fetchData();
  }, []);

  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastSeverity, setToastSeverity] = useState('success');

  const handleCheckboxChange = (idx) => {
    setDependants(dependants.map((dep, i) => i === idx ? { ...dep, selected: !dep.selected } : dep));
  };

  const handleHospitalChange = (e) => {
    const id = e.target.value;
    setSelectedHospitalId(id);
    const selectedHosp = hospitalsList.find(h => h.id === id);
    if (selectedHosp) {
      setHospitalName(selectedHosp.hospital_name);
      setState(selectedHosp.stateName || '');
      setCity(selectedHosp.cityName || '');
    }
  };

  const handleReset = () => {
    setMobile(empDetails.phoneNo || '');
    setDisclaimer(false);
    
    if (hospitalsList.length > 0) {
      const defaultHosp = hospitalsList[0];
      setSelectedHospitalId(defaultHosp.id);
      setHospitalName(defaultHosp.hospital_name);
      setState(defaultHosp.stateName || '');
      setCity(defaultHosp.cityName || '');
    } else {
      setSelectedHospitalId('');
      setHospitalName('');
      setState('');
      setCity('');
    }

    if (dependants && dependants.length > 0) {
      setDependants(dependants.map(d => ({ ...d, selected: false })));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!disclaimer) return;
    try {
      const selectedDependants = dependants.filter(d => d.selected).map(d => d.name);
      const res = await apiClient.post('/api/files/ehc-request', {
        hospital: hospitalName,
        hospitalId: selectedHospitalId,
        dependants: selectedDependants
      });
      setToastSeverity('success');
      setToastMsg(res.data.message || 'Executive Health Checkup request successfully registered and routed to HR division!');
      setToastOpen(true);
      handleReset();
    } catch (err) {
      console.error(err);
      setToastSeverity('error');
      setToastMsg(err.response?.data?.message || 'Server error occurred while submitting EHC request.');
      setToastOpen(true);
    }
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
                <TextField label="Designation" value={empDetails.designation} fullWidth size="small" disabled InputProps={{ sx: { bgcolor: '#F4F6F7' } }} />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField label="Current Division" value={sbu} fullWidth size="small" disabled InputProps={{ sx: { bgcolor: '#F4F6F7' } }} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Contact Mobile Number" value={mobile} onChange={(e) => setMobile(e.target.value)} fullWidth size="small" required />
              </Grid>
            </Grid>

            <Typography variant="subtitle2" color="#0A3D62" sx={{ mb: 1.5, fontWeight: 700, borderBottom: '1px solid #BDC3C7', pb: 0.5 }}>
              Hospital Information
            </Typography>

            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={4}>
                <TextField label="State" value={state} onChange={(e) => setState(e.target.value)} fullWidth size="small" required />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="City" value={city} onChange={(e) => setCity(e.target.value)} fullWidth size="small" required />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small" required>
                  <InputLabel>Empanelled Hospital Selector</InputLabel>
                  <Select 
                    value={selectedHospitalId} 
                    label="Empanelled Hospital Selector" 
                    onChange={handleHospitalChange}
                  >
                    {hospitalsList.map((h) => (
                      <MenuItem key={h.id} value={h.id}>
                        {h.hospital_name}
                      </MenuItem>
                    ))}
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
              <Button type="button" variant="outlined" color="primary" startIcon={<Clear />} onClick={handleReset} size="small" sx={{ borderRadius: 1 }}>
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
        <Alert severity={toastSeverity} onClose={() => setToastOpen(false)}>
          {toastMsg}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 2. ADD HOSPITAL PAGE ─────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const AddHospitalPage = () => {
  const [hospId, setHospId] = useState('');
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
  const [toastMsg, setToastMsg] = useState('');
  const [toastSeverity, setToastSeverity] = useState('success');

  // Dynamic Cities & States Loading Catalog
  const [citiesList, setCitiesList] = useState([]);

  const generateHospitalCode = async () => {
    try {
      const list = await hospitalService.getHospitals();
      let maxNum = 0;
      list.forEach(h => {
        if (h.hospital_code && h.hospital_code.startsWith('H')) {
          const num = parseInt(h.hospital_code.replace(/\D/g, ''), 10);
          if (!isNaN(num) && num > maxNum) {
            maxNum = num;
          }
        }
      });
      const nextNum = maxNum + 1;
      setHospId('H' + String(nextNum).padStart(3, '0'));
    } catch (err) {
      console.error('Error generating hospital code:', err);
      setHospId('H' + String(Math.floor(100 + Math.random() * 900)));
    }
  };

  useEffect(() => {
    generateHospitalCode();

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!hospName || !pincode) return;
    try {
      await hospitalService.createHospital({
        hospital_code: hospId,
        hospital_name: hospName,
        city_name: city,
        address: address,
        contact_person: contactName,
        email: email,
        phone: phone,
        valid_till: validUpto
      });

      setToastMsg('Facility record successfully logged inside Hospital Master directory.');
      setToastSeverity('success');
      setToastOpen(true);

      // Reset form
      setHospName('');
      setAddress('');
      setPincode('');
      setContactName('');
      setEmail('');
      setPhone('');
      setRemarks('');

      // Auto generate next code
      generateHospitalCode();
    } catch (err) {
      console.error(err);
      setToastMsg(err.message || 'Failed to add hospital.');
      setToastSeverity('error');
      setToastOpen(true);
    }
  };

  const handleReset = () => {
    setHospName('');
    setAddress('');
    setPincode('');
    setContactName('');
    setEmail('');
    setPhone('');
    setRemarks('');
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
                <TextField label="Hospital ID" value={hospId} fullWidth size="small" disabled InputProps={{ sx: { fontWeight: 700 } }} />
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
              <Button type="button" variant="outlined" color="primary" startIcon={<Clear />} onClick={handleReset} size="small" sx={{ borderRadius: 1 }}>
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
        <Alert severity={toastSeverity} onClose={() => setToastOpen(false)}>
          {toastMsg}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 2B. UPDATE HOSPITAL PAGE ─────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const UpdateHospitalPage = () => {
  const [hospitals, setHospitals] = useState([]);
  const [search, setSearch] = useState('');
  const [editingHospital, setEditingHospital] = useState(null);

  // Edit form states
  const [hospId, setHospId] = useState('');
  const [hospName, setHospName] = useState('');
  const [address, setAddress] = useState('');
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
  const [toastMsg, setToastMsg] = useState('');
  const [toastSeverity, setToastSeverity] = useState('success');

  const [citiesList, setCitiesList] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchHospitals = async () => {
    setLoading(true);
    try {
      const data = await hospitalService.getHospitals();
      setHospitals(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHospitals();

    const fetchCities = async () => {
      try {
        const data = await cityService.getCities();
        setCitiesList(data);
      } catch (err) {
        console.error(err);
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

  const uniqueStates = [...new Set(citiesList.map(c => c.stateName))].sort();
  const activeCitiesForState = citiesList
    .filter(c => c.stateName === state && c.status === 'ACTIVE')
    .sort((a, b) => a.cityName.localeCompare(b.cityName));

  const handleEditClick = (h) => {
    setEditingHospital(h);
    setHospId(h.hospital_code || '');
    setHospName(h.hospital_name || '');
    setAddress(h.address || '');
    setState(h.stateName || '');
    setCity(h.cityName || '');
    setPincode('110001'); // default standard pincode placeholder
    setContactName(h.contact_person || '');
    setEmail(h.email || '');
    setPhone(h.phone || '');
    setValidUpto(h.valid_till || '');
    setRemarks('');
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!hospName) return;
    try {
      await hospitalService.updateHospital(editingHospital.id, {
        hospital_code: hospId,
        hospital_name: hospName,
        city_name: city,
        address: address,
        contact_person: contactName,
        email: email,
        phone: phone,
        valid_till: validUpto
      });

      setToastMsg('Facility record successfully updated.');
      setToastSeverity('success');
      setToastOpen(true);
      setEditingHospital(null);
      fetchHospitals();
    } catch (err) {
      console.error(err);
      setToastMsg(err.message || 'Failed to update hospital.');
      setToastSeverity('error');
      setToastOpen(true);
    }
  };

  const filteredHospitals = hospitals.filter(h => {
    const term = search.toLowerCase();
    return (
      (h.hospital_code || '').toLowerCase().includes(term) ||
      (h.hospital_name || '').toLowerCase().includes(term) ||
      (h.cityName || '').toLowerCase().includes(term)
    );
  });

  return (
    <DashboardLayout title="Hospital Empanelment Directory Master">
      {editingHospital ? (
        <Card variant="outlined">
          <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #0056B3' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
              Edit Empanelled Healthcare Facility: {editingHospital.hospital_name}
            </Typography>
            <Button variant="outlined" color="inherit" size="small" onClick={() => setEditingHospital(null)} startIcon={<ArrowBack />} sx={{ fontSize: '0.75rem', py: 0.25 }}>
              Back to Directory
            </Button>
          </Box>
          <CardContent sx={{ p: 3 }}>
            <form onSubmit={handleUpdateSubmit}>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={3}>
                  <TextField label="Hospital ID" value={hospId} fullWidth size="small" disabled InputProps={{ sx: { fontWeight: 700 } }} />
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
                <Button type="button" variant="outlined" color="primary" onClick={() => setEditingHospital(null)} size="small" sx={{ borderRadius: 1 }}>
                  Cancel
                </Button>
                <Button type="submit" variant="contained" color="secondary" startIcon={<Save />} size="small" sx={{ borderRadius: 1, px: 3.5 }}>
                  Update Hospital
                </Button>
              </Box>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card variant="outlined">
          <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #0056B3' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
              Empanelled Hospital Directory Master Ledger
            </Typography>
          </Box>
          <CardContent sx={{ p: 2.5 }}>
            <TextField
              placeholder="Search by Hospital ID, Name, or City..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              size="small"
              fullWidth
              sx={{ mb: 2.5 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search sx={{ color: 'text.secondary', fontSize: 18 }} />
                  </InputAdornment>
                ),
              }}
            />
            {loading ? (
              <LinearProgress sx={{ my: 2 }} />
            ) : (
              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #BDC3C7', borderRadius: 1 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#F4F6F7' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Hospital ID</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Hospital Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>City</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Contact Person</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Valid Till</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="center">Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredHospitals.map(h => (
                      <TableRow key={h.id} hover>
                        <TableCell sx={{ fontWeight: 700 }}>{h.hospital_code}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{h.hospital_name}</TableCell>
                        <TableCell>{h.cityName}</TableCell>
                        <TableCell>{h.contact_person || 'N/A'}</TableCell>
                        <TableCell>{h.valid_till || 'N/A'}</TableCell>
                        <TableCell align="center">
                          <Button variant="contained" color="secondary" size="small" onClick={() => handleEditClick(h)} sx={{ py: 0.5 }}>
                            Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredHospitals.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                          No records match the search parameters.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      )}

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity={toastSeverity} onClose={() => setToastOpen(false)}>
          {toastMsg}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 2C. UPDATE HOSPITAL RATES PAGE ───────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const UpdateHospitalRatesPage = () => {
  const [hospitals, setHospitals] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedHospital, setSelectedHospital] = useState(null);

  // Rate editor states (verified matching the actual MySQL schema)
  const [consultationCharges, setConsultationCharges] = useState(0);
  const [examinationCharges, setExaminationCharges] = useState(0);
  const [packageRates, setPackageRates] = useState(0);
  const [otherConfiguredServices, setOtherConfiguredServices] = useState(0);

  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastSeverity, setToastSeverity] = useState('success');
  const [loading, setLoading] = useState(false);

  const fetchHospitals = async () => {
    setLoading(true);
    try {
      const data = await hospitalService.getHospitals();
      setHospitals(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHospitals();
  }, []);

  const handleManageRatesClick = async (h) => {
    setSelectedHospital(h);
    try {
      const rates = await hospitalService.getRates(h.id);
      setConsultationCharges(rates.consultation_charges || 0);
      setExaminationCharges(rates.examination_charges || 0);
      setPackageRates(rates.package_rates || 0);
      setOtherConfiguredServices(rates.other_configured_services || 0);
    } catch (err) {
      console.error(err);
      setConsultationCharges(500);
      setExaminationCharges(1500);
      setPackageRates(5000);
      setOtherConfiguredServices(1000);
    }
  };

  const handleRatesSubmit = async (e) => {
    e.preventDefault();
    try {
      await hospitalService.updateRates(selectedHospital.id, {
        consultation_charges: parseFloat(consultationCharges) || 0,
        examination_charges: parseFloat(examinationCharges) || 0,
        package_rates: parseFloat(packageRates) || 0,
        other_configured_services: parseFloat(otherConfiguredServices) || 0
      });

      setToastMsg(`Rates for ${selectedHospital.hospital_name} updated successfully.`);
      setToastSeverity('success');
      setToastOpen(true);
      setSelectedHospital(null);
    } catch (err) {
      console.error(err);
      setToastMsg(err.message || 'Failed to update rates.');
      setToastSeverity('error');
      setToastOpen(true);
    }
  };

  const filteredHospitals = hospitals.filter(h => {
    const term = search.toLowerCase();
    return (
      (h.hospital_code || '').toLowerCase().includes(term) ||
      (h.hospital_name || '').toLowerCase().includes(term) ||
      (h.cityName || '').toLowerCase().includes(term)
    );
  });

  return (
    <DashboardLayout title="Hospital Corporate Rates Management">
      {selectedHospital ? (
        <Card variant="outlined">
          <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #0056B3' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
              Manage Corporate Rates schedule: {selectedHospital.hospital_name}
            </Typography>
            <Button variant="outlined" color="inherit" size="small" onClick={() => setSelectedHospital(null)} startIcon={<ArrowBack />} sx={{ fontSize: '0.75rem', py: 0.25 }}>
              Back to Directory
            </Button>
          </Box>
          <CardContent sx={{ p: 3 }}>
            <form onSubmit={handleRatesSubmit}>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Consultation Charges (INR)"
                    type="number"
                    value={consultationCharges}
                    onChange={(e) => setConsultationCharges(e.target.value)}
                    fullWidth
                    size="small"
                    required
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Examination Charges (INR)"
                    type="number"
                    value={examinationCharges}
                    onChange={(e) => setExaminationCharges(e.target.value)}
                    fullWidth
                    size="small"
                    required
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Package Rates (INR)"
                    type="number"
                    value={packageRates}
                    onChange={(e) => setPackageRates(e.target.value)}
                    fullWidth
                    size="small"
                    required
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Other Configured Services (INR)"
                    type="number"
                    value={otherConfiguredServices}
                    onChange={(e) => setOtherConfiguredServices(e.target.value)}
                    fullWidth
                    size="small"
                    required
                  />
                </Grid>
              </Grid>

              <Divider sx={{ my: 3 }} />

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                <Button type="button" variant="outlined" color="primary" onClick={() => setSelectedHospital(null)} size="small" sx={{ borderRadius: 1 }}>
                  Cancel
                </Button>
                <Button type="submit" variant="contained" color="secondary" startIcon={<Save />} size="small" sx={{ borderRadius: 1, px: 3.5 }}>
                  Save Rates
                </Button>
              </Box>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card variant="outlined">
          <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #0056B3' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
              Hospital Corporate Rates Schedule Ledger
            </Typography>
          </Box>
          <CardContent sx={{ p: 2.5 }}>
            <TextField
              placeholder="Search by Hospital ID, Name, or City..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              size="small"
              fullWidth
              sx={{ mb: 2.5 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search sx={{ color: 'text.secondary', fontSize: 18 }} />
                  </InputAdornment>
                ),
              }}
            />
            {loading ? (
              <LinearProgress sx={{ my: 2 }} />
            ) : (
              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #BDC3C7', borderRadius: 1 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#F4F6F7' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Hospital ID</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Hospital Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>City</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="center">Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredHospitals.map(h => (
                      <TableRow key={h.id} hover>
                        <TableCell sx={{ fontWeight: 700 }}>{h.hospital_code}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{h.hospital_name}</TableCell>
                        <TableCell>{h.cityName}</TableCell>
                        <TableCell align="center">
                          <Button variant="contained" color="secondary" size="small" onClick={() => handleManageRatesClick(h)} sx={{ py: 0.5 }}>
                            Manage Rates
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredHospitals.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                          No records match the search parameters.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      )}

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity={toastSeverity} onClose={() => setToastOpen(false)}>
          {toastMsg}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 3. APPROVE/REJECT REQUEST PAGE ───────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const ApproveRejectPage = () => {
  const [requests, setRequests] = useState([]);
  const [dashboardStats, setDashboardStats] = useState({
    pendingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    totalClaimsValue: 0
  });

  const isSbuMode = false;

  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterHospital, setFilterHospital] = useState('ALL');
  const [filterDate, setFilterDate] = useState('');
  const [remarks, setRemarks] = useState('');
  const [selectedReq, setSelectedReq] = useState(null);

  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);
  const [toastSeverity, setToastSeverity] = useState('success');

  const getDisplayStatus = (rawStatus) => {
    switch (rawStatus) {
      case 'PENDING':
        return 'Awaiting HR Review';
      case 'SBU_APPROVED':
        return 'Awaiting HR Review';
      case 'SBU_REJECTED':
        return 'SBU Rejected';
      case 'HR_APPROVED':
        return 'HR Approved';
      case 'HR_REJECTED':
        return 'HR Rejected';
      case 'CLARIFICATION_REQUIRED':
        return 'Clarification Required';
      case 'PAID':
        return 'Paid';
      case 'FINANCE_REJECTED':
        return 'Finance Rejected';
      default:
        return rawStatus;
    }
  };

  const getChipStyles = (rawStatus) => {
    switch (rawStatus) {
      case 'PENDING':
        return {
          bgcolor: '#FEF9E7',
          color: '#B7770D',
          borderColor: 'rgba(183,119,13,0.1)'
        };
      case 'SBU_APPROVED':
        return {
          bgcolor: '#EBF5FB',
          color: '#2980B9',
          borderColor: 'rgba(41,128,185,0.1)'
        };
      case 'HR_APPROVED':
      case 'APPROVED':
      case 'PAID':
        return {
          bgcolor: '#E8F8F5',
          color: '#1E8449',
          borderColor: 'rgba(30,132,73,0.1)'
        };
      case 'HR_REJECTED':
      case 'SBU_REJECTED':
      case 'REJECTED':
      case 'FINANCE_REJECTED':
        return {
          bgcolor: '#FADBD8',
          color: '#C0392B',
          borderColor: 'rgba(192,57,43,0.1)'
        };
      case 'CLARIFICATION_REQUIRED':
        return {
          bgcolor: '#F5EEF8',
          color: '#8E44AD',
          borderColor: 'rgba(142,68,173,0.1)'
        };
      default:
        return {
          bgcolor: '#F4F6F7',
          color: '#2C3E50',
          borderColor: 'rgba(0,0,0,0.08)'
        };
    }
  };

  const getAvatarBg = (rawStatus) => {
    switch (rawStatus) {
      case 'PENDING':
        return '#D35400';
      case 'SBU_APPROVED':
        return '#2980B9';
      case 'HR_APPROVED':
      case 'APPROVED':
      case 'PAID':
        return '#27AE60';
      case 'HR_REJECTED':
      case 'SBU_REJECTED':
      case 'REJECTED':
      case 'FINANCE_REJECTED':
        return '#C0392B';
      case 'CLARIFICATION_REQUIRED':
        return '#8E44AD';
      default:
        return '#7F8C8D';
    }
  };

  const fetchRequests = async () => {
    try {
      const res = await apiClient.get('/api/files/all');
      const mapped = res.data.map(claim => {
        const raw = claim.rawStatus || claim.status || 'PENDING';
        return {
          id: String(claim.id || claim._id),
          empId: claim.uploadedBy || 'N/A',
          name: claim.employeeName || claim.uploadedBy || 'Employee',
          designation: 'Enterprise Staff',
          type: claim.claimType || 'MEDICAL_BILL',
          department: claim.sbu || 'N/A',
          hospital: claim.hospitalName || 'N/A',
          amount: claim.claimAmount || 0,
          date: claim.uploadDate ? new Date(claim.uploadDate).toISOString().split('T')[0] : '',
          status: raw,
          rawStatus: raw,
          priority: 'MEDIUM',
          summary: claim.remarks || 'Medical reimbursement claim submission.',
          attachments: claim.filename ? [{ name: claim.filename, path: claim.filepath }] : [],
          approvalDate: claim.approvalDate ? new Date(claim.approvalDate).toISOString().split('T')[0] : '',
          checkupDate: claim.checkupDate || null,
          spouseName: claim.spouseName || 'N/A'
        };
      });
      setRequests(mapped);
    } catch (err) {
      console.error('Error fetching requests:', err);
      setRequests([]);
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const res = await apiClient.get('/api/files/hr-dashboard-stats');
      setDashboardStats({
        pendingCount: res.data.pendingCount || 0,
        approvedCount: res.data.approvedCount || 0,
        rejectedCount: res.data.rejectedCount || 0,
        totalClaimsValue: res.data.totalClaimsValue || 0
      });
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    }
  };

  useEffect(() => {
    fetchRequests();
    if (!isSbuMode) {
      fetchDashboardStats();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAction = async (status) => {
    if (!selectedReq) return;
    try {
      await apiClient.put(`/api/files/approve/${selectedReq.id}`, {
        status,
        remarks,
        role: isSbuMode ? 'SBU' : undefined
      });
      setToastSeverity('success');
      setToastMsg(`Application ${selectedReq.id} has been successfully updated to ${status.toLowerCase()}.`);
      setToastOpen(true);
      fetchRequests();
      if (!isSbuMode) {
        fetchDashboardStats();
      }
    } catch (err) {
      console.error('Error updating claim:', err);
      const errMsg = err.response?.data?.message || 'Failed to update claim on server.';
      setToastSeverity('error');
      setToastMsg(errMsg);
      setToastOpen(true);
    } finally {
      setSelectedReq(null);
      setRemarks('');
    }
  };

  const handleExport = () => {
    setToastMsg("Exporting approval reports to Excel/PDF format...");
    setToastOpen(true);
  };

  // Stats Calculations
  const pendingLabel = isSbuMode ? 'Pending Verification' : 'Pending Requests';
  const approvedLabel = isSbuMode ? 'Approved by SBU' : 'Approved Today';
  const rejectedLabel = isSbuMode ? 'Rejected by SBU' : 'Rejected Requests';

  const pendingRequestsCount = isSbuMode
    ? requests.filter(r => r.rawStatus === 'PENDING' && r.type !== 'Health Checkup').length
    : dashboardStats.pendingCount;
  const approvedTodayCount = isSbuMode
    ? requests.filter(r => r.rawStatus === 'SBU_APPROVED' && r.type !== 'Health Checkup').length
    : dashboardStats.approvedCount;
  const rejectedRequestsCount = isSbuMode
    ? requests.filter(r => r.rawStatus === 'SBU_REJECTED' && r.type !== 'Health Checkup').length
    : dashboardStats.rejectedCount;
  const totalClaimsValue = isSbuMode
    ? requests.filter(r => r.type !== 'Health Checkup').reduce((acc, curr) => acc + curr.amount, 0)
    : dashboardStats.totalClaimsValue;

  // Categorized List filters
  const filteredRequests = requests.filter(r => {
    // Hide 'Health Checkup' from SBU mode entirely
    if (isSbuMode && r.type === 'Health Checkup') {
      return false;
    }

    const matchesSearch = r.name.toLowerCase().includes(search.toLowerCase()) ||

      r.empId.includes(search) ||
      r.id.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = filterCategory === 'ALL' || r.type === filterCategory;

    // Completely separated status matching logic for SBU and HR modes
    let matchesStatus = false;
    if (isSbuMode) {
      if (filterStatus === 'ALL') {
        matchesStatus = true;
      } else if (filterStatus === 'PENDING') {
        matchesStatus = r.rawStatus === 'PENDING';
      } else if (filterStatus === 'APPROVED') {
        matchesStatus = r.rawStatus === 'SBU_APPROVED';
      } else if (filterStatus === 'REJECTED') {
        matchesStatus = r.rawStatus === 'SBU_REJECTED';
      } else {
        matchesStatus = r.rawStatus === filterStatus;
      }
    } else {
      // HR Mode
      if (filterStatus === 'ALL') {
        matchesStatus = true;
      } else if (filterStatus === 'PENDING') {
        matchesStatus = r.rawStatus === 'PENDING';
      } else if (filterStatus === 'APPROVED') {
        matchesStatus = ['HR_APPROVED', 'FINANCE_APPROVED', 'PAID'].includes(r.rawStatus);
      } else if (filterStatus === 'REJECTED') {
        matchesStatus = ['HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(r.rawStatus);
      } else if (filterStatus === 'UNDER REVIEW') {
        matchesStatus = r.rawStatus === 'CLARIFICATION_REQUIRED';
      } else {
        matchesStatus = r.rawStatus === filterStatus;
      }
    }

    const matchesHospital = filterHospital === 'ALL' || r.hospital === filterHospital;
    const matchesDate = !filterDate || r.date === filterDate;
    return matchesSearch && matchesCategory && matchesStatus && matchesHospital && matchesDate;
  });

  const displayClaims = filteredRequests.filter(r => {
    if (filterStatus === 'ALL') {
      return isSbuMode ? r.rawStatus === 'PENDING' : r.rawStatus === 'PENDING';
    }
    return true; // Use dropdown filter matchesStatus selection
  });

  return (
    <DashboardLayout title={isSbuMode ? "SBU Verification Center" : "HR Approval Center"}>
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
                {isSbuMode ? "SBU Verification Center" : "HR Approval Center"}
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
              {isSbuMode
                ? "Verify employee departmental ownership and authorize forwarding to HR."
                : "Review SBU-approved healthcare reimbursement claims."}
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
              title: pendingLabel,
              value: pendingRequestsCount,
              icon: <HourglassEmpty sx={{ fontSize: 24, color: '#D35400' }} />,
              color: '#FEF9E7',
              borderColor: 'rgba(211, 84, 0, 0.15)',
              trend: 'Requires Action',
              trendColor: '#D35400'
            },
            {
              title: approvedLabel,
              value: approvedTodayCount,
              icon: <CheckCircle sx={{ fontSize: 24, color: '#27AE60' }} />,
              color: '#E8F8F5',
              borderColor: 'rgba(39, 174, 96, 0.15)',
              trend: 'Live updates',
              trendColor: '#27AE60'
            },
            {
              title: rejectedLabel,
              value: rejectedRequestsCount,
              icon: <Cancel sx={{ fontSize: 24, color: '#C0392B' }} />,
              color: '#FADBD8',
              borderColor: 'rgba(192, 57, 43, 0.15)',
              trend: 'Audited log',
              trendColor: '#C0392B'
            },
            ...(!isSbuMode ? [{
              title: 'Total Claims Value',
              value: totalClaimsValue > 0 ? formatCurrency(totalClaimsValue) : 'N/A',
              icon: <AccountBalanceWallet sx={{ fontSize: 24, color: '#008080' }} />,
              color: '#E0F2F1',
              borderColor: 'rgba(0, 128, 128, 0.15)',
              trend: 'Cumulative Ledger',
              trendColor: '#008080'
            }] : [])
          ].map((card, idx) => (
            <Grid item xs={12} sm={6} xl={isSbuMode ? 4 : 3} key={idx}>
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
              label={`${displayClaims.length} Record${displayClaims.length !== 1 ? 's' : ''} Found`}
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
                {displayClaims.length > 0 ? (
                  displayClaims.map((req) => (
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
                              bgcolor: getAvatarBg(req.rawStatus),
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
                          label={getDisplayStatus(req.rawStatus)}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '0.66rem',
                            fontWeight: 800,
                            bgcolor: getChipStyles(req.rawStatus).bgcolor,
                            color: getChipStyles(req.rawStatus).color,
                            borderRadius: 1.5,
                            border: '1px solid',
                            borderColor: getChipStyles(req.rawStatus).borderColor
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

                {/* Checkup Details for Health Checkup */}
                {selectedReq.type === 'Health Checkup' && (
                  <Box sx={{ mt: 3 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0A3D62', mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Event sx={{ fontSize: 15, color: '#008080' }} /> Checkup Details
                    </Typography>
                    <Box sx={{ p: 2, bgcolor: '#F9FAFB', borderRadius: 2.5, border: '1px solid rgba(0,0,0,0.04)' }}>
                      {selectedReq.checkupDate && (
                        <Box sx={{ mb: 1.5 }}>
                          <Typography variant="caption" color="text.secondary" display="block">CHECKUP DATE</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.82rem', color: '#2C3E50' }}>
                            {new Date(selectedReq.checkupDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </Typography>
                        </Box>
                      )}
                      {selectedReq.spouseName && selectedReq.spouseName !== 'N/A' && (
                        <Box sx={{ mb: 1.5 }}>
                          <Typography variant="caption" color="text.secondary" display="block">SPOUSE NAME</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.82rem', color: '#2C3E50' }}>
                            {selectedReq.spouseName}
                          </Typography>
                        </Box>
                      )}
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">HOSPITAL NAME</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.82rem', color: '#2C3E50' }}>
                          {selectedReq.hospital}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                )}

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
                {!isSbuMode && (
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
                )}

              </Box>

              {/* Drawer Action Bottom Section Bar */}
              <Box sx={{ px: 3, py: 2.5, borderTop: '1px solid rgba(0,0,0,0.06)', bgcolor: '#F9FAFB' }}>
                <Grid container spacing={2}>

                  {/* Reject Request */}
                  <Grid item xs={isSbuMode ? 6 : 4}>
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
                  {!isSbuMode && (
                    <Grid item xs={4}>
                      <Button
                        fullWidth
                        variant="outlined"
                        onClick={() => handleAction('CLARIFICATION_REQUIRED')}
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
                  )}

                  {/* Approve Request */}
                  <Grid item xs={isSbuMode ? 6 : 4}>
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
        <Alert severity={toastSeverity} variant="filled" onClose={() => setToastOpen(false)} sx={{ fontWeight: 600 }}>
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
  const [claimAmount, setClaimAmount] = useState('');
  const [claimType, setClaimType] = useState('MEDICAL_BILL');
  const [claims, setClaims] = useState([]);

  // UI states
  const [isDragActive, setIsDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const [toastMsg, setToastMsg] = useState('');
  const [toastSeverity, setToastSeverity] = useState('success');
  const [toastOpen, setToastOpen] = useState(false);

  const fetchClaims = async () => {
    console.log('==============================');
    console.log('FETCH Enterprise CLAIMS STARTED');
    console.log('==============================');

    try {
      const res = await apiClient.get('/api/files/my-claims');

      console.log('Enterprise CLAIMS RESPONSE STATUS:', res.status);
      console.log('Enterprise CLAIMS RESPONSE DATA:', res.data);

      setClaims((res.data || []).filter(c => c.claimType !== 'Health Checkup'));

      console.log(
        'Enterprise CLAIMS LOADED:',
        Array.isArray(res.data) ? res.data.length : 0
      );
    } catch (apiErr) {
      console.error('==============================');
      console.error('Enterprise CLAIMS ERROR:', apiErr);
      console.error('==============================');

      setClaims([]);

      setToastMsg('Unable to load claims from server.');
      setToastSeverity('error');
      setToastOpen(true);
    }
  };

  const handleViewFile = async (claim) => {
    if (!claim.filename) {
      setToastMsg('No filename associated with this claim');
      setToastSeverity('warning');
      setToastOpen(true);
      return;
    }

    try {
      setToastMsg('Opening file securely...');
      setToastSeverity('info');
      setToastOpen(true);

      const res = await apiClient.get(`/api/files/view/${claim.filename}`, {
        responseType: 'blob',
      });

      const fileBlob = new Blob([res.data], {
        type: res.headers['content-type'] || claim.filetype || 'application/pdf',
      });
      const fileUrl = URL.createObjectURL(fileBlob);
      window.open(fileUrl, '_blank');
    } catch (err) {
      console.error('Error viewing file:', err);
      setToastMsg('Could not securely open file. Access denied or file missing.');
      setToastSeverity('error');
      setToastOpen(true);
    }
  };

  useEffect(() => {
    fetchClaims();
  }, []);

  // Dropzone drag-and-drop triggers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      setFile(droppedFile);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setToastMsg('Please select or drag a file to upload!');
      setToastSeverity('error');
      setToastOpen(true);
      return;
    }

    setUploading(true);
    setProgress(20);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('claimAmount', claimAmount || 0);
    formData.append('claimType', claimType);

    try {
      setProgress(50);
      await apiClient.post('/api/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const currentProgress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setProgress(currentProgress);
        }
      });

      setProgress(100);
      await fetchClaims();

      setToastMsg('Healthcare file uploaded and claim submitted successfully!');
      setToastSeverity('success');
      setToastOpen(true);

      // Clear forms
      setFile(null);
      setClaimAmount('');
      setClaimType('MEDICAL_BILL');
    } catch (err) {
      console.error(err);
      setToastMsg(err.response?.data?.message || 'Server error while uploading. Please check connection.');
      setToastSeverity('error');
      setToastOpen(true);
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <DashboardLayout title="Employee Reimbursement Bills Upload Hub">
      <Grid container spacing={3}>
        {/* Upload Bill Form / Dropzone */}
        <Grid item xs={12} md={5}>
          <Card sx={{ background: '#fff', p: 3, height: '100%' }}>
            <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 3 }}>
              File Upload & Claims Details
            </Typography>

            <form onSubmit={handleUpload}>
              {/* Dropzone container */}
              <Box
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                sx={{
                  border: '2px dashed',
                  borderColor: isDragActive ? '#17A589' : '#D5DBDB',
                  borderRadius: 3,
                  p: 4,
                  textAlign: 'center',
                  bgcolor: isDragActive ? 'rgba(23,165,137,0.04)' : '#F9FAFB',
                  cursor: 'pointer',
                  mb: 3,
                  position: 'relative',
                  '&:hover': {
                    borderColor: '#0A3D62',
                  },
                  transition: 'all 0.25s ease',
                }}
              >
                <input
                  type="file"
                  id="file-upload-input"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                  accept=".pdf,.png,.jpg,.jpeg"
                  disabled={uploading}
                />
                <label htmlFor="file-upload-input" style={{ cursor: 'pointer', width: '100%', height: '100%', display: 'block' }}>
                  <CloudUpload sx={{ fontSize: 44, color: isDragActive ? '#17A589' : '#7F8C8D', mb: 1.5 }} />
                  {file ? (
                    <Box>
                      <Typography variant="body2" fontWeight={600} color="#0A3D62">
                        Selected File:
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#566573', wordBreak: 'break-all', mt: 0.5, display: 'block' }}>
                        {file.name} ({Math.round(file.size / 1024)} KB)
                      </Typography>
                    </Box>
                  ) : (
                    <Box>
                      <Typography variant="body2" fontWeight={600} color="#1A252F">
                        Drag and drop your healthcare file here
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                        Accepts PDF, PNG, JPG, JPEG (Max 5MB)
                      </Typography>
                    </Box>
                  )}
                </label>
              </Box>

              {/* Form Metadata */}
              <Grid container spacing={2.5}>
                <Grid item xs={12}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Document / Claim Category</InputLabel>
                    <Select
                      value={claimType}
                      label="Document / Claim Category"
                      onChange={(e) => setClaimType(e.target.value)}
                      disabled={uploading}
                    >
                      <MenuItem value="PRESCRIPTION">Doctor Prescription</MenuItem>
                      <MenuItem value="MEDICAL_BILL">Medical Invoice / Bill</MenuItem>
                      <MenuItem value="LAB_REPORT">Diagnostics / Lab Report</MenuItem>
                      <MenuItem value="HEALTHCARE_DOC">General Healthcare Document</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Claim Amount (INR)"
                    size="small"
                    value={claimAmount}
                    onChange={(e) => setClaimAmount(e.target.value)}
                    disabled={uploading || claimType === 'LAB_REPORT' || claimType === 'HEALTHCARE_DOC'}
                    placeholder="Enter bill value..."
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <AttachMoney sx={{ fontSize: 18, color: '#566573' }} />
                        </InputAdornment>
                      )
                    }}
                  />
                </Grid>
              </Grid>

              {/* Progress Indicator */}
              {uploading && (
                <Box sx={{ mt: 3 }}>
                  <LinearProgress variant="determinate" value={progress} sx={{ height: 6, borderRadius: 3, mb: 1 }} />
                  <Typography variant="caption" color="text.secondary" align="right" display="block">
                    Uploading... {progress}%
                  </Typography>
                </Box>
              )}

              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={uploading || !file}
                sx={{
                  mt: 3,
                  py: 1.25,
                  bgcolor: '#0A3D62',
                  '&:hover': { bgcolor: '#072b47' },
                  fontWeight: 600,
                }}
              >
                Submit File & Claims
              </Button>
            </form>
          </Card>
        </Grid>

        {/* Claim Directory list */}
        <Grid item xs={12} md={7}>
          <Card sx={{ background: '#fff', p: 3, height: '100%' }}>
            <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 2.5 }}>
              Your Submitted Invoices & Receipts
            </Typography>

            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 3 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F9FAFB' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Document</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Category</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Value</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {claims.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                        <Typography color="text.secondary">No files uploaded yet.</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    claims.map((claim) => (
                      <TableRow key={claim._id} hover>
                        <TableCell sx={{ fontSize: '0.82rem' }}>
                          {new Date(claim.uploadDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.82rem', fontWeight: 500 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <FilePresent sx={{ fontSize: 16, color: '#7F8C8D' }} />
                            {claim.filename.length > 22 ? claim.filename.substring(0, 19) + '...' : claim.filename}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip label={claim.claimType} size="small" sx={{ fontSize: '0.62rem', fontWeight: 600, height: 20 }} />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>
                          {claim.claimAmount > 0 ? formatCurrency(claim.claimAmount) : 'N/A'}
                        </TableCell>
                        <TableCell>
                          {claim.claimType === 'Health Checkup' ? (
                            <Chip
                              label={
                                claim.status === 'PENDING'
                                  ? 'Awaiting HR Approval'
                                  : claim.status === 'WAITING_DOCUMENT_UPLOAD'
                                  ? 'Upload Checkup Documents'
                                  : claim.status === 'DOCUMENTS_SUBMITTED'
                                  ? 'Documents Submitted – Awaiting HR Verification'
                                  : claim.status
                              }
                              size="small"
                              sx={{
                                height: 20,
                                fontSize: '0.65rem',
                                fontWeight: 700,
                                background:
                                  claim.status === 'DOCUMENTS_SUBMITTED'
                                    ? '#E8F8F5'
                                    : claim.status === 'PENDING'
                                    ? '#FEF9E7'
                                    : '#EBF5FB',
                                color:
                                  claim.status === 'DOCUMENTS_SUBMITTED'
                                    ? '#1E8449'
                                    : claim.status === 'PENDING'
                                    ? '#B7770D'
                                    : '#2980B9',
                              }}
                            />
                          ) : (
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
                          )}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<Visibility sx={{ fontSize: '14px !important' }} />}
                            onClick={() => handleViewFile(claim)}
                            sx={{
                              fontSize: '0.7rem',
                              py: 0.25,
                              px: 1,
                              borderColor: '#0A3D62',
                              color: '#0A3D62',
                              textTransform: 'none',
                              '&:hover': {
                                borderColor: '#072b47',
                                bgcolor: 'rgba(10, 61, 98, 0.04)',
                              }
                            }}
                          >
                            View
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

      {/* Toast Alert popup */}
      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity={toastSeverity} onClose={() => setToastOpen(false)} sx={{ width: '100%' }}>{toastMsg}</Alert>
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

// ─────────────────────────────────────────────────────────────────────────────
// ── 6. DEDICATED HEALTH CHECKUP DOCUMENT UPLOAD PAGE ─────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const UploadCheckupDocsPage = () => {
  const navigate = useNavigate();
  
  // Data States
  const [waitingClaims, setWaitingClaims] = useState([]);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [ehcHistory, setEhcHistory] = useState([]);
  const [trackClaim, setTrackClaim] = useState(null);
  const [trackOpen, setTrackOpen] = useState(false);
  
  // Form States
  const [checkupDate, setCheckupDate] = useState('');
  const [billFile, setBillFile] = useState(null);
  const [summaryFile, setSummaryFile] = useState(null);
  const [spouseName, setSpouseName] = useState('');
  const [isSpouseEditable, setIsSpouseEditable] = useState(false);
  const [hospitalNameInput, setHospitalNameInput] = useState('');
  const [isHospitalEditable, setIsHospitalEditable] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadingClaims, setLoadingClaims] = useState(true);

  // Toast / Notification States
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastSeverity, setToastSeverity] = useState('success');

  const showToast = (msg, severity = 'success') => {
    setToastMsg(msg);
    setToastSeverity(severity);
    setToastOpen(true);
  };

  const handleViewAttachedFile = async (filepath) => {
    if (!filepath) {
      showToast('No file attached', 'warning');
      return;
    }
    const filename = filepath.split('/').pop();
    try {
      showToast('Opening file securely...', 'info');

      const res = await apiClient.get(`/api/files/view/${filename}`, {
        responseType: 'blob',
      });

      const fileBlob = new Blob([res.data], {
        type: res.headers['content-type'] || 'application/pdf',
      });
      const fileUrl = URL.createObjectURL(fileBlob);
      window.open(fileUrl, '_blank');
    } catch (err) {
      console.error('Error viewing file:', err);
      showToast('Could not securely open file. Access denied or file missing.', 'error');
    }
  };

  const fetchWaitingClaims = async () => {
    setLoadingClaims(true);
    try {
      const res = await apiClient.get('/api/files/my-claims');
      const allCheckupClaims = (res.data || []).filter(
        c => c.claimType === 'Health Checkup'
      );
      setEhcHistory(allCheckupClaims);

      const filtered = allCheckupClaims.filter(
        c => c.status === 'WAITING_DOCUMENT_UPLOAD'
      );
      setWaitingClaims(filtered);
      
      // Auto-select first if none selected or if selected is no longer in the list
      if (filtered.length > 0) {
        // If we already have a selected claim, find it in the new list to keep it selected
        const stillExists = selectedClaim ? filtered.find(c => c.id === selectedClaim.id) : null;
        if (stillExists) {
          setSelectedClaim(stillExists);
        } else {
          setSelectedClaim(filtered[0]);
        }
      } else {
        setSelectedClaim(null);
      }
    } catch (err) {
      console.error('Error fetching waiting checkup claims:', err);
      showToast('Failed to load pending checkup requests.', 'error');
    } finally {
      setLoadingClaims(false);
    }
  };

  useEffect(() => {
    fetchWaitingClaims();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch spouse name and check hospital when selected claim changes
  useEffect(() => {
    const fetchSpouse = async () => {
      if (!selectedClaim || !selectedClaim.employeeDbId) {
        setSpouseName('');
        setIsSpouseEditable(true);
        return;
      }
      try {
        const res = await apiClient.get(`/api/employees/${selectedClaim.employeeDbId}/dependants`);
        const spouse = (res.data || []).find(d => d.relationship === 'Spouse');
        if (spouse && spouse.name) {
          setSpouseName(spouse.name);
          setIsSpouseEditable(false);
        } else {
          setSpouseName('');
          setIsSpouseEditable(true);
        }
      } catch (err) {
        console.error('Error fetching spouse name:', err);
        setSpouseName('');
        setIsSpouseEditable(true);
      }
    };
    
    // Check hospital availability from the claim
    if (selectedClaim) {
      const hasHospital = selectedClaim.hospitalName && selectedClaim.hospitalName !== 'N/A';
      if (hasHospital) {
        setHospitalNameInput(selectedClaim.hospitalName);
        setIsHospitalEditable(false);
      } else {
        setHospitalNameInput('');
        setIsHospitalEditable(true);
      }
    } else {
      setHospitalNameInput('');
      setIsHospitalEditable(false);
    }
    
    // Reset inputs when switching selected claim
    setBillFile(null);
    setSummaryFile(null);
    setCheckupDate('');
    
    fetchSpouse();
  }, [selectedClaim]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedClaim) return;
    
    if (!checkupDate) {
      showToast('Checkup Completion Date is required!', 'error');
      return;
    }
    if (isSpouseEditable && !spouseName.trim()) {
      showToast('Spouse Name is required!', 'error');
      return;
    }
    if (isHospitalEditable && !hospitalNameInput.trim()) {
      showToast('Hospital Name is required!', 'error');
      return;
    }
    if (!billFile || !summaryFile) {
      showToast('Both Medical Bill and Summary Report are required!', 'error');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    if (checkupDate > today) {
      showToast('Checkup completion date cannot be in the future!', 'error');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('bill', billFile);
    formData.append('summaryReport', summaryFile);
    formData.append('checkupDate', checkupDate);
    formData.append('spouseName', spouseName);
    formData.append('hospitalName', hospitalNameInput);

    try {
      await apiClient.post(`/api/files/upload-checkup-docs/${selectedClaim.id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      showToast('Checkup documents uploaded and claim submitted successfully!', 'success');
      
      // Clear forms
      setBillFile(null);
      setSummaryFile(null);
      setCheckupDate('');
      
      // Refresh the list
      await fetchWaitingClaims();
    } catch (err) {
      console.error('Error submitting checkup docs:', err);
      showToast(err.response?.data?.message || 'Error submitting documents.', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <DashboardLayout title="Upload Health Checkup Documents">
      <Grid container spacing={3}>
        {loadingClaims ? (
          <Grid item xs={12}>
            <Card sx={{ p: 4, textAlign: 'center' }}>
              <LinearProgress sx={{ my: 2 }} />
              <Typography variant="body2" color="text.secondary">
                Loading your pending checkup requests...
              </Typography>
            </Card>
          </Grid>
        ) : (
          <>
            {waitingClaims.length === 0 ? (
              <Grid item xs={12}>
                <Card sx={{ p: 5, textAlign: 'center', border: '1px solid #E5E7EB', borderRadius: 4, maxWidth: 650, mx: 'auto', mt: 4, mb: 4 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3.5 }}>
                    <CheckCircle sx={{ fontSize: 60, color: '#17A589' }} />
                  </Box>
                  <Typography variant="h6" fontWeight={700} color="#0A3D62" sx={{ mb: 1 }}>
                    All Caught Up!
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 4, px: 2 }}>
                    You do not have any approved Executive Health Checkup requests waiting for document uploads. 
                    Reimbursement files can only be uploaded once HR approves your initial application.
                  </Typography>
                  <Button
                    variant="contained"
                    onClick={() => navigate('/checkup-request')}
                    sx={{
                      bgcolor: '#0A3D62',
                      fontWeight: 600,
                      px: 3.5,
                      py: 1,
                      borderRadius: 2,
                      '&:hover': { bgcolor: '#072b47' }
                    }}
                  >
                    Apply for Health Checkup
                  </Button>
                </Card>
              </Grid>
            ) : (
              <>
                {/* Left Column: List of Approved requests */}
                <Grid item xs={12} md={4}>
                  <Card sx={{ background: '#fff', p: 3, border: '1px solid #E5E7EB', borderRadius: 3, height: '100%' }}>
                    <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 2 }}>
                      Approved Checkup Requests
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 3 }}>
                      Select a request below to fill completion details and upload required bills/reports.
                    </Typography>
                    
                    <Stack spacing={2}>
                      {waitingClaims.map((claim) => {
                        const isSelected = selectedClaim && selectedClaim.id === claim.id;
                        return (
                          <Card
                            key={claim.id}
                            variant="outlined"
                            onClick={() => setSelectedClaim(claim)}
                            sx={{
                              p: 2,
                              cursor: 'pointer',
                              borderColor: isSelected ? '#0056B3' : '#E5E7EB',
                              bgcolor: isSelected ? 'rgba(0,86,179,0.03)' : 'inherit',
                              borderWidth: isSelected ? '2px' : '1px',
                              '&:hover': {
                                borderColor: '#0056B3',
                                bgcolor: 'rgba(0,86,179,0.01)'
                              },
                              transition: 'all 0.2s ease'
                            }}
                          >
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                              <Typography variant="body2" fontWeight={700} color="#1A252F">
                                {claim.hospitalName}
                              </Typography>
                              <Chip
                                label="Approved"
                                size="small"
                                sx={{
                                  height: 18,
                                  fontSize: '0.58rem',
                                  fontWeight: 700,
                                  bgcolor: '#E8F8F5',
                                  color: '#1E8449'
                                }}
                              />
                            </Box>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                              Requested on: {new Date(claim.createdAt).toLocaleDateString()}
                            </Typography>
                          </Card>
                        );
                      })}
                    </Stack>
                  </Card>
                </Grid>

                {/* Right Column: Upload Documents Form */}
                <Grid item xs={12} md={8}>
                  <Card sx={{ background: '#fff', p: 3.5, border: '1px solid #E5E7EB', borderRadius: 3 }}>
                    <Box sx={{ borderBottom: '1px solid #E5E7EB', pb: 2, mb: 3 }}>
                      <Typography variant="h6" fontWeight={700} color="#0A3D62">
                        Document Submission Form
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        Provide completion date, invoice/receipts, and diagnostic reports for the selected health checkup.
                      </Typography>
                    </Box>

                    <form onSubmit={handleSubmit}>
                      <Typography variant="subtitle2" color="#0A3D62" sx={{ mb: 2, fontWeight: 700 }}>
                        1. Request Metadata (Read-Only)
                      </Typography>

                      <Grid container spacing={2.5} sx={{ mb: 4 }}>
                        <Grid item xs={12} sm={6}>
                          <TextField
                            fullWidth
                            size="small"
                            label="Employee Name"
                            value={selectedClaim ? selectedClaim.employeeName : ''}
                            disabled
                            InputProps={{ sx: { bgcolor: '#F8F9FA' } }}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField
                            fullWidth
                            size="small"
                            label="Employee ID"
                            value={selectedClaim ? `#${selectedClaim.uploadedBy}` : ''}
                            disabled
                            InputProps={{ sx: { bgcolor: '#F8F9FA' } }}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField
                            fullWidth
                            size="small"
                            label={isSpouseEditable ? "Enter Spouse Name *" : "Spouse Name"}
                            value={spouseName}
                            onChange={isSpouseEditable ? (e) => setSpouseName(e.target.value) : undefined}
                            disabled={!isSpouseEditable}
                            required={isSpouseEditable}
                            InputProps={{ sx: { bgcolor: !isSpouseEditable ? '#F8F9FA' : '#fff' } }}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField
                            fullWidth
                            size="small"
                            label={isHospitalEditable ? "Enter Hospital Name *" : "Hospital Name"}
                            value={hospitalNameInput}
                            onChange={isHospitalEditable ? (e) => setHospitalNameInput(e.target.value) : undefined}
                            disabled={!isHospitalEditable}
                            required={isHospitalEditable}
                            InputProps={{ sx: { bgcolor: !isHospitalEditable ? '#F8F9FA' : '#fff' } }}
                          />
                        </Grid>
                      </Grid>

                      <Typography variant="subtitle2" color="#0A3D62" sx={{ mb: 2.5, fontWeight: 700 }}>
                        2. Visit Details & Document Uploads
                      </Typography>

                      <Stack spacing={3.5}>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600, mb: 1, color: '#2C3E50' }}>
                            Checkup Completion Date *
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                            Select the actual date on which you visited the hospital and completed the checkup.
                          </Typography>
                          <TextField
                            type="date"
                            size="small"
                            value={checkupDate}
                            onChange={(e) => setCheckupDate(e.target.value)}
                            required
                            inputProps={{ max: new Date().toISOString().split('T')[0] }}
                            sx={{ maxWidth: 300 }}
                          />
                        </Box>

                        <Grid container spacing={3}>
                          {/* Bill upload file area */}
                          <Grid item xs={12} sm={6}>
                            <Typography variant="body2" sx={{ fontWeight: 600, mb: 1, color: '#2C3E50' }}>
                              Medical Bill / Invoice *
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                              Attach the official receipt/invoice issued by the hospital (PDF or Images).
                            </Typography>
                            
                            <Button
                              variant="outlined"
                              component="label"
                              startIcon={<CloudUpload />}
                              sx={{
                                borderColor: billFile ? '#17A589' : '#0A3D62',
                                color: billFile ? '#17A589' : '#0A3D62',
                                '&:hover': {
                                  borderColor: billFile ? '#138D75' : '#072b47',
                                  bgcolor: 'rgba(10, 61, 98, 0.04)'
                                },
                                textTransform: 'none',
                                fontWeight: 600
                              }}
                            >
                              Choose Medical Bill
                              <input
                                type="file"
                                hidden
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={(e) => setBillFile(e.target.files[0])}
                                required
                              />
                            </Button>
                            
                            {billFile && (
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.5 }}>
                                <FilePresent sx={{ fontSize: 18, color: '#17A589' }} />
                                <Typography variant="caption" color="success.main" fontWeight={600} sx={{ wordBreak: 'break-all' }}>
                                  {billFile.name}
                                </Typography>
                              </Box>
                            )}
                          </Grid>

                          {/* Summary report file area */}
                          <Grid item xs={12} sm={6}>
                            <Typography variant="body2" sx={{ fontWeight: 600, mb: 1, color: '#2C3E50' }}>
                              Health Summary Report *
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                              Attach the executive diagnostic summary/report from the checkup (PDF or Images).
                            </Typography>
                            
                            <Button
                              variant="outlined"
                              component="label"
                              startIcon={<CloudUpload />}
                              sx={{
                                borderColor: summaryFile ? '#17A589' : '#0A3D62',
                                color: summaryFile ? '#17A589' : '#0A3D62',
                                '&:hover': {
                                  borderColor: summaryFile ? '#138D75' : '#072b47',
                                  bgcolor: 'rgba(10, 61, 98, 0.04)'
                                },
                                textTransform: 'none',
                                fontWeight: 600
                              }}
                            >
                              Choose Summary Report
                              <input
                                type="file"
                                hidden
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={(e) => setSummaryFile(e.target.files[0])}
                                required
                              />
                            </Button>
                            
                            {summaryFile && (
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.5 }}>
                                <FilePresent sx={{ fontSize: 18, color: '#17A589' }} />
                                <Typography variant="caption" color="success.main" fontWeight={600} sx={{ wordBreak: 'break-all' }}>
                                  {summaryFile.name}
                                </Typography>
                              </Box>
                            )}
                          </Grid>
                        </Grid>
                      </Stack>

                      <Box sx={{ mt: 5, borderTop: '1px solid #E5E7EB', pt: 3.5, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                        <Button
                          variant="outlined"
                          onClick={() => navigate('/dashboard')}
                          disabled={uploading}
                          sx={{ textTransform: 'none', fontWeight: 600 }}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={uploading || !checkupDate || !billFile || !summaryFile}
                          variant="contained"
                          sx={{
                            bgcolor: '#0A3D62',
                            '&:hover': { bgcolor: '#072b47' },
                            textTransform: 'none',
                            fontWeight: 600,
                            px: 4
                          }}
                        >
                          {uploading ? 'Uploading Documents...' : 'Submit to HR Verification'}
                        </Button>
                      </Box>
                    </form>
                  </Card>
                </Grid>
              </>
            )}

            {/* Health Checkup Submission History Table */}
            <Grid item xs={12}>
              <Card sx={{ background: '#fff', p: 3, border: '1px solid #E5E7EB', borderRadius: 3 }}>
                <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 2.5 }}>
                  Health Checkup Submission History
                </Typography>

                <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 3 }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: '#F9FAFB' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Request Date</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Hospital Name</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Checkup Date</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Category</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Amount</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Status</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Action</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {ehcHistory.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                            <Typography color="text.secondary">No health checkup claims submitted yet.</Typography>
                          </TableCell>
                        </TableRow>
                      ) : (
                        ehcHistory.map((claim) => (
                          <TableRow key={claim.id} hover>
                            <TableCell sx={{ fontSize: '0.82rem' }}>
                              {new Date(claim.createdAt).toLocaleDateString()}
                            </TableCell>
                            <TableCell sx={{ fontSize: '0.82rem', fontWeight: 500 }}>
                              {claim.hospitalName}
                            </TableCell>
                            <TableCell sx={{ fontSize: '0.82rem' }}>
                              {claim.checkupDate ? new Date(claim.checkupDate).toLocaleDateString() : 'N/A'}
                            </TableCell>
                            <TableCell>
                              <Chip label={claim.claimType} size="small" sx={{ fontSize: '0.62rem', fontWeight: 600, height: 20 }} />
                            </TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>
                              {claim.claimAmount > 0 ? formatCurrency(claim.claimAmount) : 'N/A'}
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={
                                  claim.status === 'PENDING'
                                    ? 'Awaiting HR Approval'
                                    : claim.status === 'WAITING_DOCUMENT_UPLOAD'
                                    ? 'Pending Upload'
                                    : claim.status === 'DOCUMENTS_SUBMITTED'
                                    ? 'Submitted – Awaiting HR Verification'
                                    : claim.status
                                }
                                size="small"
                                sx={{
                                  height: 20,
                                  fontSize: '0.65rem',
                                  fontWeight: 700,
                                  background:
                                    claim.status === 'APPROVED' || claim.status === 'DOCUMENTS_SUBMITTED'
                                      ? '#E8F8F5'
                                      : claim.status === 'PENDING'
                                      ? '#FEF9E7'
                                      : claim.status === 'WAITING_DOCUMENT_UPLOAD'
                                      ? '#EBF5FB'
                                      : '#FADBD8',
                                  color:
                                    claim.status === 'APPROVED' || claim.status === 'DOCUMENTS_SUBMITTED'
                                      ? '#1E8449'
                                      : claim.status === 'PENDING'
                                      ? '#B7770D'
                                      : claim.status === 'WAITING_DOCUMENT_UPLOAD'
                                      ? '#2980B9'
                                      : '#C0392B',
                                }}
                              />
                            </TableCell>
                            <TableCell>
                              <Stack direction="row" spacing={1}>
                                {claim.filepath ? (
                                  <Button
                                    variant="outlined"
                                    size="small"
                                    startIcon={<Visibility sx={{ fontSize: '12px !important' }} />}
                                    onClick={() => handleViewAttachedFile(claim.filepath)}
                                    sx={{
                                      fontSize: '0.68rem',
                                      py: 0.2,
                                      px: 0.8,
                                      borderColor: '#0A3D62',
                                      color: '#0A3D62',
                                      textTransform: 'none',
                                      '&:hover': {
                                        borderColor: '#072b47',
                                        bgcolor: 'rgba(10, 61, 98, 0.04)',
                                      }
                                    }}
                                  >
                                    View Bill
                                  </Button>
                                ) : null}
                                {claim.summaryReportPath ? (
                                  <Button
                                    variant="outlined"
                                    size="small"
                                    startIcon={<Visibility sx={{ fontSize: '12px !important' }} />}
                                    onClick={() => handleViewAttachedFile(claim.summaryReportPath)}
                                    sx={{
                                      fontSize: '0.68rem',
                                      py: 0.2,
                                      px: 0.8,
                                      borderColor: '#17A589',
                                      color: '#17A589',
                                      textTransform: 'none',
                                      '&:hover': {
                                        borderColor: '#138D75',
                                        bgcolor: 'rgba(23, 165, 137, 0.04)',
                                      }
                                    }}
                                  >
                                    View Report
                                  </Button>
                                ) : null}
                                <Button
                                  variant="outlined"
                                  size="small"
                                  onClick={() => { setTrackClaim(claim); setTrackOpen(true); }}
                                  sx={{
                                    fontSize: '0.68rem',
                                    py: 0.2,
                                    px: 0.8,
                                    borderColor: '#0A3D62',
                                    color: '#0A3D62',
                                    textTransform: 'none',
                                    '&:hover': {
                                      borderColor: '#072b47',
                                      bgcolor: 'rgba(10, 61, 98, 0.04)',
                                    }
                                  }}
                                >
                                  Track
                                </Button>
                              </Stack>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Card>
            </Grid>
          </>
        )}
      </Grid>

      {/* Snackbar Alert popup */}
      <Snackbar open={toastOpen} autoHideDuration={5000} onClose={() => setToastOpen(false)}>
        <Alert severity={toastSeverity} onClose={() => setToastOpen(false)} sx={{ width: '100%', fontWeight: 600 }}>
          {toastMsg}
        </Alert>
      </Snackbar>

      <ClaimDetailsDialog
        open={trackOpen}
        onClose={() => setTrackOpen(false)}
        claim={trackClaim}
      />
    </DashboardLayout>
  );
};
