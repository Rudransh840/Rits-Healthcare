import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  Typography,
  Box,
  TextField,
  Button,
  Avatar,
  Tabs,
  Tab,
  Paper,
  Divider,
  IconButton,
  Alert,
  CircularProgress,
  Snackbar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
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
} from '@mui/material';
import {
  Person,
  People,
  LocalHospital,
  Save,
  Edit,
  AddCircle,
  Delete,
  Warning,
  Security,
  Key,
  Close,
} from '@mui/icons-material';
import { useLocation } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiClient } from '../services/authService';

const ProfilePage = () => {
  const location = useLocation();

  const [activeTab, setActiveTab] = useState(() => {
    if (location.state && typeof location.state.activeTab === 'number') {
      return location.state.activeTab;
    }
    return 0;
  });

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);

  // Sync tab active state with navigation triggers
  useEffect(() => {
    if (location.state && typeof location.state.activeTab === 'number') {
      setActiveTab(location.state.activeTab);
    }
  }, [location.state]);
  
  // Tab Edit States
  const [isEditingInfo, setIsEditingInfo] = useState(false);
  const [isEditingEmerg, setIsEditingEmerg] = useState(false);

  // Emergency Contact States
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyRelation, setEmergencyRelation] = useState('Spouse');
  const [emergencyPhone, setEmergencyPhone] = useState('');

  // Dependant States (Add/Edit Dialog)
  const [depDialogOpen, setDepDialogOpen] = useState(false);
  const [isEditingDep, setIsEditingDep] = useState(false);
  const [currentDep, setCurrentDep] = useState({
    id: null,
    name: '',
    relation: 'Spouse',
    dob: '',
    gender: 'Male',
    blood_group: 'O+',
    mobile: ''
  });

  // Security Tab States
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Toast States
  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' });

  const fetchProfile = async () => {
    try {
      const res = await apiClient.get('/api/auth/me');
      const details = res.data.employeeDetails;
      setProfile(details);
      
      // Populate emergency contact details
      if (details.emergencyContact && details.emergencyContact.length > 0) {
        setEmergencyName(details.emergencyContact[0].name || '');
        setEmergencyRelation(details.emergencyContact[0].relation || 'Spouse');
        setEmergencyPhone(details.emergencyContact[0].phoneNo || '');
      }
    } catch (apiErr) {
      console.error('Failed to load profile:', apiErr);
      setToast({ open: true, msg: 'Failed to load your profile. Please refresh the page.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChangeInfo = (e) => {
    const { name, value } = e.target;
    setProfile(p => ({ ...p, [name]: value }));
  };

  // Save Tab 0: Personal Information
  const handleSaveInfo = async () => {
    let trimmedIntercom = null;
    if (profile.intercomNumber !== undefined && profile.intercomNumber !== null) {
      trimmedIntercom = String(profile.intercomNumber).trim();
      if (trimmedIntercom !== '') {
        if (!/^\d+$/.test(trimmedIntercom)) {
          setToast({ open: true, msg: 'Intercom Number must contain only digits.', severity: 'error' });
          return;
        }
        if (trimmedIntercom.length > 20) {
          setToast({ open: true, msg: 'Intercom Number cannot exceed 20 characters.', severity: 'error' });
          return;
        }
      }
    }

    try {
      const payload = {
        phone: profile.phoneNo,
        address: profile.correspondenceAddress || profile.permanentAddress,
        bloodGroup: profile.bloodGroup,
        emergencyContact: profile.emergencyContact,
        intercomNumber: trimmedIntercom
      };
      await apiClient.put('/api/employees/profile', payload);
      setToast({ open: true, msg: 'Personal information details updated successfully.', severity: 'success' });
      setIsEditingInfo(false);
      fetchProfile();
    } catch (err) {
      console.error(err);
      setToast({ open: true, msg: 'Failed to update profile information.', severity: 'error' });
    }
  };

  // Save Tab 1: Emergency Contact
  const handleSaveEmerg = async () => {
    try {
      const payload = {
        phone: profile.phoneNo,
        address: profile.correspondenceAddress || profile.permanentAddress,
        bloodGroup: profile.bloodGroup,
        emergencyContact: [
          {
            name: emergencyName,
            relation: emergencyRelation,
            phoneNo: emergencyPhone
          }
        ],
        intercomNumber: profile.intercomNumber !== undefined && profile.intercomNumber !== null ? String(profile.intercomNumber).trim() : null
      };
      await apiClient.put('/api/employees/profile', payload);
      setToast({ open: true, msg: 'Emergency contact records saved successfully.', severity: 'success' });
      setIsEditingEmerg(false);
      fetchProfile();
    } catch (err) {
      console.error(err);
      setToast({ open: true, msg: 'Failed to update emergency contact details.', severity: 'error' });
    }
  };

  // Tab 2: Add/Edit Dependant Submit
  const handleDepSubmit = async () => {
    if (!currentDep.name.trim()) {
      setToast({ open: true, msg: 'Please enter family member name.', severity: 'error' });
      return;
    }
    if (!currentDep.dob) {
      setToast({ open: true, msg: 'Please select Date of Birth.', severity: 'error' });
      return;
    }
    try {
      if (isEditingDep) {
        // Edit dependant
        await apiClient.put(`/api/employees/dependants/${currentDep.id}`, {
          name: currentDep.name,
          relationship: currentDep.relation,
          dob: currentDep.dob,
          gender: currentDep.gender,
          blood_group: currentDep.blood_group,
          mobile: currentDep.mobile
        });
        setToast({ open: true, msg: 'Family member details updated successfully.', severity: 'success' });
      } else {
        // Add dependant
        await apiClient.post('/api/employees/dependants', {
          employee_id: profile.empNo,
          name: currentDep.name,
          relationship: currentDep.relation,
          dob: currentDep.dob,
          gender: currentDep.gender,
          blood_group: currentDep.blood_group,
          mobile: currentDep.mobile
        });
        setToast({ open: true, msg: 'Family member registered successfully.', severity: 'success' });
      }
      setDepDialogOpen(false);
      fetchProfile();
    } catch (err) {
      console.error(err);
      setToast({ open: true, msg: 'Failed to save family member details.', severity: 'error' });
    }
  };

  // Tab 2: Soft Delete Dependant
  const handleDepDelete = async (id) => {
    if (!window.confirm('Are you sure you want to remove this family member from your empanelled dependants list? This action preserves audit history.')) return;
    try {
      await apiClient.delete(`/api/employees/dependants/${id}`);
      setToast({ open: true, msg: 'Family member removed successfully.', severity: 'success' });
      fetchProfile();
    } catch (err) {
      console.error(err);
      setToast({ open: true, msg: 'Failed to remove family member.', severity: 'error' });
    }
  };

  // Tab 3: Security Password Change
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!oldPassword || !newPassword || !confirmPassword) {
      setToast({ open: true, msg: 'All security credentials are required.', severity: 'error' });
      return;
    }
    if (newPassword.length < 8) {
      setToast({ open: true, msg: 'New password must be at least 8 characters.', severity: 'error' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setToast({ open: true, msg: 'Confirm password mismatch.', severity: 'error' });
      return;
    }
    try {
      await apiClient.post('/api/auth/change-password', { oldPassword, newPassword });
      setToast({ open: true, msg: 'Password changed successfully.', severity: 'success' });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      console.error(err);
      setToast({ 
        open: true, 
        msg: err.response?.data?.message || 'Failed to update password. Please check your current password.', 
        severity: 'error' 
      });
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="My Healthcare Profile">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress /></Box>
      </DashboardLayout>
    );
  }

  const calculateAge = (dobString) => {
    if (!dobString) return 0;
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return 0;
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  };

  const age = profile?.dob ? calculateAge(profile.dob) : 0;

  return (
    <DashboardLayout title="My Healthcare Profile">
      <Grid container spacing={3}>
        {age >= 40 && (
          <Grid item xs={12}>
            <Alert
              severity="warning"
              variant="filled"
              icon={<Warning sx={{ fontSize: 22 }} />}
              sx={{
                borderRadius: '8px',
                fontWeight: 600,
                background: 'linear-gradient(135deg, #DD6B20 0%, #C05621 100%)',
                boxShadow: '0 4px 12px rgba(221, 107, 32, 0.2)',
                py: 1.5,
              }}
            >
              Mandatory Annual Medical Examination Notice: As per RITES Enterprise Medical Policy, all employees aged 40 and above are required to undergo a comprehensive health assessment. Please schedule your checkup or submit your latest report.
            </Alert>
          </Grid>
        )}
        
        {/* Header Profile Summary Card */}
        <Grid item xs={12}>
          <Card sx={{ background: '#fff', p: 3, border: '1px solid #E2E8F0', borderRadius: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                <Avatar sx={{ bgcolor: '#0A3D62', width: 74, height: 74, fontSize: '2rem', border: '3px solid #17A589' }}>
                  {profile?.name?.charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant="h5" sx={{ fontFamily: '"IBM Plex Serif", Georgia, serif', fontWeight: 700, color: '#0A3D62' }}>
                    {profile?.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Employee ID: {profile?.empNo?.toUpperCase()} | Designation: {profile?.designation ?? 'N/A'}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Card>
        </Grid>

        {/* Tab Selection */}
        <Grid item xs={12}>
          <Paper sx={{ width: '100%', bgcolor: 'background.paper', border: '1px solid #E2E8F0', borderRadius: 2 }}>
            <Tabs
              value={activeTab}
              onChange={(e, newVal) => {
                setActiveTab(newVal);
                setIsEditingInfo(false);
                setIsEditingEmerg(false);
              }}
              textColor="primary"
              indicatorColor="primary"
              variant="scrollable"
              scrollButtons="auto"
            >
              <Tab label="Personal Information" icon={<Person />} iconPosition="start" />
              <Tab label="Emergency Contact" icon={<LocalHospital />} iconPosition="start" />
              <Tab label="Family Members" icon={<People />} iconPosition="start" />
              <Tab label="Security" icon={<Security />} iconPosition="start" />
            </Tabs>
          </Paper>
        </Grid>

        {/* Tab Workspaces */}
        <Grid item xs={12}>
          {/* TAB 0: PERSONAL INFORMATION */}
          {activeTab === 0 && (
            <Card sx={{ background: '#fff', p: 3, border: '1px solid #E2E8F0', borderRadius: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="subtitle1" fontWeight={700} color="#0A3D62">
                  Personal Information Detail Files
                </Typography>
                {!isEditingInfo ? (
                  <Button variant="contained" startIcon={<Edit />} onClick={() => setIsEditingInfo(true)} sx={{ bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' } }}>
                    Edit Profile
                  </Button>
                ) : (
                  <Box sx={{ display: 'flex', gap: 1.5 }}>
                    <Button variant="outlined" onClick={() => setIsEditingInfo(false)}>Cancel</Button>
                    <Button variant="contained" startIcon={<Save />} onClick={handleSaveInfo} sx={{ bgcolor: '#17A589', '&:hover': { bgcolor: '#148F77' } }}>
                      Save Profile
                    </Button>
                  </Box>
                )}
              </Box>
              
              <Grid container spacing={3}>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Employee ID" value={profile?.empNo?.toUpperCase()} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Full Name" value={profile?.name} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Email Address" value={profile?.email} disabled size="small" /></Grid>
                
                <Grid item xs={12} sm={4}>
                  <TextField 
                    fullWidth 
                    label="Phone Number" 
                    name="phoneNo" 
                    value={profile?.phoneNo || ''} 
                    onChange={handleChangeInfo} 
                    disabled={!isEditingInfo} 
                    size="small" 
                  />
                </Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Date of Birth" value={profile?.dob || ''} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Gender" value={profile?.maleFemale || ''} disabled size="small" /></Grid>
                
                <Grid item xs={12} sm={4}>
                  <FormControl fullWidth size="small" disabled={!isEditingInfo}>
                    <InputLabel>Blood Group</InputLabel>
                    <Select name="bloodGroup" value={profile?.bloodGroup || 'O+'} label="Blood Group" onChange={handleChangeInfo}>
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
                <Grid item xs={12} sm={4}>
                  <TextField 
                    fullWidth 
                    label="Intercom Number" 
                    name="intercomNumber" 
                    value={profile?.intercomNumber ?? ''} 
                    onChange={handleChangeInfo} 
                    disabled={!isEditingInfo} 
                    size="small" 
                  />
                </Grid>
                <Grid item xs={12} sm={8}>
                  <TextField 
                    fullWidth 
                    label="Residential Correspondence Address" 
                    name="correspondenceAddress" 
                    value={profile?.correspondenceAddress || profile?.permanentAddress || ''} 
                    onChange={handleChangeInfo} 
                    disabled={!isEditingInfo} 
                    multiline 
                    rows={2} 
                    size="small" 
                  />
                </Grid>
              </Grid>

              <Divider sx={{ my: 4 }} />
              
              <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 3 }}>
                Enterprise Professional Master Records (EmpData)
              </Typography>
              <Grid container spacing={3} sx={{ bgcolor: '#F8FAFC', p: 1.5, borderRadius: 2 }}>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Designation" value={profile?.designation ?? 'N/A'} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Category" value={profile?.category ?? 'N/A'} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Grade" value={profile?.grade ?? 'N/A'} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Employment Placement" value={profile?.empType ?? 'N/A'} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Date of Joining" value={profile?.doj ?? 'N/A'} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Place of Posting" value={profile?.placeOfPosting ?? 'N/A'} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Intercom Number" value={profile?.intercomNumber ?? 'N/A'} disabled size="small" /></Grid>
              </Grid>
            </Card>
          )}

          {/* TAB 1: EMERGENCY CONTACT */}
          {activeTab === 1 && (
            <Card sx={{ background: '#fff', p: 3, border: '1px solid #E2E8F0', borderRadius: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="subtitle1" fontWeight={700} color="#0A3D62">
                  Emergency Contact Details
                </Typography>
                {!isEditingEmerg ? (
                  <Button variant="contained" startIcon={<Edit />} onClick={() => setIsEditingEmerg(true)} sx={{ bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' } }}>
                    Edit Emergency Contact
                  </Button>
                ) : (
                  <Box sx={{ display: 'flex', gap: 1.5 }}>
                    <Button variant="outlined" onClick={() => setIsEditingEmerg(false)}>Cancel</Button>
                    <Button variant="contained" startIcon={<Save />} onClick={handleSaveEmerg} sx={{ bgcolor: '#17A589', '&:hover': { bgcolor: '#148F77' } }}>
                      Save Contact
                    </Button>
                  </Box>
                )}
              </Box>

              <Grid container spacing={3}>
                <Grid item xs={12} sm={4}>
                  <TextField 
                    fullWidth 
                    label="Contact Name" 
                    value={emergencyName} 
                    onChange={(e) => setEmergencyName(e.target.value)} 
                    disabled={!isEditingEmerg} 
                    size="small" 
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <FormControl fullWidth size="small" disabled={!isEditingEmerg}>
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
                <Grid item xs={12} sm={4}>
                  <TextField 
                    fullWidth 
                    label="Contact Phone Number" 
                    value={emergencyPhone} 
                    onChange={(e) => setEmergencyPhone(e.target.value)} 
                    disabled={!isEditingEmerg} 
                    size="small" 
                  />
                </Grid>
              </Grid>
            </Card>
          )}

          {/* TAB 2: FAMILY MEMBERS MANAGEMENT */}
          {activeTab === 2 && (
            <Card sx={{ background: '#fff', p: 3, border: '1px solid #E2E8F0', borderRadius: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="subtitle1" fontWeight={700} color="#0A3D62">
                  Empanelled Family Dependants
                </Typography>
                <Button 
                  variant="contained" 
                  startIcon={<AddCircle />} 
                  onClick={() => {
                    setIsEditingDep(false);
                    setCurrentDep({
                      id: null,
                      name: '',
                      relation: 'Spouse',
                      dob: '',
                      gender: 'Male',
                      blood_group: 'O+',
                      mobile: ''
                    });
                    setDepDialogOpen(true);
                  }}
                  sx={{ bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' } }}
                >
                  + Add Family Member
                </Button>
              </Box>

              {(profile?.dependantDetails && profile.dependantDetails.length > 0) ? (
                <TableContainer component={Paper} variant="outlined" sx={{ border: '1px solid #E2E8F0', borderRadius: 2 }}>
                  <Table size="medium">
                    <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Name</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Relationship</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Date of Birth</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Gender</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Blood Group</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>Mobile Number</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, color: '#0A3D62' }}>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {profile.dependantDetails.map((dep) => (
                        <TableRow key={dep.id} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{dep.name}</TableCell>
                          <TableCell>{dep.relation || dep.relationship || 'Spouse'}</TableCell>
                          <TableCell>{dep.dob}</TableCell>
                          <TableCell>{dep.gender}</TableCell>
                          <TableCell>{dep.blood_group || 'N/A'}</TableCell>
                          <TableCell>{dep.mobile || 'N/A'}</TableCell>
                          <TableCell align="center">
                            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                              <IconButton 
                                size="small" 
                                color="primary" 
                                onClick={() => {
                                  setIsEditingDep(true);
                                  setCurrentDep({
                                    id: dep.id,
                                    name: dep.name,
                                    relation: dep.relation || 'Spouse',
                                    dob: dep.dob,
                                    gender: dep.gender || 'Male',
                                    blood_group: dep.blood_group || 'O+',
                                    mobile: dep.mobile || ''
                                  });
                                  setDepDialogOpen(true);
                                }}
                              >
                                <Edit sx={{ fontSize: 18 }} />
                              </IconButton>
                              <IconButton size="small" color="error" onClick={() => handleDepDelete(dep.id)}>
                                <Delete sx={{ fontSize: 18 }} />
                              </IconButton>
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <Alert severity="info" sx={{ borderRadius: 2 }}>
                  No empanelled family dependants found. Add your dependants to enable healthcare benefits.
                </Alert>
              )}
            </Card>
          )}

          {/* TAB 3: SECURITY CHANGE PASSWORD */}
          {activeTab === 3 && (
            <Card sx={{ background: '#fff', p: 3, border: '1px solid #E2E8F0', borderRadius: 2 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 3 }}>
                Security Settings & Credentials Reset
              </Typography>
              <Box component="form" onSubmit={handlePasswordChange} sx={{ maxWidth: '480px' }}>
                <Grid container spacing={2.5}>
                  <Grid item xs={12}>
                    <TextField 
                      fullWidth 
                      label="Current Access Password" 
                      type="password" 
                      value={oldPassword} 
                      onChange={(e) => setOldPassword(e.target.value)} 
                      required 
                      size="small" 
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField 
                      fullWidth 
                      label="New Access Password" 
                      type="password" 
                      value={newPassword} 
                      onChange={(e) => setNewPassword(e.target.value)} 
                      required 
                      size="small" 
                      helperText="Minimum length: 8 characters"
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField 
                      fullWidth 
                      label="Confirm New Password" 
                      type="password" 
                      value={confirmPassword} 
                      onChange={(e) => setConfirmPassword(e.target.value)} 
                      required 
                      size="small" 
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <Button 
                      type="submit" 
                      variant="contained" 
                      startIcon={<Key />} 
                      sx={{ bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' }, mt: 1 }}
                    >
                      Change Password
                    </Button>
                  </Grid>
                </Grid>
              </Box>
            </Card>
          )}
        </Grid>
      </Grid>

      {/* Dependant Add/Edit Dialog */}
      <Dialog 
        open={depDialogOpen} 
        onClose={() => setDepDialogOpen(false)} 
        maxWidth="sm" 
        fullWidth
        disableEnforceFocus
        aria-labelledby="dep-dialog-title"
      >
        <DialogTitle id="dep-dialog-title" sx={{ bgcolor: '#0A3D62', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{isEditingDep ? 'Edit Family Dependant' : 'Add Family Dependant'}</span>
          <IconButton onClick={() => setDepDialogOpen(false)} size="small" sx={{ color: '#fff' }}><Close /></IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 3, mt: 1 }}>
        <Grid xs={12} sx={{ mb: 2 }}>
          <Box sx={{ mt: 1 }}>
            <TextField
              fullWidth
              label="Full Name"
              size="small"
              value={currentDep.name}
              onChange={(e) => setCurrentDep({ ...currentDep, name: e.target.value })}
            />
          </Box>
        </Grid>
          <Grid container spacing={2.5}>
            <Grid xs={12} sm={4}>
              <FormControl fullWidth size="small">
                <InputLabel id="relationship-select-label">Relationship</InputLabel>
                <Select 
                  labelId="relationship-select-label"
                  id="relationship-select"
                  value={currentDep.relation} 
                  label="Relationship" 
                  onChange={(e) => setCurrentDep({ ...currentDep, relation: e.target.value })}
                >
                  <MenuItem value="Spouse">Spouse</MenuItem>
                  <MenuItem value="Son">Son</MenuItem>
                  <MenuItem value="Daughter">Daughter</MenuItem>
                  <MenuItem value="Father">Father</MenuItem>
                  <MenuItem value="Mother">Mother</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid xs={12} sm={4}>
              <TextField 
                type="date" 
                fullWidth 
                label="Date of Birth" 
                value={currentDep.dob} 
                onChange={(e) => setCurrentDep({ ...currentDep, dob: e.target.value })} 
                required 
                size="small" 
                slotProps={{
                  inputLabel: {
                    shrink: true,
                  },
                }}
              />
            </Grid>
            <Grid xs={12} sm={4}>
              <FormControl fullWidth size="small">
                <InputLabel id="gender-select-label">Gender</InputLabel>
                <Select 
                  labelId="gender-select-label"
                  id="gender-select"
                  value={currentDep.gender} 
                  label="Gender" 
                  onChange={(e) => setCurrentDep({ ...currentDep, gender: e.target.value })}
                >
                  <MenuItem value="Male">Male</MenuItem>
                  <MenuItem value="Female">Female</MenuItem>
                  <MenuItem value="Other">Other</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid xs={12} sm={4}>
              <FormControl fullWidth size="small">
                <InputLabel id="blood-group-select-label">Blood Group</InputLabel>
                <Select 
                  labelId="blood-group-select-label"
                  id="blood-group-select"
                  value={currentDep.blood_group} 
                  label="Blood Group" 
                  onChange={(e) => setCurrentDep({ ...currentDep, blood_group: e.target.value })}
                >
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
            <Grid xs={12} sm={4}>
              <TextField 
                fullWidth 
                label="Mobile Number" 
                value={currentDep.mobile} 
                onChange={(e) => setCurrentDep({ ...currentDep, mobile: e.target.value })} 
                size="small" 
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#F8FAFC' }}>
          <Button onClick={() => setDepDialogOpen(false)} variant="outlined">Cancel</Button>
          <Button onClick={handleDepSubmit} variant="contained" sx={{ bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' } }}>
            {isEditingDep ? 'Update Dependant' : 'Register Dependant'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar alerts */}
      <Snackbar open={toast.open} autoHideDuration={5000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })} sx={{ borderRadius: 2 }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

export default ProfilePage;
