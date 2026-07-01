import React, { useState, useEffect } from 'react';
import { ClaimTimeline } from '../components/ClaimTimeline';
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
  Chip,
  Divider,
  Alert,
  Snackbar,
  IconButton,
  Stack,
  Avatar,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Drawer,
  Checkbox,
  FormControlLabel,
} from '@mui/material';
import {
  Close,
  Search,
  FilePresent,
  TrendingUp,
  FileDownload,
  Visibility,
  Email,
  PictureAsPdf,
  Timeline,
  HourglassEmpty,
  FilterList,
  HelpOutlined,
  Event,
  People,
  LocalHospital,
  CloudUpload,
  CheckCircle,
} from '@mui/icons-material';
import DashboardLayout from '../layouts/DashboardLayout';
import authService, { apiClient } from '../services/authService';

const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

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

// Helper function for styling priority chips
const getPriorityStyles = (priority) => {
  switch (priority) {
    case 'HIGH':
      return { bgcolor: '#FDEDEC', color: '#C0392B' };
    case 'MEDIUM':
      return { bgcolor: '#FDF2E9', color: '#D35400' };
    default:
      return { bgcolor: '#F2F4F4', color: '#7F8C8D' };
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 1. ISSUE LETTER PAGE ─────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HrIssueLetterPage = () => {
  const [letters, setLetters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);

  const fetchLetters = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/api/files/all');
      const approvedClaims = (res.data || [])
        .filter(claim => {
          const s = String(claim.status || '').toUpperCase();
          return ['FINANCE_APPROVED', 'PAID', 'REIMBURSED', 'COMPLETED', 'APPROVED'].includes(s);
        })
        .map(claim => {
          const s = String(claim.status || '').toUpperCase();
          let letterStatus = 'Draft';
          if (['PAID', 'REIMBURSED', 'COMPLETED'].includes(s)) {
            letterStatus = 'Sent';
          } else if (['FINANCE_APPROVED', 'APPROVED'].includes(s)) {
            letterStatus = 'Generated';
          }
          return {
            id: `REQ-${claim.id}`,
            empId: claim.uploadedBy || 'N/A',
            name: claim.employeeName || 'Employee',
            hospital: claim.hospitalName || 'N/A',
            amount: claim.hrRecommendedAmount || claim.claimAmount || 0,
            date: claim.approvalDate ? new Date(claim.approvalDate).toISOString().split('T')[0] : (claim.createdAt ? new Date(claim.createdAt).toISOString().split('T')[0] : 'N/A'),
            status: letterStatus
          };
        });
      setLetters(approvedClaims);
    } catch (err) {
      console.error('Error fetching approved claims for letters:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLetters();
  }, []);

  const handleAction = (id, actionType) => {
    let nextStatus = '';
    let msg = '';
    if (actionType === 'GENERATE') {
      nextStatus = 'Generated';
      msg = `Reimbursement sanction letter generated for ${id}.`;
    } else if (actionType === 'DOWNLOAD') {
      nextStatus = 'Generated';
      msg = `Downloading official PDF approval document for ${id}...`;
    } else if (actionType === 'EMAIL') {
      nextStatus = 'Sent';
      msg = `Sanction letter successfully emailed to employee for request ${id}.`;
    }

    setLetters(letters.map(l => l.id === id ? { ...l, status: nextStatus || l.status } : l));
    setToastMsg(msg);
    setToastOpen(true);
  };

  return (
    <DashboardLayout title="Sanction & Official Approval Letters">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        {/* Banner */}
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Official Sanction Letters</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Generate, download, and dispatch official healthcare sanction letters for approved employee requests.</Typography>
        </Box>

        {/* Card and Table */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)' }}>
          <Box sx={{ p: 2.5, bgcolor: '#F4F6F7', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>Approved Requests Awaiting Sanction Dispatch</Typography>
          </Box>
          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#0A1E36' }}>
                <TableRow>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Request ID</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Employee Name</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Hospital</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Sanctioned Amount</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Approval Date</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Letter Status</TableCell>
                  <TableCell align="center" sx={{ color: '#fff', fontWeight: 700 }}>Action Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={32} />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                        Loading approved requests from database...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : letters.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No approved requests found in database.</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  letters.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{row.id}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.name} (Code: #{row.empId})</TableCell>
                      <TableCell>{row.hospital}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{formatCurrency(row.amount)}</TableCell>
                      <TableCell>{row.date}</TableCell>
                      <TableCell>
                        <Chip
                          label={row.status}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '0.66rem',
                            fontWeight: 800,
                            bgcolor: row.status === 'Sent' ? '#E8F8F5' : row.status === 'Generated' ? '#EBF5FB' : '#FEF9E7',
                            color: row.status === 'Sent' ? '#1E8449' : row.status === 'Generated' ? '#2980B9' : '#B7770D',
                          }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={1} justifyContent="center">
                          <Tooltip title="Generate Letter PDF">
                            <IconButton size="small" onClick={() => handleAction(row.id, 'GENERATE')} sx={{ color: '#0A3D62', bgcolor: 'rgba(10,61,98,0.05)' }}>
                              <PictureAsPdf sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Download Signed Sanction PDF">
                            <IconButton size="small" onClick={() => handleAction(row.id, 'DOWNLOAD')} sx={{ color: '#27AE60', bgcolor: 'rgba(39,174,96,0.05)' }}>
                              <FileDownload sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Email Dispatch Sanction Notification">
                            <IconButton size="small" onClick={() => handleAction(row.id, 'EMAIL')} sx={{ color: '#2980B9', bgcolor: 'rgba(41,128,185,0.05)' }}>
                              <Email sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Box>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)} sx={{ fontWeight: 600 }}>{toastMsg}</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 2. EMPLOYEE CLAIM HISTORY PAGE ───────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HrClaimHistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const [selectedClaim, setSelectedClaim] = useState(null);
  const [toastOpen, setToastOpen] = useState(false);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await apiClient.get('/api/files/all');
      const mapped = (res.data || [])
        .map(claim => {
          const raw = claim.rawStatus || claim.status || 'PENDING';
          return {
            id: String(claim.id || claim._id),
            empId: claim.uploadedBy || 'N/A',
            name: claim.employeeName || claim.uploadedBy || 'Employee',
            type: claim.claimType || 'MEDICAL_BILL',
            hospital: claim.hospitalName || 'N/A',
            amount: claim.claimAmount || 0,
            date: claim.uploadDate ? new Date(claim.uploadDate).toISOString().split('T')[0] : '',
            status: raw,
            rawStatus: raw,
            priority: 'MEDIUM',
            checkupDate: claim.checkupDate || null,
            spouseName: claim.spouseName || 'N/A'
          };
        });
      setHistory(mapped);
    } catch (err) {
      console.error('Error fetching history:', err);
      setError('Failed to load claim history from server.');
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const filteredHistory = history.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(search.toLowerCase()) ||
                          r.empId.includes(search) ||
                          r.id.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = filterCategory === 'ALL' || r.type === filterCategory;
    
    let matchesStatus = false;
    if (filterStatus === 'ALL') {
      matchesStatus = true;
    } else if (filterStatus === 'APPROVED') {
      matchesStatus = ['HR_APPROVED', 'PAID', 'APPROVED'].includes(r.rawStatus);
    } else if (filterStatus === 'REJECTED') {
      matchesStatus = ['HR_REJECTED', 'REJECTED', 'FINANCE_REJECTED'].includes(r.rawStatus);
    } else {
      matchesStatus = r.rawStatus === filterStatus;
    }

    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <DashboardLayout title="Employee claims log archive">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Claims Ledger Archive</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Complete history of processed reimbursement requests, medical reviews, and checkup claims.</Typography>
        </Box>

        {/* Filters bar */}
        <Card variant="outlined" sx={{ p: 2.5, borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)' }}>
          <Grid container spacing={2}>
            <Grid item xs={12} md={5}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search history by name, ID, or employee code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ color: 'text.secondary', fontSize: 18, mr: 1 }} />
                }}
              />
            </Grid>
            <Grid item xs={6} md={3.5}>
              <FormControl fullWidth size="small">
                <InputLabel>Category</InputLabel>
                <Select value={filterCategory} label="Category" onChange={(e) => setFilterCategory(e.target.value)}>
                  <MenuItem value="ALL">All Categories</MenuItem>
                  <MenuItem value="Health Checkup">Health Checkup</MenuItem>
                  <MenuItem value="Medical Bill Reimburse">Medical Bill</MenuItem>
                  <MenuItem value="Lab Report Review">Lab Report</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} md={3.5}>
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select value={filterStatus} label="Status" onChange={(e) => setFilterStatus(e.target.value)}>
                  <MenuItem value="ALL">All Statuses</MenuItem>
                  <MenuItem value="APPROVED">APPROVED</MenuItem>
                  <MenuItem value="REJECTED">REJECTED</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Card>

        {/* Table */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#0A1E36' }}>
                <TableRow>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Request ID</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Employee</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Category</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Hospital</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Amount</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Process Date</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Status</TableCell>
                  <TableCell align="center" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={30} sx={{ color: '#0A3D62', mb: 1 }} />
                      <Typography variant="body2" color="text.secondary">Loading claim archive...</Typography>
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                      <Alert severity="error" variant="outlined" sx={{ width: 'fit-content', mx: 'auto' }}>{error}</Alert>
                    </TableCell>
                  </TableRow>
                ) : filteredHistory.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <HelpOutlined sx={{ fontSize: 36, color: '#BDC3C7', mb: 1 }} />
                      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
                        No records match the active criteria.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredHistory.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{row.id}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.name} (Code: #{row.empId})</TableCell>
                      <TableCell>{row.type}</TableCell>
                      <TableCell>{row.hospital}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{row.amount > 0 ? formatCurrency(row.amount) : 'N/A'}</TableCell>
                      <TableCell>{row.date ? new Date(row.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}</TableCell>
                      <TableCell>
                        <Chip
                          label={row.status === 'HR_APPROVED' || row.status === 'PAID' ? 'APPROVED' : row.status}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '0.66rem',
                            fontWeight: 800,
                            bgcolor: ['HR_APPROVED', 'PAID', 'APPROVED'].includes(row.status) ? '#E8F8F5' : row.status === 'PENDING' ? '#FEF9E7' : '#FADBD8',
                            color: ['HR_APPROVED', 'PAID', 'APPROVED'].includes(row.status) ? '#1E8449' : row.status === 'PENDING' ? '#B7770D' : '#C0392B',
                          }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={1} justifyContent="center">
                          <Tooltip title="View Claim Details">
                            <Button size="small" variant="outlined" startIcon={<Visibility sx={{ fontSize: 13 }} />} onClick={() => setSelectedClaim(row)} sx={{ fontSize: '0.72rem', textTransform: 'none', py: 0.25 }}>
                              Details
                            </Button>
                          </Tooltip>
                          <Tooltip title="Download Receipt Archive">
                            <IconButton size="small" onClick={() => setToastOpen(true)} sx={{ color: '#0A3D62', bgcolor: 'rgba(10,61,98,0.04)' }}>
                              <FilePresent sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Box>

      {/* Details Dialog */}
      <Dialog open={Boolean(selectedClaim)} onClose={() => setSelectedClaim(null)} fullWidth maxWidth="xs">
        {selectedClaim && (
          <>
            <DialogTitle sx={{ bgcolor: '#0A1E36', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>Audit Claim: {selectedClaim.id}</Typography>
              <IconButton size="small" onClick={() => setSelectedClaim(null)} sx={{ color: '#fff' }}><Close sx={{ fontSize: 18 }} /></IconButton>
            </DialogTitle>
            <DialogContent sx={{ p: 3, mt: 1 }}>
              <Stack spacing={2.5}>
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">EMPLOYEE PARTICULAR</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{selectedClaim.name} (Code: #{selectedClaim.empId})</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">CLAIM DETAILS</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{selectedClaim.type} - {selectedClaim.hospital}</Typography>
                </Box>
                {selectedClaim.type === 'Health Checkup' && (
                  <>
                    {selectedClaim.checkupDate && (
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">CHECKUP DATE</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {new Date(selectedClaim.checkupDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </Typography>
                      </Box>
                    )}
                    {selectedClaim.spouseName && selectedClaim.spouseName !== 'N/A' && (
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">SPOUSE NAME</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{selectedClaim.spouseName}</Typography>
                      </Box>
                    )}
                  </>
                )}
                <Box sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary" display="block">SANCTIONED AMOUNT</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#C0392B' }}>{selectedClaim.amount > 0 ? formatCurrency(selectedClaim.amount) : 'INR 0'}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">PRIORITY FLAG & DATE</Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
                    <Chip label={selectedClaim.priority} size="small" sx={{ ...getPriorityStyles(selectedClaim.priority), fontSize: '0.62rem', fontWeight: 700 }} />
                    <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>{selectedClaim.date ? new Date(selectedClaim.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}</Typography>
                  </Stack>
                </Box>
              </Stack>
            </DialogContent>
            <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC' }}>
              <Button onClick={() => setSelectedClaim(null)} variant="contained" sx={{ bgcolor: '#0A3D62', textTransform: 'none', px: 3 }}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)} sx={{ fontWeight: 600 }}>Downloading invoice receipts ZIP package...</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 3. CLARIFICATION REQUESTS PAGE ───────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HrClarificationRequestsPage = () => {
  const [hrClaims, setHrClaims] = useState([]);
  const [empClaims, setEmpClaims] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);
  const [toastSeverity, setToastSeverity] = useState('success');

  // Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogAction, setDialogAction] = useState(''); // 'RESOLVE' or 'ASK_EMPLOYEE'
  const [dialogClaim, setDialogClaim] = useState(null);
  const [remarksInput, setRemarksInput] = useState('');
  const [dialogError, setDialogError] = useState('');

  const showToast = (msg, severity = 'success') => {
    setToastMsg(msg);
    setToastSeverity(severity);
    setToastOpen(true);
  };

  const fetchClarifications = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/api/files/all');
      const allClaims = res.data || [];
      
      const hrAction = allClaims
        .filter(claim => claim.rawStatus === 'HR_CLARIFICATION_REQUIRED')
        .map(claim => ({
          id: claim.id,
          empId: claim.uploadedBy || 'N/A',
          name: claim.employeeName || 'Employee',
          type: claim.claimType || 'Health Checkup',
          clarificationRemarks: claim.clarificationRemarks || claim.remarks || 'Finance requested clarification.',
          rawStatus: claim.rawStatus
        }));
        
      const empAction = allClaims
        .filter(claim => ['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(claim.rawStatus))
        .map(claim => ({
          id: claim.id,
          empId: claim.uploadedBy || 'N/A',
          name: claim.employeeName || 'Employee',
          type: claim.claimType || 'Health Checkup',
          clarificationRemarks: claim.clarificationRemarks || claim.remarks || 'Awaiting response from employee.',
          rawStatus: claim.rawStatus
        }));
        
      setHrClaims(hrAction);
      setEmpClaims(empAction);
    } catch (err) {
      console.error('Error fetching clarifications:', err);
      showToast('Error loading clarification queues.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClarifications();
  }, []);

  const openActionDialog = (claim, action) => {
    setDialogClaim(claim);
    setDialogAction(action);
    setRemarksInput('');
    setDialogError('');
    setDialogOpen(true);
  };

  const handleDialogSubmit = async () => {
    if (!remarksInput.trim()) {
      setDialogError('Remarks / instructions are mandatory.');
      return;
    }
    setDialogOpen(false);
    try {
      setLoading(true);
      const targetStatus = dialogAction === 'RESOLVE' ? 'FINANCE_REVIEW_PENDING' : 'EMPLOYEE_CLARIFICATION_REQUIRED';
      const actionName = dialogAction === 'RESOLVE' ? 'Resolve Internally' : 'Ask Employee';

      const res = await apiClient.put(`/api/files/approve/${dialogClaim.id}`, {
        status: targetStatus,
        remarks: remarksInput.trim()
      });

      showToast(res.data.message || `Successfully executed: ${actionName}`);
      await fetchClarifications();
    } catch (err) {
      console.error('Error executing clarification action:', err);
      showToast(err.response?.data?.message || 'Server error processing action', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateResubmit = async (claim) => {
    try {
      setLoading(true);
      const res = await apiClient.put(`/api/files/approve/${claim.id}`, {
        role: 'EMPLOYEE',
        status: 'HR_VERIFICATION_PENDING',
        remarks: 'Employee resubmitted clarification details (simulated).'
      });
      showToast(res.data.message || 'Simulated response submitted successfully.');
      await fetchClarifications();
    } catch (err) {
      console.error('Error simulating resubmit:', err);
      showToast(err.response?.data?.message || 'Error simulating employee response', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout title="Clarification Query Directory">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Clarification Audit Center</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Manage pending Finance clarification requests internally or query the employee directly.</Typography>
        </Box>

        {/* SECTION 1: HR Clarification Required (Awaiting HR Action) */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <Box sx={{ p: 2.5, bgcolor: '#0A1E36', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#fff' }}>
              HR Clarification Required (Awaiting HR Action)
            </Typography>
            <Chip
              label={`${hrClaims.length} Pending HR`}
              size="small"
              sx={{ bgcolor: '#FEF9E7', color: '#B7770D', fontWeight: 800 }}
            />
          </Box>
          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#F4F6F7' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Claim ID</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Employee</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Category</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Finance Remarks</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={32} />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                        Loading...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : hrClaims.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary" variant="body2">No claims awaiting HR action.</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  hrClaims.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>CLAIM-{row.id}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.name} (Code: #{row.empId})</TableCell>
                      <TableCell>{row.type}</TableCell>
                      <TableCell sx={{ fontSize: '0.8rem', color: '#C0392B', fontWeight: 500 }}>
                        {row.clarificationRemarks}
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={1} justifyContent="center">
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            onClick={() => openActionDialog(row, 'RESOLVE')}
                            sx={{ fontSize: '0.72rem', textTransform: 'none', py: 0.5, fontWeight: 700 }}
                          >
                            Resolve Internally
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="warning"
                            onClick={() => openActionDialog(row, 'ASK_EMPLOYEE')}
                            sx={{ fontSize: '0.72rem', textTransform: 'none', py: 0.5, fontWeight: 700 }}
                          >
                            Ask Employee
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

        {/* SECTION 2: Employee Clarification Required (Awaiting Employee Response) */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <Box sx={{ p: 2.5, bgcolor: '#061E30', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#fff' }}>
              Employee Clarification Required (Awaiting Employee Response)
            </Typography>
            <Chip
              label={`${empClaims.length} Pending Employee`}
              size="small"
              sx={{ bgcolor: '#EBF5FB', color: '#2980B9', fontWeight: 800 }}
            />
          </Box>
          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#F4F6F7' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Claim ID</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Employee</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Category</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>HR Query/Remarks</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={32} />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                        Loading...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : empClaims.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary" variant="body2">No claims awaiting employee response.</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  empClaims.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>CLAIM-{row.id}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.name} (Code: #{row.empId})</TableCell>
                      <TableCell>{row.type}</TableCell>
                      <TableCell sx={{ fontSize: '0.8rem', color: '#8E44AD', fontWeight: 500 }}>
                        {row.clarificationRemarks}
                      </TableCell>
                      <TableCell align="center">
                        <Button
                          size="small"
                          variant="outlined"
                          color="primary"
                          onClick={() => handleSimulateResubmit(row)}
                          sx={{ fontSize: '0.72rem', textTransform: 'none', py: 0.5, fontWeight: 700 }}
                        >
                          Simulate Employee Response
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Box>

      {/* Action Dialog for HR Clarification Remarks */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ bgcolor: '#0A1E36', color: '#fff', fontWeight: 800 }}>
          {dialogAction === 'RESOLVE' ? 'Resolve Query Internally' : 'Ask Employee for Clarification'}
        </DialogTitle>
        <DialogContent sx={{ p: 3, mt: 1.5 }}>
          <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
            {dialogAction === 'RESOLVE'
              ? 'Please input remarks documenting how the query was resolved internally. The claim will be sent back to the Finance Review queue.'
              : 'Please enter details on what clarification is required from the employee. This request will be sent to the employees queue.'}
          </Typography>
          <TextField
            autoFocus
            fullWidth
            multiline
            rows={4}
            variant="outlined"
            placeholder="Enter remarks/instructions here..."
            value={remarksInput}
            onChange={(e) => {
              setRemarksInput(e.target.value);
              if (e.target.value.trim()) setDialogError('');
            }}
            error={!!dialogError}
            helperText={dialogError}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC' }}>
          <Button onClick={() => setDialogOpen(false)} variant="outlined" sx={{ textTransform: 'none' }}>
            Cancel
          </Button>
          <Button
            onClick={handleDialogSubmit}
            variant="contained"
            color={dialogAction === 'RESOLVE' ? 'success' : 'warning'}
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            Confirm Action
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity={toastSeverity} onClose={() => setToastOpen(false)} sx={{ fontWeight: 600 }}>{toastMsg}</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 4. DEPARTMENT EMPLOYEES PAGE ─────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HrDepartmentEmployeesPage = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('ALL');
  const [selectedEmp, setSelectedEmp] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [empRes, claimsRes] = await Promise.all([
        apiClient.get('/api/employees'),
        apiClient.get('/api/files/all')
      ]);

      const allEmployees = empRes.data || [];
      const allClaims = claimsRes.data || [];

      const mapped = allEmployees.map(emp => {
        const empClaims = allClaims.filter(c => String(c.uploadedBy).toLowerCase() === String(emp.empNo).toLowerCase());
        const checkupClaims = empClaims.filter(c => c.claimType === 'Health Checkup' || c.claim_type === 'Health Checkup');
        const hasCompletedCheckup = checkupClaims.some(c => 
          ['FINANCE_APPROVED', 'PAID', 'REIMBURSED', 'COMPLETED', 'APPROVED', 'DOCUMENTS_SUBMITTED', 'FINANCE_REVIEW_PENDING', 'HR_APPROVED'].includes(String(c.rawStatus).toUpperCase())
        );

        let mappedDept = emp.department || 'N/A';
        const d = String(mappedDept).toUpperCase();
        if (d === 'OPS' || d === 'OPERATIONS') mappedDept = 'Operations';
        else if (d === 'HR' || d === 'HUMAN RESOURCES') mappedDept = 'Human Resources';
        else if (d === 'FIN' || d === 'FINANCE') mappedDept = 'Finance';
        else if (d === 'MFG' || d === 'ENG' || d === 'ENGINEERING') mappedDept = 'Engineering';

        return {
          empId: emp.empNo,
          name: emp.name,
          designation: emp.designation || 'Staff',
          dept: mappedDept,
          claimsCount: empClaims.length,
          checkupStatus: hasCompletedCheckup ? 'COMPLETED' : 'PENDING'
        };
      });

      setEmployees(mapped);
    } catch (err) {
      console.error('Error fetching department employees directory:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredEmployees = employees.filter(e => {
    const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase()) || e.empId.toLowerCase().includes(search.toLowerCase());
    const matchesDept = filterDept === 'ALL' || e.dept === filterDept;
    return matchesSearch && matchesDept;
  });

  return (
    <DashboardLayout title="Department Workforce Directory">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Workforce Health Master</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Manage employees, track reimbursement claims frequencies, and coordinate executive physical health assessments.</Typography>
        </Box>

        {/* Directory Filters */}
        <Card variant="outlined" sx={{ p: 2.5, borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)' }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={7}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search employees by name, designation, or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ color: 'text.secondary', fontSize: 18, mr: 1 }} />
                }}
              />
            </Grid>
            <Grid item xs={12} sm={5}>
              <FormControl fullWidth size="small">
                <InputLabel>Department</InputLabel>
                <Select value={filterDept} label="Department" onChange={(e) => setFilterDept(e.target.value)}>
                  <MenuItem value="ALL">All Departments</MenuItem>
                  <MenuItem value="Operations">Operations</MenuItem>
                  <MenuItem value="Engineering">Engineering</MenuItem>
                  <MenuItem value="Finance">Finance</MenuItem>
                  <MenuItem value="Human Resources">Human Resources</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Card>

        {/* Employees list */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#0A1E36' }}>
                <TableRow>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Employee ID</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Name</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Designation</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Department</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Reimbursements Claimed</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Annual Checkup Status</TableCell>
                  <TableCell align="center" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={32} />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                        Loading workforce directory from database...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : filteredEmployees.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No employees found in database.</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredEmployees.map((emp) => (
                    <TableRow key={emp.empId} hover>
                      <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>#{emp.empId}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{emp.name}</TableCell>
                      <TableCell>{emp.designation}</TableCell>
                      <TableCell>{emp.dept}</TableCell>
                      <TableCell sx={{ fontWeight: 700, pl: 4 }}>{emp.claimsCount} Claims</TableCell>
                      <TableCell>
                        <Chip
                          label={emp.checkupStatus}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '0.66rem',
                            fontWeight: 800,
                            bgcolor: emp.checkupStatus === 'COMPLETED' ? '#E8F8F5' : '#FEF9E7',
                            color: emp.checkupStatus === 'COMPLETED' ? '#1E8449' : '#B7770D',
                          }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Button size="small" variant="outlined" startIcon={<Visibility sx={{ fontSize: 13 }} />} onClick={() => setSelectedEmp(emp)} sx={{ fontSize: '0.72rem', textTransform: 'none', py: 0.25 }}>
                          Profile
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Box>

      {/* Profile Details Dialog */}
      <Dialog open={Boolean(selectedEmp)} onClose={() => setSelectedEmp(null)} fullWidth maxWidth="xs">
        {selectedEmp && (
          <>
            <DialogTitle sx={{ bgcolor: '#0A1E36', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>Employee Health Profile</Typography>
              <IconButton size="small" onClick={() => setSelectedEmp(null)} sx={{ color: '#fff' }}><Close sx={{ fontSize: 18 }} /></IconButton>
            </DialogTitle>
            <DialogContent sx={{ p: 3, mt: 1 }}>
              <Stack spacing={2.5} alignItems="center" sx={{ mb: 2 }}>
                <Avatar sx={{ width: 64, height: 64, bgcolor: '#0056B3', fontSize: '1.5rem', fontWeight: 700 }}>
                  {selectedEmp.name.split(' ').map(n => n[0]).join('')}
                </Avatar>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>{selectedEmp.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{selectedEmp.designation}</Typography>
                </Box>
              </Stack>
              <Divider sx={{ my: 2 }} />
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary" display="block">EMPLOYEE CODE</Typography>
                  <Typography variant="body2" fontWeight={700}>#{selectedEmp.empId}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary" display="block">DEPARTMENT</Typography>
                  <Typography variant="body2" fontWeight={700}>{selectedEmp.dept}</Typography>
                </Grid>
                <Grid item xs={6} sx={{ mt: 1.5 }}>
                  <Typography variant="caption" color="text.secondary" display="block">TOTAL CLAIMS SUBMITTED</Typography>
                  <Typography variant="body2" fontWeight={700}>{selectedEmp.claimsCount} Claims</Typography>
                </Grid>
                <Grid item xs={6} sx={{ mt: 1.5 }}>
                  <Typography variant="caption" color="text.secondary" display="block">ANNUAL CHECKUP</Typography>
                  <Typography variant="body2" fontWeight={700} color={selectedEmp.checkupStatus === 'COMPLETED' ? '#1E8449' : '#B7770D'}>
                    {selectedEmp.checkupStatus}
                  </Typography>
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC' }}>
              <Button onClick={() => setSelectedEmp(null)} variant="contained" sx={{ bgcolor: '#0A3D62', textTransform: 'none', px: 3 }}>Close Profile</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 5. AUDIT LOGS PAGE ───────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HrAuditLogsPage = () => {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await apiClient.get('/api/employees/audit-logs');
        setLogs(res.data || []);
      } catch (err) {
        console.error('Error fetching audit logs:', err);
        setLogs([]);
      }
    };
    fetchLogs();
  }, []);

  return (
    <DashboardLayout title="Governance Audit Trail Log">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Compliance Audit Logs</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Complete transparent history tracking HR officer evaluations, approved sanctions, clarification queries, and medical rejections.</Typography>
        </Box>

        {/* Audit timeline list of cards */}
        <Stack spacing={2.5}>
          {logs.length > 0 ? (
            logs.map((log) => (
              <Card
                key={log.id}
                variant="outlined"
                sx={{
                  borderRadius: 3,
                  borderColor: 'rgba(0,0,0,0.08)',
                  boxShadow: '0 2px 10px rgba(0,0,0,0.01)',
                  bgcolor: '#FFFFFF',
                  position: 'relative',
                  overflow: 'hidden',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: 5,
                    height: '100%',
                    bgcolor: log.action === 'APPROVED' ? '#2ECC71' : log.action === 'REJECTED' ? '#E74C3C' : '#F39C12'
                  }
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} sm={3}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Timeline sx={{ fontSize: 18, color: 'text.secondary' }} />
                        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '0.78rem' }}>
                          {log.timestamp}
                        </Typography>
                      </Stack>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#0A3D62' }}>
                        Auditor: {log.hrName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Applicant Target: {log.empName} (REQ: {log.reqId})
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={2.5}>
                      <Chip
                        label={log.action}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: '0.62rem',
                          fontWeight: 800,
                          bgcolor: log.action === 'APPROVED' ? '#E8F8F5' : log.action === 'REJECTED' ? '#FADBD8' : '#FEF9E7',
                          color: log.action === 'APPROVED' ? '#1E8449' : log.action === 'REJECTED' ? '#C0392B' : '#B7770D',
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={2.5}>
                      <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.78rem', fontStyle: 'italic' }}>
                        "{log.remarks}"
                      </Typography>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)' }}>
              <CardContent sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  No audit logs available.
                </Typography>
              </CardContent>
            </Card>
          )}
        </Stack>
      </Box>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 6. REPORTS & ANALYTICS PAGE ──────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HrAnalyticsPage = () => {
  const [stats, setStats] = useState({
    totalApproved: 0,
    pendingRequests: 0,
    approvalRate: 100,
    rejectionRate: 0,
    departmentDistribution: [],
    hospitalUtilization: [],
    ytdClaimsValue: 0
  });
  const [completedCheckups, setCompletedCheckups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalyticsData = async () => {
      try {
        setLoading(true);
        // Fetch HR metrics
        const resStats = await apiClient.get('/api/analytics/hr');
        setStats(resStats.data || {});

        // Fetch completed checkups from files
        const resFiles = await apiClient.get('/api/files/all');
        const checkups = (resFiles.data || [])
          .filter(claim => (claim.claimType === 'Health Checkup' || claim.claim_type === 'Health Checkup') && claim.checkupDate)
          .map(claim => ({
            employeeName: claim.employeeName || `Employee (${claim.uploadedBy || 'N/A'})`,
            hospitalName: claim.hospitalName || 'N/A',
            checkupDate: claim.checkupDate,
            status: claim.rawStatus || claim.status
          }))
          .sort((a, b) => new Date(b.checkupDate) - new Date(a.checkupDate))
          .slice(0, 5); // display top 5 recent checkups

        setCompletedCheckups(checkups);
      } catch (err) {
        console.error('Error fetching analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalyticsData();
  }, []);

  return (
    <DashboardLayout title="Strategic HR Healthcare Dashboard">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Healthcare Reports & Analytics</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Strategic analytics regarding employee medical bill categories, approval distributions, and hospital empanelment expenditures.</Typography>
        </Box>

        {loading ? (
          <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}>
            <CircularProgress sx={{ color: '#0A3D62' }} />
          </Box>
        ) : (
          <>
            {/* Stats Grid */}
            <Grid container spacing={3}>
              {[
                { title: 'Total Approved Claims', value: `${stats.totalApproved} Claims`, ratio: 'All completed approvals', color: '#E8F8F5', text: '#1E8449' },
                { title: 'Pending Review Queue', value: `${stats.pendingRequests} Requests`, ratio: 'Awaiting HR audit', color: '#FEF9E7', text: '#B7770D' },
                { title: 'HR Approval Ratio', value: `${stats.approvalRate}%`, ratio: `${stats.rejectionRate}% rejection rate`, color: '#EBF5FB', text: '#2980B9' },
                { title: 'Year-to-Date Claims Value', value: formatCurrency(stats.ytdClaimsValue || 0), ratio: 'Current Year ledger', color: '#E0F2F1', text: '#008080' }
              ].map((item, idx) => (
                <Grid item xs={12} md={3} key={idx}>
                  <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)' }}>
                    <CardContent sx={{ p: 2.5 }}>
                      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600, mb: 1.5 }}>{item.title}</Typography>
                      <Typography variant="h4" sx={{ fontWeight: 800, mb: 1, color: '#0A1E36', tracking: '-0.5px' }}>{item.value}</Typography>
                      <Chip label={item.ratio} size="small" sx={{ bgcolor: item.color, color: item.text, fontSize: '0.64rem', fontWeight: 700 }} />
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>

            {/* Charts & Metrics inside modern card boxes */}
            <Grid container spacing={3.5}>
              {/* Chart 1: Bar chart & pie chart representation */}
              <Grid item xs={12} lg={7}>
                <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)' }}>
                  <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(0,0,0,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>Department-wise Reimbursement Claims Distribution</Typography>
                    <TrendingUp sx={{ color: '#008080' }} />
                  </Box>
                  <CardContent sx={{ p: 3 }}>
                    {/* SVG Bar Chart */}
                    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                      {(stats.departmentDistribution || []).length === 0 ? (
                        <Typography variant="body2" color="text.secondary" align="center">No department statistics available.</Typography>
                      ) : (
                        stats.departmentDistribution.map((dept, i) => (
                          <Box key={i}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                              <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>{dept.name}</Typography>
                              <Typography variant="caption" sx={{ fontWeight: 800, color: dept.color }}>{dept.count} claims ({dept.value}%)</Typography>
                            </Box>
                            <Box sx={{ width: '100%', height: 10, bgcolor: '#F2F4F4', borderRadius: 5, overflow: 'hidden' }}>
                              <Box sx={{ width: `${dept.value}%`, height: '100%', bgcolor: dept.color, borderRadius: 5 }} />
                            </Box>
                          </Box>
                        ))
                      )}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>

              {/* Chart 2: Most used hospitals list and Pie chart representation */}
              <Grid item xs={12} lg={5}>
                <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)' }}>
                  <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>Most Empanelled Hospitals Utilization</Typography>
                  </Box>
                  <CardContent sx={{ p: 3 }}>
                    <Stack spacing={2.5}>
                      {(stats.hospitalUtilization || []).length === 0 ? (
                        <Typography variant="body2" color="text.secondary" align="center">No hospital statistics available.</Typography>
                      ) : (
                        stats.hospitalUtilization.map((hosp, i) => (
                          <Box key={i} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                              <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: hosp.color }} />
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.8rem', color: '#2C3E50' }}>{hosp.name}</Typography>
                                <Typography variant="caption" color="text.secondary">{hosp.claims}</Typography>
                              </Box>
                            </Stack>
                            <Chip label={`${hosp.pct}% Share`} size="small" sx={{ bgcolor: '#F2F4F4', fontSize: '0.64rem', fontWeight: 700 }} />
                          </Box>
                        ))
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              {/* Recently Completed Health Checkups with Checkup Dates */}
              <Grid item xs={12}>
                <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)' }}>
                  <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>Recently Completed Executive Health Checkups</Typography>
                  </Box>
                  <CardContent sx={{ p: 3 }}>
                    <TableContainer>
                      <Table size="small">
                        <TableHead sx={{ bgcolor: '#0A1E36' }}>
                          <TableRow>
                            <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Employee Name</TableCell>
                            <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Hospital</TableCell>
                            <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Checkup Completion Date</TableCell>
                            <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Current Status</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {completedCheckups.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                                No completed checkups found.
                              </TableCell>
                            </TableRow>
                          ) : (
                            completedCheckups.map((c, i) => (
                              <TableRow key={i} hover>
                                <TableCell sx={{ fontWeight: 600, color: '#2C3E50', fontSize: '0.82rem' }}>{c.employeeName}</TableCell>
                                <TableCell sx={{ fontSize: '0.8rem', color: '#34495E' }}>{c.hospitalName}</TableCell>
                                <TableCell sx={{ fontSize: '0.8rem', color: '#2C3E50', fontWeight: 700 }}>
                                  {new Date(c.checkupDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    label={c.status === 'DOCUMENTS_SUBMITTED' ? 'Documents Submitted' : c.status}
                                    size="small"
                                    sx={{
                                      height: 20,
                                      fontSize: '0.64rem',
                                      fontWeight: 700,
                                      bgcolor: '#E8F8F5',
                                      color: '#1E8449',
                                      borderRadius: 1
                                    }}
                                  />
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </>
        )}
      </Box>
    </DashboardLayout>
  );
};

export const HrWaitingDocsPage = () => {
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({
    waitingUpload: 0,
    docsSubmitted: 0,
    forwardedFinance: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Search & Filter State
  const [search, setSearch] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('ALL');
  const [filterHospital, setFilterHospital] = useState('ALL');

  // Evaluation Drawer State
  const [selectedReq, setSelectedReq] = useState(null);
  const [empAcknowledgement, setEmpAcknowledgement] = useState(false);
  const [hrRecommendationApproved, setHrRecommendationApproved] = useState(false);
  const [recAmount, setRecAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  const [recommendationLetter, setRecommendationLetter] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [dependentsList, setDependentsList] = useState([]);

  useEffect(() => {
    const fetchDependents = async () => {
      if (!selectedReq || !selectedReq.empId) {
        setDependentsList([]);
        return;
      }
      try {
        const res = await apiClient.get(`/api/employees/${selectedReq.empId}/dependants`);
        setDependentsList(res.data || []);
      } catch (err) {
        console.error('Error fetching dependents for HR verification:', err);
        setDependentsList([]);
      }
    };
    fetchDependents();
  }, [selectedReq]);

  const getApprovedMembersList = () => {
    if (!selectedReq) return [];
    const scope = selectedReq.ehcApprovedScope || selectedReq.ehcRequestScope || 'SELF';
    const parts = parseParticipants(scope);
    const result = [];
    parts.forEach(p => {
      if (p.toLowerCase() === 'self') {
        result.push({
          name: selectedReq.name || 'Employee',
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

  // Toast notifications
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastSeverity, setToastSeverity] = useState('success');

  const fetchWaitingRequests = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await apiClient.get('/api/files/all');
      
      const allClaims = res.data || [];
      const ehcClaims = allClaims.filter(claim => claim.claimType === 'Health Checkup' || claim.claim_type === 'Health Checkup');
      
      // Calculate Stats
      const waitingUploadCount = ehcClaims.filter(claim => claim.rawStatus === 'WAITING_DOCUMENT_UPLOAD' || claim.status === 'WAITING_DOCUMENT_UPLOAD').length;
      const docsSubmittedCount = ehcClaims.filter(claim => ['DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING'].includes(claim.rawStatus || claim.status)).length;
      const forwardedFinanceCount = ehcClaims.filter(claim => 
        ['FINANCE_REVIEW_PENDING', 'FINANCE_APPROVED', 'REIMBURSED', 'FINANCE_REJECTED'].includes(claim.rawStatus || claim.status) || 
        claim.hrRecommendation === 1
      ).length;
      
      setStats({
        waitingUpload: waitingUploadCount,
        docsSubmitted: docsSubmittedCount,
        forwardedFinance: forwardedFinanceCount
      });

      // Filter claims to display in table: only WAITING_DOCUMENT_UPLOAD, DOCUMENTS_SUBMITTED and HR_VERIFICATION_PENDING
      const displayClaims = ehcClaims.filter(claim => {
        const statusVal = claim.rawStatus || claim.status;
        return ['WAITING_DOCUMENT_UPLOAD', 'DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING'].includes(statusVal);
      }).map(claim => ({
        id: String(claim.id),
        empId: claim.uploadedBy || 'N/A',
        name: claim.employeeName || `Employee (${claim.uploadedBy || 'N/A'})`,
        department: claim.employeeDepartment || 'N/A',
        hospital: claim.hospitalName || 'N/A',
        approvalDate: claim.approvalDate || null,
        checkupDate: claim.checkupDate || null,
        claimAmount: claim.claimAmount || 0,
        status: claim.status,
        rawStatus: claim.rawStatus || claim.status,
        spouseName: claim.spouseName || 'N/A',
        filepath: claim.filepath || '',
        summaryReportPath: claim.summaryReportPath || '',
        clarificationRemarks: claim.clarificationRemarks || claim.clarification_remarks || '',
        employee_clarification_response: claim.employee_clarification_response || '',
        clarification_response_date: claim.clarification_response_date || null,
        medical_bill: claim.medical_bill || claim.filepath || '',
        summary_report: claim.summary_report || claim.summaryReportPath || '',
        additional_documents: claim.additional_documents || [],
        employeeAcknowledgement: claim.employeeAcknowledgement || 0,
        hrRecommendation: claim.hrRecommendation || 0,
        hrRecommendationLetter: claim.hrRecommendationLetter || '',
        hrRecommendedAmount: claim.hrRecommendedAmount || null,
        hrRemarks: claim.hrRemarks || '',
        assigned_hr_id: claim.assigned_hr_id || null,
        assigned_finance_id: claim.assigned_finance_id || null,
        ehcRequestScope: claim.ehcRequestScope || '',
        ehcApprovedScope: claim.ehcApprovedScope || ''
      }));

      setRequests(displayClaims);
    } catch (err) {
      console.error('Error fetching waiting requests:', err);
      setError('Failed to load waiting requests from server.');
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWaitingRequests();
  }, []);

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

  const handleForwardToFinance = async () => {
    if (!selectedReq) return;
    if (!empAcknowledgement || !hrRecommendationApproved) {
      setToastMsg('Both checkboxes must be checked!');
      setToastSeverity('warning');
      setToastOpen(true);
      return;
    }
    if (!recommendationLetter) {
      setToastMsg('HR Recommendation Letter (PDF) is required!');
      setToastSeverity('warning');
      setToastOpen(true);
      return;
    }
    if (!recAmount || isNaN(parseFloat(recAmount)) || parseFloat(recAmount) <= 0) {
      setToastMsg('Please enter a valid numeric recommendation amount.');
      setToastSeverity('warning');
      setToastOpen(true);
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('employeeAcknowledgement', 'true');
      formData.append('hrRecommendation', 'true');
      formData.append('recommendationAmount', recAmount);
      formData.append('remarks', remarks);
      formData.append('recommendationLetter', recommendationLetter);

      const res = await apiClient.post(`/api/files/forward-to-finance/${selectedReq.id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setToastMsg(res.data.message || 'Claim successfully forwarded to Finance!');
      setToastSeverity('success');
      setToastOpen(true);
      setSelectedReq(null);
      fetchWaitingRequests();
    } catch (err) {
      console.error('Error forwarding to finance:', err);
      const errMsg = err.response?.data?.message || 'Server error forwarding claim to Finance';
      setToastMsg(errMsg);
      setToastSeverity('error');
      setToastOpen(true);
    } finally {
      setSubmitting(false);
    }
  };

  // Filter logic
  const filteredRequests = requests.filter(req => {
    const matchesSearch = 
      req.name.toLowerCase().includes(search.toLowerCase()) ||
      req.empId.toLowerCase().includes(search.toLowerCase()) ||
      req.id.toLowerCase().includes(search.toLowerCase());
      
    const matchesDepartment =filterDepartment === 'ALL' ||req.department === filterDepartment;
    const matchesHospital = filterHospital === 'ALL' || req.hospital === filterHospital;
    
    return matchesSearch && matchesDepartment && matchesHospital;
  });

  // Extract unique departments and hospitals for filters
  const departments = ['ALL', ...new Set(requests.map(r => r.department).filter(Boolean))];
  const hospitals = ['ALL', ...new Set(requests.map(r => r.hospital).filter(Boolean))];

  const isValid = empAcknowledgement && hrRecommendationApproved && recommendationLetter && recAmount && !isNaN(parseFloat(recAmount)) && parseFloat(recAmount) > 0;

  return (
    <DashboardLayout title="Waiting for Employee Documents">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        {/* Banner */}
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Waiting for Employee Documents</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
            Track approved Executive Health Checkup requests and monitor employees who have not uploaded documents yet.
          </Typography>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={3}>
          {/* Card 1: Waiting for Upload */}
          <Grid item xs={12} sm={4}>
            <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', bgcolor: '#FFFFFF', boxShadow: '0 2px 12px rgba(0,0,0,0.02)' }}>
              <CardContent sx={{ p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>Waiting for Upload</Typography>
                  <Box sx={{ width: 42, height: 42, borderRadius: 2.5, bgcolor: '#FEF9E7', border: '1px solid rgba(183,119,13,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#B7770D' }}>
                    <HourglassEmpty sx={{ fontSize: 24 }} />
                  </Box>
                </Stack>
                <Typography variant="h4" sx={{ fontWeight: 800, mb: 1, color: '#0A1E36' }}>
                  {stats.waitingUpload}
                </Typography>
                <Typography variant="caption" sx={{ color: '#B7770D', fontWeight: 700 }}>
                  status = WAITING_DOCUMENT_UPLOAD
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Card 2: Documents Submitted */}
          <Grid item xs={12} sm={4}>
            <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', bgcolor: '#FFFFFF', boxShadow: '0 2px 12px rgba(0,0,0,0.02)' }}>
              <CardContent sx={{ p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>Documents Submitted</Typography>
                  <Box sx={{ width: 42, height: 42, borderRadius: 2.5, bgcolor: '#EBF5FB', border: '1px solid rgba(41,128,185,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2980B9' }}>
                    <FilePresent sx={{ fontSize: 24 }} />
                  </Box>
                </Stack>
                <Typography variant="h4" sx={{ fontWeight: 800, mb: 1, color: '#0A1E36' }}>
                  {stats.docsSubmitted}
                </Typography>
                <Typography variant="caption" sx={{ color: '#2980B9', fontWeight: 700 }}>
                  status = DOCUMENTS_SUBMITTED
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Card 3: Forwarded to Finance */}
          <Grid item xs={12} sm={4}>
            <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', bgcolor: '#FFFFFF', boxShadow: '0 2px 12px rgba(0,0,0,0.02)' }}>
              <CardContent sx={{ p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>Forwarded to Finance</Typography>
                  <Box sx={{ width: 42, height: 42, borderRadius: 2.5, bgcolor: '#E8F8F5', border: '1px solid rgba(30,132,73,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1E8449' }}>
                    <TrendingUp sx={{ fontSize: 24 }} />
                  </Box>
                </Stack>
                <Typography variant="h4" sx={{ fontWeight: 800, mb: 1, color: '#0A1E36' }}>
                  {stats.forwardedFinance}
                </Typography>
                <Typography variant="caption" sx={{ color: '#1E8449', fontWeight: 700 }}>
                  Claims sent to Finance review
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Search & Filter Card */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', p: 2.5, bgcolor: '#FFFFFF' }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={5}>
              <TextField
                fullWidth
                placeholder="Search by Employee Name, ID, or Request ID..."
                size="small"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <IconButton size="small" disableRipple sx={{ p: 0, mr: 1, color: 'text.secondary' }}>
                      <Search sx={{ fontSize: 18 }} />
                    </IconButton>
                  )
                }}
              />
            </Grid>
            <Grid item xs={6} md={3.5}>
              <FormControl fullWidth size="small">
                <InputLabel>Department</InputLabel>
                <Select
                  value={filterDepartment}
                  label="Department"
                  onChange={(e) => setFilterDepartment(e.target.value)}
                >
                  {departments.map(dept => (
                    <MenuItem key={dept} value={dept}>{dept === 'ALL' ? 'All Departments' : dept}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} md={3.5}>
              <FormControl fullWidth size="small">
                <InputLabel>Hospital</InputLabel>
                <Select
                  value={filterHospital}
                  label="Hospital"
                  onChange={(e) => setFilterHospital(e.target.value)}
                >
                  {hospitals.map(hosp => (
                    <MenuItem key={hosp} value={hosp}>{hosp === 'ALL' ? 'All Hospitals' : hosp}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Card>

        {/* Table Card */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden', bgcolor: '#FFFFFF' }}>
          <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(0,0,0,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <FilterList sx={{ color: '#0A3D62', fontSize: 18 }} />
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>
                Pending Uploads List
              </Typography>
            </Stack>
            <Chip
              label={`${filteredRequests.length} Record${filteredRequests.length !== 1 ? 's' : ''} Found`}
              size="small"
              sx={{ bgcolor: '#F4F6F7', color: '#2C3E50', fontWeight: 600, fontSize: '0.72rem' }}
            />
          </Box>

          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#0A1E36' }}>
                <TableRow>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Employee Name</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Employee ID</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Department</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Hospital</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Approval Date</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Checkup Date</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Current Status</TableCell>
                  <TableCell align="center" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={30} sx={{ color: '#0A3D62', mb: 1 }} />
                      <Typography variant="body2" color="text.secondary">Loading waiting requests...</Typography>
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                      <Alert severity="error" variant="outlined" sx={{ width: 'fit-content', mx: 'auto' }}>{error}</Alert>
                    </TableCell>
                  </TableRow>
                ) : filteredRequests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <HelpOutlined sx={{ fontSize: 36, color: '#BDC3C7', mb: 1 }} />
                      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
                        No records match the active criteria.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRequests.map((req) => (
                    <TableRow key={req.id} hover>
                      <TableCell sx={{ fontWeight: 600, color: '#2C3E50', fontSize: '0.82rem' }}>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Avatar sx={{ width: 28, height: 28, fontSize: '0.72rem', fontWeight: 700, bgcolor: ['DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING'].includes(req.rawStatus) ? '#2980B9' : '#D35400', color: '#fff' }}>
                            {req.name.split(' ').map(n => n[0]).join('')}
                          </Avatar>
                          <Typography sx={{ fontWeight: 700, color: '#2C3E50', fontSize: '0.82rem' }}>{req.name}</Typography>
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.8rem', color: '#7F8C8D' }}>#{req.empId}</TableCell>
                      <TableCell sx={{ fontSize: '0.8rem', color: '#34495E', fontWeight: 500 }}>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <People sx={{ fontSize: 13, color: '#7F8C8D' }} />
                          <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>{req.department}</Typography>
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.8rem', color: '#34495E' }}>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <LocalHospital sx={{ fontSize: 13, color: '#E74C3C' }} />
                          <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>{req.hospital}</Typography>
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.8rem', color: '#7F8C8D' }}>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <Event sx={{ fontSize: 13, color: '#7F8C8D' }} />
                          <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
                            {req.approvalDate ? new Date(req.approvalDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.8rem', color: '#7F8C8D' }}>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <Event sx={{ fontSize: 13, color: '#7F8C8D' }} />
                          <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
                            {req.checkupDate ? new Date(req.checkupDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={req.rawStatus === 'HR_VERIFICATION_PENDING' ? 'Clarification Resubmitted' : req.rawStatus === 'DOCUMENTS_SUBMITTED' ? 'Documents Submitted' : 'Waiting for Upload'}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '0.66rem',
                            fontWeight: 800,
                            bgcolor: ['DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING'].includes(req.rawStatus) ? '#EBF5FB' : '#FEF9E7',
                            color: ['DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING'].includes(req.rawStatus) ? '#2980B9' : '#B7770D',
                            borderRadius: 1.5,
                            border: ['DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING'].includes(req.rawStatus) ? '1px solid rgba(41,128,185,0.15)' : '1px solid rgba(183,119,13,0.1)'
                          }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        {['DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING'].includes(req.rawStatus) ? (
                          <Button
                            size="small"
                            variant="contained"
                            onClick={() => {
                              setSelectedReq(req);
                              setEmpAcknowledgement(false);
                              setHrRecommendationApproved(false);
                              setRecAmount('');
                              setRemarks('');
                              setRecommendationLetter(null);
                            }}
                            sx={{
                              fontSize: '0.72rem',
                              textTransform: 'none',
                              py: 0.25,
                              bgcolor: '#0A3D62',
                              '&:hover': { bgcolor: '#061E30' }
                            }}
                          >
                            Evaluate
                          </Button>
                        ) : (
                          <Typography variant="caption" color="text.secondary">—</Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Box>

      {/* HR Document Verification Drawer */}
      <Drawer
        anchor="right"
        open={Boolean(selectedReq)}
        onClose={() => { setSelectedReq(null); }}
        PaperProps={{
          sx: {
            width: { xs: '100%', sm: 480 },
            borderLeft: '1px solid rgba(0,0,0,0.08)',
            boxShadow: '-8px 0 32px rgba(10,30,54,0.1)'
          }
        }}
      >
        {selectedReq && (
          <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#FFFFFF' }}>
            {/* Header */}
            <Box sx={{ bgcolor: '#0A1E36', color: '#FFFFFF', px: 3, py: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="subtitle2" sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: 0.5 }}>
                  HR Verification Console
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  Evaluate Request: {selectedReq.id}
                </Typography>
              </Box>
              <IconButton size="small" onClick={() => { setSelectedReq(null); }} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.08)', '&:hover': { bgcolor: 'rgba(255,255,255,0.15)' } }}>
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

            {/* Content */}
            <Box sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
              {/* Claim Progress Timeline */}
              <Box sx={{ mb: 3.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0A3D62', mb: 2, borderBottom: '2px solid #F4F6F7', pb: 0.5 }}>
                  Claim Progress Timeline
                </Typography>
                <ClaimTimeline status={selectedReq.rawStatus || selectedReq.status} claimType={selectedReq.claimType || selectedReq.type || 'Health Checkup'} />
              </Box>

              {/* Section 1 – Request Information */}
              <Box sx={{ mb: 2.5 }}>
                <Typography sx={{ fontWeight: 700, color: '#0A3D62', mb: 1.5, fontSize: '18px' }}>
                  Section 1 – Request Information
                </Typography>
                <Card variant="outlined" sx={{ borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', border: '1px solid rgba(0,0,0,0.08)', p: 2, bgcolor: '#FFFFFF' }}>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6} md={1.7}>
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '12px', fontWeight: 500, textTransform: 'uppercase' }}>EMPLOYEE NAME</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#2C3E50', fontSize: '16px', mt: 0.5 }}>{selectedReq.name}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6} md={1.7}>
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '12px', fontWeight: 500, textTransform: 'uppercase' }}>EMPLOYEE ID</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#2C3E50', fontSize: '16px', mt: 0.5 }}>#{selectedReq.empId}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6} md={1.7}>
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '12px', fontWeight: 500, textTransform: 'uppercase' }}>DEPARTMENT</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#2C3E50', fontSize: '16px', mt: 0.5 }}>{selectedReq.department}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6} md={1.7}>
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '12px', fontWeight: 500, textTransform: 'uppercase' }}>SPOUSE NAME</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#2C3E50', fontSize: '16px', mt: 0.5 }}>{selectedReq.spouseName || 'N/A'}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6} md={1.7}>
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '12px', fontWeight: 500, textTransform: 'uppercase' }}>HOSPITAL NAME</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#2C3E50', fontSize: '16px', mt: 0.5 }}>{selectedReq.hospital || 'N/A'}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6} md={1.7}>
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '12px', fontWeight: 500, textTransform: 'uppercase' }}>CHECKUP DATE</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#2C3E50', fontSize: '16px', mt: 0.5 }}>
                        {selectedReq.checkupDate ? new Date(selectedReq.checkupDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} md={1.8}>
                      <Box sx={{ p: 1, bgcolor: '#FFF5F5', borderRadius: 2.5, border: '1px solid #FFCDD2', textAlign: 'center' }}>
                        <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '10px', fontWeight: 600, textTransform: 'uppercase' }}>CLAIM AMOUNT</Typography>
                        <Typography sx={{ fontWeight: 800, color: '#C0392B', fontSize: '16px' }}>
                          {selectedReq.claimAmount > 0 ? formatCurrency(selectedReq.claimAmount) : 'INR 0'}
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </Card>
              </Box>

              {/* NEW SECTION: Approved Members for Health Checkup */}
              <Box sx={{ mb: 2.5 }}>
                <Typography sx={{ fontWeight: 700, color: '#0A3D62', mb: 1.5, fontSize: '18px' }}>
                  Approved Members for Health Checkup
                </Typography>
                <Card variant="outlined" sx={{ borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', border: '1px solid rgba(0,0,0,0.08)', p: 2, bgcolor: '#F0F4F8' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    These members were approved by HR for this Executive Health Checkup request.
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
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
                </Card>
              </Box>

              {selectedReq.clarification_response_date && (
                <Box sx={{ p: 2, bgcolor: '#FFFBF0', borderLeft: '4px solid #E67E22', borderRadius: 2.5, mb: 2.5, border: '1px solid rgba(230,126,34,0.12)' }}>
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

              {/* Section 2 - Uploaded Documents */}
              <Box sx={{ mb: 2.5 }}>
                <Typography sx={{ fontWeight: 700, color: '#0A3D62', mb: 1.5, fontSize: '18px' }}>
                  Section 2 – Uploaded Documents
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Card variant="outlined" sx={{ borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', border: '1px solid rgba(0,0,0,0.08)', p: 2, bgcolor: '#FFFFFF', display: 'flex', flexDirection: 'column', height: '100%' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                        <Typography sx={{ fontSize: 24 }}>📄</Typography>
                        <Box>
                          <Typography sx={{ fontWeight: 700, fontSize: '14px', color: '#2C3E50' }}>
                            Medical Bill
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Latest uploaded bill
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ mt: 'auto' }}>
                        <Button
                          fullWidth
                          variant="outlined"
                          disabled={!selectedReq.medical_bill}
                          onClick={() => handleViewFile(selectedReq.medical_bill, 'application/pdf')}
                          sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
                        >
                          View Medical Bill
                        </Button>
                      </Box>
                    </Card>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <Card variant="outlined" sx={{ borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', border: '1px solid rgba(0,0,0,0.08)', p: 2, bgcolor: '#FFFFFF', display: 'flex', flexDirection: 'column', height: '100%' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                        <Typography sx={{ fontSize: 24 }}>📄</Typography>
                        <Box>
                          <Typography sx={{ fontWeight: 700, fontSize: '14px', color: '#2C3E50' }}>
                            Health Summary Report
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Latest uploaded report
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ mt: 'auto' }}>
                        <Button
                          fullWidth
                          variant="outlined"
                          disabled={!selectedReq.summary_report}
                          onClick={() => handleViewFile(selectedReq.summary_report, 'application/pdf')}
                          sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
                        >
                          View Summary Report
                        </Button>
                      </Box>
                    </Card>
                  </Grid>
                </Grid>
              </Box>

              {/* Section 3 - HR Verification */}
              <Box sx={{ mb: 2 }}>
                <Typography sx={{ fontWeight: 700, color: '#0A3D62', mb: 1.5, fontSize: '18px' }}>
                  Section 3 – HR Verification
                </Typography>
                <Card variant="outlined" sx={{ borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', border: '1px solid rgba(0,0,0,0.08)', p: 2.5, bgcolor: '#FFFFFF' }}>
                  <Stack spacing={2}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={empAcknowledgement}
                          onChange={(e) => setEmpAcknowledgement(e.target.checked)}
                          color="success"
                        />
                      }
                      label={
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#34495E' }}>
                          Employee Acknowledgement Received
                        </Typography>
                      }
                    />

                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={hrRecommendationApproved}
                          onChange={(e) => setHrRecommendationApproved(e.target.checked)}
                          color="success"
                        />
                      }
                      label={
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#34495E' }}>
                          HR Recommendation Approved
                        </Typography>
                      }
                    />

                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#34495E', mb: 1 }}>
                        Recommendation Letter Upload (PDF only) <span style={{ color: '#C0392B' }}>*</span>
                      </Typography>
                      <Button
                        variant="outlined"
                        component="label"
                        startIcon={<CloudUpload sx={{ fontSize: 16 }} />}
                        sx={{ textTransform: 'none', width: '100%', py: 1, borderStyle: 'dashed', borderRadius: '8px' }}
                      >
                        {recommendationLetter ? 'Change Recommendation Letter' : 'Upload Recommendation Letter (PDF)'}
                        <input
                          type="file"
                          hidden
                          accept="application/pdf"
                          onChange={(e) => setRecommendationLetter(e.target.files[0])}
                        />
                      </Button>
                      {recommendationLetter && (
                        <Typography variant="caption" sx={{ display: 'block', mt: 1, color: '#1E8449', fontWeight: 600 }}>
                          Selected: {recommendationLetter.name} ({Math.round(recommendationLetter.size / 1024)} KB)
                        </Typography>
                      )}
                    </Box>

                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#34495E', mb: 1 }}>
                        Recommendation Amount (INR) <span style={{ color: '#C0392B' }}>*</span>
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        placeholder="Enter recommended amount..."
                        value={recAmount}
                        onChange={(e) => setRecAmount(e.target.value)}
                        sx={{ bgcolor: '#FFFFFF' }}
                        InputProps={{ sx: { borderRadius: '8px' } }}
                      />
                    </Box>

                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#34495E', mb: 1 }}>
                        Remarks (Optional)
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder="Add any remarks or audit notes..."
                        multiline
                        rows={2}
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        sx={{ bgcolor: '#FFFFFF' }}
                        InputProps={{ sx: { borderRadius: '8px' } }}
                      />
                    </Box>
                  </Stack>
                </Card>
              </Box>
            </Box>

            {/* Footer Actions */}

            <Box sx={{ px: 3, py: 2.5, borderTop: '1px solid rgba(0,0,0,0.06)', bgcolor: '#F9FAFB' }}>
              {(() => {
                console.log("Logged HR:", authService.getEmpNo());
                console.log("Assigned HR:", selectedReq.assigned_hr_id);
                console.log("Selected Request:", selectedReq);
                return null;
              })()}
              {selectedReq.assigned_hr_id?.toUpperCase() === authService.getEmpNo()?.toUpperCase() ? (
                <Button
                  fullWidth
                  variant="contained"
                  disabled={!isValid || submitting}
                  onClick={handleForwardToFinance}
                  sx={{
                    py: 1.2,
                    bgcolor: '#27AE60',
                    '&:hover': { bgcolor: '#219653' },
                    fontWeight: 700,
                    textTransform: 'none'
                  }}
                >
                  {submitting ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : 'Forward to Finance'}
                </Button>
              ) : (
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', fontStyle: 'italic', fontWeight: 600 }}>
                  This request is assigned to another HR. You cannot perform actions on it.
                </Typography>
              )}
            </Box>
          </Box>
        )}
      </Drawer>

      <Snackbar open={toastOpen} autoHideDuration={5000} onClose={() => setToastOpen(false)}>
        <Alert severity={toastSeverity} onClose={() => setToastOpen(false)} sx={{ fontWeight: 600 }}>{toastMsg}</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

