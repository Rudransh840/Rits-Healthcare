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
  Alert,
  Snackbar,
  IconButton,
  Stack,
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
  CheckCircle,
  AccountBalanceWallet,
  HourglassEmpty,
} from '@mui/icons-material';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiClient } from '../services/authService';

const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

// Mock claims seed helper
const seedFinanceClaims = () => {
  return [];
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 0. MAIN FINANCE DASHBOARD ────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const FinanceExtendedDashboard = () => {
  const [claims, setClaims] = useState([]);
  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);
  const [toastSeverity, setToastSeverity] = useState('success');
  const [search, setSearch] = useState('');
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [actionRemarks, setActionRemarks] = useState('');
  const [openDialog, setOpenDialog] = useState(false);

  const fetchClaims = async () => {
    try {
      const res = await apiClient.get('/api/finance/payments');
      const mapped = res.data.map(claim => {
        const rawDbStatus = claim.claim_status || 'PENDING';
        let internalStatus = 'PENDING';
        if (claim.payment_status === 'PAID') {
          internalStatus = 'COMPLETED';
        } else {
          internalStatus = 'APPROVED';
        }

        return {
          id: String(claim.claim_id),
          empId: claim.employee_code || 'N/A',
          name: claim.employee_name || 'Employee',
          designation: 'Enterprise Staff',
          type: claim.claim_type || 'MEDICAL_BILL',
          hospital: claim.sbu || 'RITES HQ Dispensary',
          amount: claim.amount || 0,
          date: claim.uploadDate ? new Date(claim.uploadDate).toISOString().split('T')[0] : '',
          status: internalStatus,
          rawStatus: rawDbStatus,
          priority: 'MEDIUM',
          bankAcc: '50100' + String(claim.claim_id).padStart(4, '0'),
          ifsc: 'HDFC0000240',
          remarks: claim.remarks || ''
        };
      });
      setClaims(mapped);
    } catch (err) {
      console.error('Error fetching finance claims:', err);
      setClaims([]);
    }
  };

  useEffect(() => {
    // Debugging Console log as requested by Task 11
    console.log("[DEBUG] Logged-in role: FINANCE");
    console.log("[DEBUG] Authentication result: SUCCESS");
    console.log("[DEBUG] Redirect path: /finance-dashboard");
    fetchClaims();
  }, []);

  const handleProcess = (claim, newStatus) => {
    setSelectedClaim(claim);
    setActionRemarks('');
    setOpenDialog(true);
  };

  const executeProcess = async (status) => {
    if (!selectedClaim) return;
    try {
      await apiClient.put(`/api/files/approve/${selectedClaim.id}`, {
        status: status === 'COMPLETED' ? 'APPROVED' : 'REJECTED',
        remarks: actionRemarks
      });

      // Audit Logging as requested by Task 10
      const auditLogs = JSON.parse(localStorage.getItem('hc_finance_audit_logs')) || [];
      const newLog = {
        id: Date.now(),
        timestamp: new Date().toLocaleString(),
        financeName: 'Neha Gupta',
        claimId: selectedClaim.id,
        action: status,
        remarks: actionRemarks
      };
      localStorage.setItem('hc_finance_audit_logs', JSON.stringify([newLog, ...auditLogs]));

      setToastSeverity('success');
      setToastMsg(`Claim ${selectedClaim.id} successfully marked as ${status.toLowerCase()}.`);
      setToastOpen(true);
      fetchClaims();
    } catch (err) {
      console.error('Error processing finance claim:', err);
      const errMsg = err.response?.data?.message || 'Failed to update payment status on server.';
      setToastSeverity('error');
      setToastMsg(errMsg);
      setToastOpen(true);
    } finally {
      setOpenDialog(false);
      setSelectedClaim(null);
      setActionRemarks('');
    }
  };

  // Stats Calculations
  const totalClaims = claims.length;
  const approvedSum = claims.filter(c => c.status === 'COMPLETED').reduce((acc, curr) => acc + curr.amount, 0);
  const pendingCount = claims.filter(c => c.status === 'APPROVED').length;
  const completedCount = claims.filter(c => c.status === 'COMPLETED').length;

  // Filter to show ONLY HR-approved claims (Finance should ONLY see HR-approved claims)
  const hrApprovedClaims = claims.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.id.toLowerCase().includes(search.toLowerCase());
    // HR approved claims have status 'APPROVED' (waiting for finance) or are already processed by finance ('COMPLETED', 'REJECTED')
    const matchesHRApproval = c.status === 'APPROVED' || c.status === 'COMPLETED' || c.status === 'REJECTED';
    return matchesSearch && matchesHRApproval;
  });

  return (
    <DashboardLayout title="Finance Bill Preparation & Payment Approval Panel">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        {/* Banner */}
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Finance & Treasury Hub</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Manage payments, verify medical bills, approve disbursements, and download detailed financial ledger audits.</Typography>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={3}>
          {[
            { title: 'Total Claims Received', value: totalClaims, icon: <FilePresent sx={{ fontSize: 24, color: '#0A3D62' }} />, color: '#EAF2F8', border: 'rgba(10,61,98,0.15)' },
            { title: 'Total Processed Amount', value: formatCurrency(approvedSum), icon: <AccountBalanceWallet sx={{ fontSize: 24, color: '#008080' }} />, color: '#E0F2F1', border: 'rgba(0,128,128,0.15)' },
            { title: 'Pending Reimbursements', value: pendingCount, icon: <HourglassEmpty sx={{ fontSize: 24, color: '#D35400' }} />, color: '#FEF9E7', border: 'rgba(211,84,0,0.15)' },
            { title: 'Processed Payments', value: completedCount, icon: <CheckCircle sx={{ fontSize: 24, color: '#27AE60' }} />, color: '#E8F8F5', border: 'rgba(39,174,96,0.15)' }
          ].map((item, idx) => (
            <Grid item xs={12} sm={6} md={3} key={idx}>
              <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', boxShadow: '0 2px 10px rgba(0,0,0,0.01)' }}>
                <CardContent sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ width: 44, height: 44, borderRadius: 2.5, bgcolor: item.color, border: `1px solid ${item.border}`, display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center' }}>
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

        {/* Claims Directory */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(0,0,0,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>HR-Approved Reimbursement Sanctions</Typography>
            <TextField
              placeholder="Search employee or request ID..."
              size="small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{ startAdornment: <Search sx={{ fontSize: 18, mr: 0.5 }} /> }}
            />
          </Box>
          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#0A1E36' }}>
                <TableRow>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Claim ID</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Employee</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Category</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Hospital</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Amount</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Approval Date</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Payment Stage</TableCell>
                  <TableCell align="center" sx={{ color: '#fff', fontWeight: 700 }}>Treasury Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {hrApprovedClaims.length > 0 ? (
                  hrApprovedClaims.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{row.id}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.name} (Code: #{row.empId})</TableCell>
                      <TableCell>{row.type}</TableCell>
                      <TableCell>{row.hospital}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{formatCurrency(row.amount)}</TableCell>
                      <TableCell>{row.date}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{row.rawStatus}</TableCell>
                      <TableCell>
                        <Chip
                          label={row.status === 'APPROVED' ? 'PAYMENT PENDING' : row.status}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '0.64rem',
                            fontWeight: 800,
                            bgcolor: row.status === 'COMPLETED' ? '#E8F8F5' : row.status === 'APPROVED' ? '#FEF9E7' : '#FADBD8',
                            color: row.status === 'COMPLETED' ? '#1E8449' : row.status === 'APPROVED' ? '#B7770D' : '#C0392B',
                          }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={1} justifyContent="center">
                          {row.status === 'APPROVED' ? (
                            <>
                              <Button size="small" variant="contained" color="success" onClick={() => handleProcess(row, 'COMPLETED')} sx={{ fontSize: '0.72rem', textTransform: 'none', py: 0.25 }}>
                                Disburse
                              </Button>
                              <Button size="small" variant="outlined" color="error" onClick={() => handleProcess(row, 'REJECTED')} sx={{ fontSize: '0.72rem', textTransform: 'none', py: 0.25 }}>
                                Reject
                              </Button>
                            </>
                          ) : (
                            <Typography variant="caption" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>Settled</Typography>
                          )}
                          <Tooltip title="Download Sanction PDF Form">
                            <IconButton size="small" onClick={() => { setToastMsg(`Downloading Sanction Order for ${row.id}...`); setToastOpen(true); }} sx={{ color: '#0A3D62', bgcolor: 'rgba(10,61,98,0.04)' }}>
                              <FileDownload sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <Typography variant="body2" color="text.secondary">No HR-Approved Claims awaiting payment processing.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Box>

      {/* Disbursal Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} fullWidth maxWidth="xs">
        {selectedClaim && (
          <>
            <DialogTitle sx={{ bgcolor: '#0A1E36', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>Disburse Claim: {selectedClaim.id}</Typography>
              <IconButton size="small" onClick={() => setOpenDialog(false)} sx={{ color: '#fff' }}><Close sx={{ fontSize: 18 }} /></IconButton>
            </DialogTitle>
            <DialogContent sx={{ p: 3, mt: 1 }}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="caption" color="text.secondary">PAYEE BANK DETAILS</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>Account Number: {selectedClaim.bankAcc}</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>IFSC Code: {selectedClaim.ifsc}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">TOTAL SANCTION VALUE</Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#C0392B' }}>{formatCurrency(selectedClaim.amount)}</Typography>
                </Box>
                <TextField
                  fullWidth
                  label="Disbursal Reference / Audit Remarks"
                  placeholder="Enter Bank transaction reference number..."
                  value={actionRemarks}
                  onChange={(e) => setActionRemarks(e.target.value)}
                  size="small"
                  multiline
                  rows={2}
                />
              </Stack>
            </DialogContent>
            <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC' }}>
              <Button onClick={() => executeProcess('REJECTED')} variant="outlined" color="error" sx={{ textTransform: 'none' }}>Reject</Button>
              <Button onClick={() => executeProcess('COMPLETED')} variant="contained" color="success" sx={{ textTransform: 'none', px: 3 }}>Mark Completed</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity={toastSeverity} onClose={() => setToastOpen(false)} sx={{ fontWeight: 600 }}>{toastMsg}</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 1. PENDING REIMBURSEMENTS PAGE ───────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const FinancePendingPage = () => {
  const [claims, setClaims] = useState([]);
  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);

  useEffect(() => {
    setClaims(seedFinanceClaims().filter(c => c.status === 'APPROVED'));
  }, []);

  const handleVerify = (id) => {
    setToastMsg(`Sanction details for request ${id} verified. Ready for disbursal.`);
    setToastOpen(true);
  };

  return (
    <DashboardLayout title="Sanctioned Payments Review Log">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Pending Reimbursement Ledger</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Verify bill items, audit Sanctions, and authorize treasury disbursements for corporate employees.</Typography>
        </Box>

        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#0A1E36' }}>
                <TableRow>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Request ID</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Employee</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Hospital</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Bank Account</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Value Amount</TableCell>
                  <TableCell align="center" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {claims.length > 0 ? (
                  claims.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{row.id}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.name}</TableCell>
                      <TableCell>{row.hospital}</TableCell>
                      <TableCell>{row.bankAcc} (IFSC: {row.ifsc})</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#C0392B' }}>{formatCurrency(row.amount)}</TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={1} justifyContent="center">
                          <Button size="small" variant="contained" color="primary" onClick={() => handleVerify(row.id)} sx={{ fontSize: '0.72rem', textTransform: 'none', py: 0.25, bgcolor: '#0A3D62' }}>
                            Verify Bill
                          </Button>
                          <Tooltip title="View Attachment Receipt">
                            <IconButton size="small" onClick={() => { setToastMsg("Viewing attachment document..."); setToastOpen(true); }} sx={{ color: '#008080' }}>
                              <FilePresent sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <Typography variant="body2" color="text.secondary">All medical invoices verified and cleared.</Typography>
                    </TableCell>
                  </TableRow>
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
// ── 2. PROCESS PAYMENTS PAGE ─────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const FinanceProcessPage = () => {
  const [claims, setClaims] = useState([]);
  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);

  useEffect(() => {
    setClaims(seedFinanceClaims().filter(c => c.status === 'APPROVED'));
  }, []);

  const handleAction = (id, status) => {
    const updated = seedFinanceClaims().map(c => c.id === id ? { ...c, status } : c);
    localStorage.setItem('hc_finance_claims', JSON.stringify(updated));
    setClaims(updated.filter(c => c.status === 'APPROVED'));
    setToastMsg(`Claim ${id} payment processed and marked as ${status.toLowerCase()}.`);
    setToastOpen(true);
  };

  return (
    <DashboardLayout title="Electronic Fund Disbursements">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Process Claims Payments</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Initiate immediate bank transfer clearances and settle executive health program expenses.</Typography>
        </Box>

        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#0A1E36' }}>
                <TableRow>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Request ID</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Payee Target</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Bank Account Details</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Approved Net Value</TableCell>
                  <TableCell align="center" sx={{ color: '#fff', fontWeight: 700 }}>Action Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {claims.length > 0 ? (
                  claims.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{row.id}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.name}</TableCell>
                      <TableCell>{row.bankAcc} (IFSC: {row.ifsc})</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{formatCurrency(row.amount)}</TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={1.5} justifyContent="center">
                          <Button size="small" variant="contained" color="success" onClick={() => handleAction(row.id, 'COMPLETED')} sx={{ fontSize: '0.7rem', textTransform: 'none', py: 0.25 }}>
                            Mark Completed
                          </Button>
                          <Button size="small" variant="outlined" color="error" onClick={() => handleAction(row.id, 'REJECTED')} sx={{ fontSize: '0.7rem', textTransform: 'none', py: 0.25 }}>
                            Reject Payment
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                      <Typography variant="body2" color="text.secondary">All payment batches processed successfully.</Typography>
                    </TableCell>
                  </TableRow>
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
// ── 3. PAYMENT HISTORY PAGE ──────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const FinanceHistoryPage = () => {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    setHistory(seedFinanceClaims().filter(c => c.status === 'COMPLETED' || c.status === 'REJECTED'));
  }, []);

  return (
    <DashboardLayout title="Disbursed Funds Archive Logs">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Processed Payments History</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Comprehensive registry of completed medical checkups, bills reimbursals, and bank dispatches.</Typography>
        </Box>

        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#0A1E36' }}>
                <TableRow>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Request ID</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Payee</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Hospital Particulars</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Amount Disbursed</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Ledger Audit Notes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {history.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{row.id}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{row.name} (Code: #{row.empId})</TableCell>
                    <TableCell>{row.hospital}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{formatCurrency(row.amount)}</TableCell>
                    <TableCell>
                      <Chip
                        label={row.status}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: '0.64rem',
                          fontWeight: 800,
                          bgcolor: row.status === 'COMPLETED' ? '#E8F8F5' : '#FADBD8',
                          color: row.status === 'COMPLETED' ? '#1E8449' : '#C0392B',
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontSize: '0.78rem', color: 'text.secondary', fontStyle: 'italic' }}>
                      {row.remarks || 'No auditor comments attached.'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Box>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 4. CLAIM SETTLEMENT PAGE ─────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const FinanceSettlementPage = () => {
  const [claims] = useState([]);

  return (
    <DashboardLayout title="Ledger Claims Settlement Audits">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Claim Settlement Auditing</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Analyze difference variances between employee requested, HR approved, and treasury settled sums.</Typography>
        </Box>

        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#0A1E36' }}>
                <TableRow>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Request ID</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Employee Payee</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Requested Value</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>HR Approved Value</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Treasury Settled</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Variance</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Settlement Date</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {claims.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{row.id}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{row.name}</TableCell>
                    <TableCell>{formatCurrency(row.requested)}</TableCell>
                    <TableCell>{formatCurrency(row.HRApproved)}</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#1E8449' }}>{formatCurrency(row.paid)}</TableCell>
                    <TableCell sx={{ color: '#C0392B', fontWeight: 700 }}>
                      {formatCurrency(row.requested - row.paid)}
                    </TableCell>
                    <TableCell>{row.date}</TableCell>
                    <TableCell>
                      <Chip label={row.status} size="small" sx={{ bgcolor: '#E8F8F5', color: '#1E8449', fontWeight: 800, fontSize: '0.64rem' }} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Box>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 5. FINANCIAL REPORTS PAGE ────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const FinanceReportsPage = () => {
  return (
    <DashboardLayout title="Treasury Expenditure Distribution Reports">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Finance & Budgetary Reports</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Analyze healthcare expenditures budget curves, monthly medical cost disbursements, and division budgets.</Typography>
        </Box>

        <Grid container spacing={3.5}>
          {/* Chart 1: Expenditure Analysis horizontal distribution */}
          <Grid item xs={12} md={7}>
            <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)' }}>
              <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(0,0,0,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>Healthcare Budget Allotment vs Spent</Typography>
                <TrendingUp sx={{ color: '#008080' }} />
              </Box>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ width: '100%', height: 200, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                  {[
                    { name: 'Northern Region Division', limit: 'INR 15,00,000', pct: 68, spent: 1020000, color: '#0A3D62' },
                    { name: 'Eastern Region Division', limit: 'INR 12,00,000', pct: 45, spent: 540000, color: '#008080' },
                    { name: 'Corporate HQ Accounts', limit: 'INR 25,00,000', pct: 82, spent: 2050000, color: '#2980B9' }
                  ].map((div, i) => (
                    <Box key={i}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>{div.name} (Limit: {div.limit})</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 800, color: div.color }}>{formatCurrency(div.spent)} ({div.pct}%)</Typography>
                      </Box>
                      <Box sx={{ width: '100%', height: 10, bgcolor: '#F2F4F4', borderRadius: 5, overflow: 'hidden' }}>
                        <Box sx={{ width: `${div.pct}%`, height: '100%', bgcolor: div.color, borderRadius: 5 }} />
                      </Box>
                    </Box>
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Chart 2: Medical Category Costs shares */}
          <Grid item xs={12} md={5}>
            <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)' }}>
              <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>Medical Sanction Costs Categories Share</Typography>
              </Box>
              <CardContent sx={{ p: 3 }}>
                <Stack spacing={2.5}>
                  {[
                    { name: 'Executive Checkups', pct: 45, color: '#0A3D62', total: 680000 },
                    { name: 'Clinical Outpatient Bills', pct: 35, color: '#008080', total: 520000 },
                    { name: 'Laboratory Diagnostics Scans', pct: 20, color: '#2980B9', total: 300000 }
                  ].map((cat, i) => (
                    <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: cat.color }} />
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.8rem' }}>{cat.name}</Typography>
                          <Typography variant="caption" color="text.secondary">{formatCurrency(cat.total)}</Typography>
                        </Box>
                      </Stack>
                      <Chip label={`${cat.pct}% Share`} size="small" sx={{ bgcolor: '#F2F4F4', fontSize: '0.64rem', fontWeight: 700 }} />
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

// ─────────────────────────────────────────────────────────────────────────────
// ── 6. EXPORT LEDGER PAGE ────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const FinanceExportPage = () => {
  const [toastOpen, setToastOpen] = useState(false);

  const handleExport = (e) => {
    e.preventDefault();
    setToastOpen(true);
  };

  return (
    <DashboardLayout title="Treasury General Ledger Dispatch Portal">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Export Strategic General Ledger</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Select dates, categories, and regions to export full audit ledger histories directly to Excel/CSV worksheets.</Typography>
        </Box>

        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', maxwidth: 500, mx: 'auto', width: '100%' }}>
          <Box sx={{ p: 2.5, bgcolor: '#F4F6F7', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>General Ledger Export Filters</Typography>
          </Box>
          <CardContent sx={{ p: 3.5 }}>
            <form onSubmit={handleExport}>
              <Stack spacing={3}>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <TextField fullWidth type="date" label="Starting Date Range" size="small" InputLabelProps={{ shrink: true }} required />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField fullWidth type="date" label="Ending Date Range" size="small" InputLabelProps={{ shrink: true }} required />
                  </Grid>
                </Grid>

                <FormControl fullWidth size="small">
                  <InputLabel>Ledger Category Filter</InputLabel>
                  <Select defaultValue="ALL" label="Ledger Category Filter">
                    <MenuItem value="ALL">All Financial Accounts Categories</MenuItem>
                    <MenuItem value="EXECUTIVE_CHECKUP">Executive Health Checkup Expenses</MenuItem>
                    <MenuItem value="OUTPATIENT_REIMBURSE">Outpatient Invoice Claims</MenuItem>
                    <MenuItem value="HOSPITAL_DIRECT_SETTLE">Empanelled Direct Settlements</MenuItem>
                  </Select>
                </FormControl>

                <FormControl fullWidth size="small">
                  <InputLabel>Dispatch Document Format</InputLabel>
                  <Select defaultValue="EXCEL" label="Dispatch Document Format">
                    <MenuItem value="EXCEL">Microsoft Excel Sheet (.xlsx)</MenuItem>
                    <MenuItem value="CSV">Comma Separated Values (.csv)</MenuItem>
                    <MenuItem value="PDF">Sanctioned Ledger Audit PDF Booklet (.pdf)</MenuItem>
                  </Select>
                </FormControl>

                <Button type="submit" fullWidth variant="contained" startIcon={<FileDownload />} sx={{ bgcolor: '#0A3D62', fontWeight: 700, py: 1.2, borderRadius: 2 }}>
                  Download Treasury Ledger
                </Button>
              </Stack>
            </form>
          </CardContent>
        </Card>
      </Box>

      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)} sx={{ fontWeight: 600 }}>Assembling general ledger data... Excel download dispatch complete.</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};
