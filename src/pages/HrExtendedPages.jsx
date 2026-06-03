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
} from '@mui/icons-material';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiClient } from '../services/authService';

const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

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
  const [letters, setLetters] = useState([
    { id: 'REQ-0994', empId: '100112', name: 'Vikram Singh', hospital: 'Medanta Medicity', amount: 15000, date: '2026-05-20', status: 'Generated' },
    { id: 'REQ-0985', empId: '100452', name: 'Ananya Sharma', hospital: 'Max Saket', amount: 9200, date: '2026-05-18', status: 'Sent' },
    { id: 'REQ-0972', empId: '100223', name: 'Rohan Deshmukh', hospital: 'Fortis Gurugram', amount: 5000, date: '2026-05-15', status: 'Draft' }
  ]);

  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);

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
                {letters.map((row) => (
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
                ))}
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
  const [clarifications, setClarifications] = useState([
    { id: 'REQ-0988', empId: '100902', name: 'Arjun Mehta', type: 'Health Checkup', hrRemarks: 'Pending verification of original diagnostic invoices.', empRemarks: '', status: 'Awaiting Employee' },
    { id: 'REQ-0962', empId: '100344', name: 'Kabir Dev', type: 'Medical Bill Reimburse', hrRemarks: 'Please submit copy of discharge summary.', empRemarks: 'Uploaded copy of hospital discharge summary.', status: 'Resubmitted' },
    { id: 'REQ-0955', empId: '100112', name: 'Vikram Singh', type: 'Lab Report Review', hrRemarks: 'Provide doctor prescription referencing lab diagnostics.', empRemarks: 'Prescription attached from Dr. A.K. Roy.', status: 'Clarified' }
  ]);

  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);

  const handleAction = (id, actionType) => {
    let nextStatus = '';
    let msg = '';
    if (actionType === 'UPLOAD') {
      msg = `Simulated document uploaded for clarification request ${id}.`;
    } else if (actionType === 'RESUBMIT') {
      nextStatus = 'Resubmitted';
      msg = `Request ${id} marked as Resubmitted by employee.`;
    } else if (actionType === 'CLARIFY') {
      nextStatus = 'Clarified';
      msg = `Request ${id} clarification resolved and approved.`;
    }

    setClarifications(clarifications.map(c => c.id === id ? { ...c, status: nextStatus || c.status } : c));
    setToastMsg(msg);
    setToastOpen(true);
  };

  return (
    <DashboardLayout title="Clarification Query Directory">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Clarification Audit Center</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Verify and clarify outpatient medical claims and bills with custom query trackers.</Typography>
        </Box>

        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <Box sx={{ p: 2.5, bgcolor: '#F4F6F7', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>Active Clarification Queries</Typography>
          </Box>
          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#0A1E36' }}>
                <TableRow>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Request ID</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Employee</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Category</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Auditor Query</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Applicant Response</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Status</TableCell>
                  <TableCell align="center" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {clarifications.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{row.id}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{row.name} (Code: #{row.empId})</TableCell>
                    <TableCell>{row.type}</TableCell>
                    <TableCell sx={{ fontSize: '0.8rem', color: '#D35400', fontWeight: 500 }}>{row.hrRemarks}</TableCell>
                    <TableCell sx={{ fontSize: '0.8rem', fontStyle: 'italic' }}>{row.empRemarks || 'Awaiting applicant submission...'}</TableCell>
                    <TableCell>
                      <Chip
                        label={row.status}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: '0.66rem',
                          fontWeight: 800,
                          bgcolor: row.status === 'Clarified' ? '#E8F8F5' : row.status === 'Resubmitted' ? '#EBF5FB' : '#FEF9E7',
                          color: row.status === 'Clarified' ? '#1E8449' : row.status === 'Resubmitted' ? '#2980B9' : '#B7770D',
                        }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={1} justifyContent="center">
                        <Tooltip title="Upload Diagnostic Docs">
                          <Button size="small" variant="outlined" onClick={() => handleAction(row.id, 'UPLOAD')} sx={{ fontSize: '0.7rem', textTransform: 'none', py: 0.25 }}>
                            Upload
                          </Button>
                        </Tooltip>
                        <Tooltip title="Submit Request Review">
                          <Button size="small" variant="outlined" color="primary" onClick={() => handleAction(row.id, 'RESUBMIT')} sx={{ fontSize: '0.7rem', textTransform: 'none', py: 0.25 }}>
                            Resubmit
                          </Button>
                        </Tooltip>
                        <Tooltip title="Resolve and Approve">
                          <Button size="small" variant="contained" color="success" onClick={() => handleAction(row.id, 'CLARIFY')} sx={{ fontSize: '0.7rem', textTransform: 'none', py: 0.25 }}>
                            Resolve
                          </Button>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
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
// ── 4. DEPARTMENT EMPLOYEES PAGE ─────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const HrDepartmentEmployeesPage = () => {
  const [employees] = useState([
    { empId: '100234', name: 'Rahul Verma', designation: 'Senior Systems Engineer', dept: 'Operations', claimsCount: 4, checkupStatus: 'COMPLETED' },
    { empId: '100789', name: 'Neha Gupta', designation: 'Technical Lead', dept: 'Engineering', claimsCount: 2, checkupStatus: 'PENDING' },
    { empId: '100112', name: 'Vikram Singh', designation: 'Assistant Manager', dept: 'Finance', claimsCount: 6, checkupStatus: 'COMPLETED' },
    { empId: '100854', name: 'Priyanka Sen', designation: 'HR Coordinator', dept: 'Human Resources', claimsCount: 1, checkupStatus: 'COMPLETED' },
    { empId: '100902', name: 'Arjun Mehta', designation: 'Principal Architect', dept: 'Engineering', claimsCount: 3, checkupStatus: 'PENDING' }
  ]);

  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('ALL');
  const [selectedEmp, setSelectedEmp] = useState(null);

  const filteredEmployees = employees.filter(e => {
    const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase()) || e.empId.includes(search);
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
                {filteredEmployees.map((emp) => (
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
                ))}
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
    hospitalUtilization: []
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
                { title: 'HR Approval Ratio', value: `${stats.approvalRate}%`, ratio: `${stats.rejectionRate}% rejection rate`, color: '#EBF5FB', text: '#2980B9' }
              ].map((item, idx) => (
                <Grid item xs={12} md={4} key={idx}>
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Search & Filter State
  const [search, setSearch] = useState('');
  const [filterSbu, setFilterSbu] = useState('ALL');
  const [filterHospital, setFilterHospital] = useState('ALL');

  const fetchWaitingRequests = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await apiClient.get('/api/files/all');
      
      const mapped = (res.data || [])
        .filter(claim => {
          const typeMatch = (claim.claimType === 'Health Checkup' || claim.claim_type === 'Health Checkup');
          const statusMatch = (claim.status === 'WAITING_DOCUMENT_UPLOAD' || claim.rawStatus === 'WAITING_DOCUMENT_UPLOAD');
          return typeMatch && statusMatch;
        })
        .map(claim => ({
          id: String(claim.id),
          empId: claim.uploadedBy || 'N/A',
          name: claim.employeeName || `Employee (${claim.uploadedBy || 'N/A'})`,
          department: claim.sbu || 'N/A',
          hospital: claim.hospitalName || 'N/A',
          approvalDate: claim.approvalDate || null,
          checkupDate: claim.checkupDate || null,
          status: 'Waiting for Upload',
          rawStatus: claim.rawStatus || claim.status
        }));
      
      setRequests(mapped);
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

  // Filter logic
  const filteredRequests = requests.filter(req => {
    const matchesSearch = 
      req.name.toLowerCase().includes(search.toLowerCase()) ||
      req.empId.toLowerCase().includes(search.toLowerCase()) ||
      req.id.toLowerCase().includes(search.toLowerCase());
      
    const matchesSbu = filterSbu === 'ALL' || req.department === filterSbu;
    const matchesHospital = filterHospital === 'ALL' || req.hospital === filterHospital;
    
    return matchesSearch && matchesSbu && matchesHospital;
  });

  // Extract unique departments and hospitals for filters
  const departments = ['ALL', ...new Set(requests.map(r => r.department).filter(Boolean))];
  const hospitals = ['ALL', ...new Set(requests.map(r => r.hospital).filter(Boolean))];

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
          <Grid item xs={12} sm={6} md={4}>
            <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', bgcolor: '#FFFFFF', boxShadow: '0 2px 12px rgba(0,0,0,0.02)' }}>
              <CardContent sx={{ p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>Total Waiting Requests</Typography>
                  <Box sx={{ width: 42, height: 42, borderRadius: 2.5, bgcolor: '#FEF9E7', border: '1px solid rgba(183,119,13,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#B7770D' }}>
                    <HourglassEmpty sx={{ fontSize: 24 }} />
                  </Box>
                </Stack>
                <Typography variant="h4" sx={{ fontWeight: 800, mb: 1, color: '#0A1E36' }}>
                  {requests.length}
                </Typography>
                <Typography variant="caption" sx={{ color: '#B7770D', fontWeight: 700 }}>
                  Awaiting employee document upload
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
                  value={filterSbu}
                  label="Department"
                  onChange={(e) => setFilterSbu(e.target.value)}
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
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={30} sx={{ color: '#0A3D62', mb: 1 }} />
                      <Typography variant="body2" color="text.secondary">Loading waiting requests...</Typography>
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <Alert severity="error" variant="outlined" sx={{ width: 'fit-content', mx: 'auto' }}>{error}</Alert>
                    </TableCell>
                  </TableRow>
                ) : filteredRequests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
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
                          <Avatar sx={{ width: 28, height: 28, fontSize: '0.72rem', fontWeight: 700, bgcolor: '#D35400', color: '#fff' }}>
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
                          label="Waiting for Upload"
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '0.66rem',
                            fontWeight: 800,
                            bgcolor: '#FEF9E7',
                            color: '#B7770D',
                            borderRadius: 1.5,
                            border: '1px solid rgba(183,119,13,0.1)'
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Box>
      
    </DashboardLayout>
  );
};

