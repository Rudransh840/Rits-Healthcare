import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClaimTimeline, RejectionDialog, ClarificationDialog } from '../components/ClaimTimeline';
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
  Checkbox,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Drawer,
  Avatar,
  CircularProgress,
  Radio,
  RadioGroup,
  FormControlLabel,
  Paper,
  LinearProgress,
  Tabs,
  Tab,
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
  Visibility,
  Cancel,
  LocalHospital,
  Event,
  People,
  FilterList,
  HelpOutlined,
  ChevronRight,
  ArrowForward,
  InfoOutlined,
  FolderOff,
} from '@mui/icons-material';
import DashboardLayout from '../layouts/DashboardLayout';
import authService, { apiClient } from '../services/authService';

const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

const getApprovedAmount = (claim) => {
  if (!claim) return 0;

  const paidAmt =
    claim.paid_amount !== undefined
      ? claim.paid_amount
      : claim.paidAmount;

  const admAmt =
    claim.admissible_amount !== undefined
      ? claim.admissible_amount
      : claim.admissibleAmount;

  const hrRec =
    claim.hr_recommended_amount !== undefined
      ? claim.hr_recommended_amount
      : claim.hrRecommendedAmount;

  const amt =
    claim.amount !== undefined
      ? claim.amount
      : (claim.claimAmount !== undefined ? claim.claimAmount : 0);

  // Highest priority: actual released payment
  if (paidAmt !== null && paidAmt !== undefined && paidAmt !== '') {
    return Number(paidAmt);
  }

  // Second priority: Finance approved/admissible amount
  if (admAmt !== null && admAmt !== undefined && admAmt !== '') {
    return Number(admAmt);
  }

  // Third priority: HR recommended amount
  if (hrRec !== null && hrRec !== undefined && hrRec !== '') {
    return Number(hrRec);
  }

  return Number(amt || 0);
};


// ─────────────────────────────────────────────────────────────────────────────
// ── 0. MAIN FINANCE DASHBOARD ────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const FinanceExtendedDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedWorkload, setExpandedWorkload] = useState('FINANCE_REVIEW_PENDING');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const res = await apiClient.get('/api/dashboard/finance-summary');
        setData(res.data);
        setError('');
      } catch (err) {
        console.error('Error fetching Finance Dashboard:', err);
        setError('Failed to fetch real-time dashboard summary from database.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Finance Operational Dashboard">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
          <CircularProgress color="primary" />
        </Box>
      </DashboardLayout>
    );
  }

  if (error || !data) {
    return (
      <DashboardLayout title="Finance Operational Dashboard">
        <Alert severity="error" variant="filled" sx={{ borderRadius: 2 }}>
          {error || 'No dashboard data available.'}
        </Alert>
      </DashboardLayout>
    );
  }

  const { cards, charts, workloadClaims } = data;

  const navSteps = [
    { label: 'Finance Dashboard', path: '/finance/dashboard', active: true },
    { label: 'Review Queue', path: '/finance/reimbursement-review', active: false },
    { label: 'Voucher Management', path: '/finance/vouchers', active: false },
    { label: 'Payments', path: '/finance/settlement', active: false }
  ];

  const workloadGroups = {
    FINANCE_REVIEW_PENDING: [],
    VOUCHER_GENERATED: [],
    SENT_TO_SAP: [],
    PAID: []
  };

  (workloadClaims || []).forEach(claim => {
  let status = String(claim.status || '').toUpperCase();

  if ([
    'HR_APPROVED',
    'FINANCE_REVIEW_PENDING',
    'FINANCE_PREPARER_CLARIFICATION_REQUIRED'
  ].includes(status)) {
    status = 'FINANCE_REVIEW_PENDING';
  }

  if (workloadGroups[status]) {
    workloadGroups[status].push(claim);
  }
});

  const workloadMeta = {
    FINANCE_REVIEW_PENDING: { label: 'Pending Review', color: '#F39C12', link: '/finance/reimbursement-review', desc: 'Claims approved by HR, awaiting finance validation and audit' },
    VOUCHER_GENERATED: { label: 'Voucher Generated', color: '#3498DB', link: '/finance/vouchers', desc: 'Vouchers created by preparer and ready to be pushed to SAP' },
    SENT_TO_SAP: { label: 'Sent to SAP', color: '#9B59B6', link: '/finance/process', desc: 'Vouchers dispatched to SAP ERP, waiting bank settlement confirmation' },
    PAID: { label: 'Paid', color: '#2ECC71', link: '/finance/history', desc: 'Disbursements settled, bank reference generated, and payments released' }
  };

  const paymentTrend = charts?.monthlyPaymentTrend || [];
  const maxPaymentVal = Math.max(...paymentTrend.map(m => m.amount), 1);

  const voucherTrend = charts?.voucherGenerationTrend || [];
  const maxVoucherVal = Math.max(...voucherTrend.map(m => m.count), 1);

  const chartColors = ['#0A3D62', '#17A589', '#2980B9', '#8E44AD', '#D35400', '#27AE60'];

  return (
    <DashboardLayout title="Finance Operational Dashboard">
      <Stack spacing={3.5} sx={{ width: '100%' }}>
        <Card variant="outlined" sx={{ borderRadius: 3, border: '1px solid rgba(0,0,0,0.06)', bgcolor: '#FFFFFF', p: 2 }}>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }} alignItems="center">
            {navSteps.map((step, idx) => (
              <React.Fragment key={idx}>
                <Box
                  onClick={() => navigate(step.path)}
                  sx={{
                    px: 2.5,
                    py: 1,
                    borderRadius: 2,
                    cursor: 'pointer',
                    bgcolor: step.active ? 'rgba(10, 61, 98, 0.08)' : 'transparent',
                    color: step.active ? '#0A3D62' : 'text.secondary',
                    fontWeight: step.active ? 800 : 600,
                    fontSize: '0.82rem',
                    transition: 'all 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    '&:hover': {
                      bgcolor: step.active ? 'rgba(10, 61, 98, 0.12)' : '#F4F6F7',
                      color: '#0A3D62'
                    }
                  }}
                >
                  <Typography variant="inherit">{step.label}</Typography>
                </Box>
                {idx < navSteps.length - 1 && (
                  <ChevronRight sx={{ color: 'text.disabled', fontSize: 18 }} />
                )}
              </React.Fragment>
            ))}
          </Stack>
        </Card>

        <Grid container spacing={3}>
          {[
            { title: 'Pending Reviews', value: cards.pendingReviews, icon: <HourglassEmpty sx={{ color: '#D35400' }} />, color: '#FEF9E7' },
            { title: 'Approved Today', value: cards.approvedToday, icon: <CheckCircle sx={{ color: '#1E8449' }} />, color: '#E8F8F5' },
            { title: 'Vouchers Generated Today', value: cards.vouchersGeneratedToday, icon: <CheckCircle sx={{ color: '#3498DB' }} />, color: '#EAF2F8' },
            { title: 'Sent To SAP Today', value: cards.sentToSapToday, icon: <TrendingUp sx={{ color: '#9B59B6' }} />, color: '#F5EEF8' },
            { title: 'Claims Value Today', value: formatCurrency(cards.claimsValueToday), icon: <AccountBalanceWallet sx={{ color: '#C0392B' }} />, color: '#FDEDEC' },
            { title: 'Avg Processing Time', value: `${cards.avgProcessingTime.toFixed(1)} hrs`, icon: <AccountBalanceWallet sx={{ color: '#008080' }} />, color: '#E0F2F1' },
          ].map((card, idx) => (
            <Grid item xs={12} sm={6} md={4} lg={idx >= 4 ? 6 : 3} key={idx}>
              <Card variant="outlined" sx={{ borderRadius: 3, border: '1px solid rgba(0,0,0,0.06)', transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-2px)' } }}>
                <CardContent sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ width: 44, height: 44, borderRadius: 2.5, bgcolor: card.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {card.icon}
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      {card.title}
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.25, color: '#2C3E50' }}>
                      {card.value}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card variant="outlined" sx={{ borderRadius: 3, border: '1px solid rgba(0,0,0,0.06)', p: 3, height: '100%' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A3D62', mb: 3 }}>
                Monthly Payment Trend (Released Value)
              </Typography>
              {paymentTrend.length === 0 ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 160 }}>
                  <Typography variant="body2" color="text.secondary">No payment trend data available.</Typography>
                </Box>
              ) : (
                <Box sx={{ width: '100%', height: 160, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', px: 1 }}>
                  {paymentTrend.map((month, idx) => {
                    const barHeight = Math.max((month.amount / maxPaymentVal) * 110, 8);
                    return (
                      <Box key={idx} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, mx: 0.5 }}>
                        <Tooltip title={formatCurrency(month.amount)}>
                          <Box
                            sx={{
                              width: '80%',
                              maxWidth: 32,
                              height: barHeight,
                              bgcolor: '#1E8449',
                              borderRadius: '4px 4px 0 0',
                              transition: 'all 0.2s',
                              '&:hover': { bgcolor: '#145A32', transform: 'scaleY(1.03)' }
                            }}
                          />
                        </Tooltip>
                        <Typography variant="caption" sx={{ mt: 1, fontSize: '0.68rem', fontWeight: 600, color: 'text.secondary' }}>
                          {month.name.substring(0, 3)}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>
              )}
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card variant="outlined" sx={{ borderRadius: 3, border: '1px solid rgba(0,0,0,0.06)', p: 3, height: '100%' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A3D62', mb: 3 }}>
                Voucher Generation Trend (Monthly Counts)
              </Typography>
              {voucherTrend.length === 0 ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 160 }}>
                  <Typography variant="body2" color="text.secondary">No voucher trend data available.</Typography>
                </Box>
              ) : (
                <Box sx={{ width: '100%', height: 160, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', px: 1 }}>
                  {voucherTrend.map((month, idx) => {
                    const barHeight = Math.max((month.count / maxVoucherVal) * 110, 8);
                    return (
                      <Box key={idx} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, mx: 0.5 }}>
                        <Tooltip title={`${month.count} voucher(s)`}>
                          <Box
                            sx={{
                              width: '80%',
                              maxWidth: 32,
                              height: barHeight,
                              bgcolor: '#3498DB',
                              borderRadius: '4px 4px 0 0',
                              transition: 'all 0.2s',
                              '&:hover': { bgcolor: '#21618C', transform: 'scaleY(1.03)' }
                            }}
                          />
                        </Tooltip>
                        <Typography variant="caption" sx={{ mt: 1, fontSize: '0.68rem', fontWeight: 600, color: 'text.secondary' }}>
                          {month.name.substring(0, 3)}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>
              )}
            </Card>
          </Grid>

          <Grid item xs={12}>
            <Card variant="outlined" sx={{ borderRadius: 3, border: '1px solid rgba(0,0,0,0.06)', p: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A3D62', mb: 3 }}>
                Hospital Distribution (Released Value)
              </Typography>
              <Stack spacing={2.5}>
                {(charts?.hospitalPaymentDistribution || []).map((hosp, idx) => {
                  const totalHospPayments = (charts?.hospitalPaymentDistribution || []).reduce((acc, curr) => acc + curr.value, 0);
                  const percentage = totalHospPayments > 0 ? Math.round((hosp.value / totalHospPayments) * 100) : 0;
                  return (
                    <Box key={idx}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.78rem' }}>{hosp.name}</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem', color: '#0A3D62' }}>{formatCurrency(hosp.value)} ({percentage}%)</Typography>
                      </Box>
                      <LinearProgress variant="determinate" value={percentage} sx={{ height: 6, borderRadius: 3, bgcolor: '#EAEDED', '& .MuiLinearProgress-bar': { bgcolor: chartColors[idx % chartColors.length] } }} />
                    </Box>
                  );
                })}
                {(charts?.hospitalPaymentDistribution || []).length === 0 && (
                  <Typography variant="body2" color="text.secondary">No hospital distribution statistics.</Typography>
                )}
              </Stack>
            </Card>
          </Grid>
        </Grid>

        <Card variant="outlined" sx={{ borderRadius: 3, border: '1px solid rgba(0,0,0,0.06)', p: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A3D62', mb: 2 }}>
            My Assigned Claims Workload
          </Typography>

          <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: 2, mb: 3 }}>
            {Object.keys(workloadGroups).map((status) => {
              const meta = workloadMeta[status];
              const count = workloadGroups[status].length;
              const isSelected = expandedWorkload === status;
              return (
                <Box
                  key={status}
                  onClick={() => setExpandedWorkload(status)}
                  sx={{
                    px: 3,
                    py: 2,
                    borderRadius: 2.5,
                    border: `1px solid ${isSelected ? meta.color : 'rgba(0,0,0,0.06)'}`,
                    bgcolor: isSelected ? 'rgba(255,255,255,1)' : '#F9FAFB',
                    cursor: 'pointer',
                    boxShadow: isSelected ? `0 4px 15px rgba(0,0,0,0.03)` : 'none',
                    minWidth: 160,
                    flex: 1,
                    transition: 'all 0.2s',
                    '&:hover': {
                      bgcolor: '#FFFFFF',
                      borderColor: meta.color
                    }
                  }}
                >
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, display: 'block' }}>
                    {meta.label}
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, color: meta.color, mt: 0.5 }}>
                    {count}
                  </Typography>
                </Box>
              );
            })}
          </Stack>

          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontWeight: 500 }}>
              {workloadMeta[expandedWorkload].desc}
            </Typography>

            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
              <Table size="medium">
                <TableHead sx={{ bgcolor: '#F9FAFB' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Claim ID</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Employee Name</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Department</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Hospital</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Voucher Amount</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Total Amount</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }} align="center">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {workloadGroups[expandedWorkload].length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                        <Typography color="text.secondary" sx={{ fontWeight: 500 }}>
                          No claims currently in this workload group.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    workloadGroups[expandedWorkload].map((claim) => (
                      <TableRow key={claim.id} hover>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>
                          EHC-{String(claim.id).padStart(6, '0')}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{claim.employee_name}</TableCell>
                        <TableCell>{claim.department}</TableCell>
                        <TableCell>{claim.hospital_name || 'N/A'}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>
                          {claim.voucher_amount ? formatCurrency(claim.voucher_amount) : '—'}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>
                          {formatCurrency(claim.amount)}
                        </TableCell>
                        <TableCell align="center">
                          <Button
                            variant="outlined"
                            size="small"
                            onClick={() => navigate(workloadMeta[expandedWorkload].link)}
                            endIcon={<ArrowForward sx={{ fontSize: 14 }} />}
                            sx={{
                              textTransform: 'none',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              borderColor: '#0A3D62',
                              color: '#0A3D62',
                              '&:hover': {
                                bgcolor: '#0A3D62',
                                color: '#FFFFFF',
                                borderColor: '#0A3D62'
                              }
                            }}
                          >
                            Execute Action
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </Card>

        {/* Finance Preparers Workload Overview */}
        <Card variant="outlined" sx={{ borderRadius: 3, border: '1px solid rgba(0,0,0,0.06)', p: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A3D62', mb: 2.5 }}>
            Finance Preparers Workload Overview
          </Typography>
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#F9FAFB' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Preparer ID</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Assigned Claims</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Pending Reviews</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Generated Vouchers</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Sent to SAP</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Completed Payments</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(data.financeWorkloads || []).map((row) => (
                  <TableRow key={row.finance_id} hover>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{row.finance_id}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{row.finance_name}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{row.assigned_claims}</TableCell>
                    <TableCell sx={{ fontWeight: 600, color: '#E67E22' }}>{row.pending_reviews}</TableCell>
                    <TableCell sx={{ fontWeight: 600, color: '#3498DB' }}>{row.generated_vouchers}</TableCell>
                    <TableCell sx={{ fontWeight: 600, color: '#9B59B6' }}>{row.sent_to_sap}</TableCell>
                    <TableCell sx={{ fontWeight: 600, color: '#2ECC71' }}>{row.completed_payments}</TableCell>
                  </TableRow>
                ))}
                {(data.financeWorkloads || []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">No Finance Preparers active.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Stack>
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

  const fetchPendingClaims = async () => {
    try {
      const allRes = await apiClient.get('/api/files/all');
      const filesAll = allRes.data || [];

      const res = await apiClient.get('/api/finance/payments');
      const mapped = res.data.map(claim => {
        const rawDbStatus = claim.claim_status || 'PENDING';
        let internalStatus = 'PENDING';
        if (claim.payment_status === 'PAID') {
          internalStatus = 'COMPLETED';
        } else {
          internalStatus = 'APPROVED';
        }

        const matchingFile = filesAll.find(f => String(f.id) === String(claim.claim_id));
        const enrichedClaim = {
          ...claim,
          hr_recommended_amount: matchingFile ? matchingFile.hrRecommendedAmount : claim.hr_recommended_amount,
          admissible_amount: matchingFile ? matchingFile.admissibleAmount : claim.admissible_amount,
        };

        return {
          id: String(claim.claim_id),
          empId: claim.employee_code || 'N/A',
          name: claim.employee_name || 'Employee',
          designation: 'Enterprise Staff',
          type: claim.claim_type || 'MEDICAL_BILL',
          hospital: claim.hospital_name || 'RITES HQ Dispensary',
          amount: getApprovedAmount(enrichedClaim),
          requested_amount: Number(claim.amount || 0),
          hr_recommended_amount: enrichedClaim.hr_recommended_amount,
          admissible_amount: enrichedClaim.admissible_amount,
          paid_amount: claim.paid_amount,
          date: claim.uploadDate ? new Date(claim.uploadDate).toISOString().split('T')[0] : '',
          status: internalStatus,
          rawStatus: rawDbStatus,
          priority: 'MEDIUM',
          bankAcc: '50100' + String(claim.claim_id).padStart(4, '0'),
          ifsc: 'HDFC0000240',
          remarks: claim.remarks || ''
        };
      });
      setClaims(mapped.filter(c => c.status === 'APPROVED'));
    } catch (err) {
      console.error('Error fetching pending claims:', err);
      setClaims([]);
    }
  };

  useEffect(() => {
    fetchPendingClaims();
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
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [paymentDestination, setPaymentDestination] = useState('EMPLOYEE');

  const fetchProcessClaims = async () => {
    try {
      const allRes = await apiClient.get('/api/files/all');
      const filesAll = allRes.data || [];

      const res = await apiClient.get('/api/finance/payments');
      const mapped = res.data.map(claim => {
        const rawDbStatus = claim.claim_status || 'PENDING';
        let internalStatus = 'PENDING';
        if (claim.payment_status === 'PAID') {
          internalStatus = 'COMPLETED';
        } else {
          internalStatus = 'APPROVED';
        }

        const matchingFile = filesAll.find(f => String(f.id) === String(claim.claim_id));
        const enrichedClaim = {
          ...claim,
          hr_recommended_amount: matchingFile ? matchingFile.hrRecommendedAmount : claim.hr_recommended_amount,
          admissible_amount: matchingFile ? matchingFile.admissibleAmount : claim.admissible_amount,
        };

        return {
          id: String(claim.claim_id),
          empId: claim.employee_code || 'N/A',
          name: claim.employee_name || 'Employee',
          designation: 'Enterprise Staff',
          type: claim.claim_type || 'MEDICAL_BILL',
          hospital: claim.hospital_name || 'RITES HQ Dispensary',
          amount: getApprovedAmount(enrichedClaim),
          requested_amount: Number(claim.amount || 0),
          hr_recommended_amount: enrichedClaim.hr_recommended_amount,
          admissible_amount: enrichedClaim.admissible_amount,
          paid_amount: claim.paid_amount,
          date: claim.uploadDate ? new Date(claim.uploadDate).toISOString().split('T')[0] : '',
          status: internalStatus,
          rawStatus: rawDbStatus,
          priority: 'MEDIUM',
          bankAcc: '50100' + String(claim.claim_id).padStart(4, '0'),
          ifsc: 'HDFC0000240',
          remarks: claim.remarks || ''
        };
      });
      setClaims(mapped.filter(c => c.rawStatus === 'VOUCHER_GENERATED' || c.rawStatus === 'FINANCE_APPROVED'));
    } catch (err) {
      console.error('Error fetching process claims:', err);
      setClaims([]);
    }
  };

  useEffect(() => {
    fetchProcessClaims();
  }, []);

  const handleAction = async (id, actionType, dest = 'EMPLOYEE') => {
    try {
      await apiClient.put(`/api/files/approve/${id}`, {
        status: actionType === 'RELEASE' ? 'PAID' : 'REJECTED',
        remarks: actionType === 'RELEASE' ? 'Payment released' : 'Payment rejected',
        payment_destination: dest
      });
      setToastMsg(`Claim ${id} payment processed and marked as ${actionType === 'RELEASE' ? 'PAID' : 'REJECTED'}.`);
      setToastOpen(true);
      fetchProcessClaims();
    } catch (err) {
      console.error('Error processing claim payment:', err);
      setToastMsg('Failed to process payment');
      setToastOpen(true);
    }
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
                          <Button size="small" variant="contained" color="success" onClick={() => { setSelectedClaim(row); setPaymentDestination('EMPLOYEE'); setOpenDialog(true); }} sx={{ fontSize: '0.7rem', textTransform: 'none', py: 0.25 }}>
                            Release Payment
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

      {/* Release Payment Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} fullWidth maxWidth="xs">
        {selectedClaim && (
          <>
            <DialogTitle sx={{ bgcolor: '#0A1E36', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>Release Payment: {selectedClaim.id}</Typography>
              <IconButton size="small" onClick={() => setOpenDialog(false)} sx={{ color: '#fff' }}><Close sx={{ fontSize: 18 }} /></IconButton>
            </DialogTitle>
            <DialogContent sx={{ p: 3, mt: 1 }}>
              <Stack spacing={2.5}>
                <Box>
                  <Typography variant="caption" color="text.secondary">PAYEE TARGET</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{selectedClaim.name}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">BANK DETAILS</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>Account: {selectedClaim.bankAcc}</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>IFSC: {selectedClaim.ifsc}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">APPROVED NET VALUE</Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#C0392B' }}>{formatCurrency(selectedClaim.amount)}</Typography>
                </Box>
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>Payment Destination</Typography>
                  <RadioGroup
                    value={paymentDestination}
                    onChange={(e) => setPaymentDestination(e.target.value)}
                  >
                    <FormControlLabel
                      value="EMPLOYEE"
                      control={<Radio />}
                      label="Employee Reimbursement"
                    />
                    <FormControlLabel
                      value="HOSPITAL"
                      control={<Radio />}
                      label="Direct Hospital Payment"
                    />
                  </RadioGroup>
                </Box>
              </Stack>
            </DialogContent>
            <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC' }}>
              <Button onClick={() => setOpenDialog(false)} variant="outlined" color="inherit" sx={{ textTransform: 'none' }}>Cancel</Button>
              <Button onClick={() => { handleAction(selectedClaim.id, 'RELEASE', paymentDestination); setOpenDialog(false); }} variant="contained" color="success" sx={{ textTransform: 'none', px: 3, bgcolor: '#27AE60', '&:hover': { bgcolor: '#219653' } }}>Release Payment</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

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

  const fetchHistoryClaims = async () => {
    try {
      const allRes = await apiClient.get('/api/files/all');
      const filesAll = allRes.data || [];

      const res = await apiClient.get('/api/finance/payments');
      const mapped = res.data.map(claim => {
        const rawDbStatus = claim.claim_status || 'PENDING';
        let internalStatus = 'PENDING';
        if (claim.payment_status === 'PAID') {
          internalStatus = 'COMPLETED';
        } else if (rawDbStatus === 'FINANCE_REJECTED' || rawDbStatus === 'REJECTED' || rawDbStatus === 'HR_REJECTED') {
          internalStatus = 'REJECTED';
        } else {
          internalStatus = 'APPROVED';
        }

        const matchingFile = filesAll.find(f => String(f.id) === String(claim.claim_id));
        const enrichedClaim = {
          ...claim,
          hr_recommended_amount: matchingFile ? matchingFile.hrRecommendedAmount : claim.hr_recommended_amount,
          admissible_amount: matchingFile ? matchingFile.admissibleAmount : claim.admissible_amount,
        };

        return {
          id: String(claim.claim_id),
          empId: claim.employee_code || 'N/A',
          name: claim.employee_name || 'Employee',
          designation: 'Enterprise Staff',
          type: claim.claim_type || 'MEDICAL_BILL',
          hospital: claim.hospital_name || 'RITES HQ Dispensary',
          amount: getApprovedAmount(enrichedClaim),
          requested_amount: Number(claim.amount || 0),
          hr_recommended_amount: enrichedClaim.hr_recommended_amount,
          admissible_amount: enrichedClaim.admissible_amount,
          paid_amount: claim.paid_amount,
          date: claim.payment_date ? new Date(claim.payment_date).toISOString().split('T')[0] : (claim.uploadDate ? new Date(claim.uploadDate).toISOString().split('T')[0] : ''),
          status: internalStatus,
          rawStatus: rawDbStatus,
          priority: 'MEDIUM',
          bankAcc: '50100' + String(claim.claim_id).padStart(4, '0'),
          ifsc: 'HDFC0000240',
          remarks: claim.remarks || '',
          payment_destination: claim.payment_destination || 'EMPLOYEE',
          paid_to_name: claim.paid_to_name || claim.employee_name || 'Employee'
        };
      });
      setHistory(mapped.filter(c => c.rawStatus === 'PAID' || ['REJECTED', 'FINANCE_REJECTED', 'HR_REJECTED'].includes(c.rawStatus)));
    } catch (err) {
      console.error('Error fetching history claims:', err);
      setHistory([]);
    }
  };

  useEffect(() => {
    fetchHistoryClaims();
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
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Paid To</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Payment Type</TableCell>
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
                    <TableCell sx={{ fontWeight: 600 }}>{row.rawStatus.includes('REJECTED') ? '-' : row.paid_to_name}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{row.rawStatus.includes('REJECTED') ? '-' : (row.payment_destination === 'HOSPITAL' ? 'Hospital' : 'Employee')}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{formatCurrency(row.paid_amount !== null && row.paid_amount !== undefined ? row.paid_amount : row.amount)}</TableCell>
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
  const [claims, setClaims] = useState([]);

  const fetchSettlementClaims = async () => {
    try {
      const allRes = await apiClient.get('/api/files/all');
      const filesAll = allRes.data || [];

      const res = await apiClient.get('/api/finance/payments');
      const mapped = res.data
        .filter(claim => claim.payment_status === 'PAID')
        .map(claim => {
          const matchingFile = filesAll.find(f => String(f.id) === String(claim.claim_id));
          const enrichedClaim = {
            ...claim,
            hr_recommended_amount: matchingFile ? matchingFile.hrRecommendedAmount : claim.hr_recommended_amount,
            admissible_amount: matchingFile ? matchingFile.admissibleAmount : claim.admissible_amount,
          };

          const requested = Number(claim.amount || 0);
          const HRApproved = getApprovedAmount(enrichedClaim);
          const paid = claim.paid_amount !== null && claim.paid_amount !== undefined ? Number(claim.paid_amount) : 0;
          return {
            id: String(claim.claim_id),
            name: claim.employee_name || 'Employee',
            requested: requested,
            HRApproved: HRApproved,
            paid: paid,
            date: claim.payment_date ? new Date(claim.payment_date).toISOString().split('T')[0] : (claim.uploadDate ? new Date(claim.uploadDate).toISOString().split('T')[0] : ''),
            status: 'Settled',
            payment_destination: claim.payment_destination || 'EMPLOYEE'
          };
        });
      setClaims(mapped);
    } catch (err) {
      console.error('Error fetching settlement claims:', err);
      setClaims([]);
    }
  };

  useEffect(() => {
    fetchSettlementClaims();
  }, []);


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
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Settlement Type</TableCell>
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
                      {formatCurrency(row.HRApproved - row.paid)}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {row.payment_destination === 'HOSPITAL' ? 'Hospital Direct Settlement' : 'Employee Reimbursement'}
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
// ── 5. EXPORT APPROVED CLAIMS PAGE ───────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const FinanceExportPage = () => {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [exporting, setExporting] = useState(false);
  const [noClaimsFound, setNoClaimsFound] = useState(false);
  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' });

  const handleExport = async (e) => {
    e.preventDefault();
    setNoClaimsFound(false);
    setExporting(true);

    try {
      const params = {};
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;

      const response = await apiClient.get('/api/finance/reports/my-approved-claims', {
        params,
        responseType: 'blob',
      });

      // Check if response is actually a JSON object indicating empty state
      if (response.data && response.data.type === 'application/json') {
        const text = await response.data.text();
        const parsed = JSON.parse(text);
        if (parsed.empty) {
          setNoClaimsFound(true);
          setExporting(false);
          return;
        }
      }

      let filename = '';
      const disposition = response.headers['content-disposition'];
      if (disposition && disposition.indexOf('attachment') !== -1) {
        const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
        const matches = filenameRegex.exec(disposition);
        if (matches != null && matches[1]) {
          filename = matches[1].replace(/['"]/g, '');
        }
      }

      if (!filename) {
        const d = new Date();
        const YYYY = d.getFullYear();
        const MM = String(d.getMonth() + 1).padStart(2, '0');
        const DD = String(d.getDate()).padStart(2, '0');
        filename = `My_Approved_Claims_${YYYY}-${MM}-${DD}.xlsx`;
      }

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      setToast({ open: true, msg: 'Excel report downloaded successfully!', severity: 'success' });
    } catch (err) {
      console.error('Download EHC Excel Error:', err);
      let errorMsg = 'Failed to generate and download Excel export.';
      if (err.response && err.response.data) {
        try {
          const text = await (err.response.data.text ? err.response.data.text() : Promise.resolve(''));
          if (text) {
            const parsed = JSON.parse(text);
            if (parsed.message) {
              errorMsg = parsed.message;
            }
          }
        } catch (e) {
          // Fallback if not JSON
        }
      }
      setToast({ open: true, msg: errorMsg, severity: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const today = new Date();
  const lastExportDate = `${String(today.getDate()).padStart(2,'0')} ${today.toLocaleString('en-IN',{month:'short'})} ${today.getFullYear()}`;

  const reportFeatures = [
    'Claims approved by you',
    'Executive Health Checkup only',
    'Optional date filters',
    'Secure server-side generation',
    'Excel (.xlsx) format',
    'Generated in real time',
  ];

  return (
    <DashboardLayout title="Approval History">
      <Box sx={{ width: '100%', py: 1 }}>

        {/* Page Header */}
        <Box sx={{ mb: 4 }}>
          <Typography sx={{ fontWeight: 800, color: '#0A1E36', mb: 0.5, fontSize: '32px', lineHeight: 1.2 }}>
            Approval History
          </Typography>
          <Typography sx={{ color: '#6B7280', fontSize: '16px' }}>
            Export claims approved by you as an Excel report.
          </Typography>
        </Box>

        {/* Summary Cards Row */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          {[
            { icon: '📄', label: 'CLAIMS AVAILABLE', value: 'Your Claims', sub: 'All time approvals' },
            { icon: '📅', label: 'LAST EXPORT', value: lastExportDate, sub: 'Today' },
            { icon: '📥', label: 'EXPORT FORMAT', value: 'Excel (.xlsx)', sub: 'Microsoft Excel' },
          ].map((card, idx) => (
            <Grid item xs={12} sm={4} key={idx}>
              <Card variant="outlined" sx={{
                borderRadius: '16px',
                border: '1px solid rgba(0,0,0,0.08)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                p: 3,
                bgcolor: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                gap: 2.5
              }}>
                <Box sx={{ fontSize: '2.2rem', lineHeight: 1 }}>{card.icon}</Box>
                <Box>
                  <Typography sx={{ fontSize: '11px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.5, mb: 0.3 }}>{card.label}</Typography>
                  <Typography sx={{ fontWeight: 800, color: '#0A1E36', fontSize: '20px', lineHeight: 1.2 }}>{card.value}</Typography>
                  <Typography sx={{ fontSize: '12px', color: '#9CA3AF', mt: 0.2 }}>{card.sub}</Typography>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Filter Card */}
        <Card variant="outlined" sx={{
          borderRadius: '16px',
          border: '1px solid rgba(0,0,0,0.08)',
          boxShadow: '0 8px 25px rgba(0,0,0,0.06)',
          mb: 3,
          bgcolor: '#FFFFFF',
          overflow: 'hidden'
        }}>
          {/* Card Header */}
          <Box sx={{ px: 3, py: 2.5, borderBottom: '1px solid rgba(0,0,0,0.06)', bgcolor: '#F8FAFC', display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ bgcolor: '#0A3D62', borderRadius: '8px', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileDownload sx={{ color: '#fff', fontSize: 18 }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 800, color: '#0A1E36', fontSize: '16px' }}>
                📊 Export Approval History
              </Typography>
              <Typography sx={{ fontSize: '12px', color: '#6B7280' }}>
                Export Executive Health Checkup approvals assigned to you.
              </Typography>
            </Box>
          </Box>

          <Box sx={{ p: 3 }}>
            <form onSubmit={handleExport}>
              <Grid container spacing={2.5} alignItems="center">
                {/* From Date */}
                <Grid item xs={12} sm={4}>
                  <Typography sx={{ fontSize: '13px', fontWeight: 600, color: '#374151', mb: 0.8 }}>
                    From Date
                  </Typography>
                  <TextField
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    size="small"
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '10px',
                        bgcolor: '#F9FAFB',
                        '&:hover fieldset': { borderColor: '#0A3D62' },
                        '&.Mui-focused fieldset': { borderColor: '#0A3D62' }
                      }
                    }}
                  />
                </Grid>

                {/* To Date */}
                <Grid item xs={12} sm={4}>
                  <Typography sx={{ fontSize: '13px', fontWeight: 600, color: '#374151', mb: 0.8 }}>
                    To Date
                  </Typography>
                  <TextField
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    size="small"
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '10px',
                        bgcolor: '#F9FAFB',
                        '&:hover fieldset': { borderColor: '#0A3D62' },
                        '&.Mui-focused fieldset': { borderColor: '#0A3D62' }
                      }
                    }}
                  />
                </Grid>

                {/* Export Format + Button */}
                <Grid item xs={12} sm={4}>
                  <Typography sx={{ fontSize: '13px', fontWeight: 600, color: '#374151', mb: 0.8 }}>
                    Export Format
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                    <Box sx={{
                      flex: 1,
                      border: '1px solid rgba(0,0,0,0.15)',
                      borderRadius: '10px',
                      bgcolor: '#F9FAFB',
                      px: 1.5,
                      py: 0.88,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1
                    }}>
                      <Box sx={{ fontSize: '14px' }}>📊</Box>
                      <Typography sx={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>Excel (.xlsx)</Typography>
                    </Box>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={exporting}
                      startIcon={exporting ? <CircularProgress size={16} color="inherit" /> : <FileDownload />}
                      sx={{
                        bgcolor: '#0A3D62',
                        color: '#FFFFFF',
                        '&:hover': { bgcolor: '#0056B3' },
                        fontWeight: 700,
                        px: 2.5,
                        py: 1,
                        borderRadius: '10px',
                        textTransform: 'none',
                        fontSize: '13px',
                        whiteSpace: 'nowrap',
                        boxShadow: 'none',
                        flexShrink: 0
                      }}
                    >
                      {exporting ? 'Exporting...' : '⬇ Export'}
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            </form>

            {/* Empty State */}
            {noClaimsFound && (
              <Box sx={{
                mt: 3,
                p: 3,
                borderRadius: '12px',
                bgcolor: '#FEF9EF',
                border: '1px dashed #F59E0B',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 0.8
              }}>
                <FolderOff sx={{ fontSize: 40, color: '#D97706', mb: 0.5 }} />
                <Typography sx={{ fontWeight: 800, color: '#92400E', fontSize: '15px' }}>
                  No Approval History Found
                </Typography>
                <Typography sx={{ color: '#78350F', fontSize: '13px', maxWidth: 380 }}>
                  There are no claims or vouchers matching the selected criteria.
                </Typography>
              </Box>
            )}
          </Box>
        </Card>

        {/* Report Includes Card */}
        <Card variant="outlined" sx={{
          borderRadius: '16px',
          border: '1px solid rgba(0,0,0,0.08)',
          boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
          mb: 3,
          bgcolor: '#FFFFFF',
          overflow: 'hidden'
        }}>
          <Box sx={{ px: 3, py: 2.5, borderBottom: '1px solid rgba(0,0,0,0.06)', bgcolor: '#F8FAFC', display: 'flex', alignItems: 'center', gap: 1 }}>
            <InfoOutlined sx={{ color: '#0A3D62', fontSize: 18 }} />
            <Typography sx={{ fontWeight: 800, color: '#0A1E36', fontSize: '16px' }}>
              ℹ Report Includes
            </Typography>
          </Box>
          <Box sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
              {reportFeatures.map((feature, idx) => (
                <Box key={idx} sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.8,
                  bgcolor: '#F0FDF4',
                  border: '1px solid #BBF7D0',
                  borderRadius: '8px',
                  px: 1.5,
                  py: 0.75,
                }}>
                  <CheckCircle sx={{ color: '#16A34A', fontSize: 16 }} />
                  <Typography sx={{ fontSize: '13px', fontWeight: 600, color: '#166534' }}>{feature}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </Card>

      </Box>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })} sx={{ fontWeight: 600 }}>{toast.msg}</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 7. FINANCE REIMBURSEMENT REVIEW PAGE ─────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const FinanceReimbursementReviewPage = () => {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Search & Filter State
  const [search, setSearch] = useState('');
  
  // Drawer state
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [financeRemarks, setFinanceRemarks] = useState('');
  const [admissibleAmount, setAdmissibleAmount] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [paymentDestination, setPaymentDestination] = useState('EMPLOYEE');

  // Rejection & Clarification dialog states
  const [rejectionDialogOpen, setRejectionDialogOpen] = useState(false);
  const [clarificationDialogOpen, setClarificationDialogOpen] = useState(false);
  const [clarificationTarget, setClarificationTarget] = useState('');
  const [clarificationStatus, setClarificationStatus] = useState('');
  
  // User role state
  const [userRole, setUserRole] = useState('');

  // Toast notifications
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastSeverity, setToastSeverity] = useState('success');

  const fetchClaims = async (currentRole) => {
    try {
      setLoading(true);
      setError('');
      const res = await apiClient.get('/api/files/all');
      const role = currentRole || userRole || authService.getRole() || '';
      const filtered = (res.data || [])
        .filter(claim => {
          const s = String(claim.rawStatus || claim.status || '').toUpperCase();
          return ['HR_APPROVED', 'FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED'].includes(s);
        })
        .map(claim => ({
          id: String(claim.id),
          empId: claim.uploadedBy || 'N/A',
          name: claim.employeeName || `Employee (${claim.uploadedBy || 'N/A'})`,
          department: claim.department || 'N/A',
          hospital: claim.hospitalName || 'N/A',
          checkupDate: claim.checkupDate || null,
          claimAmount: claim.claimAmount || 0,
          hrRecommendedAmount: claim.hrRecommendedAmount || 0,
          spouseName: claim.spouseName || 'N/A',
          filepath: claim.filepath || '',
          summaryReportPath: claim.summaryReportPath || '',
          hrRecommendationLetter: claim.hrRecommendationLetter || '',
          employeeAcknowledgement: claim.employeeAcknowledgement || 0,
          hrRecommendation: claim.hrRecommendation || 0,
          hrRemarks: claim.hrRemarks || '',
          status: claim.status,
          rawStatus: claim.rawStatus || claim.status,
          admissibleAmount: claim.admissibleAmount || null,
          financeRemarks: claim.financeRemarks || '',
          clarificationRemarks: claim.clarificationRemarks || '',
          rejectedBy: claim.rejectedBy || '',
          rejectionReason: claim.rejectionReason || '',
          rejectionDate: claim.rejectionDate || null,
          voucherNumber: claim.voucherNumber || claim.voucher_number || null,
          claimType: claim.claimType || 'MEDICAL_BILL',
          assigned_finance_id: claim.assigned_finance_id || null,
          assigned_hr_id: claim.assigned_hr_id || null
        }));
      
      setClaims(filtered);
    } catch (err) {
      console.error('Error fetching finance reimbursement claims:', err);
      setError('Failed to load reimbursement claims.');
      setClaims([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const role = authService.getRole() || '';
    setUserRole(role);
    fetchClaims(role);
  }, []);

  useEffect(() => {
    if (claims && claims.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const claimIdParam = params.get('claimId');
      if (claimIdParam) {
        const match = claims.find(c => String(c.id) === String(claimIdParam));
        if (match) {
          setSelectedClaim(match);
        }
      }
    }
  }, [claims]);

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

  const handleAction = async ( statusType,remarksOverride = null,paymentDestinationOverride = 'EMPLOYEE') => {
    if (!selectedClaim) return;
    try {
      setSubmitting(true);
      const isEditable = (userRole === 'FINANCE_PREPARER') || (userRole === 'ADMIN' && (selectedClaim.rawStatus === 'FINANCE_REVIEW_PENDING' || selectedClaim.status === 'FINANCE_REVIEW_PENDING'));
      const payload = {status: statusType,remarks:remarksOverride !== null? remarksOverride: financeRemarks,payment_destination: paymentDestinationOverride
};
      if (isEditable) {
        payload.admissible_amount = admissibleAmount;
      }
      const res = await apiClient.put(`/api/files/approve/${selectedClaim.id}`, payload);

      setToastMsg(res.data.message || `Claim successfully processed as ${statusType.toLowerCase()}!`);
      setToastSeverity('success');
      setToastOpen(true);
      setSelectedClaim(null);
      fetchClaims(userRole);
    } catch (err) {
      console.error('Error processing finance action:', err);
      const errMsg = err.response?.data?.message || 'Server error processing action';
      setToastMsg(errMsg);
      setToastSeverity('error');
      setToastOpen(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateVoucher = async () => {
    if (!selectedClaim) return;
    try {
      setSubmitting(true);
      const res = await apiClient.post(`/api/vouchers/generate/${selectedClaim.id}`, {
        remarks: financeRemarks
      });
      setToastMsg(`Voucher ${res.data.voucher_number} generated successfully!`);
      setToastSeverity('success');
      setToastOpen(true);
      setSelectedClaim(null);
      fetchClaims(userRole);
    } catch (err) {
      console.error('Error generating voucher:', err);
      const errMsg = err.response?.data?.message || 'Server error generating voucher';
      setToastMsg(errMsg);
      setToastSeverity('error');
      setToastOpen(true);
    } finally {
      setSubmitting(false);
    }
  };  // filter
  const filteredClaims = claims.filter(c => {
    return c.name.toLowerCase().includes(search.toLowerCase()) || 
           c.id.includes(search) || 
           c.hospital.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <DashboardLayout title="Reimbursement Review Queue">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        {/* Banner */}
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Reimbursement Review Queue</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
            Process all HR-verified healthcare reimbursement cases. Review recommended amounts, verify uploaded recommendation letters, and execute approvals, rejections, or query clarifications.
          </Typography>
        </Box>

        {/* Search Bar */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', p: 2.5, bgcolor: '#FFFFFF' }}>
          <TextField
            fullWidth
            placeholder="Search by Employee Name, ID, Request ID, or Hospital..."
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
        </Card>

        {/* Table */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden', bgcolor: '#FFFFFF' }}>
          <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(0,0,0,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <FilterList sx={{ color: '#0A3D62', fontSize: 18 }} />
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>
                Pending Finance Review
              </Typography>
            </Stack>
            <Chip
              label={`${filteredClaims.length} Claim${filteredClaims.length !== 1 ? 's' : ''} Pending`}
              size="small"
              sx={{ bgcolor: '#F4F6F7', color: '#2C3E50', fontWeight: 600, fontSize: '0.72rem' }}
            />
          </Box>

          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#0A1E36' }}>
                <TableRow>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Request ID</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Employee Name</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Hospital</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Original Amount</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>HR Recommended Amount</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Checkup Date</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Status</TableCell>
                  <TableCell align="center" sx={{ color: '#fff', fontWeight: 700 }}>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={30} sx={{ color: '#0A3D62', mb: 1 }} />
                      <Typography variant="body2" color="text.secondary">Loading reimbursement queue...</Typography>
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                      <Alert severity="error" variant="outlined" sx={{ width: 'fit-content', mx: 'auto' }}>{error}</Alert>
                    </TableCell>
                  </TableRow>
                ) : filteredClaims.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <HelpOutlined sx={{ fontSize: 36, color: '#BDC3C7', mb: 1 }} />
                      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
                        No reimbursement claims currently awaiting Finance review.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredClaims.map((claim) => (
                    <TableRow key={claim.id} hover>
                      <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{claim.id}</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2C3E50', fontSize: '0.82rem' }}>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Avatar sx={{ width: 28, height: 28, fontSize: '0.72rem', fontWeight: 700, bgcolor: '#0056B3', color: '#fff' }}>
                            {claim.name.split(' ').map(n => n[0]).join('')}
                          </Avatar>
                          <Typography sx={{ fontWeight: 700, color: '#2C3E50', fontSize: '0.82rem' }}>{claim.name}</Typography>
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.8rem', color: '#34495E', fontWeight: 500 }}>{claim.hospital}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{formatCurrency(claim.claimAmount)}</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#1E8449' }}>{formatCurrency(claim.hrRecommendedAmount)}</TableCell>
                      <TableCell sx={{ fontSize: '0.8rem', color: '#7F8C8D' }}>
                        {claim.checkupDate ? new Date(claim.checkupDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={
                           claim.rawStatus === 'FINANCE_PREPARER_CLARIFICATION_REQUIRED'
                           ? 'Clarification Required'
                           : claim.rawStatus === 'FINANCE_REVIEW_PENDING'
                           ? 'Review Pending'
                           : claim.rawStatus === 'VOUCHER_GENERATED'
                           ? 'Voucher Generated'
                           : claim.rawStatus === 'SENT_TO_SAP'
                           ? 'Sent to SAP'
                           : claim.rawStatus === 'PAID'
                           ? 'Payment Released'
                           : 'Review Pending'
                         }
                          sx={{
                            height: 20,
                            fontSize: '0.66rem',
                            fontWeight: 800,
                            bgcolor: claim.rawStatus === 'FINANCE_PREPARER_CLARIFICATION_REQUIRED' ? '#FDEDEC' : '#FEF9E7',
                            color: claim.rawStatus === 'FINANCE_PREPARER_CLARIFICATION_REQUIRED' ? '#C0392B' : '#B7770D',
                            borderRadius: 1.5,
                            border: claim.rawStatus === 'FINANCE_PREPARER_CLARIFICATION_REQUIRED' ? '1px solid rgba(192,57,43,0.15)' : '1px solid rgba(183,119,13,0.15)'
                          }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => {
                            setSelectedClaim(claim);
                            setFinanceRemarks(claim.financeRemarks || '');
                            setAdmissibleAmount(claim.admissibleAmount !== null ? claim.admissibleAmount : claim.hrRecommendedAmount || claim.claimAmount || 0);
                          }}
                          sx={{
                            fontSize: '0.72rem',
                            textTransform: 'none',
                            py: 0.25,
                            bgcolor: '#0A3D62',
                            '&:hover': { bgcolor: '#061E30' }
                          }}
                        >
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
      </Box>

      {/* Finance Review Drawer */}
      <Drawer
        anchor="right"
        open={Boolean(selectedClaim)}
        onClose={() => { setSelectedClaim(null); }}
        PaperProps={{
          sx: {
            width: { xs: '100%', sm: 480 },
            borderLeft: '1px solid rgba(0,0,0,0.08)',
            boxShadow: '-8px 0 32px rgba(10,30,54,0.1)'
          }
        }}
      >
        {selectedClaim && (
          <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#FFFFFF' }}>
            {/* Header */}
            <Box sx={{ bgcolor: '#0A1E36', color: '#FFFFFF', px: 3, py: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="subtitle2" sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: 0.5 }}>
                  Finance Review Console
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  Review Claim: {selectedClaim.id}
                </Typography>
              </Box>
              <IconButton size="small" onClick={() => { setSelectedClaim(null); }} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.08)', '&:hover': { bgcolor: 'rgba(255,255,255,0.15)' } }}>
                <Close sx={{ fontSize: 16 }} />
              </IconButton>
            </Box>

            {/* Content */}
            <Box sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
              {selectedClaim.rawStatus === 'FINANCE_PREPARER_CLARIFICATION_REQUIRED' && (
                <Box sx={{ p: 2, bgcolor: '#FFF9E6', borderLeft: '4px solid #F39C12', borderRadius: '4px', mb: 3 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#D35400', mb: 0.5 }}>
                    Clarification Requested
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#7F8C8D', mb: 0.5 }}>
                    <strong>Requested By:</strong> Finance
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#2C3E50', mb: 0.5 }}>
                    <strong>Reason:</strong> "{selectedClaim.clarificationRemarks || selectedClaim.remarks || 'No details provided.'}"
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#C0392B', mt: 1, fontWeight: 600 }}>
                    <strong>Required Action:</strong> Please review finance remarks, adjust admissible amount or update remarks, and resubmit for Finance review
                  </Typography>
                </Box>
              )}

              {/* Claim Progress Timeline */}
              <Box sx={{ mb: 3.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0A3D62', mb: 2, borderBottom: '2px solid #F4F6F7', pb: 0.5 }}>
                  Claim Progress Timeline
                </Typography>
                <ClaimTimeline status={selectedClaim.rawStatus || selectedClaim.status} claimType={selectedClaim.type || selectedClaim.claimType || 'Health Checkup'} />
              </Box>

              {/* Employee Information */}
              <Box sx={{ mb: 3.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0A3D62', mb: 2, borderBottom: '2px solid #F4F6F7', pb: 0.5 }}>
                  Employee Information
                </Typography>
                <Grid container spacing={2.5}>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" display="block">EMPLOYEE NAME</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedClaim.name}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" display="block">EMPLOYEE ID</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>#{selectedClaim.empId}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" display="block">DEPARTMENT</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedClaim.department}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" display="block">SPOUSE NAME</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedClaim.spouseName}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" display="block">HOSPITAL NAME</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>{selectedClaim.hospital}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" display="block">CHECKUP DATE</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50' }}>
                      {selectedClaim.checkupDate ? new Date(selectedClaim.checkupDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                    </Typography>
                  </Grid>
                  {selectedClaim.voucherNumber && (
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary" display="block">VOUCHER NUMBER</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 800, color: '#0A3D62' }}>{selectedClaim.voucherNumber}</Typography>
                    </Grid>
                  )}
                </Grid>
              </Box>

              {/* Financial Information */}
              <Box sx={{ mb: 3.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0A3D62', mb: 2, borderBottom: '2px solid #F4F6F7', pb: 0.5 }}>
                  Financial Information
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Box sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: 2, border: '1px solid #E2E8F0', textAlign: 'center' }}>
                      <Typography variant="caption" color="text.secondary" display="block">ORIGINAL CLAIM</Typography>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#475569' }}>
                        {formatCurrency(selectedClaim.claimAmount)}
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={6}>
                    <Box sx={{ p: 2, bgcolor: '#ECFDF5', borderRadius: 2, border: '1px solid #A7F3D0', textAlign: 'center' }}>
                      <Typography variant="caption" color="text.secondary" display="block">HR RECOMMENDED</Typography>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#059669' }}>
                        {formatCurrency(selectedClaim.hrRecommendedAmount)}
                      </Typography>
                    </Box>
                  </Grid>
                </Grid>

                {/* Finance Admissible & Deduction */}
                <Box sx={{ mt: 2, p: 2, bgcolor: '#F5EEF8', borderRadius: 2, border: '1px solid #D5F5E3' }}>
                  {((userRole === 'FINANCE_PREPARER') || (userRole === 'ADMIN' && (selectedClaim.rawStatus === 'FINANCE_REVIEW_PENDING' || selectedClaim.status === 'FINANCE_REVIEW_PENDING'))) ? (
                    <Stack spacing={2}>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        label="Finance Admissible Amount (₹) *"
                        placeholder="Enter admissible amount..."
                        value={admissibleAmount !== null ? admissibleAmount : ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAdmissibleAmount(val !== '' ? parseFloat(val) : 0);
                        }}
                        sx={{ bgcolor: '#FFFFFF' }}
                      />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="caption" color="text.secondary">Deduction Amount:</Typography>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#C0392B' }}>
                          {formatCurrency(Math.max(0, Number(selectedClaim.claimAmount) - Number(admissibleAmount || 0)))}
                        </Typography>
                      </Box>
                    </Stack>
                  ) : (
                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <Typography variant="caption" color="text.secondary" display="block">FINANCE ADMISSIBLE</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#1B4F72' }}>
                          {formatCurrency(selectedClaim.admissibleAmount || 0)}
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="caption" color="text.secondary" display="block">DEDUCTION</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#922B21' }}>
                          {formatCurrency(Math.max(0, Number(selectedClaim.claimAmount) - Number(selectedClaim.admissibleAmount || 0)))}
                        </Typography>
                      </Grid>
                    </Grid>
                  )}
                </Box>
              </Box>

              {/* Uploaded Files */}
              <Box sx={{ mb: 3.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0A3D62', mb: 2, borderBottom: '2px solid #F4F6F7', pb: 0.5 }}>
                  Uploaded Files
                </Typography>
                <Stack spacing={2}>
                  <Paper
                    variant="outlined"
                    sx={{ p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: 2, bgcolor: '#FFFFFF', borderColor: 'rgba(0,0,0,0.06)' }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <FilePresent sx={{ color: '#0056B3', fontSize: 22 }} />
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem', color: '#2C3E50' }}>
                          Medical Bill
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Employee bill receipt
                        </Typography>
                      </Box>
                    </Box>
                    <Button
                      variant="outlined"
                      size="small"
                      disabled={!selectedClaim.filepath}
                      onClick={() => handleViewFile(selectedClaim.filepath, 'application/pdf')}
                      sx={{ textTransform: 'none', fontSize: '0.72rem' }}
                    >
                      View Medical Bill
                    </Button>
                  </Paper>

                  <Paper
                    variant="outlined"
                    sx={{ p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: 2, bgcolor: '#FFFFFF', borderColor: 'rgba(0,0,0,0.06)' }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <FilePresent sx={{ color: '#0056B3', fontSize: 22 }} />
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem', color: '#2C3E50' }}>
                          Summary Report
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Employee checkup summary
                        </Typography>
                      </Box>
                    </Box>
                    <Button
                      variant="outlined"
                      size="small"
                      disabled={!selectedClaim.summaryReportPath}
                      onClick={() => handleViewFile(selectedClaim.summaryReportPath, 'application/pdf')}
                      sx={{ textTransform: 'none', fontSize: '0.72rem' }}
                    >
                      View Summary Report
                    </Button>
                  </Paper>

                  <Paper
                    variant="outlined"
                    sx={{ p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: 2, bgcolor: '#FFFFFF', borderColor: 'rgba(0,0,0,0.06)' }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <FilePresent sx={{ color: '#10B981', fontSize: 22 }} />
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem', color: '#2C3E50' }}>
                          HR Recommendation Letter
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Uploaded PDF letter
                        </Typography>
                      </Box>
                    </Box>
                    <Button
                      variant="outlined"
                      size="small"
                      disabled={!selectedClaim.hrRecommendationLetter}
                      onClick={() => handleViewFile(selectedClaim.hrRecommendationLetter, 'application/pdf')}
                      sx={{ textTransform: 'none', fontSize: '0.72rem' }}
                    >
                      View HR Letter
                    </Button>
                  </Paper>
                </Stack>
              </Box>

              {/* HR Inputs */}
              <Box sx={{ mb: 3.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0A3D62', mb: 2, borderBottom: '2px solid #F4F6F7', pb: 0.5 }}>
                  HR Verification Inputs
                </Typography>
                <Grid container spacing={2} sx={{ mb: 2.5 }}>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" display="block">EMPLOYEE ACKNOWLEDGEMENT</Typography>
                    <Chip
                      label={selectedClaim.employeeAcknowledgement ? 'Received' : 'Pending'}
                      size="small"
                      color={selectedClaim.employeeAcknowledgement ? 'success' : 'default'}
                      sx={{ fontWeight: 700, fontSize: '0.7rem', mt: 0.5 }}
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" display="block">HR RECOMMENDATION</Typography>
                    <Chip
                      label={selectedClaim.hrRecommendation ? 'Approved' : 'Pending'}
                      size="small"
                      color={selectedClaim.hrRecommendation ? 'success' : 'default'}
                      sx={{ fontWeight: 700, fontSize: '0.7rem', mt: 0.5 }}
                    />
                  </Grid>
                </Grid>
                <Box sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: 2, border: '1px solid #E2E8F0' }}>
                  <Typography variant="caption" color="text.secondary" display="block">HR REMARKS</Typography>
                  <Typography variant="body2" sx={{ mt: 0.5, fontStyle: 'italic', color: '#475569' }}>
                    {selectedClaim.hrRemarks || 'No remarks provided by HR.'}
                  </Typography>
                </Box>
              </Box>

              {/* Finance Remarks */}
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0A3D62', mb: 1.5, borderBottom: '2px solid #F4F6F7', pb: 0.5 }}>
                  Finance Audit Remarks
                </Typography>
                <TextField
                  fullWidth
                  size="small"
                  label="Remarks"
                  placeholder="Enter remarks for approval, rejection, or clarification request..."
                  multiline
                  rows={3}
                  value={financeRemarks}
                  onChange={(e) => setFinanceRemarks(e.target.value)}
                  sx={{ bgcolor: '#FFFFFF' }}
                />
              </Box>
            </Box>

            {/* Footer Actions */}
            <Box sx={{ px: 3, py: 2.5, borderTop: '1px solid rgba(0,0,0,0.06)', bgcolor: '#F9FAFB' }}>
              {(selectedClaim.assigned_finance_id?.toUpperCase() === authService.getEmpNo()?.toUpperCase() || userRole === 'ADMIN') ? 
              (

               <>
                  {['HR_APPROVED', 'FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED'].includes(selectedClaim.rawStatus) ? (

                    (userRole === 'FINANCE_PREPARER' || userRole === 'ADMIN') && (
                      
                      <Grid container spacing={2}>
                        <Grid item xs={4}>
                          <Button
                            fullWidth
                            variant="outlined"
                            color="warning"
                            disabled={submitting}
                            onClick={() => {
                              setClarificationTarget('HR');
                              setClarificationStatus('HR_CLARIFICATION_REQUIRED');
                              setClarificationDialogOpen(true);
                            }}
                          >
                            Clarify (HR)
                          </Button>
                        </Grid>

                        <Grid item xs={4}>
                          <Button
                            fullWidth
                            variant="outlined"
                            color="error"
                            disabled={submitting}
                            onClick={() => setRejectionDialogOpen(true)}
                          >
                            Reject
                          </Button>
                        </Grid>

                        <Grid item xs={4}>
                          <Button
                            fullWidth
                            variant="contained"
                            color="success"
                            disabled={submitting}
                            onClick={() => handleAction('APPROVED')}
                          >
                            Approve
                          </Button>
                        </Grid>
                      </Grid>
                    )

                  ) : ['VOUCHER_GENERATED', 'FINANCE_APPROVED'].includes(selectedClaim.rawStatus) ? (

                    (userRole === 'FINANCE_PREPARER' || userRole === 'ADMIN') && (
                      <Grid container spacing={2}>

                        <Grid item xs={12}>
                          <Typography variant="subtitle2" sx={{ mb: 1 }}>
                            Payment Destination
                          </Typography>

                          <RadioGroup
                            value={paymentDestination}
                            onChange={(e) => setPaymentDestination(e.target.value)}
                          >
                            <FormControlLabel
                              value="EMPLOYEE"
                              control={<Radio />}
                              label="Employee Reimbursement"
                            />

                            <FormControlLabel
                              value="HOSPITAL"
                              control={<Radio />}
                              label="Direct Hospital Payment"
                            />
                          </RadioGroup>
                        </Grid>

                        <Grid item xs={12}>
                          <Button
                            fullWidth
                            variant="contained"
                            color="success"
                            disabled={submitting}
                            onClick={() =>
                              handleAction('PAID', null, paymentDestination)
                            }
                          >
                            Release Payment
                          </Button>
                        </Grid>

                      </Grid>
                    )

                  ) : null}
                </>

              ) : (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    textAlign: 'center',
                    fontStyle: 'italic',
                    fontWeight: 600
                  }}
                >
                  This request is assigned to another Finance officer.
                </Typography>
              )}
            </Box>

          </Box>
        )}
      </Drawer>

      <RejectionDialog
        open={rejectionDialogOpen}
        onClose={() => setRejectionDialogOpen(false)}
        onSubmit={(remarks) => {
          setRejectionDialogOpen(false);
          handleAction('REJECTED', remarks);
        }}
      />

      <ClarificationDialog
        open={clarificationDialogOpen}
        onClose={() => setClarificationDialogOpen(false)}
        title={`Request Clarification from ${clarificationTarget}`}
        targetLabel={clarificationTarget}
        onSubmit={(remarks) => {
          setClarificationDialogOpen(false);
          handleAction(clarificationStatus, remarks);
        }}
      />

      <Snackbar open={toastOpen} autoHideDuration={5000} onClose={() => setToastOpen(false)}>
        <Alert severity={toastSeverity} onClose={() => setToastOpen(false)} sx={{ fontWeight: 600 }}>{toastMsg}</Alert>
      </Snackbar>

    </DashboardLayout>
  );
};

export const FinanceVouchersPage = () => {
  const [vouchers, setVouchers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('GENERATED');
  const [counts, setCounts] = useState({ generated: 0, sentToSap: 0 });
  const [selectedVoucher, setSelectedVoucher] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastSeverity, setToastSeverity] = useState('success');

  const fetchVouchers = async () => {
    try {
      const res = await apiClient.get('/api/vouchers', {
        params: {
          status: statusFilter,
          search: search
        }
      });
      console.log('Voucher API Response', res.data);
      setVouchers(res.data || []);
    } catch (err) {
      console.error('Error fetching vouchers:', err);
      setVouchers([]);
    }
  };

  const fetchCounts = async () => {
    try {
      const res = await apiClient.get('/api/vouchers/counts');
      setCounts(res.data || { generated: 0, sentToSap: 0 });
    } catch (err) {
      console.error('Error fetching voucher counts:', err);
    }
  };

  const fetchAllData = async () => {
    await Promise.all([fetchVouchers(), fetchCounts()]);
  };

  useEffect(() => {
    fetchAllData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, search]);

  const handleSendToSap = async (voucherId) => {
    try {
      setSubmitting(true);
      const res = await apiClient.post(`/api/vouchers/send-to-sap/${voucherId}`);
      setToastMsg(res.data.message || 'Voucher sent to SAP successfully!');
      setToastSeverity('success');
      setToastOpen(true);
      
      // Update selected voucher if open
      if (selectedVoucher && selectedVoucher.id === voucherId) {
        setSelectedVoucher(prev => ({ ...prev, status: 'SENT_TO_SAP' }));
      }
      
      await fetchAllData();
    } catch (err) {
      console.error('Error sending voucher to SAP:', err);
      const errMsg = err.response?.data?.message || 'Server error transmitting voucher';
      setToastMsg(errMsg);
      setToastSeverity('error');
      setToastOpen(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenDetails = (voucher) => {
    setSelectedVoucher(voucher);
    setDetailsOpen(true);
  };

  const handleCloseDetails = () => {
    setSelectedVoucher(null);
    setDetailsOpen(false);
  };

  const getStatusChipStyles = (status) => {
    switch (status) {
      case 'GENERATED':
        return { bgcolor: '#FEF9E7', color: '#B7950B' };
      case 'SENT_TO_SAP':
        return { bgcolor: '#EAF2F8', color: '#2471A3' };
      case 'PAID':
        return { bgcolor: '#E8F8F5', color: '#1E8449' };
      default:
        return { bgcolor: '#F2F3F4', color: '#5D6D7E' };
    }
  };

  return (
    <DashboardLayout title="Voucher Management">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        {/* Banner */}
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Voucher Management</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
            Monitor and transmit payment vouchers generated after Finance review to SAP.
          </Typography>
        </Box>

        {/* Filters */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', p: 2.5, bgcolor: '#FFFFFF' }}>
          <TextField
            fullWidth
            placeholder="Search by Voucher Number, Claim ID, or Payee..."
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: <Search sx={{ color: 'text.secondary', mr: 1, fontSize: 20 }} />,
            }}
          />
        </Card>

        {/* Tab Badges */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs
            value={statusFilter}
            onChange={(e, newVal) => setStatusFilter(newVal)}
            indicatorColor="primary"
            textColor="primary"
            sx={{
              '& .MuiTab-root': {
                fontWeight: 800,
                fontSize: '0.9rem',
                py: 1.5,
                textTransform: 'none',
                color: '#64748B',
                '&.Mui-selected': {
                  color: '#0A3D62',
                }
              },
              '& .MuiTabs-indicator': {
                bgcolor: '#0A3D62',
                height: 3
              }
            }}
          >
            <Tab 
              label={`Generated Vouchers (${counts.generated})`} 
              value="GENERATED" 
            />
            <Tab 
              label={`SAP History (${counts.sentToSap})`} 
              value="SENT_TO_SAP" 
            />
          </Tabs>
        </Box>

        {/* Vouchers Table */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#0A1E36' }}>
                <TableRow>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Voucher Number</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Claim ID</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Payee Name</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Destination</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Voucher Amount</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Generated Date</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {vouchers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                      No vouchers found matching criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  vouchers.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{row.voucher_number}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>#{row.claim_id}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.payee_name}</TableCell>
                      <TableCell sx={{ textTransform: 'capitalize' }}>
                        {row.payment_destination === 'HOSPITAL' ? 'Hospital' : 'Employee'}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{formatCurrency(row.amount)}</TableCell>
                      <TableCell>
                        <Chip
                          label={row.status}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '0.64rem',
                            fontWeight: 800,
                            ...getStatusChipStyles(row.status)
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.85rem' }}>
                        {row.generated_date ? new Date(row.generated_date).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        }) : '-'}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1}>
                          <Tooltip title="View Details">
                            <IconButton size="small" onClick={() => handleOpenDetails(row)} sx={{ color: '#0A3D62' }}>
                              <Visibility fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          {row.status === 'GENERATED' && (row.claim_type !== 'Health Checkup' || row.assigned_finance_id?.toUpperCase() === authService.getEmpNo()?.toUpperCase()) && (
                            <Button
                              variant="contained"
                              size="small"
                              disabled={submitting}
                              onClick={() => handleSendToSap(row.id)}
                              sx={{
                                fontSize: '0.7rem',
                                py: 0.25,
                                px: 1,
                                fontWeight: 700,
                                textTransform: 'none',
                                bgcolor: '#0A3D62',
                                '&:hover': { bgcolor: '#061E30' }
                              }}
                            >
                              Send to SAP
                            </Button>
                          )}

                          {row.status === 'SENT_TO_SAP' && (
                            <Typography variant="caption" sx={{ fontStyle: 'italic', color: 'text.secondary', fontWeight: 600, alignSelf: 'center' }}>
                              Waiting For SAP Response
                            </Typography>
                          )}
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

      {/* Voucher Details Dialog */}
      <Dialog open={detailsOpen} onClose={handleCloseDetails} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#0A1E36', color: '#fff', px: 3, py: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Voucher Details</Typography>
          <IconButton size="small" onClick={handleCloseDetails} sx={{ color: '#fff' }}>
            <Close fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 3, mt: 1 }}>
          {selectedVoucher && (
            <Grid container spacing={2.5}>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary" display="block">VOUCHER NUMBER</Typography>
                <Typography variant="body1" sx={{ fontWeight: 700, color: '#0A3D62' }}>{selectedVoucher.voucher_number}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary" display="block">CLAIM ID</Typography>
                <Typography variant="body1" sx={{ fontWeight: 700 }}>#{selectedVoucher.claim_id}</Typography>
              </Grid>
              {selectedVoucher.employee_id && (
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary" display="block">EMPLOYEE ID</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>{selectedVoucher.employee_id}</Typography>
                </Grid>
              )}
              {selectedVoucher.employee_name && (
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary" display="block">EMPLOYEE NAME</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>{selectedVoucher.employee_name}</Typography>
                </Grid>
              )}
              {selectedVoucher.department && (
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary" display="block">DEPARTMENT</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>{selectedVoucher.department}</Typography>
                </Grid>
              )}
              {selectedVoucher.claim_type && (
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary" display="block">CLAIM TYPE</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>{selectedVoucher.claim_type}</Typography>
                </Grid>
              )}
              {selectedVoucher.claim_amount !== undefined && selectedVoucher.claim_amount !== null && (
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary" display="block">CLAIM AMOUNT</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>{formatCurrency(selectedVoucher.claim_amount)}</Typography>
                </Grid>
              )}
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary" display="block">PAYEE NAME</Typography>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>{selectedVoucher.payee_name}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary" display="block">PAYMENT DESTINATION</Typography>
                <Typography variant="body1" sx={{ textTransform: 'capitalize' }}>
                  {selectedVoucher.payment_destination === 'HOSPITAL' ? 'Hospital' : 'Employee'}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary" display="block">VOUCHER AMOUNT</Typography>
                <Typography variant="body1" sx={{ fontWeight: 700, color: '#27AE60' }}>{formatCurrency(selectedVoucher.amount)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary" display="block">STATUS</Typography>
                <Box>
                  <Chip
                    label={selectedVoucher.status}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: '0.64rem',
                      fontWeight: 800,
                      mt: 0.5,
                      ...getStatusChipStyles(selectedVoucher.status)
                    }}
                  />
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary" display="block">GENERATED DATE</Typography>
                <Typography variant="body2">
                  {selectedVoucher.generated_date ? new Date(selectedVoucher.generated_date).toLocaleString('en-IN') : '-'}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary" display="block">REMARKS</Typography>
                <Typography variant="body2" sx={{ fontStyle: selectedVoucher.remarks ? 'normal' : 'italic' }}>
                  {selectedVoucher.remarks || 'No remarks provided.'}
                </Typography>
              </Grid>
              {selectedVoucher.sap_reference && (
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary" display="block">SAP REFERENCE</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: '#2980B9' }}>{selectedVoucher.sap_reference}</Typography>
                </Grid>
              )}
              {selectedVoucher.payment_date && (
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary" display="block">PAYMENT CONFIRMATION DATE</Typography>
                  <Typography variant="body2">
                    {new Date(selectedVoucher.payment_date).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </Typography>
                </Grid>
              )}
            </Grid>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid rgba(0,0,0,0.06)' }}>
          <Button variant="outlined" onClick={handleCloseDetails} sx={{ textTransform: 'none', fontWeight: 600 }}>
            Close
          </Button>
          {selectedVoucher && selectedVoucher.status === 'GENERATED' && (selectedVoucher.claim_type !== 'Health Checkup' || selectedVoucher.assigned_finance_id?.toUpperCase() === authService.getEmpNo()?.toUpperCase()) && (
            <Button
              variant="contained"
              disabled={submitting}
              onClick={() => handleSendToSap(selectedVoucher.id)}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                bgcolor: '#0A3D62',
                '&:hover': { bgcolor: '#061E30' }
              }}
            >
              Send to SAP
            </Button>
          )}
          {selectedVoucher && selectedVoucher.status === 'SENT_TO_SAP' && (
            <Button
              variant="contained"
              disabled
              sx={{
                textTransform: 'none',
                fontWeight: 600,
              }}
            >
              Waiting For SAP Response
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <Snackbar open={toastOpen} autoHideDuration={5000} onClose={() => setToastOpen(false)}>
        <Alert severity={toastSeverity} onClose={() => setToastOpen(false)} sx={{ fontWeight: 600 }}>{toastMsg}</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};
