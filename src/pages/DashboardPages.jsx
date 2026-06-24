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
  IconButton,
  Stack,
  Tooltip,
} from '@mui/material';
import {
  Search,
  CheckCircle,
  Cancel,
  Receipt,
  FilePresent,
  LocalHospital,
  Warning,
  TrendingUp,
  AccountBalanceWallet,
  Edit,
  Visibility,
  Analytics,
  HourglassEmpty,
  FileDownload,
  AccessTime,
  ArrowForward,
  ChevronRight,
  AssignmentInd,
} from '@mui/icons-material';

import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiClient } from '../services/authService';
import authService from '../services/authService';
import { ClaimDetailsDialog } from '../components/ClaimTimeline';

// Helper for currency formatting
const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

// Friendly status labels â€” never show raw DB values to user
const getFriendlyStatus = (rawStatus) => {
  const s = String(rawStatus || '').toUpperCase();
  const map = {
    'PENDING': 'Request Raised',
    'REQUEST_SUBMITTED': 'Request Raised',
    'SUBMITTED': 'Request Raised',
    'NEW': 'Request Raised',
    'WAITING_DOCUMENT_UPLOAD': 'HR Approved â€” Awaiting Documents',
    'HR_APPROVED': 'HR Approved â€” Awaiting Documents',
    'DOCUMENTS_SUBMITTED': 'Documents Uploaded',
    'HR_VERIFICATION_PENDING': 'Awaiting HR Verification',
    'UNDER_INTERNAL_REVIEW': 'Under Internal Review',
    'CLARIFICATION_REQUIRED': 'Action Required',
    'EMPLOYEE_CLARIFICATION_REQUIRED': 'Action Required',
    'HR_CLARIFICATION_REQUIRED': 'Under Internal Review',
    'FINANCE_REVIEW_PENDING': 'Finance Review',
    'FINANCE_PREPARER_CLARIFICATION_REQUIRED': 'Finance Clarification Pending',
    'FINANCE_CHECKER_PENDING': 'Finance Verification',
    'FINANCE_APPROVED': 'Approved for Payment',
    'APPROVED': 'Approved for Payment',
    'VOUCHER_GENERATED': 'Voucher Generated',
    'SENT_TO_SAP': 'Sent to SAP',
    'PAID': 'Payment Released',
    'COMPLETED': 'Payment Released',
    'REIMBURSED': 'Payment Released',
    'HR_REJECTED': 'Rejected',
    'FINANCE_REJECTED': 'Rejected',
    'REJECTED': 'Rejected',
  };
  return map[s] || rawStatus || 'Pending';
};

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// â”€â”€ 1. EMPLOYEE DASHBOARD â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [claims, setClaims] = useState([]);
  const [summary, setSummary] = useState({ total: 0, approved: 0, pending: 0, rejected: 0, actionRequired: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedClaimForDetails, setSelectedClaimForDetails] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        let claimRes;
        try {
          const meRes = await apiClient.get('/api/auth/me');
          claimRes = await apiClient.get('/api/files/my-claims');
          const summaryRes = await apiClient.get('/api/analytics/employee-summary');
          console.log("Logged In Employee:", authService.getEmpNo());
          console.log("My Claims Response:", claimRes.data);
          console.log("Employee Summary Response:", summaryRes.data);
          setProfile(meRes.data.employeeDetails);
          setClaims(claimRes.data);
          setSummary(summaryRes.data);
        } catch (apiErr) {
          console.warn('API connection offline, using mock data.');
          setProfile({
            empNo: authService.getEmpNo() || 'employee',
            name: authService.getName() || 'Rahul Verma',
            designation: 'Senior Systems Engineer',
            sbu: authService.getSbu() || 'OPS',
            dob: '1980-05-15', // Make over 40 for testing age warning
            profileCompleted: 100,
            bloodGroup: 'O+',
            medicalHistory: ['Hypertension (Mild) - Diagnosed 2024', 'Dust Allergy'],
            dependantDetails: [],
            emergencyContact: []
          });
          setClaims([]);
          setSummary({ total: 0, approved: 0, pending: 0, rejected: 0, actionRequired: 0 });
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

  const claimsArr = Array.isArray(claims) ? claims : [];
  const approvedSum = claimsArr.filter(c => ['APPROVED', 'PAID', 'FINANCE_APPROVED', 'REIMBURSED', 'COMPLETED', 'VOUCHER_GENERATED', 'SENT_TO_SAP'].includes(c.rawStatus || c.status)).reduce((sum, c) => sum + (c.claimAmount || 0), 0);

  const calculateAge = (dobString) => {
    if (!dobString) return 0;
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return 0;
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
    return age;
  };

  const age = profile?.dob ? calculateAge(profile.dob) : 0;

  const rejectedClaimsList = claimsArr.filter(c => ['HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(c.rawStatus || c.status));
  const clarificationClaimsList = claimsArr.filter(c => ['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(c.rawStatus || c.status));
  const actionItems = [...clarificationClaimsList.map(c => ({ type: 'clarification', claim: c })), ...rejectedClaimsList.map(c => ({ type: 'rejection', claim: c }))];

  const totalClaims = summary.total;
  const approvedCount = summary.approved;
  const pendingCount = summary.pending;
  const rejectedCount = summary.rejected;
  const clarCount = summary.actionRequired;
  const recentClaims = [...claimsArr].slice(0, 3);

  return (
    <DashboardLayout title="Employee Portal">
      <Stack spacing={3}>
        {/* â”€â”€ Age Warning Banner â”€â”€ */}
        {age >= 40 && (
          <Alert severity="warning" variant="filled" icon={<Warning sx={{ fontSize: 22 }} />}
            sx={{ borderRadius: '8px', fontWeight: 600, background: 'linear-gradient(135deg, #DD6B20 0%, #C05621 100%)', boxShadow: '0 4px 12px rgba(221, 107, 32, 0.2)', py: 1.5 }}>
            Mandatory Annual Medical Examination Notice: As per RITES Enterprise Medical Policy, all employees aged 40 and above are required to undergo a comprehensive health assessment. Please schedule your checkup or submit your latest report.
          </Alert>
        )}

        {/* â”€â”€ ROW 1: Profile Card + Claims Summary â”€â”€ */}
        <Grid container spacing={3}>
          <Grid item xs={12} md={5}>
            <Card sx={{ background: 'linear-gradient(135deg, #0A3D62 0%, #1A5276 100%)', color: '#fff', height: '100%' }}>
              <CardContent sx={{ p: 3.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, mb: 3 }}>
                  <Avatar sx={{ bgcolor: '#17A589', width: 64, height: 64, fontSize: '1.7rem', border: '3px solid rgba(255,255,255,0.2)' }}>
                    {profile?.name?.charAt(0)}
                  </Avatar>
                  <Box>
                    <Typography variant="h6" sx={{ fontFamily: '"IBM Plex Serif", Georgia, serif', fontWeight: 700, lineHeight: 1.2, color: '#FFFFFF' }}>{profile?.name}</Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mt: 0.5 }}>{profile?.designation}</Typography>
                    <Chip label={profile?.sbu} size="small" sx={{ mt: 0.5, bgcolor: 'rgba(255, 255, 255, 0.27)', color: '#fff', fontWeight: 600, fontSize: '0.68rem', height: 20 }} />
                  </Box>
                </Box>
                <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)', mb: 2.5 }} />
                <Box sx={{ mb: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="caption" sx={{ fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>Medical Profile Completeness</Typography>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#17A589' }}>{profile?.profileCompleted || 45}%</Typography>
                  </Box>
                  <LinearProgress variant="determinate" value={profile?.profileCompleted || 45}
                    sx={{ height: 8, borderRadius: 5, bgcolor: 'rgba(255,255,255,0.1)', '& .MuiLinearProgress-bar': { bgcolor: '#17A589' } }} />
                </Box>
                <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
                  <Box><Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)' }}>Blood Group</Typography><Typography variant="body2" sx={{ fontWeight: 700 }}>{profile?.bloodGroup || 'N/A'}</Typography></Box>
                  <Box><Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)' }}>Emp No</Typography><Typography variant="body2" sx={{ fontWeight: 700 }}>{profile?.empNo || 'N/A'}</Typography></Box>
                  <Box><Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)' }}>Total Reimbursed</Typography><Typography variant="body2" sx={{ fontWeight: 700, color: '#17A589' }}>{formatCurrency(approvedSum)}</Typography></Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 1.5 }}>
                  <Button variant="contained" size="small" onClick={() => navigate('/employee/profile')}
                    sx={{ bgcolor: '#17A589', '&:hover': { bgcolor: '#148F77' }, flex: 1, textTransform: 'none', fontWeight: 600 }}>Update Profile</Button>
                  <Button variant="outlined" size="small" onClick={() => navigate('/checkup-request')}
                    sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)', '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.05)' }, flex: 1, textTransform: 'none', fontWeight: 600 }}>New Request</Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={7}>
            <Card sx={{ height: '100%', border: '1px solid #E5E7EB' }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
                  <Typography variant="subtitle1" fontWeight={800} color="#0A3D62">Claims Overview</Typography>
                  <Button size="small" variant="outlined" onClick={() => navigate('/employee/my-claims')}
                    sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', borderColor: '#0A3D62', color: '#0A3D62' }}>View All Claims</Button>
                </Box>
                <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
                  {[
                    { label: 'Total Claims', value: totalClaims, color: '#0A3D62', bg: '#EAF2F8' },
                    { label: 'Approved', value: approvedCount, color: '#1E8449', bg: '#E8F8F5' },
                    { label: 'Pending', value: pendingCount, color: '#B7770D', bg: '#FEF9E7' },
                    { label: 'Rejected', value: rejectedCount, color: '#C0392B', bg: '#FADBD8' },
                    { label: 'Action Req.', value: clarCount, color: '#D35400', bg: '#FEF5EB' },
                  ].map(({ label, value, color, bg }) => (
                    <Grid item xs={6} sm={2.4} key={label}>
                      <Box sx={{ p: 1.5, bgcolor: bg, borderRadius: 2, textAlign: 'center', border: `1px solid ${color}22` }}>
                        <Typography variant="h5" fontWeight={800} color={color}>{value}</Typography>
                        <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ fontSize: '0.68rem' }}>{label}</Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
                <Divider sx={{ mb: 2 }} />
                <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.8px' }}>Quick Actions</Typography>
                <Grid container spacing={1.5} sx={{ mt: 0.5 }}>
                  {[
                    { label: 'Submit Checkup Request', path: '/checkup-request', color: '#0A3D62', icon: <LocalHospital sx={{ fontSize: 16 }} /> },
                    { label: 'Upload Documents', path: '/employee/upload-checkup', color: '#17A589', icon: <FilePresent sx={{ fontSize: 16 }} /> },
                    { label: 'My Claims', path: '/employee/my-claims', color: '#8E44AD', icon: <Receipt sx={{ fontSize: 16 }} /> },
                    { label: 'Submit Bill', path: '/employee/upload-bills', color: '#B7770D', icon: <AccountBalanceWallet sx={{ fontSize: 16 }} /> },
                  ].map(({ label, path, color, icon }) => (
                    <Grid item xs={6} key={label}>
                      <Button fullWidth variant="outlined" startIcon={icon} onClick={() => navigate(path)} size="small"
                        sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.72rem', borderColor: `${color}44`, color, justifyContent: 'flex-start', '&:hover': { bgcolor: `${color}0A`, borderColor: color } }}>
                        {label}
                      </Button>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* â”€â”€ ROW 2: Action Center â”€â”€ */}
        <Card sx={{ border: actionItems.length > 0 ? '1px solid #F39C12' : '1px solid #E5E7EB' }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: actionItems.length > 0 ? 2 : 0 }}>
              <Box sx={{ width: 36, height: 36, borderRadius: '50%', bgcolor: actionItems.length > 0 ? '#FEF9E7' : '#F4F6F7', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `2px solid ${actionItems.length > 0 ? '#F39C12' : '#E5E7EB'}` }}>
                {actionItems.length > 0 ? <Warning sx={{ fontSize: 18, color: '#F39C12' }} /> : <CheckCircle sx={{ fontSize: 18, color: '#1E8449' }} />}
              </Box>
              <Box>
                <Typography variant="subtitle1" fontWeight={800} color="#0A3D62">
                  Action Center
                  {actionItems.length > 0 && <Chip label={actionItems.length} size="small" sx={{ ml: 1, bgcolor: '#C0392B', color: '#fff', fontWeight: 700, height: 20, fontSize: '0.7rem' }} />}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {actionItems.length > 0 ? `${actionItems.length} item(s) require your attention` : 'No pending actions â€” all up to date'}
                </Typography>
              </Box>
            </Box>
            {actionItems.length > 0 && (
              <Stack spacing={1.5}>
                {actionItems.map(({ type, claim }) => {
                  const claimId = `EHC-${String(claim.id || claim._id).padStart(6, '0')}`;
                  if (type === 'clarification') {
                    return (
                      <Box key={claim.id || claim._id} sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, borderRadius: 2, border: '1px solid #F39C1244', bgcolor: '#FFFBF2', flexWrap: 'wrap' }}>
                        <Box sx={{ width: 34, height: 34, borderRadius: '50%', flexShrink: 0, bgcolor: '#FEF9E7', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #F39C12' }}>
                          <Warning sx={{ fontSize: 16, color: '#E67E22' }} />
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={800} color="#D35400">âš  Clarification Required â€” {claimId}</Typography>
                          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 0.25 }}>
                            <Typography variant="caption" color="text.secondary"><strong>Requested By:</strong> HR</Typography>
                            <Typography variant="caption" color="text.secondary"><strong>Date:</strong> {claim.uploadDate ? new Date(claim.uploadDate).toLocaleDateString('en-IN') : 'N/A'}</Typography>
                            <Typography variant="caption" color="text.secondary"><strong>Type:</strong> {claim.claimType || 'N/A'}</Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
                          <Button variant="contained" size="small" onClick={() => navigate(`/employee/resolve-clarification/${claim.id || claim._id}`)}
                            sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.75rem', bgcolor: '#E67E22', '&:hover': { bgcolor: '#D35400' } }}>Resolve</Button>
                          <Button variant="outlined" size="small" onClick={() => { setSelectedClaimForDetails(claim); setDetailsOpen(true); }}
                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', borderColor: '#E67E22', color: '#E67E22' }}>View Details</Button>
                        </Box>
                      </Box>
                    );
                  }
                  return (
                    <Box key={claim.id || claim._id} sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, borderRadius: 2, border: '1px solid #E5737344', bgcolor: '#FFF8F8', flexWrap: 'wrap' }}>
                      <Box sx={{ width: 34, height: 34, borderRadius: '50%', flexShrink: 0, bgcolor: '#FADBD8', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #E57373' }}>
                        <Cancel sx={{ fontSize: 16, color: '#C0392B' }} />
                      </Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={800} color="#C0392B">Claim Rejected ” {claimId}</Typography>
                        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 0.25 }}>
                          <Typography variant="caption" color="text.secondary"><strong>Rejected By:</strong> {claim.rejectedBy || 'Approver'}</Typography>
                          <Typography variant="caption" color="text.secondary"><strong>Date:</strong> {claim.rejectionDate ? new Date(claim.rejectionDate).toLocaleDateString('en-IN') : 'N/A'}</Typography>
                        </Box>
                      </Box>
                      <Button variant="outlined" size="small" color="error" onClick={() => { setSelectedClaimForDetails(claim); setDetailsOpen(true); }}
                        sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', flexShrink: 0 }}>View Details</Button>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </CardContent>
        </Card>

        {/* â”€â”€ ROW 3: Recent Claims â”€â”€ */}
        {recentClaims.length > 0 && (
          <Card sx={{ border: '1px solid #E5E7EB' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={800} color="#0A3D62">Recent Claims</Typography>
                <Button size="small" onClick={() => navigate('/employee/my-claims')} sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', color: '#0A3D62' }}>View All â†’</Button>
              </Box>
              <Stack spacing={1}>
                {recentClaims.map(c => {
                  const rawS = c.rawStatus || c.status || 'PENDING';
                  const isRej = ['HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(rawS);
                  const isApp = ['APPROVED', 'PAID', 'FINANCE_APPROVED', 'REIMBURSED', 'COMPLETED'].includes(rawS);
                  const isClar = ['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(rawS);
                  const sColor = isRej ? '#C0392B' : isApp ? '#1E8449' : isClar ? '#D35400' : '#B7770D';
                  const sBg = isRej ? '#FADBD8' : isApp ? '#E8F8F5' : isClar ? '#FEF5EB' : '#FEF9E7';
                  return (
                    <Box key={c.id || c._id} sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1.5, borderRadius: 1.5, bgcolor: '#F9FAFB', border: '1px solid #F0F0F0', flexWrap: 'wrap' }}>
                      <Receipt sx={{ fontSize: 18, color: '#0A3D62', flexShrink: 0 }} />
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={700} color="#2C3E50">EHC-{String(c.id || c._id).padStart(6, '0')} {c.claimType || 'N/A'}</Typography>
                        <Typography variant="caption" color="text.secondary">{c.hospitalName || 'N/A'} {c.uploadDate ? new Date(c.uploadDate).toLocaleDateString('en-IN') : 'N/A'}</Typography>
                      </Box>
                      <Chip label={getFriendlyStatus(rawS)} size="small" sx={{ bgcolor: sBg, color: sColor, fontWeight: 700, fontSize: '0.68rem', height: 22 }} />
                      <Typography variant="body2" fontWeight={700} color="#0A3D62" sx={{ flexShrink: 0, fontSize: '0.82rem' }}>{formatCurrency(c.claimAmount || 0)}</Typography>
                      <IconButton size="small" onClick={() => { setSelectedClaimForDetails(c); setDetailsOpen(true); }} sx={{ color: '#0A3D62', flexShrink: 0 }}>
                        <Visibility sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Box>
                  );
                })}
              </Stack>
            </CardContent>
          </Card>
        )}
      </Stack>

      {selectedClaimForDetails && (
        <ClaimDetailsDialog open={detailsOpen} onClose={() => { setDetailsOpen(false); setSelectedClaimForDetails(null); }} claim={selectedClaimForDetails} />
      )}
    </DashboardLayout>
  );
};
// â”€â”€ 2. HR DASHBOARD â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const HrDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedWorkload, setExpandedWorkload] = useState('PENDING');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const res = await apiClient.get('/api/dashboard/hr-summary');
        setData(res.data);
        setError('');
      } catch (err) {
        console.error('Error fetching HR Dashboard:', err);
        setError('Failed to fetch real-time dashboard data from database.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="HR Operational Dashboard">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
          <CircularProgress color="primary" />
        </Box>
      </DashboardLayout>
    );
  }

  if (error || !data) {
    return (
      <DashboardLayout title="HR Operational Dashboard">
        <Alert severity="error" variant="filled" sx={{ borderRadius: 2 }}>
          {error || 'No dashboard data available.'}
        </Alert>
      </DashboardLayout>
    );
  }

  const { cards, charts, workloadClaims } = data;

  // Pipeline Navigation Steps
  const navSteps = [
    { label: 'HR Dashboard', path: '/hr/dashboard', active: true },
    { label: 'Approval Center', path: '/approve-reject', active: false },
    { label: 'Waiting Documents', path: '/hr/waiting-documents', active: false },
    { label: 'Reports', path: '/hr/analytics', active: false }
  ];

  // Group workload claims
  const workloadGroups = {
    PENDING: [],
    WAITING_DOCUMENT_UPLOAD: [],
    DOCUMENTS_SUBMITTED: [],
    HR_VERIFICATION_PENDING: [],
    HR_CLARIFICATION_REQUIRED: [],
    EMPLOYEE_CLARIFICATION_REQUIRED: []
  };

  (workloadClaims || []).forEach(claim => {
    let status = String(claim.status || '').toUpperCase();
    if (status === 'REQUEST_RAISED') status = 'PENDING';
    if (status === 'CLARIFICATION_REQUIRED') status = 'HR_CLARIFICATION_REQUIRED';
    if (workloadGroups[status] !== undefined) {
      workloadGroups[status].push(claim);
    }
  });

  const workloadMeta = {
    PENDING: { label: 'Pending', color: '#F39C12', link: '/approve-reject', desc: 'Newly submitted checkup requests waiting for HR evaluation' },
    WAITING_DOCUMENT_UPLOAD: { label: 'Waiting Documents', color: '#3498DB', link: '/hr/waiting-documents', desc: 'Requests approved by HR, waiting for employee document uploads' },
    DOCUMENTS_SUBMITTED: { label: 'Documents Submitted', color: '#9B59B6', link: '/approve-reject', desc: 'Medical bills and summary reports uploaded by employee' },
    HR_VERIFICATION_PENDING: { label: 'HR Verification Pending', color: '#E67E22', link: '/approve-reject', desc: 'Re-submitted documents after clarification request' },
    HR_CLARIFICATION_REQUIRED: { label: 'HR Clarification', color: '#E74C3C', link: '/hr/clarification-requests', desc: 'Claims with pending clarifications requested by HR' },
    EMPLOYEE_CLARIFICATION_REQUIRED: { label: 'Employee Clarification', color: '#C0392B', link: '/hr/clarification-requests', desc: 'Claims where clarification is pending employee response' }
  };

  const claimsByMonth = charts?.claimsByMonth || [];
  const maxMonthVal = Math.max(...claimsByMonth.map(m => m.count), 1);

  // Colors for charts
  const chartColors = ['#0A3D62', '#17A589', '#2980B9', '#8E44AD', '#D35400', '#27AE60'];

  return (
    <DashboardLayout title="Human Resources Portal">
      <Stack spacing={3.5} sx={{ width: '100%' }}>
        {/* Navigation Pipeline Stepper */}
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

        {/* Real-time KPI Statistics Cards */}
        <Grid container spacing={3}>
          {[
            { title: 'Assigned Requests', value: cards.assignedRequests, icon: <AssignmentInd sx={{ color: '#0A3D62' }} />, color: '#EBF5FB' },
            { title: 'Pending Approvals', value: cards.pendingApprovals, icon: <HourglassEmpty sx={{ color: '#D35400' }} />, color: '#FEF9E7' },
            { title: 'Waiting Documents', value: cards.waitingDocuments, icon: <FilePresent sx={{ color: '#2980B9' }} />, color: '#EAF2F8' },
            { title: 'Documents Submitted', value: cards.documentsSubmitted, icon: <Receipt sx={{ color: '#8E44AD' }} />, color: '#F5EEF8' },
            { title: 'Clarifications Raised', value: cards.clarificationsRaised, icon: <Warning sx={{ color: '#C0392B' }} />, color: '#FDEDEC' },
            { title: 'Approved This Month', value: cards.approvedThisMonth, icon: <CheckCircle sx={{ color: '#1E8449' }} />, color: '#E8F8F5' },
            { title: 'Rejected This Month', value: cards.rejectedThisMonth, icon: <Cancel sx={{ color: '#E74C3C' }} />, color: '#FDEDEC' },
            { title: 'Claims Value', value: formatCurrency(cards.claimsValue), icon: <AccountBalanceWallet sx={{ color: '#008080' }} />, color: '#E0F2F1' },
            { title: 'Average Processing Time', value: `${cards.avgProcessingTime} Days`, icon: <AccessTime sx={{ color: '#7F8C8D' }} />, color: '#EAEDED' },
          ].map((card, idx) => (
            <Grid item xs={12} sm={6} md={4} key={idx}>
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

        {/* Charts Section */}
        <Grid container spacing={3}>
          {/* Claims by Month (Trend) */}
          <Grid item xs={12} md={6}>
            <Card variant="outlined" sx={{ borderRadius: 3, border: '1px solid rgba(0,0,0,0.06)', p: 3, height: '100%' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A3D62', mb: 3 }}>
                Claims by Month (Current Year)
              </Typography>
              {claimsByMonth.length === 0 ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 160 }}>
                  <Typography variant="body2" color="text.secondary">No monthly claim statistics available.</Typography>
                </Box>
              ) : (
                <Box sx={{ width: '100%', height: 160, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', px: 1 }}>
                  {claimsByMonth.map((month, idx) => {
                    const barHeight = Math.max((month.count / maxMonthVal) * 110, 8);
                    return (
                      <Box key={idx} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, mx: 0.5 }}>
                        <Tooltip title={`${month.count} claim(s)`}>
                          <Box
                            sx={{
                              width: '80%',
                              maxWidth: 32,
                              height: barHeight,
                              bgcolor: '#2980B9',
                              borderRadius: '4px 4px 0 0',
                              transition: 'all 0.2s',
                              '&:hover': { bgcolor: '#1F618D', transform: 'scaleY(1.03)' }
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

          {/* Claims by Status */}
          <Grid item xs={12} md={6}>
            <Card variant="outlined" sx={{ borderRadius: 3, border: '1px solid rgba(0,0,0,0.06)', p: 3, height: '100%' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A3D62', mb: 3 }}>
                Claims by Status Distribution
              </Typography>
              <Stack spacing={2}>
                {(charts?.claimsByStatus || []).map((status, idx) => {
                  const totalStatusClaims = (charts?.claimsByStatus || []).reduce((acc, curr) => acc + curr.count, 0);
                  const percentage = totalStatusClaims > 0 ? Math.round((status.count / totalStatusClaims) * 100) : 0;
                  return (
                    <Box key={idx}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.78rem' }}>{status.status}</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem', color: '#0A3D62' }}>{status.count} ({percentage}%)</Typography>
                      </Box>
                      <LinearProgress variant="determinate" value={percentage} sx={{ height: 6, borderRadius: 3, bgcolor: '#EAEDED', '& .MuiLinearProgress-bar': { bgcolor: chartColors[idx % chartColors.length] } }} />
                    </Box>
                  );
                })}
                {(charts?.claimsByStatus || []).length === 0 && (
                  <Typography variant="body2" color="text.secondary">No status data available.</Typography>
                )}
              </Stack>
            </Card>
          </Grid>

          {/* Hospital Distribution */}
          <Grid item xs={12} md={6}>
            <Card variant="outlined" sx={{ borderRadius: 3, border: '1px solid rgba(0,0,0,0.06)', p: 3, height: '100%' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A3D62', mb: 3 }}>
                Hospital Utilization Distribution
              </Typography>
              <Stack spacing={2.5}>
                {(charts?.hospitalDistribution || []).map((hosp, idx) => {
                  const totalHospClaims = (charts?.hospitalDistribution || []).reduce((acc, curr) => acc + curr.count, 0);
                  const percentage = totalHospClaims > 0 ? Math.round((hosp.count / totalHospClaims) * 100) : 0;
                  return (
                    <Box key={idx}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.78rem' }} noWrap>{hosp.name}</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem', color: '#0A3D62' }}>{hosp.count} claim(s)</Typography>
                      </Box>
                      <LinearProgress variant="determinate" value={percentage} sx={{ height: 6, borderRadius: 3, bgcolor: '#EAEDED', '& .MuiLinearProgress-bar': { bgcolor: '#17A589' } }} />
                    </Box>
                  );
                })}
                {(charts?.hospitalDistribution || []).length === 0 && (
                  <Typography variant="body2" color="text.secondary">No hospital distribution data.</Typography>
                )}
              </Stack>
            </Card>
          </Grid>

          {/* Department Distribution */}
          <Grid item xs={12} md={6}>
            <Card variant="outlined" sx={{ borderRadius: 3, border: '1px solid rgba(0,0,0,0.06)', p: 3, height: '100%' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A3D62', mb: 3 }}>
                Department Reimbursement Claims
              </Typography>
              <Stack spacing={2.5}>
                {(charts?.departmentDistribution || []).map((dept, idx) => {
                  const totalDeptClaims = (charts?.departmentDistribution || []).reduce((acc, curr) => acc + curr.count, 0);
                  const percentage = totalDeptClaims > 0 ? Math.round((dept.count / totalDeptClaims) * 100) : 0;
                  return (
                    <Box key={idx}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.78rem' }}>{dept.name}</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem', color: '#0A3D62' }}>{dept.count} claim(s)</Typography>
                      </Box>
                      <LinearProgress variant="determinate" value={percentage} sx={{ height: 6, borderRadius: 3, bgcolor: '#EAEDED', '& .MuiLinearProgress-bar': { bgcolor: '#8E44AD' } }} />
                    </Box>
                  );
                })}
                {(charts?.departmentDistribution || []).length === 0 && (
                  <Typography variant="body2" color="text.secondary">No department distribution data.</Typography>
                )}
              </Stack>
            </Card>
          </Grid>
        </Grid>

        {/* Workload Section (Interactive Status Board) */}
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

          {/* List of Claims in Selected Status */}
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
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Scope</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Amount</TableCell>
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
                        <TableCell>
                          <Chip label={claim.request_scope || 'SELF'} size="small" sx={{ fontSize: '0.68rem', fontWeight: 700, bgcolor: '#EAF2F8', color: '#2C3E50' }} />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>
                          {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(claim.amount)}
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
      </Stack>
    </DashboardLayout>
  );
};

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// â”€â”€ 3. FINANCE DASHBOARD â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// â”€â”€ 4. ADMIN DASHBOARD â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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
            { _id: '4', username: 'finance.preparer', role: 'FINANCE_PREPARER', active: true, employeeName: 'Neha Gupta (Preparer)', sbu: 'FIN', designation: 'Deputy GM (Finance)' },
            { _id: '5', username: 'finance.checker', role: 'FINANCE_CHECKER', active: true, employeeName: 'Amit Shah (Checker)', sbu: 'FIN', designation: 'GM (Finance)' },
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
                            bgcolor: user.role === 'ADMIN' ? '#FDEDEC' : user.role === 'HR' ? '#F5EEF8' : user.role === 'FINANCE_PREPARER' ? '#F5EEF8' : user.role === 'FINANCE_CHECKER' ? '#FEF5EB' : '#EAF2F8',
                            color: user.role === 'ADMIN' ? '#C0392B' : user.role === 'HR' ? '#6C3483' : user.role === 'FINANCE_PREPARER' ? '#8E44AD' : user.role === 'FINANCE_CHECKER' ? '#E67E22' : '#2874A6',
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
              <MenuItem value="FINANCE_PREPARER">FINANCE PREPARER</MenuItem>
              <MenuItem value="ADMIN">ADMINISTRATOR</MenuItem>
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
