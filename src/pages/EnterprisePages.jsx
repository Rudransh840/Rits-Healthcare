import React, { useState } from 'react';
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
} from '@mui/icons-material';
import DashboardLayout from '../layouts/DashboardLayout';
import authService from '../services/authService';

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

  // Dependants list in form
  const [dependants, setDependants] = useState([
    { selected: true, name: 'Meera Verma', relation: 'Spouse', dob: '1992-05-10', gender: 'Female' },
    { selected: false, name: 'Aarav Verma', relation: 'Son', dob: '2020-11-22', gender: 'Male' }
  ]);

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
  const [state, setState] = useState('Delhi');
  const [city, setCity] = useState('New Delhi');
  const [pincode, setPincode] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [rateCat, setRateCat] = useState('CGHS_DELHI_2024');
  const [validUpto, setValidUpto] = useState('2028-12-31');
  const [remarks, setRemarks] = useState('');

  const [toastOpen, setToastOpen] = useState(false);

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
                  <Select value={state} label="State" onChange={(e) => setState(e.target.value)}>
                    <MenuItem value="Delhi">Delhi</MenuItem>
                    <MenuItem value="Haryana">Haryana</MenuItem>
                    <MenuItem value="Uttar Pradesh">Uttar Pradesh</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={3}>
                <FormControl fullWidth size="small" required>
                  <InputLabel>City</InputLabel>
                  <Select value={city} label="City" onChange={(e) => setCity(e.target.value)}>
                    <MenuItem value="New Delhi">New Delhi</MenuItem>
                    <MenuItem value="Gurugram">Gurugram</MenuItem>
                    <MenuItem value="Noida">Noida</MenuItem>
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
    { id: 'REQ-1002', empId: '100234', name: 'Rahul Verma', type: 'Health Checkup', hospital: 'Fortis Gurugram', amount: 4500, date: '2026-05-25', status: 'PENDING' },
    { id: 'REQ-1005', empId: '100789', name: 'Neha Gupta', type: 'Medical Bill Reimburse', hospital: 'Max Saket', amount: 8500, date: '2026-05-24', status: 'PENDING' },
    { id: 'REQ-0994', empId: '100112', name: 'Vikram Singh', type: 'Lab Report Review', hospital: 'Medanta Medicity', amount: 0, date: '2026-05-20', status: 'APPROVED' },
  ]);

  const [search, setSearch] = useState('');
  const [remarks, setRemarks] = useState('');
  const [selectedReq, setSelectedReq] = useState(null);

  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);

  const handleAction = (status) => {
    if (!selectedReq) return;
    setRequests(requests.map(r => r.id === selectedReq.id ? { ...r, status } : r));
    setToastMsg(`Application ${selectedReq.id} has been successfully ${status.toLowerCase()}ed.`);
    setToastOpen(true);
    setSelectedReq(null);
    setRemarks('');
  };

  const filteredRequests = requests.filter(r => 
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    r.empId.includes(search) ||
    r.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout title="Reimbursement & Checkup Approval Panel">
      <Grid container spacing={3}>
        {/* REQUEST DIRECTORY LIST */}
        <Grid item xs={12} md={selectedReq ? 7 : 12}>
          <Card variant="outlined">
            <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                Application Evaluation List
              </Typography>
              <TextField
                placeholder="Search Requests..."
                size="small"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ fontSize: 16, mr: 0.5, color: '#FFFFFF' }} />,
                  sx: { bgcolor: 'rgba(255,255,255,0.15)', color: '#fff', fontSize: '0.78rem', py: 0, height: 26, '& .MuiOutlinedInput-notchedOutline': { border: 'none' } }
                }}
              />
            </Box>

            <TableContainer component={Paper} elevation={0}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F4F6F7' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Req ID</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Emp ID</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Name</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Category</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Hospital</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Amount</TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1 }}>Status</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700, py: 1 }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredRequests.map((req) => (
                    <TableRow key={req.id} hover selected={selectedReq?.id === req.id}>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>{req.id}</TableCell>
                      <TableCell sx={{ fontSize: '0.78rem' }}>{req.empId}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{req.name}</TableCell>
                      <TableCell sx={{ fontSize: '0.78rem' }}>{req.type}</TableCell>
                      <TableCell sx={{ fontSize: '0.78rem' }}>{req.hospital}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{req.amount > 0 ? formatCurrency(req.amount) : 'N/A'}</TableCell>
                      <TableCell>
                        <Chip
                          label={req.status}
                          size="small"
                          sx={{
                            height: 18,
                            fontSize: '0.62rem',
                            fontWeight: 700,
                            bgcolor: req.status === 'APPROVED' ? '#E8F8F5' : req.status === 'PENDING' ? '#FEF9E7' : '#FADBD8',
                            color: req.status === 'APPROVED' ? '#1E8449' : req.status === 'PENDING' ? '#B7770D' : '#C0392B',
                            borderRadius: 1,
                          }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        {req.status === 'PENDING' ? (
                          <Button variant="contained" size="small" onClick={() => setSelectedReq(req)} sx={{ py: 0.25, fontSize: '0.7rem', bgcolor: '#0A3D62' }}>
                            Evaluate
                          </Button>
                        ) : (
                          <Typography variant="caption" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>Audited</Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>

        {/* DECISION ACTION SIDEBAR */}
        {selectedReq && (
          <Grid item xs={12} md={5}>
            <Card variant="outlined">
              <Box sx={{ bgcolor: '#0056B3', color: '#fff', p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                  Decision Remarks: {selectedReq.id}
                </Typography>
                <IconButton size="small" onClick={() => setSelectedReq(null)} sx={{ color: '#fff' }}><Close sx={{ fontSize: 16 }} /></IconButton>
              </Box>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ mb: 2 }}>
                  <Typography variant="caption" color="text.secondary">Applicant Particulars</Typography>
                  <Typography variant="body2" fontWeight={700}>{selectedReq.name} (Code: #{selectedReq.empId})</Typography>
                </Box>
                <Box sx={{ mb: 2 }}>
                  <Typography variant="caption" color="text.secondary">Claim Detail & Hospital</Typography>
                  <Typography variant="body2" fontWeight={600}>{selectedReq.type} - {selectedReq.hospital}</Typography>
                </Box>
                <Box sx={{ mb: 3 }}>
                  <Typography variant="caption" color="text.secondary">Claim Ledger Value</Typography>
                  <Typography variant="subtitle1" fontWeight={700} color="#C0392B">{selectedReq.amount > 0 ? formatCurrency(selectedReq.amount) : 'N/A'}</Typography>
                </Box>

                <TextField
                  fullWidth
                  label="Approver Audit Remarks"
                  placeholder="Specify review remarks here..."
                  multiline
                  rows={4}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  size="small"
                  required
                  sx={{ mb: 3 }}
                />

                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Button fullWidth variant="contained" color="error" onClick={() => handleAction('REJECTED')} size="small" sx={{ borderRadius: 1 }}>
                      Reject Request
                    </Button>
                  </Grid>
                  <Grid item xs={6}>
                    <Button fullWidth variant="contained" color="success" onClick={() => handleAction('APPROVED')} size="small" sx={{ borderRadius: 1 }}>
                      Approve Request
                    </Button>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)}>{toastMsg}</Alert>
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
