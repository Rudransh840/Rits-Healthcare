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
          setProfile(meRes.data.employeeDetails);
          setClaims(claimRes.data);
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
  const approvedSum = claimsArr.filter(c => ['APPROVED', 'PAID', 'FINANCE_APPROVED', 'REIMBURSED', 'COMPLETED'].includes(c.rawStatus || c.status)).reduce((sum, c) => sum + (c.claimAmount || 0), 0);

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

  const totalClaims = claimsArr.length;
  const approvedCount = claimsArr.filter(c => ['APPROVED', 'PAID', 'FINANCE_APPROVED', 'REIMBURSED', 'COMPLETED'].includes(c.rawStatus || c.status)).length;
  const pendingCount = claimsArr.filter(c => !['HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED', 'APPROVED', 'PAID', 'FINANCE_APPROVED', 'REIMBURSED', 'COMPLETED', 'CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(c.rawStatus || c.status)).length;
  const rejectedCount = rejectedClaimsList.length;
  const clarCount = clarificationClaimsList.length;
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
                    <Typography variant="h6" sx={{ fontFamily: '"IBM Plex Serif", Georgia, serif', fontWeight: 700, lineHeight: 1.2 }}>{profile?.name}</Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mt: 0.5 }}>{profile?.designation}</Typography>
                    <Chip label={profile?.sbu} size="small" sx={{ mt: 0.5, bgcolor: 'rgba(255,255,255,0.15)', color: '#fff', fontWeight: 600, fontSize: '0.68rem', height: 20 }} />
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
                        <Typography variant="body2" fontWeight={800} color="#C0392B">âŒ Claim Rejected â€” {claimId}</Typography>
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
                        <Typography variant="body2" fontWeight={700} color="#2C3E50">EHC-{String(c.id || c._id).padStart(6, '0')} Â· {c.claimType || 'N/A'}</Typography>
                        <Typography variant="caption" color="text.secondary">{c.hospitalName || 'N/A'} Â· {c.uploadDate ? new Date(c.uploadDate).toLocaleDateString('en-IN') : 'N/A'}</Typography>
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
  const [employees, setEmployees] = useState([]);
  const [ehcStats, setEhcStats] = useState({
    waitingUpload: 0,
    docsSubmitted: 0,
    forwardedFinance: 0
  });
  const [search, setSearch] = useState('');
  const [selectedSbu, setSelectedSbu] = useState('');
  const [loading, setLoading] = useState(true);

  // Approvals dialog (Profile reviews)
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewEmp, setReviewEmp] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        let empRes, claimsRes;
        try {
          empRes = await apiClient.get('/api/employees');
          setEmployees(empRes.data);
        } catch (apiErr) {
          console.warn('API Connection offline. Using mock HR datasets.');
          setEmployees([
            { empNo: '100234', name: 'Rahul Verma', designation: 'Senior Systems Engineer', sbu: 'OPS', placeOfPosting: 'Gurugram HQ', phoneNo: '+91 98765 43210', email: 'rahul.verma@rites.com', bloodGroup: 'O+', profileCompleted: 85 },
            { empNo: '100456', name: 'Priya Sharma', designation: 'Joint General Manager (HR)', sbu: 'HR', placeOfPosting: 'Gurugram HQ', phoneNo: '+91 99999 88888', email: 'priya.sharma@rites.com', bloodGroup: 'A+', profileCompleted: 95 },
            { empNo: '100789', name: 'Neha Gupta', designation: 'Deputy General Manager (Finance)', sbu: 'FIN', placeOfPosting: 'Gurugram HQ', phoneNo: '+91 88888 77777', email: 'neha.gupta@rites.com', bloodGroup: 'B+', profileCompleted: 90 },
            { empNo: '100112', name: 'Vikram Singh', designation: 'Manager (Mfg)', sbu: 'MFG', placeOfPosting: 'Mumbai Office', phoneNo: '+91 77777 55555', email: 'vikram.singh@rites.com', bloodGroup: 'AB-', profileCompleted: 60 }
          ]);
        }

        try {
          claimsRes = await apiClient.get('/api/files/all');
          const ehcClaims = (claimsRes.data || []).filter(claim => claim.claimType === 'Health Checkup' || claim.claim_type === 'Health Checkup');
          const waitingUpload = ehcClaims.filter(claim => claim.rawStatus === 'WAITING_DOCUMENT_UPLOAD' || claim.status === 'WAITING_DOCUMENT_UPLOAD').length;
          const docsSubmitted = ehcClaims.filter(claim => claim.rawStatus === 'DOCUMENTS_SUBMITTED' || claim.status === 'DOCUMENTS_SUBMITTED').length;
          const forwardedFinance = ehcClaims.filter(claim => 
            ['FINANCE_REVIEW_PENDING', 'FINANCE_APPROVED', 'REIMBURSED', 'FINANCE_REJECTED'].includes(claim.rawStatus || claim.status) || 
            claim.hrRecommendation === 1
          ).length;
          setEhcStats({ waitingUpload, docsSubmitted, forwardedFinance });
        } catch (claimsErr) {
          console.error('Error loading claims stats:', claimsErr);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleReviewClick = (emp) => {
    setReviewEmp(emp);
    setReviewOpen(true);
  };

  const handleApproveProfile = () => {
    setReviewOpen(false);
  };

  const filteredEmployees = employees.filter(e => {
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase()) ||
                        e.empNo.includes(search) ||
                        e.email.toLowerCase().includes(search.toLowerCase());
    const matchSbu = selectedSbu === '' || e.sbu === selectedSbu;
    return matchSearch && matchSbu;
  });

  if (loading) {
    return (
      <DashboardLayout title="Human Resources Portal">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress /></Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Human Resources Portal">
      <Grid container spacing={3}>
        {/* Statistics Panels */}
        <Grid item xs={12} sm={4}>
          <Card sx={{ background: '#fff', borderLeft: '5px solid #B7770D' }}>
            <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: '#FEF9E7', color: '#B7770D', width: 50, height: 50 }}><HourglassEmpty /></Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>Waiting for Upload</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#B7770D', mt: 0.5 }}>{ehcStats.waitingUpload}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card sx={{ background: '#fff', borderLeft: '5px solid #2980B9' }}>
            <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: '#EBF5FB', color: '#2980B9', width: 50, height: 50 }}><FilePresent /></Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>Documents Submitted</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#2980B9', mt: 0.5 }}>{ehcStats.docsSubmitted}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card sx={{ background: '#fff', borderLeft: '5px solid #1E8449' }}>
            <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: '#E8F8F5', color: '#1E8449', width: 50, height: 50 }}><TrendingUp /></Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>Forwarded to Finance</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#1E8449', mt: 0.5 }}>{ehcStats.forwardedFinance}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Directory Controls */}
        <Grid item xs={12}>
          <Card sx={{ background: '#fff', p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0A3D62">
                Employee Master Records (EmpData)
              </Typography>
              
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <TextField
                  placeholder="Search Employee No, Name..."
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
                  sx={{ width: 240 }}
                />

                <FormControl size="small" sx={{ width: 140 }}>
                  <InputLabel>SBU Unit</InputLabel>
                  <Select value={selectedSbu} label="SBU Unit" onChange={(e) => setSelectedSbu(e.target.value)}>
                    <MenuItem value="">All SBUs</MenuItem>
                    <MenuItem value="OPS">Operations (OPS)</MenuItem>
                    <MenuItem value="HR">Human Resources</MenuItem>
                    <MenuItem value="FIN">Finance (FIN)</MenuItem>
                    <MenuItem value="IT">IT Infrastructure</MenuItem>
                    <MenuItem value="MFG">Manufacturing</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </Box>

            {/* Records Table */}
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 3 }}>
              <Table>
                <TableHead sx={{ bgcolor: '#F9FAFB' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Emp No</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Name</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Designation</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>SBU</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Posting Place</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Blood Group</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Profile Complete</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }} align="center">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredEmployees.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                        <Typography color="text.secondary">No matching employees found.</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredEmployees.map((emp) => (
                      <TableRow key={emp.empNo} hover>
                        <TableCell sx={{ fontWeight: 700, color: '#2C3E50' }}>{emp.empNo}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{emp.name}</TableCell>
                        <TableCell>{emp.designation}</TableCell>
                        <TableCell><Chip label={emp.sbu} size="small" sx={{ bgcolor: '#EAF2F8', color: '#2874A6', fontWeight: 600 }} /></TableCell>
                        <TableCell>{emp.placeOfPosting}</TableCell>
                        <TableCell><Chip label={emp.bloodGroup || 'N/A'} size="small" sx={{ bgcolor: '#FDEDEC', color: '#C0392B', fontWeight: 700 }} /></TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Box sx={{ flex: 1, minWidth: 60 }}>
                              <LinearProgress variant="determinate" value={emp.profileCompleted || 50} sx={{ height: 6, borderRadius: 3, bgcolor: '#EAEDED', '& .MuiLinearProgress-bar': { bgcolor: (emp.profileCompleted || 50) > 80 ? '#1E8449' : '#B7770D' } }} />
                            </Box>
                            <Typography variant="caption" fontWeight={700}>{emp.profileCompleted || 50}%</Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="center">
                          <Button size="small" startIcon={<Visibility />} onClick={() => handleReviewClick(emp)} sx={{ color: '#0A3D62', textTransform: 'none', fontWeight: 600 }}>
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
        </Grid>
      </Grid>

      {/* Review Dialog */}
      <Dialog open={reviewOpen} onClose={() => setReviewOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: '#0A3D62', borderBottom: '1px solid #E5E7EB' }}>
          HR Review - Employee #{reviewEmp?.empNo}
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <Avatar sx={{ bgcolor: '#17A589', width: 50, height: 50 }}>{reviewEmp?.name.charAt(0)}</Avatar>
            <Box>
              <Typography variant="subtitle1" fontWeight={700}>{reviewEmp?.name}</Typography>
              <Typography variant="body2" color="text.secondary">{reviewEmp?.designation} | {reviewEmp?.sbu} Unit</Typography>
            </Box>
          </Box>
          <Grid container spacing={2}>
            <Grid item xs={6}><Typography variant="caption" color="text.secondary">Contact Phone</Typography><Typography variant="body2" fontWeight={600}>{reviewEmp?.phoneNo || 'N/A'}</Typography></Grid>
            <Grid item xs={6}><Typography variant="caption" color="text.secondary">Corporate Email</Typography><Typography variant="body2" fontWeight={600}>{reviewEmp?.email || 'N/A'}</Typography></Grid>
            <Grid item xs={6}><Typography variant="caption" color="text.secondary">Place of Posting</Typography><Typography variant="body2" fontWeight={600}>{reviewEmp?.placeOfPosting || 'N/A'}</Typography></Grid>
            <Grid item xs={6}><Typography variant="caption" color="text.secondary">Blood Group</Typography><Typography variant="body2" fontWeight={600}>{reviewEmp?.bloodGroup || 'N/A'}</Typography></Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid #E5E7EB' }}>
          <Button onClick={() => setReviewOpen(false)} variant="outlined" color="secondary">Cancel</Button>
          <Button onClick={handleApproveProfile} variant="contained" sx={{ bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' } }}>Approve Updates</Button>
        </DialogActions>
      </Dialog>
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
              <MenuItem value="FINANCE_CHECKER">FINANCE CHECKER</MenuItem>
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

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// â”€â”€ 5. OTHER ROLES FALLBACKS (HOSPITAL) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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
