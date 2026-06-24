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
  Paper,
  Chip,
  Divider,
  Alert,
  Snackbar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tabs,
  Tab,
  Switch,
  InputAdornment,
  Stepper,
  Step,
  StepLabel,
  CircularProgress,
} from '@mui/material';
import {
  Search,
  LockReset,
  Shield,
  VpnKey,
  AdminPanelSettings,
  FileDownload,
  Analytics,
  ChevronRight,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import CompanyLogo from '../components/CompanyLogo';
import authService, { apiClient } from '../services/authService';



// ─────────────────────────────────────────────────────────────────────────────
// ── 3. EMPLOYEE DIRECTORY & PASSWORD RESET PAGE ──────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const EmployeeDirectoryPage = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [activeTab, setActiveTab] = useState(0); // Tabs: 0: All, 1: Pending Verification, 2: Active, 3: Inactive
  const [loading, setLoading] = useState(false);

  // Modals state
  const [resetModal, setResetModal] = useState(false);
  const [resetCredentials, setResetCredentials] = useState(null);
  const [roleModal, setRoleModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [newRole, setNewRole] = useState('EMPLOYEE');

  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await authService.getUsersList();
      setUsers(data);
    } catch (err) {
      setToast({ open: true, msg: 'Error pulling employee accounts from master', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleActive = async (userObj) => {
    const nextActive = !userObj.active;
    try {
      await authService.toggleUserActive(userObj._id, userObj.username, nextActive);
      setUsers(users.map(u => u._id === userObj._id ? { ...u, active: nextActive } : u));
      setToast({ open: true, msg: `Account ${userObj.username} successfully ${nextActive ? 'activated' : 'deactivated'}.`, severity: 'success' });
    } catch (err) {
      setToast({ open: true, msg: err.message || 'Error toggling account status', severity: 'error' });
    }
  };

  const handleOpenReset = (userObj) => {
    setSelectedUser(userObj);
    setResetModal(true);
    setResetCredentials(null);
  };

  const handleProcessReset = async () => {
    if (!selectedUser) return;
    try {
      const res = await authService.resetUserPassword(selectedUser._id, selectedUser.username);
      setResetCredentials(res);
      setToast({ open: true, msg: 'Employee login credentials re-initialized successfully.', severity: 'success' });
    } catch (err) {
      setToast({ open: true, msg: 'Failed to reset credentials', severity: 'error' });
    }
  };

  const handleOpenRole = (userObj) => {
    setSelectedUser(userObj);
    setNewRole(userObj.role);
    setRoleModal(true);
  };

  const handleSaveRole = async () => {
    if (!selectedUser) return;
    try {
      await authService.updateUserRole(selectedUser._id, selectedUser.username, newRole);
      setUsers(users.map(u => u._id === selectedUser._id ? { ...u, role: newRole.toUpperCase() } : u));
      setRoleModal(false);
      setToast({ open: true, msg: 'User role updated successfully', severity: 'success' });
    } catch (err) {
      setToast({ open: true, msg: 'Failed to update user security group', severity: 'error' });
    }
  };

  // Filters logic
  const filteredUsers = users.filter((u) => {
    // Search filter
    const matchesSearch =
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.employeeName.toLowerCase().includes(search.toLowerCase()) ||
      u.sbu.toLowerCase().includes(search.toLowerCase());

    // Role filter
    const matchesRole = roleFilter === 'ALL' || u.role.toUpperCase() === roleFilter.toUpperCase();

    // Tab Status filter
    let matchesTab = true;
    if (activeTab === 1) matchesTab = u.firstLogin === true; // Pending Verification
    else if (activeTab === 2) matchesTab = u.active === true && u.firstLogin === false; // Active
    else if (activeTab === 3) matchesTab = u.active === false; // Inactive

    return matchesSearch && matchesRole && matchesTab;
  });

  return (
    <DashboardLayout title="Employee Directory Master Ledger">
      <Card variant="outlined" sx={{ mb: 4 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: '#F8FAFC', px: 2 }}>
          <Tabs value={activeTab} onChange={(e, val) => setActiveTab(val)}>
            <Tab label="All Accounts Log" sx={{ fontSize: '0.8rem', py: 1.5 }} />
            <Tab label="Pending Verification (First Login)" sx={{ fontSize: '0.8rem', py: 1.5 }} />
            <Tab label="Active Users" sx={{ fontSize: '0.8rem', py: 1.5 }} />
            <Tab label="Inactive Accounts" sx={{ fontSize: '0.8rem', py: 1.5 }} />
          </Tabs>
        </Box>

        <Box sx={{ p: 2, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between', bgcolor: '#FFFFFF' }}>
          {/* Search */}
          <TextField
            placeholder="Search by Employee ID, Name, or SBU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: <Search sx={{ color: '#BDC3C7', mr: 1, fontSize: 18 }} />,
            }}
            sx={{ width: { xs: '100%', md: '340px' } }}
          />

          {/* Role Filter */}
          <FormControl size="small" sx={{ width: 180 }}>
            <InputLabel>Filter by Role</InputLabel>
            <Select value={roleFilter} label="Filter by Role" onChange={(e) => setRoleFilter(e.target.value)}>
              <MenuItem value="ALL">All Roles</MenuItem>
              <MenuItem value="EMPLOYEE">Employees</MenuItem>
              <MenuItem value="HR">HR Admin</MenuItem>
              <MenuItem value="FINANCE_PREPARER">Finance Preparer</MenuItem>
              <MenuItem value="HOSPITAL">Hospitals Staff</MenuItem>
              <MenuItem value="ADMIN">System Admins</MenuItem>
            </Select>
          </FormControl>
        </Box>

        <TableContainer component={Paper} elevation={0}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#F4F6F7' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Employee ID</TableCell>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Full Name</TableCell>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Department / SBU</TableCell>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Security Role</TableCell>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Account Status</TableCell>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Profile Progress</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, py: 1.2 }}>Voucher Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Refreshing directory ledger...</Typography>
                  </TableCell>
                </TableRow>
              ) : filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <Typography variant="body2" color="text.secondary">No matching employee records found</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((u) => (
                  <TableRow key={u._id} hover>
                    <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>{u.username.toUpperCase()}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{u.employeeName}</TableCell>
                    <TableCell sx={{ fontSize: '0.78rem' }}>{u.designation} ({u.sbu})</TableCell>
                    <TableCell>
                      <Chip
                        label={u.role}
                        size="small"
                        sx={{
                          height: 18,
                          fontSize: '0.58rem',
                          fontWeight: 800,
                          bgcolor: u.role === 'ADMIN' ? '#FDEDEC' : u.role === 'HR' ? '#EAF2F8' : u.role === 'FINANCE_PREPARER' ? '#F5EEF8' : u.role === 'FINANCE_CHECKER' ? '#FEF5EB' : '#E8F8F5',
                          color: u.role === 'ADMIN' ? '#C0392B' : u.role === 'HR' ? '#0056B3' : u.role === 'FINANCE_PREPARER' ? '#8E44AD' : u.role === 'FINANCE_CHECKER' ? '#E67E22' : '#17A589',
                          borderRadius: 1,
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Switch
                          size="small"
                          checked={u.active}
                          onChange={() => handleToggleActive(u)}
                          color="secondary"
                        />
                        <Typography variant="caption" fontWeight={600} color={u.active ? '#1E8449' : '#C0392B'}>
                          {u.active ? 'ACTIVE' : 'LOCKED'}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="caption" fontWeight={700}>
                          {u.firstLogin ? '15%' : '75%'}
                        </Typography>
                        <Chip
                          label={u.firstLogin ? 'FIRST LOGIN PENDING' : 'COMPLETED'}
                          size="small"
                          sx={{ fontSize: '0.55rem', height: 16, borderRadius: 1 }}
                          color={u.firstLogin ? 'warning' : 'success'}
                        />
                      </Box>
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                        <Button
                          variant="outlined"
                          color="primary"
                          size="small"
                          onClick={() => handleOpenRole(u)}
                          sx={{ py: 0.25, fontSize: '0.68rem', borderRadius: 1 }}
                        >
                          Edit Role
                        </Button>
                        <Button
                          variant="outlined"
                          color="secondary"
                          size="small"
                          onClick={() => handleOpenReset(u)}
                          startIcon={<LockReset />}
                          sx={{ py: 0.25, fontSize: '0.68rem', borderRadius: 1 }}
                        >
                          Reset Pass
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* ── RESET PASSWORD CREDENTIAL MODAL ── */}
      <Dialog open={resetModal} onClose={() => setResetModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ bgcolor: '#0056B3', color: '#fff', py: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
          <LockReset />
          <Typography variant="h6" sx={{ fontSize: '1rem', fontWeight: 700 }}>
            Re-Arm Temporary Credentials
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          {selectedUser && (
            <Box>
              <Typography variant="body2" sx={{ mb: 2 }}>
                Confirm resetting password for employee <strong>{selectedUser.employeeName} (ID: {selectedUser.username.toUpperCase()})</strong>.
              </Typography>

              {!resetCredentials ? (
                <Alert severity="warning">
                  This action immediately locks out their current password and forces a single-use credentials reset wizard on their next login session.
                </Alert>
              ) : (
                <Box>
                  <Alert severity="success" sx={{ mb: 2.5 }}>
                    Secure password reset complete! Copy the temporary credential to dispatch.
                  </Alert>
                  <Box sx={{ bgcolor: '#F8FAFC', border: '1px dashed #BDC3C7', p: 2, borderRadius: 1 }}>
                    <Typography variant="caption" color="text.secondary" display="block">TEMPORARY GENERATED PASSWORD</Typography>
                    <Typography variant="body1" fontWeight={800} color="#C0392B" sx={{ fontFamily: 'monospace', bgcolor: '#fff', px: 1, py: 0.25, border: '1px solid #E2E8F0', borderRadius: '3px', display: 'inline-block', fontSize: '1.1rem', mt: 0.5 }}>
                      {resetCredentials.tempPassword}
                    </Typography>
                  </Box>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC', borderTop: '1px solid #E2E8F0' }}>
          <Button variant="outlined" color="primary" onClick={() => setResetModal(false)} size="small">
            Cancel
          </Button>
          {!resetCredentials ? (
            <Button variant="contained" color="secondary" onClick={handleProcessReset} size="small">
              Generate Reset Key
            </Button>
          ) : (
            <Button
              variant="contained"
              color="primary"
              onClick={() => {
                navigator.clipboard.writeText(`RITES Healthcare Temporary Access Reset Credentials:\nEmployee ID: ${selectedUser.username.toUpperCase()}\nTemporary Password: ${resetCredentials.tempPassword}`);
                setToast({ open: true, msg: 'Credentials copied to clipboard!', severity: 'success' });
              }}
              size="small"
            >
              Copy Credentials
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* ── CHANGE ROLE MODAL ── */}
      <Dialog open={roleModal} onClose={() => setRoleModal(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ bgcolor: '#0A3D62', color: '#fff', py: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
          <AdminPanelSettings />
          <Typography variant="h6" sx={{ fontSize: '1.02rem', fontWeight: 700 }}>
            Reassign Portal Access Role
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          {selectedUser && (
            <Box sx={{ pt: 1.5 }}>
              <Typography variant="body2" sx={{ mb: 3 }}>
                Adjust portal permissions and access authorization for employee <strong>{selectedUser.employeeName}</strong>.
              </Typography>

              <FormControl fullWidth size="small">
                <InputLabel>Security Group Role</InputLabel>
                <Select value={newRole} label="Security Group Role" onChange={(e) => setNewRole(e.target.value)}>
                  <MenuItem value="EMPLOYEE">Regular Employee</MenuItem>
                  <MenuItem value="HR">HR Coordinator</MenuItem>
                  <MenuItem value="FINANCE_PREPARER">Finance Preparer</MenuItem>
                  <MenuItem value="HOSPITAL">Approved Hospital Staff</MenuItem>
                  <MenuItem value="ADMIN">System Administrator</MenuItem>
                </Select>
              </FormControl>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC', borderTop: '1px solid #E2E8F0' }}>
          <Button variant="outlined" color="primary" onClick={() => setRoleModal(false)} size="small">
            Cancel
          </Button>
          <Button variant="contained" color="secondary" onClick={handleSaveRole} size="small">
            Reassign Role
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 4. ACCESS CONTROL / ROLE MANAGEMENT PERMISSIONS MATRIX ───────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const AccessControlPage = () => {
  const permissionsMatrix = [
    { module: 'Request Health Checkup Vouchers', employee: true, hr: true, finance: true, hospital: false, admin: true },
    { module: 'Reimbursement Claims File Uploader', employee: true, hr: true, finance: true, hospital: false, admin: true },
    { module: 'Checkup Applications Verification Audit', employee: false, hr: true, finance: false, hospital: false, admin: true },
    { module: 'Auditor Reimbursements Bill Ledger Calculation', employee: false, hr: false, finance: true, hospital: false, admin: true },
    { module: 'Empanelled Hospital Network Directory Master', employee: false, hr: false, finance: false, hospital: false, admin: true },
    { module: 'Patient Admissions Eligibility Checker & Verification', employee: false, hr: false, finance: false, hospital: true, admin: true },
    { module: 'Diagnostics Medical PDF Reports Uploading', employee: false, hr: false, finance: false, hospital: true, admin: true },
    { module: 'Onboard Single / Bulk Employees Accounts Creation', employee: false, hr: false, finance: false, hospital: false, admin: true },
  ];

  return (
    <DashboardLayout title="Access Control & Security Policy Matrix">
      <Card variant="outlined">
        <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 1.5, borderBottom: '2px solid #0056B3', display: 'flex', alignItems: 'center', gap: 1 }}>
          <Shield sx={{ fontSize: 18 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
            RITES Security Group Permission Access Map
          </Typography>
        </Box>
        <TableContainer component={Paper} elevation={0}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#F4F6F7' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, py: 1.2 }}>Module Feature</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, py: 1.2 }}>Employee</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, py: 1.2 }}>HR Admin</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, py: 1.2 }}>Finance</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, py: 1.2 }}>Hospital Staff</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, py: 1.2 }}>SysAdmin</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {permissionsMatrix.map((item, idx) => (
                <TableRow key={idx} hover>
                  <TableCell sx={{ fontWeight: 700, py: 1.2 }}>{item.module}</TableCell>
                  <TableCell align="center">
                    <Chip label={item.employee ? 'Allowed' : 'Denied'} size="small" color={item.employee ? 'success' : 'default'} sx={{ fontSize: '0.58rem', height: 16 }} />
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={item.hr ? 'Allowed' : 'Denied'} size="small" color={item.hr ? 'success' : 'default'} sx={{ fontSize: '0.58rem', height: 16 }} />
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={item.finance ? 'Allowed' : 'Denied'} size="small" color={item.finance ? 'success' : 'default'} sx={{ fontSize: '0.58rem', height: 16 }} />
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={item.hospital ? 'Allowed' : 'Denied'} size="small" color={item.hospital ? 'success' : 'default'} sx={{ fontSize: '0.58rem', height: 16 }} />
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={item.admin ? 'Super' : 'Denied'} size="small" color={item.admin ? 'secondary' : 'default'} sx={{ fontSize: '0.58rem', height: 16 }} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </DashboardLayout>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ── 5. FIRST LOGIN FORCED PASSWORD RESET & PROFILE SETUP WIZARD ─────────────
// ─────────────────────────────────────────────────────────────────────────────
export const FirstLoginWizardPage = () => {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);

  // User & Profile States
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [address, setAddress] = useState('');

  // Emergency Contact States
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyRelation, setEmergencyRelation] = useState('Spouse');
  const [emergencyPhone, setEmergencyPhone] = useState('');

  // Dependants States
  const [dependants, setDependants] = useState([]);
  const [depName, setDepName] = useState('');
  const [depRel, setDepRel] = useState('Spouse');
  const [depDob, setDepDob] = useState('');
  const [depGender, setDepGender] = useState('Male');

  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' });
  const [loading, setLoading] = useState(false);

  const steps = [
    'Change Password',
    'Personal Profile',
    'Emergency Contact',
    'Add Dependants'
  ];

  // Load existing details on mount
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await authService.getCurrentUser();
        if (data?.employeeDetails) {
          setEmail(data.employeeDetails.email || '');
          setPhone(data.employeeDetails.phoneNo || '');
          setDob(data.employeeDetails.dob || '');
          setGender(data.employeeDetails.gender || 'Male');
          setBloodGroup(data.employeeDetails.bloodGroup || 'O+');
          setAddress(data.employeeDetails.address || '');
          
          if (data.employeeDetails.emergencyContact && data.employeeDetails.emergencyContact.length > 0) {
            setEmergencyName(data.employeeDetails.emergencyContact[0].name || '');
            setEmergencyRelation(data.employeeDetails.emergencyContact[0].relation || 'Spouse');
            setEmergencyPhone(data.employeeDetails.emergencyContact[0].phoneNo || '');
          }
          
          if (data.employeeDetails.dependantDetails && data.employeeDetails.dependantDetails.length > 0) {
            setDependants(data.employeeDetails.dependantDetails.map(d => ({
              name: d.name,
              relation: d.relation || d.relationship || 'Spouse',
              dob: d.dob || '',
              gender: d.gender || 'Male'
            })));
          }
        }
      } catch (err) {
        console.error('Error fetching current user in wizard:', err);
      }
    };
    fetchUser();
  }, []);

  const handleNext = () => {
    // Step 1: Password Validation
    if (activeStep === 0) {
      if (!newPassword || newPassword.length < 8) {
        setToast({ open: true, msg: 'Password must be at least 8 characters long.', severity: 'error' });
        return;
      }
      if (newPassword !== confirmPassword) {
        setToast({ open: true, msg: 'Passwords do not match. Please verify.', severity: 'error' });
        return;
      }
    }

    // Step 2: Personal Profile Validation
    if (activeStep === 1) {
      if (!phone.trim()) {
        setToast({ open: true, msg: 'Please provide a valid phone number.', severity: 'error' });
        return;
      }
      if (!dob) {
        setToast({ open: true, msg: 'Please select your Date of Birth.', severity: 'error' });
        return;
      }
      if (!gender) {
        setToast({ open: true, msg: 'Please select your gender.', severity: 'error' });
        return;
      }
      if (!bloodGroup) {
        setToast({ open: true, msg: 'Please select your blood group.', severity: 'error' });
        return;
      }
      if (!address.trim()) {
        setToast({ open: true, msg: 'Please provide your home address.', severity: 'error' });
        return;
      }
    }

    // Step 3: Emergency Contact Validation
    if (activeStep === 2) {
      if (!emergencyName.trim()) {
        setToast({ open: true, msg: 'Please enter emergency contact name.', severity: 'error' });
        return;
      }
      if (!emergencyRelation) {
        setToast({ open: true, msg: 'Please select relationship to emergency contact.', severity: 'error' });
        return;
      }
      if (!emergencyPhone.trim()) {
        setToast({ open: true, msg: 'Please enter emergency contact phone number.', severity: 'error' });
        return;
      }
    }

    // Finalize on last step
    if (activeStep === steps.length - 1) {
      handleFinalizeSetup();
      return;
    }

    setActiveStep((prev) => prev + 1);
  };

  const handleAddDependant = () => {
    if (!depName.trim()) {
      setToast({ open: true, msg: 'Please enter family member name.', severity: 'error' });
      return;
    }
    if (!depDob) {
      setToast({ open: true, msg: 'Please enter family member date of birth.', severity: 'error' });
      return;
    }
    setDependants([...dependants, { name: depName, relation: depRel, dob: depDob, gender: depGender }]);
    setDepName('');
    setDepDob('');
    setDepGender('Male');
    setDepRel('Spouse');
  };

  const handleRemoveDependant = (idx) => {
    setDependants(dependants.filter((_, i) => i !== idx));
  };

  const handleFinalizeSetup = async () => {
    setLoading(true);
    try {
      const payload = {
        username: authService.getUsername(),
        newPassword,
        email,
        phone,
        dob,
        gender,
        bloodGroup,
        address,
        emergencyContact: [{ name: emergencyName, relation: emergencyRelation, phoneNo: emergencyPhone }],
        dependants,
        medicalHistory: ['Completed initial enrollment healthcare wizard']
      };

      await authService.completeFirstLogin(payload);
      
      // Update first login state to enable entry
      localStorage.setItem('hc_firstLogin', 'false');
      
      setToast({ open: true, msg: 'Profile finalized successfully! Redirecting...', severity: 'success' });
      
      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1500);

    } catch (err) {
      console.error('Finalize onboarding failed:', err);
      setToast({ 
        open: true, 
        msg: err.response?.data?.message || 'Failed to complete onboarding workflow. Please try again.', 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: '#F8FAFC',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 2, md: 4 },
        fontFamily: '"IBM Plex Sans", sans-serif',
      }}
    >
      <Box sx={{ mb: 4 }}>
        <CompanyLogo size="large" variant="full" />
      </Box>

      <Card variant="outlined" sx={{ width: '100%', maxWidth: '700px', borderRadius: 3, boxShadow: '0 10px 35px rgba(10, 61, 98, 0.06)' }}>
        <Box sx={{ bgcolor: '#0A3D62', color: '#fff', p: 3, borderBottom: '3px solid #17A589', textAlign: 'center' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '0.6px', textTransform: 'uppercase' }}>
            FIRST-TIME LOGIN SECURITY & ONBOARDING
          </Typography>
          <Typography variant="caption" sx={{ color: '#E2E8F0', display: 'block', mt: 0.75, fontSize: '0.78rem' }}>
            Establish access credentials & set up your corporate healthcare master profile.
          </Typography>
        </Box>

        <Box sx={{ width: '100%', py: 3.5, px: 2, borderBottom: '1px solid #E2E8F0', bgcolor: '#F8FAFC' }}>
          <Stepper activeStep={activeStep} alternativeLabel size="small">
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0A3D62' }}>{label}</span>
                </StepLabel>
              </Step>
            ))}
          </Stepper>
        </Box>

        <CardContent sx={{ p: { xs: 3, sm: 5 } }}>
          {/* STEP 1: PASSWORD RESET */}
          {activeStep === 0 && (
            <Box>
              <Alert severity="warning" sx={{ mb: 4, borderRadius: 2, fontSize: '0.78rem' }}>
                Your employee account is currently secured with a temporary system-generated password. For IT compliance and account protection, you must choose a secure personal password now.
              </Alert>

              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <TextField
                    label="Choose New Password"
                    type="password"
                    fullWidth
                    size="medium"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    helperText="Minimum length: 8 characters"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <VpnKey sx={{ color: '#0A3D62', fontSize: 20 }} />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Confirm New Password"
                    type="password"
                    fullWidth
                    size="medium"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockReset sx={{ color: '#0A3D62', fontSize: 20 }} />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>
              </Grid>
            </Box>
          )}

          {/* STEP 2: PERSONAL PROFILE */}
          {activeStep === 1 && (
            <Box>
              <Typography variant="subtitle2" color="#0A3D62" sx={{ fontWeight: 700, mb: 3, borderBottom: '1px solid #E2E8F0', pb: 1, fontSize: '0.9rem' }}>
                Employee Information details
              </Typography>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Official Email Address"
                    type="email"
                    fullWidth
                    size="small"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    helperText="For official communications"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Mobile Number"
                    fullWidth
                    size="small"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    helperText="For emergency and contact alerts"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    type="date"
                    label="Date of Birth"
                    fullWidth
                    size="small"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    required
                    slotProps={{
                      inputLabel: {
                        shrink: true,
                      },
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Gender</InputLabel>
                    <Select value={gender} label="Gender" onChange={(e) => setGender(e.target.value)}>
                      <MenuItem value="Male">Male</MenuItem>
                      <MenuItem value="Female">Female</MenuItem>
                      <MenuItem value="Other">Other</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Blood Group</InputLabel>
                    <Select value={bloodGroup} label="Blood Group" onChange={(e) => setBloodGroup(e.target.value)}>
                      <MenuItem value="A+">A+</MenuItem>
                      <MenuItem value="A-">A-</MenuItem>
                      <MenuItem value="B+">B+</MenuItem>
                      <MenuItem value="B-">B-</MenuItem>
                      <MenuItem value="AB+">AB+</MenuItem>
                      <MenuItem value="AB-">AB-</MenuItem>
                      <MenuItem value="O+">O+</MenuItem>
                      <MenuItem value="O-">O-</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Residential Address"
                    multiline
                    rows={2}
                    fullWidth
                    size="small"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  />
                </Grid>
              </Grid>
            </Box>
          )}

          {/* STEP 3: EMERGENCY CONTACT */}
          {activeStep === 2 && (
            <Box>
              <Typography variant="subtitle2" color="#0A3D62" sx={{ fontWeight: 700, mb: 3, borderBottom: '1px solid #E2E8F0', pb: 1, fontSize: '0.9rem' }}>
                Primary Emergency Contact Profile
              </Typography>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Contact Full Name"
                    fullWidth
                    size="small"
                    value={emergencyName}
                    onChange={(e) => setEmergencyName(e.target.value)}
                    required
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Relationship</InputLabel>
                    <Select value={emergencyRelation} label="Relationship" onChange={(e) => setEmergencyRelation(e.target.value)}>
                      <MenuItem value="Spouse">Spouse</MenuItem>
                      <MenuItem value="Father">Father</MenuItem>
                      <MenuItem value="Mother">Mother</MenuItem>
                      <MenuItem value="Brother">Brother</MenuItem>
                      <MenuItem value="Sister">Sister</MenuItem>
                      <MenuItem value="Daughter">Daughter</MenuItem>
                      <MenuItem value="Son">Son</MenuItem>
                      <MenuItem value="Friend">Friend</MenuItem>
                      <MenuItem value="Other">Other</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Contact Phone Number"
                    fullWidth
                    size="small"
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    required
                  />
                </Grid>
              </Grid>
            </Box>
          )}

          {/* STEP 4: DEPENDANTS LIST */}
          {activeStep === 3 && (
            <Box>
              <Alert severity="info" sx={{ mb: 3.5, borderRadius: 2, fontSize: '0.78rem' }}>
                Add your legal family dependants. Onboarded dependants will instantly qualify for cashless executive medical appointments under RITES healthcare policies.
              </Alert>

              <Typography variant="subtitle2" color="#0A3D62" sx={{ fontWeight: 700, mb: 2, fontSize: '0.9rem' }}>
                Empanell Family Member Details
              </Typography>
              <Grid container spacing={2} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={4}>
                  <TextField label="Full Name" size="small" fullWidth value={depName} onChange={(e) => setDepName(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={2.5}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Relation</InputLabel>
                    <Select value={depRel} label="Relation" onChange={(e) => setDepRel(e.target.value)}>
                      <MenuItem value="Spouse">Spouse</MenuItem>
                      <MenuItem value="Son">Son</MenuItem>
                      <MenuItem value="Daughter">Daughter</MenuItem>
                      <MenuItem value="Father">Father</MenuItem>
                      <MenuItem value="Mother">Mother</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={3.5}>
                  <TextField 
                    type="date" 
                    label="Date of Birth" 
                    size="small" 
                    fullWidth 
                    value={depDob} 
                    onChange={(e) => setDepDob(e.target.value)} 
                    slotProps={{
                      inputLabel: {
                        shrink: true,
                      },
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={2}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Gender</InputLabel>
                    <Select value={depGender} label="Gender" onChange={(e) => setDepGender(e.target.value)}>
                      <MenuItem value="Male">Male</MenuItem>
                      <MenuItem value="Female">Female</MenuItem>
                      <MenuItem value="Other">Other</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Button variant="contained" color="secondary" size="small" onClick={handleAddDependant} sx={{ py: 0.8, px: 3, fontWeight: 700 }}>
                    + Add Family Member
                  </Button>
                </Grid>
              </Grid>

              {dependants.length > 0 && (
                <TableContainer component={Paper} variant="outlined" sx={{ border: '1px solid #E2E8F0', borderRadius: 2, maxHeight: '220px' }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, py: 1, color: '#0A3D62' }}>Name</TableCell>
                        <TableCell sx={{ fontWeight: 700, py: 1, color: '#0A3D62' }}>Relation</TableCell>
                        <TableCell sx={{ fontWeight: 700, py: 1, color: '#0A3D62' }}>Date of Birth</TableCell>
                        <TableCell sx={{ fontWeight: 700, py: 1, color: '#0A3D62' }}>Gender</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, py: 1, color: '#0A3D62' }}>Action</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {dependants.map((dep, idx) => (
                        <TableRow key={idx} hover>
                          <TableCell sx={{ py: 1, fontWeight: 600 }}>{dep.name}</TableCell>
                          <TableCell sx={{ py: 1 }}>{dep.relation}</TableCell>
                          <TableCell sx={{ py: 1 }}>{dep.dob}</TableCell>
                          <TableCell sx={{ py: 1 }}>{dep.gender}</TableCell>
                          <TableCell align="center" sx={{ py: 1 }}>
                            <Button 
                              variant="outlined" 
                              color="error" 
                              size="small" 
                              onClick={() => handleRemoveDependant(idx)}
                              sx={{ 
                                textTransform: 'capitalize', 
                                py: 0.25, 
                                px: 1, 
                                minWidth: 0, 
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                borderRadius: 1
                              }}
                            >
                              Remove
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          )}

          <Divider sx={{ my: 4.5 }} />

          {/* Action Navigation Buttons */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Button
              variant="outlined"
              color="primary"
              onClick={() => setActiveStep((prev) => Math.max(0, prev - 1))}
              disabled={activeStep === 0 || loading}
              size="medium"
              sx={{ px: 3, borderRadius: 1.5, fontWeight: 700 }}
            >
              Previous Step
            </Button>
            <Button
              variant="contained"
              color="secondary"
              onClick={handleNext}
              disabled={loading}
              startIcon={loading && <CircularProgress size={16} color="inherit" />}
              size="medium"
              sx={{ 
                px: 4, 
                borderRadius: 1.5, 
                fontWeight: 700,
                background: 'linear-gradient(135deg, #0A3D62 0%, #17A589 100%)',
                boxShadow: '0 4px 12px rgba(10,61,98,0.15)',
                transition: 'all 0.25s ease',
                '&:hover': {
                  background: 'linear-gradient(135deg, #061E30 0%, #0E6655 100%)',
                }
              }}
            >
              {activeStep === steps.length - 1 ? (loading ? 'Saving Setup...' : 'Finalize Profile') : 'Next Step'}
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Snackbar open={toast.open} autoHideDuration={5000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })} sx={{ borderRadius: 2, boxShadow: '0 4px 15px rgba(0,0,0,0.15)' }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
};


// ─────────────────────────────────────────────────────────────────────────────
// ── 7. EHC REPORTS & EXPORTS PAGE ────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export const EHCReportsPage = () => {
  const [filterYear, setFilterYear] = useState('');
  const [filterEmpId, setFilterEmpId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Active filters applied to the preview and query
  const [activeYear, setActiveYear] = useState('');
  const [activeEmpId, setActiveEmpId] = useState('');
  const [activeStatus, setActiveStatus] = useState('');

  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, sentToSap: 0, paid: 0 });
  const [previewRecords, setPreviewRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' });

  const fetchReportData = async (y, emp, stat) => {
    setLoading(true);
    try {
      const params = {};
      if (y) params.year = y;
      if (emp) params.employeeId = emp;
      if (stat) params.status = stat;

      const [statsRes, previewRes] = await Promise.all([
        apiClient.get('/api/admin/reports/ehc-summary-stats', { params }),
        apiClient.get('/api/admin/reports/ehc-preview', { params })
      ]);

      setStats(statsRes.data);
      setPreviewRecords(previewRes.data);
    } catch (err) {
      console.error('Error fetching EHC report data:', err);
      setToast({ open: true, msg: 'Error loading report preview and statistics.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Load initial data on mount (no filters applied yet)
  useEffect(() => {
    fetchReportData('', '', '');
  }, []);

  const handleApplyFilters = () => {
    setActiveYear(filterYear);
    setActiveEmpId(filterEmpId);
    setActiveStatus(filterStatus);
    fetchReportData(filterYear, filterEmpId, filterStatus);
    setToast({ open: true, msg: 'Filters successfully applied to preview data.', severity: 'success' });
  };

  const handleDownloadExcel = async () => {
    setExporting(true);
    try {
      const params = {};
      if (activeYear) params.year = activeYear;
      if (activeEmpId) params.employeeId = activeEmpId;
      if (activeStatus) params.status = activeStatus;

      const response = await apiClient.get('/api/admin/reports/ehc-export', {
        params,
        responseType: 'blob',
      });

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
        const HH = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        const SS = String(d.getSeconds()).padStart(2, '0');
        filename = `EHC_Report_${YYYY}${MM}${DD}_${HH}${mm}${SS}.xlsx`;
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
      setToast({ open: true, msg: 'Failed to generate and download Excel export.', severity: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const getFriendlyEhcStatus = (rawStatus) => {
    const s = String(rawStatus || '').toUpperCase();
    const map = {
      'REQUEST_RAISED': 'Request Raised',
      'HR_APPROVED': 'HR Approved',
      'WAITING_DOCUMENT_UPLOAD': 'Awaiting Document Upload',
      'DOCUMENTS_SUBMITTED': 'Documents Submitted',
      'HR_DOCUMENT_VERIFIED': 'HR Document Verified',
      'FINANCE_REVIEW_PENDING': 'Finance Review Pending',
      'VOUCHER_GENERATED': 'Voucher Generated',
      'SENT_TO_SAP': 'Sent to SAP',
      'PAID': 'Paid',
      'HR_REJECTED': 'HR Rejected',
      'EMPLOYEE_CLARIFICATION_REQUIRED': 'Clarification Required'
    };
    return map[s] || rawStatus;
  };

  const getStatusChipColor = (rawStatus) => {
    const s = String(rawStatus || '').toUpperCase();
    if (s === 'PAID') return { bg: '#E8F8F5', color: '#117A65' };
    if (s === 'SENT_TO_SAP') return { bg: '#EAF2F8', color: '#2471A3' };
    if (s === 'HR_REJECTED') return { bg: '#FDEDEC', color: '#C0392B' };
    if (s === 'VOUCHER_GENERATED' || s === 'HR_APPROVED' || s === 'APPROVED') return { bg: '#FEF9E7', color: '#D4AC0D' };
    return { bg: '#F2F4F4', color: '#5D6D7E' };
  };

  return (
    <DashboardLayout title="Administrative Reports & Utilities">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        
        {/* Page Header banner block */}
        <Box sx={{ background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', borderRadius: 3, p: 3.5, color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Administrative Reports & Utilities</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
            Generate, filter and export Executive Health Checkup reports. Adjust filters below to inspect summary metrics and audit records before downloading the spreadsheet.
          </Typography>
        </Box>

        {/* Filters Panel Card */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', p: 3, background: '#fff' }}>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} sm={3}>
              <FormControl fullWidth size="small">
                <InputLabel>EHC Year</InputLabel>
                <Select
                  value={filterYear}
                  label="EHC Year"
                  onChange={(e) => setFilterYear(e.target.value)}
                >
                  <MenuItem value="">All Years</MenuItem>
                  <MenuItem value="2024">2024</MenuItem>
                  <MenuItem value="2025">2025</MenuItem>
                  <MenuItem value="2026">2026</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Latest Status</InputLabel>
                <Select
                  value={filterStatus}
                  label="Latest Status"
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <MenuItem value="">All Statuses</MenuItem>
                  <MenuItem value="REQUEST_RAISED">Request Raised</MenuItem>
                  <MenuItem value="HR_APPROVED">HR Approved</MenuItem>
                  <MenuItem value="WAITING_DOCUMENT_UPLOAD">Waiting Document Upload</MenuItem>
                  <MenuItem value="DOCUMENTS_SUBMITTED">Documents Submitted</MenuItem>
                  <MenuItem value="HR_DOCUMENT_VERIFIED">HR Document Verified</MenuItem>
                  <MenuItem value="FINANCE_REVIEW_PENDING">Finance Review Pending</MenuItem>
                  <MenuItem value="VOUCHER_GENERATED">Voucher Generated</MenuItem>
                  <MenuItem value="SENT_TO_SAP">Sent to SAP</MenuItem>
                  <MenuItem value="PAID">Paid</MenuItem>
                  <MenuItem value="HR_REJECTED">HR Rejected</MenuItem>
                  <MenuItem value="EMPLOYEE_CLARIFICATION_REQUIRED">Clarification Required</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                size="small"
                label="Employee ID"
                placeholder="e.g. EMP001"
                value={filterEmpId}
                onChange={(e) => setFilterEmpId(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={3}>
              <Button
                fullWidth
                variant="contained"
                onClick={handleApplyFilters}
                disabled={loading}
                sx={{ 
                  bgcolor: '#1E8449', 
                  '&:hover': { bgcolor: '#196F3D' }, 
                  textTransform: 'none', 
                  fontWeight: 700, 
                  py: 1,
                  borderRadius: 2
                }}
              >
                Apply Filters
              </Button>
            </Grid>
          </Grid>
        </Card>

        {/* Summary Preview Section */}
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36', mb: 2 }}>
            Summary Preview
          </Typography>
          <Grid container spacing={2.5}>
            {[
              { label: 'Total Requests', count: stats.total, border: '#0A3D62' },
              { label: 'Pending', count: stats.pending, border: '#D4AC0D' },
              { label: 'Approved', count: stats.approved, border: '#2980B9' },
              { label: 'Sent To SAP', count: stats.sentToSap, border: '#2471A3' },
              { label: 'Paid', count: stats.paid, border: '#117A65' }
            ].map((card, i) => (
              <Grid item xs={12} sm={2.4} key={i}>
                <Card variant="outlined" sx={{ borderRadius: 2.5, borderLeft: `5px solid ${card.border}`, borderColor: 'rgba(0,0,0,0.06)' }}>
                  <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase' }}>
                      {card.label}
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 800, color: card.border, mt: 0.5 }}>
                      {loading ? <CircularProgress size={20} color="inherit" /> : card.count}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* Recent Matching Records Table */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', background: '#fff', p: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36', mb: 2 }}>
            Recent Matching Records
          </Typography>

          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 2.5 }}>
            <Table>
              <TableHead sx={{ bgcolor: '#F9FAFB' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Employee ID</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Employee Name</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Claim ID</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Current Status</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Last Updated</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={24} sx={{ mr: 1.5 }} /> Loading preview rows...
                    </TableCell>
                  </TableRow>
                ) : previewRecords.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                      No matching records found.
                    </TableCell>
                  </TableRow>
                ) : (
                  previewRecords.map((row, idx) => {
                    const statusChip = getStatusChipColor(row.request_status);
                    return (
                      <TableRow key={idx} hover>
                        <TableCell sx={{ fontWeight: 700, color: '#2C3E50' }}>{row.employee_id.toUpperCase()}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{row.employee_name}</TableCell>
                        <TableCell sx={{ fontWeight: 500 }}>{row.claim_id || 'N/A'}</TableCell>
                        <TableCell>
                          <Chip 
                            label={getFriendlyEhcStatus(row.request_status)} 
                            size="small" 
                            sx={{ bgcolor: statusChip.bg, color: statusChip.color, fontWeight: 700 }} 
                          />
                        </TableCell>
                        <TableCell>
                          {row.updated_at ? new Date(row.updated_at).toLocaleString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: false
                          }).replace(',', '') : 'N/A'}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Download Button container */}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3.5 }}>
            <Button
              variant="contained"
              disabled={exporting || loading}
              onClick={handleDownloadExcel}
              startIcon={exporting ? <CircularProgress size={18} color="inherit" /> : <FileDownload />}
              sx={{ 
                bgcolor: '#0A3D62', 
                '&:hover': { bgcolor: '#072b47' }, 
                textTransform: 'none', 
                fontWeight: 700, 
                px: 4,
                py: 1.2,
                borderRadius: 2
              }}
            >
              {exporting ? 'Generating Report...' : 'Download EHC Excel'}
            </Button>
          </Box>
        </Card>

      </Box>

      {/* Snackbar feedback */}
      <Snackbar open={toast.open} autoHideDuration={5000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })} sx={{ borderRadius: 2, boxShadow: '0 4px 15px rgba(0,0,0,0.15)' }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};
