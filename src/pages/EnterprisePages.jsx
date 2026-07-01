import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import cityService from '../services/cityService';
import hospitalService from '../services/hospitalService';
import { ClaimDetailsDialog, ClarificationDialog, RejectionDialog } from '../components/ClaimTimeline';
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
  CircularProgress,
  Autocomplete,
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
  HourglassEmpty,
  ReportProblem,
  HelpOutlined,
} from '@mui/icons-material';
import DashboardLayout from '../layouts/DashboardLayout';
import authService, { apiClient } from '../services/authService';

// Helper to calculate age from DOB
const calculateAge = (dobString) => {
  if (!dobString) return null;
  const birthDate = new Date(dobString);
  if (isNaN(birthDate.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

// Helper to determine empanelled status
const getEmpanelledStatus = (validTill) => {
  if (!validTill) return 'Yes (Permanent)';
  const validDate = new Date(validTill);
  if (isNaN(validDate.getTime())) return 'Yes';
  const today = new Date();
  today.setHours(0,0,0,0);
  return validDate >= today ? 'Yes' : 'No (Expired)';
};

// Helper to calculate previous EHC gap
const getEhcGap = (lastDateStr, currentDateStr) => {
  if (!lastDateStr || !currentDateStr) return '—';
  const lastDate = new Date(lastDateStr);
  const currentDate = new Date(currentDateStr);
  if (isNaN(lastDate.getTime()) || isNaN(currentDate.getTime())) return '—';
  
  const diffTime = Math.abs(currentDate - lastDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  if (diffDays < 30) {
    return `${diffDays} days`;
  }
  const diffMonths = Math.round(diffDays / 30.4375);
  if (diffMonths < 12) {
    return `${diffMonths} months`;
  }
  const diffYears = (diffDays / 365.25).toFixed(1);
  return `${diffYears} years`;
};

// Helper to parse participants
const parseParticipants = (scope) => {
  if (!scope) return ['Self'];
  if (scope === 'SELF') return ['Self'];
  if (scope === 'SELF_AND_SPOUSE') return ['Self', 'Spouse'];
  
  return scope.split(',').map(p => {
    if (p === 'SELF') return 'Self';
    return p.charAt(0) + p.slice(1).toLowerCase();
  });
};


// Helper to format dates to DD-MM-YYYY format
const formatToDMY = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '—';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
};

// Helper to build list of participants
const buildParticipantsList = (scope, empName, empDob, empGender, empAge, dependents = []) => {
  const parts = parseParticipants(scope);
  const list = [];
  
  parts.forEach((p) => {
    if (p.toLowerCase() === 'self') {
      list.push({
        name: empName,
        relationship: 'Self (Employee)',
        type: 'Employee',
        dob: empDob,
        gender: empGender,
        age: empAge
      });
    } else {
      // Find matching relation in dependents
      const dep = dependents.find(d => d.relationship.toLowerCase() === p.toLowerCase());
      if (dep) {
        list.push({
          name: dep.name,
          relationship: dep.relationship,
          type: 'Dependant',
          dob: dep.dob,
          gender: dep.gender,
          age: dep.age
        });
      } else {
        // Fallback placeholder if no database record exists
        list.push({
          name: '—',
          relationship: p,
          type: 'Dependant',
          dob: '—',
          gender: '—',
          age: '—'
        });
      }
    }
  });
  
  return list;
};

// Helper for formatting Currency
const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

// ─────────────────────────────────────────────────────────────────────────────
// ── 1. EXECUTIVE HEALTH CHECKUP REQUEST PAGE ─────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const CheckupRequestPage = () => {
const [empDetails, setEmpDetails] = useState({
  name: '',
  empNo: '',
  department: '',
  phoneNo: '',
});

  const empNo = empDetails.empNo;
  const name = empDetails.name;

  const [mobile, setMobile] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [hospitalName, setHospitalName] = useState('');
  const [selectedHospitalId, setSelectedHospitalId] = useState('');
  const [hospitalsList, setHospitalsList] = useState([]);
  const [disclaimer, setDisclaimer] = useState(false);
  const [statesList, setStatesList] = useState([]);
  const [citiesList, setCitiesList] = useState([]);
  const [selectedHospitalDetails, setSelectedHospitalDetails] = useState(null);
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastSeverity, setToastSeverity] = useState('success');

  // Combined Participants State: combines Self and dependants
  const [participants, setParticipants] = useState([]);
  const [existingRequest, setExistingRequest] = useState(null);
  const TEST_MODE = true;
  const isFormLocked = existingRequest && !TEST_MODE;
  const [timeline, setTimeline] = useState([]);
  const [preferredDate, setPreferredDate] = useState('');

  // Fetch timeline from server when request exists
  useEffect(() => {
    const fetchTimeline = async () => {
      if (existingRequest && empNo) {
        try {
          const res = await apiClient.get(`/api/ehc/timeline/${empNo}/${existingRequest.ehc_year}`);
          if (res.data && res.data.success) {
            setTimeline(res.data.timeline || []);
          }
        } catch (err) {
          console.error('Error fetching EHC timeline:', err);
        }
      }
    };
    fetchTimeline();
  }, [existingRequest, empNo]);

  // Load all states and existing request details on component mount
  useEffect(() => {
    fetchCurrentRequestAndDetails();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadStates = async () => {
    try {
      const res = await apiClient.get('/api/hospitals/states');
      setStatesList(res.data || []);
      return res.data || [];
    } catch (err) {
      console.error('Error loading states:', err);
      return [];
    }
  };

  const loadCities = async (stateName) => {
    try {
      const res = await apiClient.get(`/api/hospitals/cities?state=${encodeURIComponent(stateName)}`);
      setCitiesList(res.data || []);
      return res.data || [];
    } catch (err) {
      console.error('Error loading cities:', err);
      return [];
    }
  };

  const loadHospitals = async (stateName, cityName) => {
    try {
      const res = await apiClient.get(`/api/hospitals/list?state=${encodeURIComponent(stateName)}&city=${encodeURIComponent(cityName)}`);
      setHospitalsList(res.data || []);
      return res.data || [];
    } catch (err) {
      console.error('Error loading hospitals:', err);
      return [];
    }
  };

  const handleStateChange = async (e) => {
    const selectedState = e.target.value;
    setState(selectedState);
    setCity('');
    setSelectedHospitalId('');
    setHospitalName('');
    setSelectedHospitalDetails(null);
    setHospitalsList([]);
    
    const cities = await loadCities(selectedState);
    if (cities && cities.length === 1) {
      const singleCity = cities[0];
      setCity(singleCity);
      loadHospitals(selectedState, singleCity);
    }
  };

  const handleCityChange = async (e) => {
    const selectedCity = e.target.value;
    setCity(selectedCity);
    setSelectedHospitalId('');
    setHospitalName('');
    setSelectedHospitalDetails(null);
    loadHospitals(state, selectedCity);
  };

  const handleHospitalChange = (val) => {
    if (val) {
      setSelectedHospitalId(val.hospitalId);
      setHospitalName(val.hospitalName);
      setSelectedHospitalDetails(val);
    } else {
      setSelectedHospitalId('');
      setHospitalName('');
      setSelectedHospitalDetails(null);
    }
  };

  const handleCheckboxChange = (idx) => {
    if (isFormLocked) return;
    setParticipants(participants.map((p, i) => i === idx ? { ...p, selected: !p.selected } : p));
  };

  const fetchCurrentRequestAndDetails = async () => {
    try {
      await loadStates();

      const currentRes = await apiClient.get('/api/ehc/current');
      let emp = null;
      let ehcReq = null;
      if (currentRes.data && currentRes.data.success) {
        emp = currentRes.data.employee;
        ehcReq = currentRes.data.ehcRequest;
        if (emp) {
          setEmpDetails({
            name: emp.name || '',
            empNo: emp.employee_id || '',
            phoneNo: emp.mobile || '',
          });
          setMobile(emp.mobile || '');
        }
        if (ehcReq) {
          setExistingRequest(ehcReq);
          setPreferredDate(ehcReq.preferred_examination_date ? ehcReq.preferred_examination_date.split('T')[0] : '');
        } else {
          setExistingRequest(null);
          setPreferredDate('');
        }
      }

      // Fetch dependants
      const depsRes = await apiClient.get('/api/ehc/dependants');
      let depsList = [];
      if (depsRes.data && depsRes.data.success && Array.isArray(depsRes.data.dependants)) {
        depsList = depsRes.data.dependants;
      }

      // Build unified participants list (Self + dependants)
      if (emp) {
        const selfRow = {
          id: 'self',
          name: emp.name || '',
          relation: 'Self',
          type: 'Employee',
          dob: emp.dob ? emp.dob.split('T')[0] : '',
          gender: emp.gender || '',
          selected: false
        };

        const depsMapped = depsList.map(d => ({
          id: String(d.id || d._id || d.name),
          name: d.name,
          relation: d.relationship || d.relation || 'Spouse',
          type: 'Dependant',
          dob: d.dob ? d.dob.split('T')[0] : '',
          gender: d.gender || '',
          selected: false
        }));

        let combined = [selfRow, ...depsMapped];
        if (ehcReq) {
          const scopeParts = parseParticipants(ehcReq.request_scope);
          combined = combined.map(p => {
            const isSel = scopeParts.some(sp => sp.toLowerCase() === p.relation.toLowerCase());
            return { ...p, selected: isSel };
          });
        }
        setParticipants(combined);
      }

      const hospRes = await apiClient.get('/api/hospitals');
      if (hospRes.data && Array.isArray(hospRes.data)) {
        const reqHospitalId = ehcReq?.hospital_id;
        const matchedHosp = reqHospitalId ? hospRes.data.find(h => h.id === reqHospitalId) : null;

        if (matchedHosp) {
          setSelectedHospitalId(matchedHosp.id);
          setHospitalName(matchedHosp.hospital_name);
          setState(matchedHosp.stateName || '');
          setCity(matchedHosp.cityName || '');
          
          const detailsObj = {
            hospitalId: matchedHosp.id,
            hospitalName: matchedHosp.hospital_name,
            address: matchedHosp.address || '',
            contactPerson: matchedHosp.contact_person || '',
            email: matchedHosp.email || '',
            phone: matchedHosp.phone || '',
            validTill: matchedHosp.valid_till || null,
            city: matchedHosp.cityName || '',
            state: matchedHosp.stateName || ''
          };
          setSelectedHospitalDetails(detailsObj);

          await loadCities(matchedHosp.stateName);
          await loadHospitals(matchedHosp.stateName, matchedHosp.cityName);
        } else if (currentRes.data.hospital) {
          const h = currentRes.data.hospital;
          setSelectedHospitalId(h.id);
          setHospitalName(h.hospital_name);
          setState(h.stateName || '');
          setCity(h.cityName || '');

          const detailsObj = {
            hospitalId: h.id,
            hospitalName: h.hospital_name,
            address: h.address || '',
            contactPerson: h.contact_person || '',
            email: h.email || '',
            phone: h.phone || '',
            validTill: h.valid_till || null,
            city: h.cityName || '',
            state: h.stateName || ''
          };
          setSelectedHospitalDetails(detailsObj);

          await loadCities(h.stateName);
          await loadHospitals(h.stateName, h.cityName);
        } else {
          setSelectedHospitalId('');
          setHospitalName('');
          setState('');
          setCity('');
          setSelectedHospitalDetails(null);
          setCitiesList([]);
          setHospitalsList([]);
        }
      }
    } catch (err) {
      console.error('Error fetching data for EHC Form:', err);
    }
  };

  const handleReset = () => {
    setMobile(empDetails.phoneNo || '');
    setDisclaimer(false);
    setSelectedHospitalId('');
    setHospitalName('');
    setState('');
    setCity('');
    setSelectedHospitalDetails(null);
    setCitiesList([]);
    setHospitalsList([]);
    setPreferredDate('');
    setParticipants(participants.map(p => ({ ...p, selected: false })));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!disclaimer || isFormLocked) return;

    if (!state || !city || !selectedHospitalId) {
      setToastSeverity('error');
      setToastMsg('Please select State, City, and an Empanelled Hospital.');
      setToastOpen(true);
      return;
    }

    if (!preferredDate) {
      setToastSeverity('error');
      setToastMsg('Please select your preferred examination date.');
      setToastOpen(true);
      return;
    }

    const prefDateObj = new Date(preferredDate);
    prefDateObj.setHours(0,0,0,0);
    const todayObj = new Date();
    todayObj.setHours(0,0,0,0);

    if (prefDateObj < todayObj) {
      setToastSeverity('error');
      setToastMsg('Preferred examination date cannot be in the past.');
      setToastOpen(true);
      return;
    }

    const maxDateObj = new Date();
    maxDateObj.setDate(maxDateObj.getDate() + 365);
    maxDateObj.setHours(0,0,0,0);
    if (prefDateObj > maxDateObj) {
      setToastSeverity('error');
      setToastMsg('Preferred examination date cannot be more than 365 days in the future.');
      setToastOpen(true);
      return;
    }

    const selectedParts = participants.filter(p => p.selected);
    if (selectedParts.length === 0) {
      setToastSeverity('error');
      setToastMsg('Please select at least one participant (Self or Dependant) for the health checkup.');
      setToastOpen(true);
      return;
    }

    try {
      const selectedScopes = selectedParts.map(p => p.relation.toUpperCase());
      const requestScope = selectedScopes.join(',');

      const res = await apiClient.post('/api/ehc/request', {
        request_scope: requestScope,
        hospital_id: selectedHospitalId,
        state: state,
        city: city,
        preferredExaminationDate: preferredDate
      });

      setToastSeverity('success');
      setToastMsg(res.data.message || 'Executive Health Checkup request successfully registered!');
      setToastOpen(true);
      
      // Reload request details immediately
      await fetchCurrentRequestAndDetails();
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
            {existingRequest && (
              <Alert severity="info" sx={{ mb: 3 }}>
                Executive Health Checkup request already exists for this year ({existingRequest.ehc_year}).
                <br />
                <strong>Status:</strong> {existingRequest.request_status} | <strong>Scope:</strong> {existingRequest.request_scope}
                {existingRequest.hospital_id && hospitalName && (
                  <>
                    <br />
                    <strong>Assigned Hospital:</strong> {hospitalName}
                  </>
                )}
              </Alert>
            )}

            {existingRequest && timeline.length > 0 && (
              <Box sx={{ mb: 3, p: 2, border: '1px solid #AED6F1', borderRadius: 1, bgcolor: '#EBF5FB' }}>
                <Typography variant="subtitle2" color="#0A3D62" sx={{ mb: 1, fontWeight: 700 }}>
                  Application Status History Timeline:
                </Typography>
                <Stack spacing={1}>
                  {timeline.map((item, idx) => (
                    <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        • {item.status} ({item.action_role})
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {item.remarks ? `"${item.remarks}" — ` : ''}{new Date(item.created_at).toLocaleString()}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </Box>
            )}

            <Typography variant="subtitle2" color="#0A3D62" sx={{ mb: 1.5, fontWeight: 700, borderBottom: '1px solid #BDC3C7', pb: 0.5 }}>
              Employee Details (EmpData Master)
            </Typography>

            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={4}>
                <TextField label="Employee Code" value={empNo.toUpperCase()} fullWidth size="small" disabled InputProps={{ sx: { bgcolor: '#F4F6F7' } }} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="Employee Name" value={name} fullWidth size="small" disabled InputProps={{ sx: { bgcolor: '#F4F6F7' } }} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="Contact Mobile Number" value={mobile} onChange={(e) => setMobile(e.target.value)} fullWidth size="small" required disabled={isFormLocked} />
              </Grid>
            </Grid>

            <Typography variant="subtitle2" color="#0A3D62" sx={{ mb: 1.5, fontWeight: 700, borderBottom: '1px solid #BDC3C7', pb: 0.5 }}>
              Hospital Information
            </Typography>

            {/* Hospital controls — dynamic expanding flex row */}
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 3,
                mb: 3,
                alignItems: 'center',
              }}
            >
              {/* ── State ── expands from 230px up to 300px based on text length */}
              <FormControl
                required
                disabled={isFormLocked}
                sx={{
                  flex: { xs: '1 1 100%', sm: '0 0 auto' },
                  width: {
                    xs: '100%',
                    sm: state
                      ? `${Math.min(300, Math.max(230, state.length * 9 + 88))}px`
                      : '230px',
                  },
                  transition: 'width 250ms ease',
                }}
              >
                <InputLabel id="state-select-label">Select State</InputLabel>
                <Select
                  labelId="state-select-label"
                  value={state}
                  label="Select State"
                  onChange={handleStateChange}
                  displayEmpty
                  sx={{
                    height: 56,
                    bgcolor: isFormLocked ? '#F4F6F7' : undefined,
                  }}
                  MenuProps={{
                    PaperProps: { sx: { minWidth: 260 } },
                  }}
                >
                  {statesList.map((st) => (
                    <MenuItem key={st} value={st}>{st}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* ── City ── expands from 230px up to 340px based on text length */}
              <FormControl
                required
                disabled={isFormLocked || !state}
                sx={{
                  flex: { xs: '1 1 100%', sm: '0 0 auto' },
                  width: {
                    xs: '100%',
                    sm: city
                      ? `${Math.min(340, Math.max(230, city.length * 9 + 88))}px`
                      : '230px',
                  },
                  transition: 'width 250ms ease',
                }}
              >
                <InputLabel id="city-select-label">Select City</InputLabel>
                <Select
                  labelId="city-select-label"
                  value={city}
                  label="Select City"
                  onChange={handleCityChange}
                  displayEmpty
                  sx={{
                    height: 56,
                    bgcolor: (!state || isFormLocked) ? '#F4F6F7' : undefined,
                  }}
                  MenuProps={{
                    PaperProps: { sx: { minWidth: 300 } },
                  }}
                >
                  {citiesList.map((ct) => (
                    <MenuItem key={ct} value={ct}>{ct}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* ── Hospital ── fills remaining space, grows up to 700px */}
              <Box
                sx={{
                  flex: { xs: '1 1 100%', sm: '1 1 230px' },
                  minWidth: { sm: '230px' },
                  maxWidth: { sm: '700px' },
                  transition: 'min-width 250ms ease',
                }}
              >
                <Autocomplete
                  options={hospitalsList}
                  getOptionLabel={(option) => option.hospitalName || ''}
                  value={hospitalsList.find(h => String(h.hospitalId) === String(selectedHospitalId)) || null}
                  onChange={(event, newValue) => {
                    handleHospitalChange(newValue);
                  }}
                  renderOption={(props, option) => (
                    <li
                      {...props}
                      style={{
                        minHeight: 48,
                        padding: '10px 16px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: 'block',
                        fontSize: '0.9rem',
                      }}
                    >
                      {option.hospitalName}
                    </li>
                  )}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      fullWidth
                      label="Search & Select Hospital"
                      required
                      placeholder={!city ? 'Select State and City first' : 'Type hospital name to search...'}
                      sx={{
                        '& .MuiInputBase-root': {
                          height: 56,
                          bgcolor: (!city || isFormLocked) ? '#F4F6F7' : undefined,
                        },
                        '& .MuiInputBase-input': { py: 0 },
                      }}
                    />
                  )}
                  slotProps={{
                    paper: {
                      sx: {
                        minWidth: 600,
                        maxWidth: 750,
                      },
                    },
                  }}
                  disabled={isFormLocked || !city}
                  noOptionsText={
                    state && city && hospitalsList.length === 0
                      ? 'No empanelled hospitals are available in this location.'
                      : 'Type to search...'
                  }
                />
              </Box>
            </Box>

            {/* Read-Only Hospital Details Card */}
            {selectedHospitalDetails && (
              <Paper
                variant="outlined"
                sx={{
                  p: 3,
                  mb: 3,
                  border: '1px solid #AED6F1',
                  borderRadius: '12px',
                  bgcolor: '#EBF5FB',
                  width: '100%',
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0A3D62', mb: 2, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Empanelled Hospital Details
                </Typography>
                <Stack spacing={2}>
                  {/* Hospital Name */}
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                    <Typography sx={{ fontSize: '1.3rem', lineHeight: 1.3 }}>🏥</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 700, color: '#1A252F', lineHeight: 1.4, wordBreak: 'break-word' }}>
                      {selectedHospitalDetails.hospitalName}
                    </Typography>
                  </Box>
                  {/* Address */}
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                    <Typography sx={{ fontSize: '1.1rem', lineHeight: 1.5, flexShrink: 0 }}>📍</Typography>
                    <Typography variant="body2" sx={{ color: '#2C3E50', lineHeight: 1.6, wordBreak: 'break-word' }}>
                      {[selectedHospitalDetails.address, selectedHospitalDetails.city, selectedHospitalDetails.state]
                        .filter(Boolean)
                        .join(', ')}
                    </Typography>
                  </Box>
                  {/* Phone */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Typography sx={{ fontSize: '1.1rem', lineHeight: 1 }}>📞</Typography>
                    <Typography variant="body2" sx={{ color: '#2C3E50' }}>
                      {selectedHospitalDetails.phone || 'N/A'}
                    </Typography>
                  </Box>
                  {/* Valid Till */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Typography sx={{ fontSize: '1.1rem', lineHeight: 1 }}>📅</Typography>
                    <Typography variant="body2" sx={{ color: '#2C3E50' }}>
                      {selectedHospitalDetails.validTill
                        ? `Valid Till: ${new Date(selectedHospitalDetails.validTill).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
                        : 'Permanent'}
                    </Typography>
                  </Box>
                </Stack>
              </Paper>
            )}

            {/* Preferred Examination Date Section */}
            <Typography variant="subtitle2" color="#0A3D62" sx={{ mt: 3, mb: 1.5, fontWeight: 700, borderBottom: '1px solid #BDC3C7', pb: 0.5 }}>
              Preferred Examination Date *
            </Typography>
            <Box sx={{ mb: 3 }}>
              <TextField
                type="date"
                size="small"
                value={preferredDate || ""}
                onChange={(e) => setPreferredDate(e.target.value)}
                required
                disabled={isFormLocked}
                InputLabelProps={{
                  shrink: false
                }}
                inputProps={{
                  min: new Date().toISOString().split('T')[0],
                  max: (() => {
                    const maxDate = new Date();
                    maxDate.setDate(maxDate.getDate() + 365);
                    return maxDate.toISOString().split('T')[0];
                  })()
                }}
                sx={{
                  width: { xs: '100%', sm: 300 },
                  bgcolor: isFormLocked ? '#F4F6F7' : undefined,
                }}
              />
            </Box>

            <Typography variant="subtitle2" color="#0A3D62" sx={{ mb: 1.5, fontWeight: 700, borderBottom: '1px solid #BDC3C7', pb: 0.5 }}>
              Participant Selection
            </Typography>

            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #BDC3C7', borderRadius: 1, mb: 3 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F4F6F7' }}>
                  <TableRow>
                    <TableCell width="60px" sx={{ fontWeight: 700, py: 1 }}>Select</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Name</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Relationship</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Type</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>DOB</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Gender</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Age</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {participants.map((p, idx) => (
                    <TableRow key={idx} hover>
                      <TableCell sx={{ py: 0.5 }}>
                        <Checkbox checked={p.selected} onChange={() => handleCheckboxChange(idx)} size="small" disabled={isFormLocked} />
                      </TableCell>
                      <TableCell sx={{ py: 0.5, fontWeight: 600 }}>{p.name}</TableCell>
                      <TableCell sx={{ py: 0.5 }}>{p.relation}</TableCell>
                      <TableCell sx={{ py: 0.5 }}>{p.type}</TableCell>
                      <TableCell sx={{ py: 0.5 }}>{p.dob ? formatToDMY(p.dob) : '—'}</TableCell>
                      <TableCell sx={{ py: 0.5 }}>{p.gender}</TableCell>
                      <TableCell sx={{ py: 0.5 }}>{p.dob ? calculateAge(p.dob) : '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <FormControlLabel
              control={<Checkbox checked={disclaimer} onChange={(e) => setDisclaimer(e.target.checked)} required={!isFormLocked} size="small" disabled={isFormLocked} />}
              label={
                <Typography variant="caption" color="text.secondary">
                  I hereby declare that all particulars filled in this medical checkup request form are correct, and matching our master registers. False logs are subject to disciplinary action.
                </Typography>
              }
              sx={{ mb: 3.5, display: 'flex', alignItems: 'flex-start' }}
            />

            <Divider sx={{ mb: 2 }} />

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button type="button" variant="outlined" color="primary" startIcon={<Clear />} onClick={handleReset} size="small" sx={{ borderRadius: 1 }} disabled={isFormLocked}>
                Reset Form
              </Button>
              <Button type="submit" variant="contained" color="secondary" startIcon={<AssignmentTurnedIn />} disabled={!disclaimer || isFormLocked} size="small" sx={{ borderRadius: 1, px: 3 }}>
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
                <TextField 
                  label="Valid Empanelment Upto" 
                  type="date" 
                  value={validUpto} 
                  onChange={(e) => setValidUpto(e.target.value)} 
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
                  <TextField 
                    label="Valid Empanelment Upto" 
                    type="date" 
                    value={validUpto} 
                    onChange={(e) => setValidUpto(e.target.value)} 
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

const formatClarificationDate = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'N/A';
  const day = String(date.getDate()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const hoursStr = String(hours).padStart(2, '0');
  return `${day}-${month}-${year} ${hoursStr}:${minutes} ${ampm}`;
};
// ─────────────────────────────────────────────────────────────────────────────
// ── 3. APPROVE/REJECT REQUEST PAGE ───────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const ApproveRejectPage = () => {
  const [requests, setRequests] = useState([]);
  const [dashboardStats, setDashboardStats] = useState({
    pendingApprovals:     0,
    approvedToday:        0,
    rejectedToday:        0,
    claimsValueToday:     0,
    waitingDocuments:     0,
    documentsSubmitted:   0,
    clarificationsRaised: 0,
    assignedRequests:     0
  });

  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterHospital, setFilterHospital] = useState('ALL');
  const [filterDate, setFilterDate] = useState('');
  const [hospitalOptions, setHospitalOptions] = useState([]); // loaded from Hospital Master
  const [remarks, setRemarks] = useState('');
  const [selectedReq, setSelectedReq] = useState(null);
  const [approvedParticipants, setApprovedParticipants] = useState({});

  useEffect(() => {
    if (selectedReq && selectedReq.type === 'Health Checkup') {
      const parts = parseParticipants(selectedReq.ehcApprovedScope || selectedReq.ehcRequestScope);
      const initialMap = {};
      parts.forEach(p => {
        initialMap[p.toLowerCase()] = true;
      });
      setApprovedParticipants(initialMap);
    } else {
      setApprovedParticipants({});
    }
  }, [selectedReq]);

  const [clarifyDialogOpen, setClarifyDialogOpen] = useState(false);
  const [rejectionDialogOpen, setRejectionDialogOpen] = useState(false);

  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);
  const [toastSeverity, setToastSeverity] = useState('success');

  const getDisplayStatus = (rawStatus) => {
    switch (rawStatus) {
      case 'PENDING':
        return 'Awaiting HR Review';
      case 'HR_APPROVED':
        return 'HR Approved';
      case 'HR_REJECTED':
        return 'HR Rejected';
      case 'CLARIFICATION_REQUIRED':
      case 'EMPLOYEE_CLARIFICATION_REQUIRED':
        return 'Clarification Required';
      case 'HR_CLARIFICATION_REQUIRED':
        return 'HR Clarification Required';
      case 'FINANCE_PREPARER_CLARIFICATION_REQUIRED':
        return 'Finance Preparer Clarification Required';
      case 'UNDER_INTERNAL_REVIEW':
        return 'Under Internal Review';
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
      case 'HR_APPROVED':
      case 'APPROVED':
      case 'PAID':
        return {
          bgcolor: '#E8F8F5',
          color: '#1E8449',
          borderColor: 'rgba(30,132,73,0.1)'
        };
      case 'HR_REJECTED':
      case 'REJECTED':
      case 'FINANCE_REJECTED':
        return {
          bgcolor: '#FADBD8',
          color: '#C0392B',
          borderColor: 'rgba(192,57,43,0.1)'
        };
      case 'CLARIFICATION_REQUIRED':
      case 'EMPLOYEE_CLARIFICATION_REQUIRED':
        return {
          bgcolor: '#F5EEF8',
          color: '#8E44AD',
          borderColor: 'rgba(142,68,173,0.1)'
        };
      case 'HR_CLARIFICATION_REQUIRED':
      case 'FINANCE_PREPARER_CLARIFICATION_REQUIRED':
        return {
          bgcolor: '#FCF3CF',
          color: '#D4AC0D',
          borderColor: 'rgba(212,172,13,0.1)'
        };
      case 'UNDER_INTERNAL_REVIEW':
        return {
          bgcolor: '#EBF5FB',
          color: '#2980B9',
          borderColor: 'rgba(41,128,185,0.1)'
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
      case 'HR_APPROVED':
      case 'APPROVED':
      case 'PAID':
        return '#27AE60';
      case 'HR_REJECTED':
      case 'REJECTED':
      case 'FINANCE_REJECTED':
        return '#C0392B';
      case 'CLARIFICATION_REQUIRED':
      case 'EMPLOYEE_CLARIFICATION_REQUIRED':
        return '#8E44AD';
      case 'HR_CLARIFICATION_REQUIRED':
      case 'FINANCE_PREPARER_CLARIFICATION_REQUIRED':
        return '#D4AC0D';
      case 'UNDER_INTERNAL_REVIEW':
        return '#2980B9';
      default:
        return '#7F8C8D';
    }
  };

  const handleViewFile = async (filePath, fileType) => {
    try {
      if (!filePath) return;
      const filename = filePath.split('/').pop();
      setToastMsg('Opening file securely...');
      setToastSeverity('info');
      setToastOpen(true);

      const res = await apiClient.get(`/api/files/view/${filename}`, {
        responseType: 'blob',
      });

      const fileBlob = new Blob([res.data], {
        type: res.headers['content-type'] || fileType || 'application/pdf',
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

  const fetchRequests = async () => {
    try {
      const res = await apiClient.get('/api/files/all');
      const mapped = res.data.map(claim => {
        const raw = claim.rawStatus || claim.status || 'PENDING';
        return {
          id: String(claim.id || claim._id),
          empId: claim.uploadedBy || 'N/A',
          name: claim.employeeName || claim.uploadedBy || 'Employee',
          type: claim.claimType || 'N/A',
          hospital: claim.hospitalName || 'N/A',
          amount: claim.claimAmount || 0,
          date: claim.uploadDate ? new Date(claim.uploadDate).toISOString().split('T')[0] : '',
          status: raw,
          rawStatus: raw,
          priority: claim.priority || 'MEDIUM',
          summary: claim.remarks || '',
          attachments: claim.filename ? [{ name: claim.filename, path: claim.filepath }] : [],
          approvalDate: claim.approvalDate ? new Date(claim.approvalDate).toISOString().split('T')[0] : '',
          checkupDate: claim.checkupDate || null,
          spouseName: claim.spouseName || 'N/A',
          state: claim.state || '',
          city: claim.city || '',
          clarificationRemarks: claim.clarificationRemarks || claim.clarification_remarks || '',
          employee_clarification_response: claim.employee_clarification_response || '',
          clarification_response_date: claim.clarification_response_date || null,
          medical_bill: claim.medical_bill || claim.filepath || '',
          summary_report: claim.summary_report || claim.summaryReportPath || '',
          additional_documents: claim.additional_documents || [],
          rejectedBy: claim.rejectedBy || '',
          rejectionReason: claim.rejectionReason || '',
          rejectionDate: claim.rejectionDate || null,
          assigned_hr_id: claim.assigned_hr_id || null,
          assigned_finance_id: claim.assigned_finance_id || null,
          ehcEmployeeName: claim.ehcEmployeeName || '',
          ehcGender: claim.ehcGender || '',
          ehcDob: claim.ehcDob || '',
          ehcAge: claim.ehcAge || '',
          ehcMobile: claim.ehcMobile || '',
          ehcDesignation: claim.ehcDesignation || '',
          ehcDepartment: claim.ehcDepartment || '',
          ehcEmploymentPlacement: claim.ehcEmploymentPlacement || '',
          ehcCategory: claim.ehcCategory || '',
          ehcPreferredExaminationDate: claim.ehcPreferredExaminationDate || '',
          ehcRequestScope: claim.ehcRequestScope || '',
          ehcApprovedScope: claim.ehcApprovedScope || '',
          ehcYear: claim.ehcYear || '',
          ehcRequestDate: claim.ehcRequestDate || '',
          hospitalName: claim.hospitalName || 'N/A',
          hospitalAddress: claim.hospitalAddress || '',
          hospitalValidTill: claim.hospitalValidTill || '',
          hospitalCode: claim.hospitalCode || '',
          hospitalCity: claim.hospitalCity || '',
          hospitalState: claim.hospitalState || '',
          hospitalCategory: claim.hospitalCategory || '',
          hospitalPhone: claim.hospitalPhone || '',
          hospitalEmpanelled: claim.hospitalEmpanelled || '',
          employeeCode: claim.employeeCode || '',
          employeePhone: claim.employeePhone || '',
          employeeDob: claim.employeeDob || '',
          employeeGender: claim.employeeGender || '',
          employeeDepartment: claim.employeeDepartment || '',
          employeeEmail: claim.employeeEmail || '',
          employeeIntercom: claim.employeeIntercom || '',
          employeeDateOfJoining: claim.employeeDateOfJoining || '',
          employeeGrade: claim.employeeGrade || '',
          employeeLocation: claim.employeeLocation || '',
          employeeDivision: claim.employeeDivision || '',
          employeeCategory: claim.employeeCategory || '',
          employeeDesignation: claim.employeeDesignation || '',
          lastEhcDate: claim.lastEhcDate || '',
          dependents: claim.dependents || []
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
      // Prefer the full cards shape; fall back to flat compat fields
      const c = res.data.cards || {};
      setDashboardStats({
        pendingApprovals:     c.pendingApprovals     ?? res.data.pendingCount     ?? 0,
        approvedToday:        c.approvedToday        ?? res.data.approvedCount    ?? 0,
        rejectedToday:        c.rejectedToday        ?? res.data.rejectedCount    ?? 0,
        claimsValueToday:     c.claimsValueToday     ?? res.data.totalClaimsValue ?? 0,
        waitingDocuments:     c.waitingDocuments     ?? 0,
        documentsSubmitted:   c.documentsSubmitted   ?? 0,
        clarificationsRaised: c.clarificationsRaised ?? 0,
        assignedRequests:     c.assignedRequests     ?? 0
      });
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    }
  };

  // Load active hospitals from Hospital Master for the filter dropdown
  const loadHospitalOptions = async () => {
    try {
      const res = await apiClient.get('/api/hospitals');
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const active = (res.data || []).filter(h => {
        if (!h.valid_till) return true;
        return new Date(h.valid_till) >= today;
      });
      setHospitalOptions(active);
    } catch (err) {
      console.error('Error loading hospital options:', err);
    }
  };

  useEffect(() => {
    fetchRequests();
    fetchDashboardStats();
    loadHospitalOptions();

    // Auto-refresh dashboard stats every 30 seconds
    const statsInterval = setInterval(() => {
      fetchDashboardStats();
    }, 30000);

    return () => clearInterval(statsInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (requests && requests.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const claimIdParam = params.get('claimId');
      if (claimIdParam) {
        const match = requests.find(r => String(r.id || r._id) === String(claimIdParam));
        if (match) {
          setSelectedReq(match);
        }
      }
    }
  }, [requests]);

  const handleAction = async (status) => {
    if (!selectedReq) return;
    try {
      const approvedScopeList = Object.keys(approvedParticipants)
        .filter(k => approvedParticipants[k])
        .map(k => k.toUpperCase());
      const approvedScopeStr = approvedScopeList.join(',');

      await apiClient.put(`/api/files/approve/${selectedReq.id}`, {
        status,
        remarks,
        approvedScope: approvedScopeStr
      });
      setToastSeverity('success');
      setToastMsg(`Application ${selectedReq.id} has been successfully updated to ${status.toLowerCase()}.`);
      setToastOpen(true);
      fetchRequests();
      fetchDashboardStats();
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

  const handleClarifySubmit = async (clarificationRemarks) => {
    if (!selectedReq) return;
    try {
      await apiClient.put(`/api/files/approve/${selectedReq.id}`, {
        status: 'EMPLOYEE_CLARIFICATION_REQUIRED',
        remarks: clarificationRemarks
      });
      setToastSeverity('success');
      setToastMsg(`Clarification request sent successfully for claim ${selectedReq.id}.`);
      setToastOpen(true);
      fetchRequests();
      fetchDashboardStats();
    } catch (err) {
      console.error('Error sending clarification:', err);
      const errMsg = err.response?.data?.message || 'Failed to request clarification.';
      setToastSeverity('error');
      setToastMsg(errMsg);
      setToastOpen(true);
    } finally {
      setSelectedReq(null);
      setClarifyDialogOpen(false);
    }
  };

  const handleRejectSubmit = async (rejectionRemarks) => {
    if (!selectedReq) return;
    try {
      await apiClient.put(`/api/files/approve/${selectedReq.id}`, {
        status: 'HR_REJECTED',
        remarks: rejectionRemarks
      });
      setToastSeverity('success');
      setToastMsg(`Application ${selectedReq.id} has been rejected.`);
      setToastOpen(true);
      fetchRequests();
      fetchDashboardStats();
    } catch (err) {
      console.error('Error rejecting claim:', err);
      const errMsg = err.response?.data?.message || 'Failed to reject claim.';
      setToastSeverity('error');
      setToastMsg(errMsg);
      setToastOpen(true);
    } finally {
      setSelectedReq(null);
      setRejectionDialogOpen(false);
    }
  };

  const handleExport = () => {
    try {
      const rows = filteredRequests.map(r => ({
        'Claim ID': r.id,
        'Employee ID': r.empId,
        'Employee Name': r.name,
        'Category': r.type,
        'Hospital': r.hospital,
        'Amount (₹)': r.amount,
        'Date': r.date,
        'Status': r.rawStatus,
        'Priority': r.priority
      }));
      if (rows.length === 0) {
        setToastMsg('No records to export for the current filter selection.');
        setToastSeverity('warning');
        setToastOpen(true);
        return;
      }
      const headers = Object.keys(rows[0]);
      const csvLines = [
        headers.join(','),
        ...rows.map(row =>
          headers.map(h => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(',')
        )
      ];
      const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `HR_Claims_Export_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setToastMsg(`Exported ${rows.length} record${rows.length !== 1 ? 's' : ''} successfully.`);
      setToastSeverity('success');
      setToastOpen(true);
    } catch (err) {
      console.error('Export error:', err);
      setToastMsg('Export failed. Please try again.');
      setToastSeverity('error');
      setToastOpen(true);
    }
  };

  // Stats labels
  const pendingLabel  = 'Pending Requests';
  const approvedLabel = 'Approved Today';
  const rejectedLabel = 'Rejected Today';

  // Dashboard card values — all sourced from SQL via fetchDashboardStats
  const pendingRequestsCount  = dashboardStats.pendingApprovals;
  const approvedTodayCount    = dashboardStats.approvedToday;
  const rejectedRequestsCount = dashboardStats.rejectedToday;
  const totalClaimsValue      = dashboardStats.claimsValueToday;

  // Dynamic Category options — derived from SQL-backed requests, deduplicated
  const categoryOptions = [...new Set(requests.map(r => r.type).filter(Boolean))].sort();

  // Dynamic Status options — grouped by workflow stage
  const STATUS_FILTER_OPTIONS = [
    { value: 'PENDING',       label: 'Pending Approval' },
    { value: 'DOCS SUBMITTED', label: 'Docs Submitted – Verify' },
    { value: 'WAITING DOCS',  label: 'Waiting for Documents' },
    { value: 'APPROVED',      label: 'Approved' },
    { value: 'REJECTED',      label: 'Rejected' },
    { value: 'UNDER REVIEW',  label: 'Under Review' },
  ].filter(opt => {
    return requests.some(r => {
      if (opt.value === 'PENDING')        return ['PENDING'].includes(r.rawStatus);
      if (opt.value === 'DOCS SUBMITTED') return ['DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING'].includes(r.rawStatus);
      if (opt.value === 'WAITING DOCS')  return ['WAITING_DOCUMENT_UPLOAD'].includes(r.rawStatus);
      if (opt.value === 'APPROVED')      return ['HR_APPROVED','FINANCE_APPROVED','PAID'].includes(r.rawStatus);
      if (opt.value === 'REJECTED')      return ['HR_REJECTED','FINANCE_REJECTED','REJECTED'].includes(r.rawStatus);
      if (opt.value === 'UNDER REVIEW')  return ['CLARIFICATION_REQUIRED','EMPLOYEE_CLARIFICATION_REQUIRED'].includes(r.rawStatus);
      return false;
    });
  });

  const filteredRequests = requests.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.empId.includes(search) ||
      r.id.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = filterCategory === 'ALL' || r.type === filterCategory;

    // Status matching — each filter value maps to its workflow stage
    let matchesStatus = false;
    if (filterStatus === 'ALL') {
      matchesStatus = true;
    } else if (filterStatus === 'PENDING') {
      // Initial approval queue: only claims awaiting the first HR decision
      matchesStatus = ['PENDING'].includes(r.rawStatus);
    } else if (filterStatus === 'DOCS SUBMITTED') {
      // Document verification queue: employee has uploaded, HR needs to verify
      matchesStatus = ['DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING'].includes(r.rawStatus);
    } else if (filterStatus === 'WAITING DOCS') {
      // Monitoring queue: HR approved, waiting for employee to upload documents
      matchesStatus = ['WAITING_DOCUMENT_UPLOAD'].includes(r.rawStatus);
    } else if (filterStatus === 'APPROVED') {
      matchesStatus = ['HR_APPROVED', 'FINANCE_APPROVED', 'PAID'].includes(r.rawStatus);
    } else if (filterStatus === 'REJECTED') {
      matchesStatus = ['HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(r.rawStatus);
    } else if (filterStatus === 'UNDER REVIEW') {
      matchesStatus = ['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(r.rawStatus);
    } else {
      matchesStatus = r.rawStatus === filterStatus;
    }

    const matchesHospital = filterHospital === 'ALL' || r.hospital === filterHospital;
    const matchesDate = !filterDate || r.date === filterDate;
    return matchesSearch && matchesCategory && matchesStatus && matchesHospital && matchesDate;
  });

  // Default table view — only the initial approval queue (PENDING)
  // WAITING_DOCUMENT_UPLOAD → monitoring only, not actionable here
  // DOCUMENTS_SUBMITTED / HR_VERIFICATION_PENDING → verification queue, shown via filter
  const displayClaims = filteredRequests.filter(r => {
    if (filterStatus === 'ALL') {
      return ['PENDING'].includes(r.rawStatus);
    }
    return true;
  });

  return (
    <DashboardLayout title="HR Approval Center">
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
              Review healthcare reimbursement claims.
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
            {
              title: 'Claims Value Today',
              value: totalClaimsValue > 0 ? formatCurrency(totalClaimsValue) : formatCurrency(0),
              icon: <AccountBalanceWallet sx={{ fontSize: 24, color: '#008080' }} />,
              color: '#E0F2F1',
              borderColor: 'rgba(0, 128, 128, 0.15)',
              trend: 'Approved Today',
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

            {/* Category Dropdown — dynamic from SQL-backed requests */}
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
                  {categoryOptions.map((cat) => (
                    <MenuItem key={cat} value={cat} sx={{ fontSize: '0.82rem' }}>{cat}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Status Dropdown — dynamic from SQL-backed requests */}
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
                  {STATUS_FILTER_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value} sx={{ fontSize: '0.82rem' }}>{opt.label}</MenuItem>
                  ))}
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
                  {hospitalOptions.map((h) => (
                    <MenuItem key={h.id} value={h.hospital_name} sx={{ fontSize: '0.82rem' }}>
                      {h.hospital_name}
                    </MenuItem>
                  ))}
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
                slotProps={{
                  inputLabel: {
                    shrink: true,
                  },
                }}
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

              {selectedReq.rawStatus === 'HR_VERIFICATION_PENDING' && (
                <Box sx={{ mx: 3, mt: 3, mb: -1.5 }}>
                  <Chip
                    label="Clarification Resubmitted - Updated Files"
                    color="warning"
                    variant="filled"
                    icon={<FilePresent />}
                    sx={{
                      fontWeight: 800,
                      fontSize: '0.72rem',
                      textTransform: 'uppercase',
                      borderRadius: 1.5,
                      px: 1,
                      bgcolor: '#FFF5E6',
                      color: '#D35400',
                      border: '1px solid rgba(211,84,0,0.15)'
                    }}
                  />
                </Box>
              )}

              {/* Drawer Content Panel Body */}
              <Box sx={{ flex: 1, overflowY: 'auto', p: 3 }}>

                {/* 1. Applicant Specs Card */}
                {selectedReq.type !== 'Health Checkup' ? (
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
                ) : (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, pb: 2, borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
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
                      {selectedReq.name.charAt(0)}
                    </Avatar>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 800, color: '#2C3E50', lineHeight: 1.2 }}>
                        {selectedReq.employeeName || selectedReq.ehcEmployeeName || selectedReq.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 700 }}>
                        {selectedReq.ehcDesignation || 'Engineer'} • {selectedReq.ehcEmploymentPlacement || 'Unit OPS'}
                      </Typography>
                      <Typography variant="caption" sx={{ bgcolor: '#F4F6F7', px: 1, py: 0.25, borderRadius: 1, color: '#7F8C8D', fontWeight: 600, display: 'inline-block', mt: 0.5 }}>
                        Emp ID: #{selectedReq.employeeCode || selectedReq.empId}
                      </Typography>
                    </Box>
                  </Box>
                )}

                {selectedReq.rawStatus === 'HR_CLARIFICATION_REQUIRED' && (
                  <Box sx={{ p: 2, bgcolor: '#FFF9E6', borderLeft: '4px solid #F39C12', borderRadius: '4px', mt: 2, mb: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#D35400', mb: 0.5 }}>
                      Clarification Requested
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#7F8C8D', mb: 0.5 }}>
                      <strong>Requested By:</strong> Finance
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#2C3E50', mb: 0.5 }}>
                      <strong>Reason:</strong> "{selectedReq.clarificationRemarks || 'No details provided.'}"
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#C0392B', mt: 1, fontWeight: 600 }}>
                      <strong>Required Action:</strong> Please address the Finance queries, provide audit remarks below, and Approve/Forward to resubmit.
                    </Typography>
                  </Box>
                )}

                {selectedReq.clarification_response_date && (
                  <Box sx={{ p: 2, bgcolor: '#FFFBF0', borderLeft: '4px solid #E67E22', borderRadius: '4px', mt: 2.5, mb: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#D35400', mb: 1.5, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      Clarification History
                    </Typography>
                    <Stack spacing={1.5}>
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">HR CLARIFICATION REQUEST</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50', fontStyle: 'italic', bgcolor: 'rgba(0,0,0,0.02)', p: 1, borderRadius: 1, whiteSpace: 'pre-wrap' }}>
                          "{selectedReq.clarificationRemarks || 'No remarks provided.'}"
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">EMPLOYEE CLARIFICATION RESPONSE</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50', bgcolor: 'rgba(230,126,34,0.03)', p: 1, borderRadius: 1, whiteSpace: 'pre-wrap' }}>
                          {(selectedReq.employee_clarification_response && selectedReq.employee_clarification_response.trim()) ? selectedReq.employee_clarification_response.trim() : 'No response provided'}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">CLARIFICATION RESPONSE DATE</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>
                          {formatClarificationDate(selectedReq.clarification_response_date)}
                        </Typography>
                      </Box>
                    </Stack>
                  </Box>
                )}

                {/* 2. Medical Summary (Only for Reimbursement) */}
                {selectedReq.type !== 'Health Checkup' && (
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
                )}

                {/* Structured Redesigned EHC Console (Only for Health Checkup) */}
                {/* Structured Redesigned EHC Console (Only for Health Checkup) */}
                {selectedReq.type === 'Health Checkup' && (() => {
                  const displayAge = selectedReq.ehcAge || calculateAge(selectedReq.employeeDob || selectedReq.ehcDob) || 'N/A';
                  const participantsList = buildParticipantsList(
                    selectedReq.ehcRequestScope,
                    selectedReq.employeeName || selectedReq.ehcEmployeeName || selectedReq.name,
                    selectedReq.employeeDob || selectedReq.ehcDob,
                    selectedReq.employeeGender || selectedReq.ehcGender,
                    displayAge,
                    selectedReq.dependents
                  );

                  return (
                    <Grid container spacing={3} sx={{ mt: 1 }}>
                      
                      {/* LEFT COLUMN */}
                      <Grid item xs={12} md={7}>
                        <Stack spacing={3}>
                          
                          {/* CARD 1: Employee Details */}
                          <Card variant="outlined" sx={{ bgcolor: '#FFFFFF', borderRadius: 2.5, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', p: 3, border: '1px solid rgba(0,0,0,0.08)' }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0056B3', mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                              <People sx={{ fontSize: 18 }} /> Employee Details
                            </Typography>
                            <Grid container spacing={2.5}>
                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">EMPLOYEE NAME</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.employeeName || selectedReq.ehcEmployeeName || selectedReq.name || 'N/A'}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">DOB</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.employeeDob || selectedReq.ehcDob || 'N/A'}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">EMPLOYMENT STATUS</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.employeeCategory || 'N/A'}</Typography>
                              </Grid>
                              
                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">EMPLOYEE ID</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.employeeCode || selectedReq.empId ? `#${selectedReq.employeeCode || selectedReq.empId}` : 'N/A'}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">AGE</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{displayAge !== 'N/A' ? `${displayAge} Years` : 'N/A'}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">DATE OF JOINING</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.employeeDateOfJoining || 'N/A'}</Typography>
                              </Grid>

                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">DESIGNATION</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.employeeDesignation || 'N/A'}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">GENDER</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.employeeGender || selectedReq.ehcGender || 'N/A'}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">GRADE</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.employeeGrade || 'N/A'}</Typography>
                              </Grid>

                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">DEPARTMENT</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.employeeDepartment || selectedReq.ehcDepartment || 'N/A'}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">MOBILE NUMBER</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.employeePhone || selectedReq.ehcMobile || 'N/A'}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">LOCATION</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.employeeLocation || 'N/A'}</Typography>
                              </Grid>

                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">DIVISION / UNIT</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.employeeDivision || 'N/A'}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={6} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">INTERCOM NUMBER</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.employeeIntercom || 'N/A'}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={12} md={4}>
                                <Typography variant="caption" color="text.secondary" display="block">EMAIL ID</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50', wordBreak: 'break-all' }}>{selectedReq.employeeEmail || 'N/A'}</Typography>
                              </Grid>
                            </Grid>
                          </Card>

                          {/* CARD 3: Participants */}
                          <Card variant="outlined" sx={{ bgcolor: '#FFFFFF', borderRadius: 2.5, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', p: 3, border: '1px solid rgba(0,0,0,0.08)' }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0056B3', mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                              <People sx={{ fontSize: 18 }} /> Participants
                            </Typography>
                            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5, mb: 2 }}>
                              <Table size="small">
                                <TableHead sx={{ bgcolor: '#F8F9FA' }}>
                                  <TableRow>
                                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62', fontSize: '0.75rem' }}>#</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62', fontSize: '0.75rem' }}>NAME</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62', fontSize: '0.75rem' }}>RELATIONSHIP</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62', fontSize: '0.75rem' }}>TYPE</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62', fontSize: '0.75rem' }}>DOB</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62', fontSize: '0.75rem' }}>GENDER</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62', fontSize: '0.75rem' }}>AGE</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62', fontSize: '0.75rem' }}>APPROVED</TableCell>
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {participantsList.map((p, idx) => {
                                    const key = p.relationship.includes('Self') ? 'self' : p.relationship.toLowerCase();
                                    return (
                                      <TableRow key={idx}>
                                        <TableCell sx={{ fontSize: '0.75rem' }}>{idx + 1}</TableCell>
                                        <TableCell sx={{ fontWeight: 700, color: '#2C3E50', fontSize: '0.75rem' }}>{p.name}</TableCell>
                                        <TableCell sx={{ fontSize: '0.75rem' }}>{p.relationship}</TableCell>
                                        <TableCell sx={{ fontSize: '0.75rem' }}>{p.type}</TableCell>
                                        <TableCell sx={{ fontSize: '0.75rem' }}>{formatToDMY(p.dob)}</TableCell>
                                        <TableCell sx={{ fontSize: '0.75rem' }}>{p.gender}</TableCell>
                                        <TableCell sx={{ fontSize: '0.75rem' }}>{p.age}</TableCell>
                                        <TableCell sx={{ fontSize: '0.75rem', p: 0.5 }}>
                                          <Checkbox
                                            checked={!!approvedParticipants[key]}
                                            onChange={(e) => {
                                              setApprovedParticipants(prev => ({
                                                ...prev,
                                                [key]: e.target.checked
                                              }));
                                            }}
                                            disabled={selectedReq.rawStatus !== 'PENDING'}
                                            size="small"
                                            color="primary"
                                          />
                                        </TableCell>
                                      </TableRow>
                                    );
                                  })}
                                </TableBody>
                              </Table>
                            </TableContainer>
                            <Box sx={{ p: 1, bgcolor: '#E8F8F5', borderRadius: 1.5, display: 'inline-block' }}>
                              <Typography variant="caption" sx={{ color: '#117A65', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                Total Participants: {participantsList.length}
                              </Typography>
                            </Box>
                          </Card>

                          {/* CARD 5: Eligibility Information */}
                          <Card variant="outlined" sx={{ bgcolor: '#FFFFFF', borderRadius: 2.5, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', p: 3, border: '1px solid rgba(0,0,0,0.08)' }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0056B3', mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                              <CheckCircle sx={{ fontSize: 18 }} /> Eligibility Information
                            </Typography>
                            <Grid container spacing={2.5}>
                              <Grid item xs={12} sm={4}>
                                <Typography variant="caption" color="text.secondary" display="block">EMPLOYEE AGE</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{displayAge} Years</Typography>
                              </Grid>
                              <Grid item xs={12} sm={4}>
                                <Typography variant="caption" color="text.secondary" display="block">LAST EHC DATE</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{formatToDMY(selectedReq.lastEhcDate)}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={4}>
                                <Typography variant="caption" color="text.secondary" display="block">PREFERRED EXAM DATE</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{formatToDMY(selectedReq.ehcPreferredExaminationDate)}</Typography>
                              </Grid>

                              <Grid item xs={12} sm={4}>
                                <Typography variant="caption" color="text.secondary" display="block">AGE ELIGIBLE</Typography>
                                <Chip label="Yes" color="success" size="small" sx={{ fontWeight: 700, bgcolor: '#27AE60', color: '#fff', borderRadius: 1.5, mt: 0.5 }} />
                              </Grid>
                              <Grid item xs={12} sm={4}>
                                <Typography variant="caption" color="text.secondary" display="block">PREVIOUS EHC GAP</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{getEhcGap(selectedReq.lastEhcDate, selectedReq.ehcPreferredExaminationDate || selectedReq.ehcRequestDate || selectedReq.date)}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={4}>
                                <Typography variant="caption" color="text.secondary" display="block">ELIGIBILITY STATUS</Typography>
                                <Chip label="Eligible" color="success" size="small" sx={{ fontWeight: 700, bgcolor: '#27AE60', color: '#fff', borderRadius: 1.5, mt: 0.5 }} />
                              </Grid>
                            </Grid>
                          </Card>

                          {/* CARD 7: Audit Remarks */}
                          <Card variant="outlined" sx={{ bgcolor: '#FFFFFF', borderRadius: 2.5, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', p: 3, border: '1px solid rgba(0,0,0,0.08)' }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0056B3', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                              <ReportProblem sx={{ fontSize: 18, color: '#D35400' }} /> Audit Evaluation Remarks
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
                          </Card>

                        </Stack>
                      </Grid>
                      
                      {/* RIGHT COLUMN */}
                      <Grid item xs={12} md={5}>
                        <Stack spacing={3}>
                          
                          {/* CARD 2: EHC Request Details */}
                          <Card variant="outlined" sx={{ bgcolor: '#FFFFFF', borderRadius: 2.5, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', p: 3, border: '1px solid rgba(0,0,0,0.08)' }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0056B3', mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Event sx={{ fontSize: 18 }} /> EHC Request Details
                            </Typography>
                            <Grid container spacing={2}>
                              <Grid item xs={12} sm={6}>
                                <Typography variant="caption" color="text.secondary" display="block">PREFERRED EXAM DATE</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{formatToDMY(selectedReq.ehcPreferredExaminationDate)}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={6}>
                                <Typography variant="caption" color="text.secondary" display="block">REQUEST DATE</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{formatToDMY(selectedReq.ehcRequestDate || selectedReq.date)}</Typography>
                              </Grid>
                              
                              <Grid item xs={12} sm={6}>
                                <Typography variant="caption" color="text.secondary" display="block">LAST EHC DATE (SELF)</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{formatToDMY(selectedReq.lastEhcDate)}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={6}>
                                <Typography variant="caption" color="text.secondary" display="block">REQUEST YEAR</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>
                                  {selectedReq.ehcYear || (selectedReq.ehcRequestDate ? new Date(selectedReq.ehcRequestDate).getFullYear() : (selectedReq.date ? new Date(selectedReq.date).getFullYear() : '—'))}
                                </Typography>
                              </Grid>
                              
                              <Grid item xs={12} sm={6}>
                                <Typography variant="caption" color="text.secondary" display="block">REQUEST TYPE</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>Executive Health Checkup</Typography>
                              </Grid>
                              <Grid item xs={12} sm={6}>
                                <Typography variant="caption" color="text.secondary" display="block">APPLICATION NUMBER</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>
                                  EHC/{selectedReq.ehcYear || new Date().getFullYear()}/{selectedReq.id}
                                </Typography>
                              </Grid>
                            </Grid>
                          </Card>

                          {/* CARD 4: Selected Hospital */}
                          <Card variant="outlined" sx={{ bgcolor: '#FFFFFF', borderRadius: 2.5, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', p: 3, border: '1px solid rgba(0,0,0,0.08)' }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0056B3', mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                              <LocalHospital sx={{ fontSize: 18 }} /> Selected Hospital
                            </Typography>
                            <Grid container spacing={2}>
                              <Grid item xs={12} sm={6}>
                                <Typography variant="caption" color="text.secondary" display="block">HOSPITAL NAME</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.hospitalName || 'N/A'}</Typography>
                              </Grid>
                              <Grid item xs={12} sm={6}>
                                <Typography variant="caption" color="text.secondary" display="block">CITY</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.hospitalCity || 'N/A'}</Typography>
                              </Grid>
                              
                              <Grid item xs={12}>
                                <Typography variant="caption" color="text.secondary" display="block">HOSPITAL ADDRESS</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.hospitalAddress || 'N/A'}</Typography>
                              </Grid>
                              
                              <Grid item xs={12} sm={6}>
                                <Typography variant="caption" color="text.secondary" display="block">STATE</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedReq.hospitalState || 'N/A'}</Typography>
                              </Grid>
                              
                              <Grid item xs={12}>
                                <Typography variant="caption" color="text.secondary" display="block">EMPANELLED HOSPITAL</Typography>
                                <Chip 
                                  label={selectedReq.hospitalEmpanelled !== undefined && selectedReq.hospitalEmpanelled !== null && selectedReq.hospitalEmpanelled !== 'N/A' ? selectedReq.hospitalEmpanelled : (getEmpanelledStatus(selectedReq.hospitalValidTill) === 'No (Expired)' ? 'No' : 'Yes')} 
                                  color={(selectedReq.hospitalEmpanelled === 'No' || getEmpanelledStatus(selectedReq.hospitalValidTill) === 'No (Expired)') ? 'error' : 'success'} 
                                  size="small" 
                                  sx={{ fontWeight: 700, borderRadius: 1.5, mt: 0.5 }} 
                                />
                              </Grid>
                            </Grid>
                          </Card>

                          {/* CARD 6: Employee Declaration */}
                          <Card variant="outlined" sx={{ bgcolor: '#FFFFFF', borderRadius: 2.5, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', p: 3, border: '1px solid rgba(0,0,0,0.08)' }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0056B3', mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                              <CheckCircle sx={{ fontSize: 18 }} /> Employee Declaration
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', mb: 2, fontSize: '0.8rem', lineHeight: 1.5 }}>
                              "I hereby declare that all particulars filled in this medical checkup request form are correct, and matching our master registers. False logs are subject to disciplinary action."
                            </Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <CheckCircle sx={{ color: '#27AE60', fontSize: 18 }} />
                              <Typography variant="body2" sx={{ color: '#27AE60', fontWeight: 800 }}>
                                Accepted
                              </Typography>
                            </Box>
                          </Card>

                        </Stack>
                      </Grid>

                    </Grid>
                  );
                })()}

                {/* Uploaded Documents — reimbursement only, not shown for EHC */}
                {selectedReq.type !== 'Health Checkup' && (
                  <Box sx={{ mt: 3.5 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0A3D62', mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <FilePresent sx={{ fontSize: 15, color: '#0056B3' }} /> Uploaded Documents
                    </Typography>
                    <Stack spacing={2}>
                      <Paper
                        variant="outlined"
                        sx={{ p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: 2.5, bgcolor: '#FFFFFF', borderColor: 'rgba(0,0,0,0.06)' }}
                      >
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem', color: '#2C3E50' }}>
                            Medical Bill
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Latest uploaded bill
                          </Typography>
                        </Box>
                        <Button
                          variant="outlined"
                          size="small"
                          disabled={!selectedReq.medical_bill}
                          onClick={() => handleViewFile(selectedReq.medical_bill, 'application/pdf')}
                          sx={{ textTransform: 'none', fontSize: '0.72rem' }}
                        >
                          View
                        </Button>
                      </Paper>

                      {selectedReq.summary_report && (
                        <Paper
                          variant="outlined"
                          sx={{ p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: 2.5, bgcolor: '#FFFFFF', borderColor: 'rgba(0,0,0,0.06)' }}
                        >
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem', color: '#2C3E50' }}>
                              Summary Report
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Latest summary report
                            </Typography>
                          </Box>
                          <Button
                            variant="outlined"
                            size="small"
                            onClick={() => handleViewFile(selectedReq.summary_report, 'application/pdf')}
                            sx={{ textTransform: 'none', fontSize: '0.72rem' }}
                          >
                            View
                          </Button>
                        </Paper>
                      )}
                    </Stack>
                  </Box>
                )}

                {/* Additional Supporting Documents — reimbursement only, not shown for EHC */}
                {selectedReq.type !== 'Health Checkup' && (
                  <Box sx={{ mt: 3.5 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0A3D62', mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <FilePresent sx={{ fontSize: 15, color: '#E67E22' }} /> Additional Supporting Documents
                    </Typography>
                    {selectedReq.additional_documents && selectedReq.additional_documents.length > 0 ? (
                      <Stack spacing={1.5}>
                        {selectedReq.additional_documents.map((doc, idx) => (
                          <Paper
                            key={doc.id || idx}
                            variant="outlined"
                            sx={{ p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: 2.5, bgcolor: '#FFFFFF', borderColor: 'rgba(0,0,0,0.06)' }}
                          >
                            <Box sx={{ flex: 1, minWidth: 0, mr: 1 }}>
                              <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem', color: '#2C3E50' }} noWrap>
                                {doc.file_name || `Supporting Document ${idx + 1}`}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                Uploaded Attachment
                              </Typography>
                            </Box>
                            <Button
                              variant="outlined"
                              size="small"
                              color="warning"
                              onClick={() => handleViewFile(doc.file_path, 'application/pdf')}
                              sx={{ textTransform: 'none', fontSize: '0.72rem' }}
                            >
                              View
                            </Button>
                          </Paper>
                        ))}
                      </Stack>
                    ) : (
                      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', fontSize: '0.8rem' }}>
                        No additional supporting documents uploaded.
                      </Typography>
                    )}
                  </Box>
                )}


                {/* 4. Review Remarks Box */}
                {selectedReq.type !== 'Health Checkup' && (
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
              {['PENDING', 'HR_VERIFICATION_PENDING', 'DOCUMENTS_SUBMITTED'].includes(selectedReq.rawStatus) && (
                <Box sx={{ px: 3, py: 2.5, borderTop: '1px solid rgba(0,0,0,0.06)', bgcolor: '#F9FAFB' }}>
                  {(selectedReq.type !== 'Health Checkup' || selectedReq.assigned_hr_id?.toUpperCase() === authService.getEmpNo()?.toUpperCase()) ? (
                    <Grid container spacing={2}>

                      {/* Reject Request */}
                      <Grid item xs={4}>
                        <Button
                          fullWidth
                          variant="outlined"
                          color="error"
                          onClick={() => setRejectionDialogOpen(true)}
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
                          onClick={() => setClarifyDialogOpen(true)}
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
                  ) : (
                    <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', fontStyle: 'italic', fontWeight: 600 }}>
                      This request is assigned to another HR. You cannot perform actions on it.
                    </Typography>
                  )}
                </Box>
              )}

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

      <ClarificationDialog
        open={clarifyDialogOpen}
        onClose={() => setClarifyDialogOpen(false)}
        onSubmit={handleClarifySubmit}
        targetLabel="employee"
      />

      <RejectionDialog
        open={rejectionDialogOpen}
        onClose={() => setRejectionDialogOpen(false)}
        onSubmit={handleRejectSubmit}
      />
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 4. UPLOAD BILL PAGE ──────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const UploadBillPage = () => {
  const [ehcHistory, setEhcHistory] = useState([]);
  const [trackClaim, setTrackClaim] = useState(null);
  const [trackOpen, setTrackOpen] = useState(false);

  // Toast UI states
  const [toastMsg, setToastMsg] = useState('');
  const [toastSeverity, setToastSeverity] = useState('success');
  const [toastOpen, setToastOpen] = useState(false);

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

  const fetchClaims = async () => {
    console.log('==============================');
    console.log('FETCH Enterprise CLAIMS STARTED');
    console.log('==============================');

    try {
      const res = await apiClient.get('/api/files/my-claims');

      console.log('Enterprise CLAIMS RESPONSE STATUS:', res.status);
      console.log('Enterprise CLAIMS RESPONSE DATA:', res.data);

      const filtered = (res.data || [])
        .filter(c => c.claimType === 'Health Checkup')
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setEhcHistory(filtered);

      console.log('Enterprise CLAIMS LOADED:', filtered.length);
    } catch (apiErr) {
      console.error('==============================');
      console.error('Enterprise CLAIMS ERROR:', apiErr);
      console.error('==============================');

      setEhcHistory([]);
      showToast('Unable to load claims from server.', 'error');
    }
  };

  useEffect(() => {
    fetchClaims();
  }, []);

  const getStatusLabel = (status) => {
    switch (status) {
      case 'PENDING': return 'Awaiting HR Approval';
      case 'WAITING_DOCUMENT_UPLOAD': return 'Pending Document Upload';
      case 'DOCUMENTS_SUBMITTED': return 'Awaiting HR Verification';
      case 'FINANCE_REVIEW_PENDING': return 'Under Finance Review';
      case 'FINANCE_APPROVED': return 'Approved';
      case 'PAID': return 'Settled';
      case 'CLARIFICATION_REQUIRED': return 'Clarification Required';
      case 'UNDER_INTERNAL_REVIEW': return 'Under Internal Review';
      case 'HR_REJECTED': return 'Rejected by HR';
      case 'FINANCE_REJECTED': return 'Rejected by Finance';
      default: return status;
    }
  };

  const getStatusChipStyles = (status) => {
    switch (status) {
      case 'FINANCE_APPROVED':
      case 'APPROVED':
      case 'PAID':
      case 'DOCUMENTS_SUBMITTED':
        return {
          bgcolor: '#E8F8F5',
          color: '#1E8449',
          borderColor: 'rgba(30,132,73,0.1)'
        };
      case 'PENDING':
        return {
          bgcolor: '#FEF9E7',
          color: '#B7770D',
          borderColor: 'rgba(183,119,13,0.1)'
        };
      case 'WAITING_DOCUMENT_UPLOAD':
      case 'FINANCE_REVIEW_PENDING':
      case 'UNDER_INTERNAL_REVIEW':
        return {
          bgcolor: '#EBF5FB',
          color: '#2980B9',
          borderColor: 'rgba(41,128,185,0.1)'
        };
      case 'CLARIFICATION_REQUIRED':
        return {
          bgcolor: '#FCF3CF',
          color: '#B7950B',
          borderColor: 'rgba(183,149,11,0.1)'
        };
      case 'HR_REJECTED':
      case 'FINANCE_REJECTED':
      case 'REJECTED':
        return {
          bgcolor: '#FADBD8',
          color: '#C0392B',
          borderColor: 'rgba(192,57,43,0.1)'
        };
      default:
        return {
          bgcolor: '#F4F6F7',
          color: '#7F8C8D',
          borderColor: '#BDC3C7'
        };
    }
  };

  return (
    <DashboardLayout title="Claims History">
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Card sx={{ background: '#fff', p: 3, border: '1px solid #E5E7EB', borderRadius: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 2.5 }}>
              Claims History
            </Typography>

            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 3 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F9FAFB' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Claim ID</TableCell>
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
                      <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                        <Typography color="text.secondary">No health checkup claims submitted yet.</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    ehcHistory.map((claim) => {
                      const chipStyle = getStatusChipStyles(claim.status);
                      return (
                        <TableRow key={claim.id} hover>
                          <TableCell sx={{ fontSize: '0.82rem', fontWeight: 600 }}>
                            {claim.id ? `EHC-${String(claim.id).padStart(6, '0')}` : 'N/A'}
                          </TableCell>
                          <TableCell sx={{ fontSize: '0.82rem' }}>
                            {claim.createdAt ? new Date(claim.createdAt).toLocaleDateString() : 'N/A'}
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
                            {(claim.paymentAmount || claim.paidAmount || claim.hrRecommendedAmount || claim.admissibleAmount || claim.claimAmount) > 0 ? formatCurrency(claim.paymentAmount || claim.paidAmount || claim.hrRecommendedAmount || claim.admissibleAmount || claim.claimAmount) : 'N/A'}
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={getStatusLabel(claim.status)}
                              size="small"
                              sx={{
                                height: 20,
                                fontSize: '0.65rem',
                                fontWeight: 700,
                                background: chipStyle.bgcolor,
                                color: chipStyle.color,
                                border: '1px solid',
                                borderColor: chipStyle.borderColor,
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
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>
      </Grid>

      {/* Snackbar Alert popup */}
      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity={toastSeverity} onClose={() => setToastOpen(false)} sx={{ width: '100%' }}>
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
  const [dependentsList, setDependentsList] = useState([]);

  // Toast / Notification States
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastSeverity, setToastSeverity] = useState('success');

  const showToast = (msg, severity = 'success') => {
    setToastMsg(msg);
    setToastSeverity(severity);
    setToastOpen(true);
  };

  const getApprovedMembersList = () => {
    if (!selectedClaim) return [];
    const scope = selectedClaim.ehcApprovedScope || selectedClaim.ehcRequestScope || 'SELF';
    const parts = parseParticipants(scope);
    const result = [];
    parts.forEach(p => {
      if (p.toLowerCase() === 'self') {
        result.push({
          name: selectedClaim.employeeName || 'Employee',
          relation: 'Self'
        });
      } else {
        const dep = dependentsList.find(d => d.relationship.toLowerCase() === p.toLowerCase());
        if (dep) {
          result.push({
            name: dep.name,
            relation: p
          });
        } else {
          result.push({
            name: '—',
            relation: p
          });
        }
      }
    });
    return result;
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
        c => ['WAITING_DOCUMENT_UPLOAD', 'CLARIFICATION_REQUIRED'].includes(c.status)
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
        setDependentsList([]);
        return;
      }
      try {
        const res = await apiClient.get(`/api/employees/${selectedClaim.employeeDbId}/dependants`);
        const deps = res.data || [];
        setDependentsList(deps);
        const spouse = deps.find(d => d.relationship === 'Spouse');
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
        setDependentsList([]);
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

                      {/* Members Approved for Health Checkup Section */}
                      <Box sx={{ mb: 4 }}>
                        <Typography variant="subtitle2" color="#0A3D62" sx={{ mb: 2, fontWeight: 700 }}>
                          Members Approved for Health Checkup
                        </Typography>
                        <Box sx={{
                          bgcolor: '#F8FAFC',
                          borderRadius: 2.5,
                          p: 2,
                          border: '1px solid rgba(0,0,0,0.08)',
                          width: '100%',
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: 1.5
                        }}>
                          {getApprovedMembersList().length > 0 ? (
                            getApprovedMembersList().map((member, index) => (
                              <Chip
                                key={index}
                                icon={<CheckCircle sx={{ color: '#27AE60 !important', fontSize: 16 }} />}
                                label={`${member.name} (${member.relation})`}
                                variant="outlined"
                                sx={{
                                  bgcolor: '#FFFFFF',
                                  borderColor: '#E2E8F0',
                                  color: '#2C3E50',
                                  fontWeight: 600,
                                  borderRadius: '6px',
                                  '& .MuiChip-label': { px: 1 }
                                }}
                              />
                            ))
                          ) : (
                            <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                              No approved members found.
                            </Typography>
                          )}
                        </Box>
                      </Box>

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
                            slotProps={{
                              inputLabel: {
                                shrink: true,
                              },
                            }}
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

// ─────────────────────────────────────────────────────────────────────────────
// ── EMPLOYEE MY CLAIMS PAGE ───────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────

const getFriendlyStatus = (rawStatus) => {
  const s = String(rawStatus || '').toUpperCase();
  const map = {
  'PENDING': 'Request Raised',
  'REQUEST_SUBMITTED': 'Request Raised',

  'WAITING_DOCUMENT_UPLOAD': 'HR Approved — Awaiting Documents',
  'HR_APPROVED': 'HR Approved — Awaiting Documents',

  'DOCUMENTS_SUBMITTED': 'Documents Uploaded',
  'HR_VERIFICATION_PENDING': 'Awaiting HR Verification',

  'CLARIFICATION_REQUIRED': 'Action Required',
  'EMPLOYEE_CLARIFICATION_REQUIRED': 'Action Required',
  'HR_CLARIFICATION_REQUIRED': 'Under Internal Review',

  'FINANCE_REVIEW_PENDING': 'Finance Review',
  'FINANCE_PREPARER_CLARIFICATION_REQUIRED': 'Finance Clarification Pending',

  'VOUCHER_GENERATED': 'Voucher Generated',
  'SENT_TO_SAP': 'Sent to SAP',

  'PAID': 'Payment Released',
  'COMPLETED': 'Payment Released',
  'REIMBURSED': 'Payment Released',

  'APPROVED': 'Approved for Payment',

  'HR_REJECTED': 'Rejected',
  'FINANCE_REJECTED': 'Rejected',
  'REJECTED': 'Rejected',
};
  return map[s] || rawStatus || 'Pending';
};

const getStatusColors = (rawStatus) => {
  const s = String(rawStatus || '').toUpperCase();
  if (['HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(s)) return { color: '#C0392B', bg: '#FADBD8' };
  if (['APPROVED', 'PAID', 'FINANCE_APPROVED', 'REIMBURSED', 'COMPLETED'].includes(s)) return { color: '#1E8449', bg: '#E8F8F5' };
  if (['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(s)) return { color: '#D35400', bg: '#FEF5EB' };
  return { color: '#B7770D', bg: '#FEF9E7' };
};

const formatCurrencyLocal = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val || 0);

export const EmployeeClaimsPage = () => {
  const navigate = useNavigate();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [trackOpen, setTrackOpen] = useState(false);
  const [trackClaim, setTrackClaim] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await apiClient.get('/api/files/my-claims');
        setClaims(res.data);
      } catch (e) {
        console.error('Failed to load claims:', e);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  useEffect(() => {
    if (!loading && claims && claims.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const claimIdParam = params.get('claimId');
      if (claimIdParam) {
        const match = claims.find(c => String(c.id || c._id) === String(claimIdParam));
        if (match) {
          setTrackClaim(match);
          setTrackOpen(true);
        }
      }
    }
  }, [loading, claims]);

  const claimsArr = Array.isArray(claims) ? claims : [];

  const filtered = claimsArr.filter(c => {
    const rawS = c.rawStatus || c.status || '';
    const claimId = `EHC-${String(c.id || c._id).padStart(6, '0')}`;
    const matchSearch = !searchText ||
      claimId.toLowerCase().includes(searchText.toLowerCase()) ||
      (c.hospitalName || '').toLowerCase().includes(searchText.toLowerCase()) ||
      (c.claimType || '').toLowerCase().includes(searchText.toLowerCase());
    const matchStatus = !statusFilter || rawS === statusFilter;
    return matchSearch && matchStatus;
  });

  const uniqueStatuses = [...new Set(claimsArr.map(c => c.rawStatus || c.status).filter(Boolean))];

  return (
    <DashboardLayout title="My Claims">
      <Stack spacing={3}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h6" fontWeight={800} color="#0A3D62">My Reimbursement Claims</Typography>
            <Typography variant="body2" color="text.secondary">All your Executive Health Checkup claims and their current status</Typography>
          </Box>
          <Button variant="contained" onClick={() => navigate('/checkup-request')} startIcon={<LocalHospital sx={{ fontSize: 18 }} />}
            sx={{ bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' }, textTransform: 'none', fontWeight: 700 }}>
            New Checkup Request
          </Button>
        </Box>

        {/* Filters */}
        <Card sx={{ border: '1px solid #E5E7EB' }}>
          <CardContent sx={{ p: 2.5 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={6} md={5}>
                <TextField fullWidth size="small" placeholder="Search by Claim ID, Hospital, Type..."
                  value={searchText} onChange={e => setSearchText(e.target.value)}
                  InputProps={{ startAdornment: <InputAdornment position="start"><Search sx={{ fontSize: 18, color: '#7F8C8D' }} /></InputAdornment> }}
                />
              </Grid>
              <Grid item xs={12} sm={4} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status Filter</InputLabel>
                  <Select value={statusFilter} label="Status Filter" onChange={e => setStatusFilter(e.target.value)}>
                    <MenuItem value="">All Statuses</MenuItem>
                    {uniqueStatuses.map(s => (
                      <MenuItem key={s} value={s}>{getFriendlyStatus(s)}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={2} md={2}>
                <Button variant="outlined" size="small" onClick={() => { setSearchText(''); setStatusFilter(''); }}
                  sx={{ textTransform: 'none', color: '#7F8C8D', borderColor: '#CBD5E0' }}>
                  Clear
                </Button>
              </Grid>
              <Grid item xs={12} sm={12} md={2}>
                <Typography variant="caption" color="text.secondary">{filtered.length} claim(s) found</Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Claims Table */}
        <Card sx={{ border: '1px solid #E5E7EB' }}>
          <CardContent sx={{ p: 0 }}>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
            ) : filtered.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <Receipt sx={{ fontSize: 48, color: '#CBD5E0', mb: 2 }} />
                <Typography color="text.secondary" fontWeight={600}>No claims found</Typography>
                <Typography variant="caption" color="text.secondary">Try adjusting your filters or submit a new request</Typography>
                <Box sx={{ mt: 2 }}>
                  <Button variant="contained" onClick={() => navigate('/checkup-request')} sx={{ bgcolor: '#0A3D62', textTransform: 'none' }}>
                    Submit Your First Claim
                  </Button>
                </Box>
              </Box>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                    <TableRow>
                      {['Claim ID', 'Hospital', 'Type', 'Amount', 'Status', 'Date', 'Actions'].map(h => (
                        <TableCell key={h} sx={{ fontWeight: 700, color: '#0A3D62', fontSize: '0.78rem', whiteSpace: 'nowrap', py: 1.5 }}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filtered.map(c => {
                      const rawS = c.rawStatus || c.status || 'PENDING';
                      const { color, bg } = getStatusColors(rawS);
                      const claimId = `EHC-${String(c.id || c._id).padStart(6, '0')}`;
                      const isClarif = ['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(rawS);
                      return (
                        <TableRow key={c.id || c._id} hover>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem', color: '#0A3D62' }}>{claimId}</TableCell>
                          <TableCell sx={{ fontSize: '0.78rem', maxWidth: 180 }}>
                            <Typography variant="body2" noWrap sx={{ fontSize: '0.78rem' }}>{c.hospitalName || 'N/A'}</Typography>
                          </TableCell>
                          <TableCell sx={{ fontSize: '0.78rem' }}>{c.claimType || 'N/A'}</TableCell>
                          <TableCell sx={{fontWeight: 700,fontSize: '0.78rem', whiteSpace: 'nowrap'}}>
                            {formatCurrencyLocal(
                              c.paymentAmount ||
                              c.paidAmount ||
                              c.hrRecommendedAmount ||
                              c.admissibleAmount ||
                              c.claimAmount
                            )}
                          </TableCell>
                          <TableCell>
                            <Chip label={getFriendlyStatus(rawS)} size="small"
                              sx={{ bgcolor: bg, color, fontWeight: 700, fontSize: '0.65rem', height: 22, whiteSpace: 'nowrap' }} />
                          </TableCell>
                          <TableCell sx={{ fontSize: '0.75rem', whiteSpace: 'nowrap', color: '#7F8C8D' }}>
                            {c.uploadDate ? new Date(c.uploadDate).toLocaleDateString('en-IN') : 'N/A'}
                          </TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={0.5}>
                              <Tooltip title="View Details">
                                <IconButton size="small" onClick={() => { setTrackClaim(c); setTrackOpen(true); }} sx={{ color: '#0A3D62' }}>
                                  <Visibility sx={{ fontSize: 16 }} />
                                </IconButton>
                              </Tooltip>
                              {isClarif && (
                                <Tooltip title="Resolve Clarification">
                                  <IconButton size="small" onClick={() => navigate(`/employee/resolve-clarification/${c.id || c._id}`)}
                                    sx={{ color: '#E67E22' }}>
                                    <ReportProblem sx={{ fontSize: 16 }} />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      </Stack>

      <ClaimDetailsDialog open={trackOpen} onClose={() => { setTrackOpen(false); setTrackClaim(null); }} claim={trackClaim} />
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── RESOLVE CLARIFICATION PAGE ────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────

export const ResolveClarificationPage = () => {
  const { claimId } = useParams();
  const navigate = useNavigate();

  const [claim, setClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [billFile, setBillFile] = useState(null);
  const [summaryFile, setSummaryFile] = useState(null);
  const [additionalFile, setAdditionalFile] = useState(null);
  const [responseRemarks, setResponseRemarks] = useState('');
  const [checkupDate, setCheckupDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' });

  useEffect(() => {
    const fetchClaim = async () => {
      try {
        const res = await apiClient.get('/api/files/my-claims');
        const all = Array.isArray(res.data) ? res.data : [];
        const found = all.find(c => String(c.id || c._id) === String(claimId));
        setClaim(found || null);
      } catch (e) {
        console.error('Claim fetch error:', e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchClaim();
  }, [claimId]);

  const handleSubmit = async () => {
    if (!responseRemarks || responseRemarks.trim().length < 10) {
      setToast({ open: true, msg: 'Response remarks must be at least 10 characters.', severity: 'error' });
      return;
    }
    if (!billFile || !summaryFile) {
      setToast({ open: true, msg: 'Both Medical Bill and Summary Report are required.', severity: 'error' });
      return;
    }
    if (!checkupDate) {
      setToast({ open: true, msg: 'Checkup completion date is required.', severity: 'error' });
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('bill', billFile);
      fd.append('summaryReport', summaryFile);
      fd.append('checkupDate', checkupDate);
      fd.append('responseRemarks', responseRemarks);
      if (claim?.hospitalName) fd.append('hospitalName', claim.hospitalName);
      if (additionalFile) fd.append('additionalDoc', additionalFile);

      await apiClient.post(`/api/files/upload-checkup-docs/${claimId}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setToast({ open: true, msg: 'Clarification response submitted successfully! Claim sent back to HR for review.', severity: 'success' });
      setTimeout(() => navigate('/employee/dashboard'), 2500);
    } catch (e) {
      setToast({ open: true, msg: e?.response?.data?.message || 'Submission failed. Please try again.', severity: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Resolve Clarification">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress /></Box>
      </DashboardLayout>
    );
  }

  if (!claim) {
    return (
      <DashboardLayout title="Resolve Clarification">
        <Box sx={{ textAlign: 'center', py: 10 }}>
          <Typography variant="h6" color="error">Claim not found or access denied.</Typography>
          <Button onClick={() => navigate('/employee/my-claims')} sx={{ mt: 2 }}>← Back to My Claims</Button>
        </Box>
      </DashboardLayout>
    );
  }

  const claimRef = `EHC-${String(claim.id || claim._id).padStart(6, '0')}`;
  const existingBill = claim.filepath ? claim.filepath.split('/').pop() : null;
  const existingSummary = claim.summaryReportPath ? claim.summaryReportPath.split('/').pop() : null;

  return (
    <DashboardLayout title="Resolve Clarification">
      <Stack spacing={3}>
        {/* Back + Page Header */}
        <Box>
          <Button startIcon={<ArrowBack sx={{ fontSize: 16 }} />} onClick={() => navigate('/employee/my-claims')}
            sx={{ textTransform: 'none', color: '#0A3D62', fontWeight: 600, mb: 1, pl: 0 }}>
            Back to My Claims
          </Button>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ width: 40, height: 40, borderRadius: 2, bgcolor: '#FEF9E7', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #F39C12' }}>
              <HelpOutlined sx={{ color: '#E67E22', fontSize: 22 }} />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={800} color="#0A3D62">Resolve Clarification — {claimRef}</Typography>
              <Typography variant="body2" color="text.secondary">Complete the sections below and submit your response to HR</Typography>
            </Box>
          </Box>
        </Box>

        <Grid container spacing={3}>
          {/* LEFT COLUMN */}
          <Grid item xs={12} md={5}>
            {/* Section 1: Claim Information */}
            <Card sx={{ border: '1px solid #E5E7EB', mb: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="subtitle2" fontWeight={800} color="#0A3D62" sx={{ mb: 2, textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '0.75rem' }}>
                  Claim Information
                </Typography>
                <Stack spacing={1.5}>
                  {[
                    { label: 'Claim Reference', value: claimRef },
                    { label: 'Claim Type', value: claim.claimType || 'Health Checkup' },
                    { label: 'Hospital', value: claim.hospitalName || 'N/A' },
                    { label: 'Claimed Amount', value: formatCurrencyLocal(claim.claimAmount) },
                    { label: 'Submitted On', value: claim.uploadDate ? new Date(claim.uploadDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : 'N/A' },
                  ].map(({ label, value }) => (
                    <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F0F0F0', pb: 1 }}>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>{label}</Typography>
                      <Typography variant="body2" fontWeight={700} color="#2C3E50" sx={{ textAlign: 'right', maxWidth: '60%' }}>{value}</Typography>
                    </Box>
                  ))}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', pb: 1 }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>Current Status</Typography>
                    <Chip label="Action Required" size="small" sx={{ bgcolor: '#FEF5EB', color: '#D35400', fontWeight: 700, fontSize: '0.68rem' }} />
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            {/* Section 2: Clarification Details */}
            <Card sx={{ border: '2px solid #F39C12', bgcolor: '#FFFBF2', mb: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <HelpOutlined sx={{ color: '#E67E22', fontSize: 20 }} />
                  <Typography variant="subtitle2" fontWeight={800} color="#D35400" sx={{ textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '0.75rem' }}>
                    Clarification Requested
                  </Typography>
                </Box>
                <Stack spacing={1.5}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="caption" color="#9E6B00" fontWeight={600}>Requested By</Typography>
                    <Typography variant="body2" fontWeight={700} color="#D35400">HR Division</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="caption" color="#9E6B00" fontWeight={600}>Date Requested</Typography>
                    <Typography variant="body2" fontWeight={700} color="#D35400">
                      {claim.uploadDate ? new Date(claim.uploadDate).toLocaleDateString('en-IN') : 'N/A'}
                    </Typography>
                  </Box>
                  {(claim.clarificationRemarks || claim.remarks) && (
                    <Box sx={{ mt: 1, p: 1.5, bgcolor: '#FFF3CD', borderRadius: 1.5, border: '1px solid #F39C1244' }}>
                      <Typography variant="caption" color="#9E6B00" fontWeight={700} sx={{ display: 'block', mb: 0.5 }}>Clarification Reason:</Typography>
                      <Typography variant="body2" color="#D35400" sx={{ fontStyle: 'italic', lineHeight: 1.6 }}>
                        "{claim.clarificationRemarks || claim.remarks}"
                      </Typography>
                    </Box>
                  )}
                </Stack>
              </CardContent>
            </Card>

            {/* Section 3: Existing Documents */}
            {(existingBill || existingSummary) && (
              <Card sx={{ border: '1px solid #E5E7EB' }}>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="subtitle2" fontWeight={800} color="#0A3D62" sx={{ mb: 2, textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '0.75rem' }}>
                    Previously Uploaded Documents
                  </Typography>
                  <Stack spacing={1}>
                    {existingBill && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, bgcolor: '#F8FAFC', borderRadius: 1.5, border: '1px solid #E5E7EB' }}>
                        <FilePresent sx={{ fontSize: 20, color: '#2980B9' }} />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={600} noWrap>{existingBill}</Typography>
                          <Typography variant="caption" color="text.secondary">Medical Bill</Typography>
                        </Box>
                        <Chip label="Existing" size="small" sx={{ bgcolor: '#EBF5FB', color: '#2980B9', fontWeight: 600, fontSize: '0.65rem' }} />
                      </Box>
                    )}
                    {existingSummary && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, bgcolor: '#F8FAFC', borderRadius: 1.5, border: '1px solid #E5E7EB' }}>
                        <FilePresent sx={{ fontSize: 20, color: '#2980B9' }} />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={600} noWrap>{existingSummary}</Typography>
                          <Typography variant="caption" color="text.secondary">Summary Report</Typography>
                        </Box>
                        <Chip label="Existing" size="small" sx={{ bgcolor: '#EBF5FB', color: '#2980B9', fontWeight: 600, fontSize: '0.65rem' }} />
                      </Box>
                    )}
                  </Stack>
                  <Alert severity="info" variant="outlined" sx={{ mt: 2, fontSize: '0.75rem' }}>
                    Upload replacement documents below. New files will replace the existing ones.
                  </Alert>
                </CardContent>
              </Card>
            )}
          </Grid>

          {/* RIGHT COLUMN */}
          <Grid item xs={12} md={7}>
            {/* Section 4: Upload New Documents */}
            <Card sx={{ border: '1px solid #E5E7EB', mb: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="subtitle2" fontWeight={800} color="#0A3D62" sx={{ mb: 0.5, textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '0.75rem' }}>
                  Replace / Upload Documents
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2.5 }}>
                  All documents will replace your previous submission. Bill and Summary Report are mandatory.
                </Typography>

                <Stack spacing={2.5}>
                  {/* Checkup Date */}
                  <Box>
                    <Typography variant="body2" fontWeight={700} color="#2C3E50" sx={{ mb: 1 }}>
                      Checkup Completion Date <span style={{ color: '#C0392B' }}>*</span>
                    </Typography>
                    <TextField fullWidth type="date" size="small" value={checkupDate}
                      onChange={e => setCheckupDate(e.target.value)}
                      inputProps={{ max: new Date().toISOString().split('T')[0] }}
                      InputLabelProps={{ shrink: true }}
                    />
                  </Box>

                  {/* Medical Bill Upload */}
                  <Box>
                    <Typography variant="body2" fontWeight={700} color="#2C3E50" sx={{ mb: 1 }}>
                      Medical Bill (PDF/Image) <span style={{ color: '#C0392B' }}>*</span>
                    </Typography>
                    <Box sx={{ border: '2px dashed #CBD5E0', borderRadius: 2, p: 2.5, textAlign: 'center', bgcolor: billFile ? '#E8F8F5' : '#FAFAFA', cursor: 'pointer', transition: 'all 0.2s', '&:hover': { borderColor: '#0A3D62', bgcolor: '#EAF2F8' } }}
                      onClick={() => document.getElementById('bill-upload').click()}>
                      <input id="bill-upload" type="file" hidden accept=".pdf,.jpg,.jpeg,.png" onChange={e => setBillFile(e.target.files[0])} />
                      <CloudUpload sx={{ fontSize: 32, color: billFile ? '#1E8449' : '#CBD5E0', mb: 1 }} />
                      <Typography variant="body2" fontWeight={600} color={billFile ? '#1E8449' : 'text.secondary'}>
                        {billFile ? billFile.name : 'Click to upload Medical Bill'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">PDF, JPG, PNG (max 10MB)</Typography>
                    </Box>
                  </Box>

                  {/* Summary Report Upload */}
                  <Box>
                    <Typography variant="body2" fontWeight={700} color="#2C3E50" sx={{ mb: 1 }}>
                      Summary Report <span style={{ color: '#C0392B' }}>*</span>
                    </Typography>
                    <Box sx={{ border: '2px dashed #CBD5E0', borderRadius: 2, p: 2.5, textAlign: 'center', bgcolor: summaryFile ? '#E8F8F5' : '#FAFAFA', cursor: 'pointer', transition: 'all 0.2s', '&:hover': { borderColor: '#0A3D62', bgcolor: '#EAF2F8' } }}
                      onClick={() => document.getElementById('summary-upload').click()}>
                      <input id="summary-upload" type="file" hidden accept=".pdf,.jpg,.jpeg,.png" onChange={e => setSummaryFile(e.target.files[0])} />
                      <CloudUpload sx={{ fontSize: 32, color: summaryFile ? '#1E8449' : '#CBD5E0', mb: 1 }} />
                      <Typography variant="body2" fontWeight={600} color={summaryFile ? '#1E8449' : 'text.secondary'}>
                        {summaryFile ? summaryFile.name : 'Click to upload Summary Report'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">PDF, JPG, PNG (max 10MB)</Typography>
                    </Box>
                  </Box>

                  {/* Additional Supporting Document */}
                  <Box>
                    <Typography variant="body2" fontWeight={600} color="#7F8C8D" sx={{ mb: 1 }}>
                      Additional Supporting Document <span style={{ color: '#7F8C8D', fontSize: '0.75rem' }}>(Optional)</span>
                    </Typography>
                    <Box sx={{ border: '1px dashed #CBD5E0', borderRadius: 2, p: 2, textAlign: 'center', bgcolor: additionalFile ? '#F0FFF4' : '#FAFAFA', cursor: 'pointer', '&:hover': { borderColor: '#7F8C8D' } }}
                      onClick={() => document.getElementById('additional-upload').click()}>
                      <input id="additional-upload" type="file" hidden accept=".pdf,.jpg,.jpeg,.png" onChange={e => setAdditionalFile(e.target.files[0])} />
                      <CloudUpload sx={{ fontSize: 24, color: additionalFile ? '#1E8449' : '#CBD5E0', mb: 0.5 }} />
                      <Typography variant="body2" color={additionalFile ? '#1E8449' : 'text.secondary'}>
                        {additionalFile ? additionalFile.name : 'Click to upload additional document'}
                      </Typography>
                    </Box>
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            {/* Section 5: Employee Response Remarks */}
            <Card sx={{ border: '1px solid #E5E7EB', mb: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="subtitle2" fontWeight={800} color="#0A3D62" sx={{ mb: 0.5, textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '0.75rem' }}>
                  Your Response / Clarification Remarks
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                  Explain the changes you've made, provide context, or answer the HR clarification request. Minimum 10 characters required.
                </Typography>
                <TextField
                  fullWidth multiline rows={5}
                  placeholder="Example: I have re-uploaded the corrected medical bill from Apollo Hospital dated 10 June 2026. The summary report now includes the doctor's signature as required. Please re-verify..."
                  value={responseRemarks} onChange={e => setResponseRemarks(e.target.value)}
                  error={responseRemarks.length > 0 && responseRemarks.trim().length < 10}
                  helperText={
                    responseRemarks.length > 0 && responseRemarks.trim().length < 10
                      ? 'Minimum 10 characters required'
                      : `${responseRemarks.length} characters`
                  }
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                />
              </CardContent>
            </Card>

            {/* Section 6: Submit */}
            <Card sx={{ border: '2px solid #0A3D62', bgcolor: '#EAF2F8' }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="subtitle2" fontWeight={800} color="#0A3D62" sx={{ mb: 1, textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '0.75rem' }}>
                  Submit Clarification Response
                </Typography>
                <Alert severity="info" variant="outlined" sx={{ mb: 2, fontSize: '0.75rem' }}>
                  Once submitted, your claim status will change to <strong>Awaiting HR Verification</strong>. HR will review your response and updated documents.
                </Alert>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <Button variant="outlined" onClick={() => navigate('/employee/my-claims')}
                    sx={{ flex: 1, textTransform: 'none', fontWeight: 600, borderColor: '#0A3D62', color: '#0A3D62' }}>
                    Cancel
                  </Button>
                  <Button variant="contained" onClick={handleSubmit} disabled={submitting}
                    startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <CheckCircle sx={{ fontSize: 18 }} />}
                    sx={{ flex: 2, textTransform: 'none', fontWeight: 700, bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' }, fontSize: '0.9rem' }}>
                    {submitting ? 'Submitting...' : 'Submit Clarification Response'}
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Stack>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast(t => ({ ...t, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={toast.severity} onClose={() => setToast(t => ({ ...t, open: false }))} sx={{ width: '100%', fontWeight: 600 }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

