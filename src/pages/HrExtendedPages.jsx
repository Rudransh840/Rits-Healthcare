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
  const [history] = useState([
    { id: 'REQ-0994', empId: '100112', name: 'Vikram Singh', type: 'Lab Report Review', hospital: 'Medanta Medicity', amount: 3500, date: '2026-05-20', status: 'APPROVED', priority: 'MEDIUM' },
    { id: 'REQ-0991', empId: '100854', name: 'Priyanka Sen', type: 'Medical Bill Reimburse', hospital: 'Apollo Indraprastha', amount: 12400, date: '2026-05-18', status: 'REJECTED', priority: 'LOW' },
    { id: 'REQ-0970', empId: '100512', name: 'Megha Rao', type: 'Health Checkup', hospital: 'Sir Ganga Ram Hospital', amount: 5500, date: '2026-05-10', status: 'APPROVED', priority: 'HIGH' },
    { id: 'REQ-0965', empId: '100344', name: 'Kabir Dev', type: 'Medical Bill Reimburse', hospital: 'Max Saket', amount: 22000, date: '2026-05-05', status: 'REJECTED', priority: 'HIGH' }
  ]);

  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const [selectedClaim, setSelectedClaim] = useState(null);
  const [toastOpen, setToastOpen] = useState(false);

  const filteredHistory = history.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(search.toLowerCase()) ||
                          r.empId.includes(search) ||
                          r.id.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = filterCategory === 'ALL' || r.type === filterCategory;
    const matchesStatus = filterStatus === 'ALL' || r.status === filterStatus;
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
                {filteredHistory.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{row.id}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{row.name} (Code: #{row.empId})</TableCell>
                    <TableCell>{row.type}</TableCell>
                    <TableCell>{row.hospital}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{row.amount > 0 ? formatCurrency(row.amount) : 'N/A'}</TableCell>
                    <TableCell>{row.date}</TableCell>
                    <TableCell>
                      <Chip
                        label={row.status}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: '0.66rem',
                          fontWeight: 800,
                          bgcolor: row.status === 'APPROVED' ? '#E8F8F5' : '#FADBD8',
                          color: row.status === 'APPROVED' ? '#1E8449' : '#C0392B',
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
                ))}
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
                <Box sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary" display="block">SANCTIONED AMOUNT</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#C0392B' }}>{selectedClaim.amount > 0 ? formatCurrency(selectedClaim.amount) : 'INR 0'}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">PRIORITY FLAG & DATE</Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
                    <Chip label={selectedClaim.priority} size="small" sx={{ ...getPriorityStyles(selectedClaim.priority), fontSize: '0.62rem', fontWeight: 700 }} />
                    <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>{selectedClaim.date}</Typography>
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
  return (
    <DashboardLayout title="Strategic HR Healthcare Dashboard">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Healthcare Reports & Analytics</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Strategic analytics regarding employee medical bill categories, approval distributions, and hospital empanelment expenditures.</Typography>
        </Box>

        {/* Stats Grid */}
        <Grid container spacing={3}>
          {[
            { title: 'Total Claims This Month', value: '45 Approved', ratio: '+12% vs last month', color: '#EBF5FB', text: '#2980B9' },
            { title: 'Pending Review Queue', value: '8 Requests', ratio: 'Awaiting HR audit', color: '#FEF9E7', text: '#B7770D' },
            { title: 'HR Approval Ratio', value: '94.2%', ratio: '2.5% rejection rate', color: '#E8F8F5', text: '#1E8449' }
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
                <Box sx={{ width: '100%', height: 200, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                  {[
                    { name: 'Engineering', value: 85, color: '#0A3D62' },
                    { name: 'Operations', value: 64, color: '#008080' },
                    { name: 'Human Resources', value: 38, color: '#2980B9' },
                    { name: 'Finance & Accounts', value: 50, color: '#1E8449' }
                  ].map((dept, i) => (
                    <Box key={i}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>{dept.name}</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 800, color: dept.color }}>{dept.value}%</Typography>
                      </Box>
                      <Box sx={{ width: '100%', height: 10, bgcolor: '#F2F4F4', borderRadius: 5, overflow: 'hidden' }}>
                        <Box sx={{ width: `${dept.value}%`, height: '100%', bgcolor: dept.color, borderRadius: 5 }} />
                      </Box>
                    </Box>
                  ))}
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
                  {[
                    { name: 'Max Hospital Saket', claims: '24 claims', pct: 40, color: '#0A3D62' },
                    { name: 'Fortis Gurugram', claims: '15 claims', pct: 28, color: '#008080' },
                    { name: 'Medanta Medicity', claims: '12 claims', pct: 20, color: '#2980B9' },
                    { name: 'Sir Ganga Ram Delhi', claims: '7 claims', pct: 12, color: '#1E8449' }
                  ].map((hosp, i) => (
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
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </DashboardLayout>
  );
};
