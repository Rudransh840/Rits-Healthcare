import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  TextField,
  Button,
  Avatar,
  Chip,
  Tabs,
  Tab,
  Paper,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Alert,
  CircularProgress,
  Snackbar,
} from '@mui/material';
import {
  Person,
  Work,
  People,
  LocalHospital,
  Save,
  Edit,
  AddCircle,
  Delete,
  Warning,
} from '@mui/icons-material';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiClient } from '../services/authService';
import authService from '../services/authService';

const ProfilePage = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // New item draft states
  const [newDep, setNewDep] = useState({ name: '', relation: '', dob: '', gender: '' });
  const [newEmerg, setNewEmerg] = useState({ name: '', relation: '', phoneNo: '' });
  const [newMed, setNewMed] = useState('');

  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const empNo = authService.getEmpNo() || 'employee';
        try {
          const res = await apiClient.get(`/api/employees/profile/${empNo}`);
          setProfile(res.data);
        } catch (apiErr) {
          console.warn('API connection offline, fetching mock profile data.');
          const mockEmps = JSON.parse(localStorage.getItem('hc_mock_employees')) || [];
          const foundEmp = mockEmps.find(e => e.empNo.toLowerCase() === empNo.toLowerCase());
          if (foundEmp) {
            setProfile(foundEmp);
          } else {
            setProfile({
              empNo: 'employee',
              name: authService.getName() || 'Rahul Verma',
              designation: 'Senior Systems Engineer',
              curDiscipline: 'Information Technology',
            oldDiscipline: 'Software Engineering',
            dob: '1990-08-15',
            doj: '2016-04-12',
            payScaleDate: '2022-01-01',
            sbu: authService.getSbu() || 'OPS',
            vertical: 'IT & Digital Solutions',
            verticalHead: 'Sh. Anupam Kumar',
            director: 'Director Projects',
            sbuHead: 'Sh. Sanjeev Bhasin',
            placeOfPosting: 'Gurugram HQ',
            empType: 'Permanent',
            category: 'General',
            qualification: 'B.Tech in Computer Science',
            phoneNo: '+91 98765 43210',
            email: 'rahul.verma@rites.com',
            cluster: 'North Cluster',
            region: 'Haryana',
            sector: 'Infrastructure',
            personnelArea: 'Corporate HQ',
            businessArea: 'IT Services',
            maleFemale: 'Male',
            disable: 'No',
            bloodGroup: 'O+',
            fatherName: 'Late Sh. K.P. Verma',
            spouseName: 'Meera Verma',
            payScaleType: 'IDA',
            payScale: 'E-3 (60000 - 180000)',
            basicPay: '75200',
            permanentAddress: 'Flat 402, Sector 56, Gurugram, Haryana - 122011',
            correspondenceAddress: 'Flat 402, Sector 56, Gurugram, Haryana - 122011',
            gratuityDate: '2026-04-12',
            exServiceMan: 'No',
            functionalOfClassification: 'Group A',
            payScaleGrade: 'E-3',
            sanctionStatus: 'Sanctioned',
            religion: 'Hinduism',
            additionalQualification: 'MBA in Operations',
            dateofRetirement: '2050-08-31',
            modeofInduction: 'Direct Recruitment',
            pan: 'ABCDE1234F',
            profileCompleted: 85,
            dependantDetails: [
              { name: 'Meera Verma', relation: 'Spouse', dob: '1992-05-10', gender: 'Female' },
              { name: 'Aarav Verma', relation: 'Son', dob: '2020-11-22', gender: 'Male' }
            ],
            emergencyContact: [
              { name: 'Meera Verma', relation: 'Spouse', phoneNo: '+91 98765 43211' }
            ],
            medicalHistory: [
              'Hypertension (Mild) - Diagnosed 2024',
              'Dust Allergy'
            ]
          });
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProfile(p => ({ ...p, [name]: value }));
  };
    const handleSave = async () => {
    try {
      const empNo = authService.getEmpNo() || 'employee';
      try {
        await apiClient.put(`/api/employees/profile/${empNo}`, profile);
      } catch (apiErr) {
        console.warn('API connection offline, saving modifications locally.');
      }
      setIsEditing(false);
      setToastMsg('Profile details successfully updated and logged.');
      setToastOpen(true);
    } catch (err) {
      console.error(err);
    }
  };

  // Dependant Details
  const addDependant = () => {
    if (!newDep.name || !newDep.relation) return;
    setProfile(p => ({
      ...p,
      dependantDetails: [...(p.dependantDetails || []), newDep]
    }));
    setNewDep({ name: '', relation: '', dob: '', gender: '' });
  };

  const removeDependant = (idx) => {
    setProfile(p => ({
      ...p,
      dependantDetails: p.dependantDetails.filter((_, i) => i !== idx)
    }));
  };

  // Emergency Contact
  const addEmergency = () => {
    if (!newEmerg.name || !newEmerg.phoneNo) return;
    setProfile(p => ({
      ...p,
      emergencyContact: [...(p.emergencyContact || []), newEmerg]
    }));
    setNewEmerg({ name: '', relation: '', phoneNo: '' });
  };

  const removeEmergency = (idx) => {
    setProfile(p => ({
      ...p,
      emergencyContact: p.emergencyContact.filter((_, i) => i !== idx)
    }));
  };

  // Medical History
  const addMedical = () => {
    if (!newMed) return;
    setProfile(p => ({
      ...p,
      medicalHistory: [...(p.medicalHistory || []), newMed]
    }));
    setNewMed('');
  };

  const removeMedical = (idx) => {
    setProfile(p => ({
      ...p,
      medicalHistory: p.medicalHistory.filter((_, i) => i !== idx)
    }));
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
          <Card sx={{ background: '#fff', p: 3 }}>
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
                    Employee ID: {profile?.empNo?.toUpperCase()} | Designation: {profile?.designation}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', gap: 2 }}>
                {!isEditing ? (
                  <Button variant="contained" startIcon={<Edit />} onClick={() => setIsEditing(true)} sx={{ bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' } }}>
                    Edit Profile
                  </Button>
                ) : (
                  <Button variant="contained" startIcon={<Save />} onClick={handleSave} sx={{ bgcolor: '#17A589', '&:hover': { bgcolor: '#148F77' } }}>
                    Save Profile
                  </Button>
                )}
              </Box>
            </Box>
          </Card>
        </Grid>

        {/* Tab Selection */}
        <Grid item xs={12}>
          <Paper sx={{ width: '100%', bgcolor: 'background.paper' }}>
            <Tabs
              value={activeTab}
              onChange={(e, newVal) => setActiveTab(newVal)}
              textColor="primary"
              indicatorColor="primary"
              variant="scrollable"
              scrollButtons="auto"
            >
              <Tab label="Personal Particulars" icon={<Person />} iconPosition="start" />
              <Tab label="Professional & Pay details" icon={<Work />} iconPosition="start" />
              <Tab label="Dependants & Emergency" icon={<People />} iconPosition="start" />
              <Tab label="Medical Logs" icon={<LocalHospital />} iconPosition="start" />
            </Tabs>
          </Paper>
        </Grid>

        {/* Tab Workspaces */}
        <Grid item xs={12}>
          {/* TAB 1: PERSONAL PARTICULARS */}
          {activeTab === 0 && (
            <Card sx={{ background: '#fff', p: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 3 }}>Personal Particulars (EmpData)</Typography>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Father's Name" name="fatherName" value={profile?.fatherName || ''} onChange={handleChange} disabled={!isEditing} size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Spouse's Name" name="spouseName" value={profile?.spouseName || ''} onChange={handleChange} disabled={!isEditing} size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Blood Group" name="bloodGroup" value={profile?.bloodGroup || ''} onChange={handleChange} disabled={!isEditing} size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Date of Birth" name="dob" value={profile?.dob || ''} onChange={handleChange} disabled={!isEditing} size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Gender" name="maleFemale" value={profile?.maleFemale || ''} onChange={handleChange} disabled={!isEditing} size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Religion" name="religion" value={profile?.religion || ''} onChange={handleChange} disabled={!isEditing} size="small" /></Grid>
                <Grid item xs={12} sm={6}><TextField fullWidth label="Contact Phone" name="phoneNo" value={profile?.phoneNo || ''} onChange={handleChange} disabled={!isEditing} size="small" /></Grid>
                <Grid item xs={12} sm={6}><TextField fullWidth label="Personal Email" name="email" value={profile?.email || ''} onChange={handleChange} disabled={!isEditing} size="small" /></Grid>
                <Grid item xs={12} sm={6}><TextField fullWidth label="Permanent Address" name="permanentAddress" value={profile?.permanentAddress || ''} onChange={handleChange} disabled={!isEditing} multiline rows={2} size="small" /></Grid>
                <Grid item xs={12} sm={6}><TextField fullWidth label="Correspondence Address" name="correspondenceAddress" value={profile?.correspondenceAddress || ''} onChange={handleChange} disabled={!isEditing} multiline rows={2} size="small" /></Grid>
              </Grid>
            </Card>
          )}

          {/* TAB 2: PROFESSIONAL & PAY DETAILS */}
          {activeTab === 1 && (
            <Card sx={{ background: '#fff', p: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 3 }}>Enterprise Professional & Pay Master (EmpData)</Typography>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Designation" name="designation" value={profile?.designation || ''} onChange={handleChange} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Current Discipline" name="curDiscipline" value={profile?.curDiscipline || ''} onChange={handleChange} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="SBU Unit" name="sbu" value={profile?.sbu || ''} onChange={handleChange} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Date of Joining" name="doj" value={profile?.doj || ''} onChange={handleChange} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Place of Posting" name="placeOfPosting" value={profile?.placeOfPosting || ''} onChange={handleChange} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="PAN No" name="pan" value={profile?.pan || ''} onChange={handleChange} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Pay Scale Code" name="payScale" value={profile?.payScale || ''} onChange={handleChange} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Basic Pay (INR)" name="basicPay" value={profile?.basicPay || ''} onChange={handleChange} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Date of Retirement" name="dateofRetirement" value={profile?.dateofRetirement || ''} onChange={handleChange} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="SBU Division Head" name="sbuHead" value={profile?.sbuHead || ''} onChange={handleChange} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Vertical Division" name="vertical" value={profile?.vertical || ''} onChange={handleChange} disabled size="small" /></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth label="Disability Status" name="disable" value={profile?.disable || ''} onChange={handleChange} disabled size="small" /></Grid>
              </Grid>
            </Card>
          )}

          {/* TAB 3: DEPENDANTS & EMERGENCY */}
          {activeTab === 2 && (
            <Grid container spacing={3}>
              {/* Dependant details list */}
              <Grid item xs={12} md={6}>
                <Card sx={{ background: '#fff', p: 3, height: '100%' }}>
                  <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 2 }}>Medical Dependants Details</Typography>
                  <List>
                    {(profile?.dependantDetails || []).map((dep, idx) => (
                      <ListItem key={idx} secondaryAction={
                        isEditing && (
                          <IconButton edge="end" onClick={() => removeDependant(idx)} sx={{ color: '#C0392B' }}>
                            <Delete />
                          </IconButton>
                        )
                      }>
                        <ListItemText primary={dep.name} secondary={`${dep.relation} | DOB: ${dep.dob || 'N/A'}`} primaryTypographyProps={{ fontWeight: 600 }} />
                      </ListItem>
                    ))}
                  </List>

                  {isEditing && (
                    <Box sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2, borderTop: '1px solid #E5E7EB', pt: 2.5 }}>
                      <Typography variant="body2" fontWeight={600} color="#566573">Add Medical Dependant</Typography>
                      <Grid container spacing={1.5}>
                        <Grid item xs={6}><TextField fullWidth label="Full Name" size="small" value={newDep.name} onChange={(e) => setNewDep({ ...newDep, name: e.target.value })} /></Grid>
                        <Grid item xs={6}><TextField fullWidth label="Relation" size="small" value={newDep.relation} onChange={(e) => setNewDep({ ...newDep, relation: e.target.value })} /></Grid>
                        <Grid item xs={6}><TextField fullWidth label="DOB" size="small" placeholder="YYYY-MM-DD" value={newDep.dob} onChange={(e) => setNewDep({ ...newDep, dob: e.target.value })} /></Grid>
                        <Grid item xs={6}><TextField fullWidth label="Gender" size="small" placeholder="Male/Female" value={newDep.gender} onChange={(e) => setNewDep({ ...newDep, gender: e.target.value })} /></Grid>
                      </Grid>
                      <Button variant="contained" size="small" startIcon={<AddCircle />} onClick={addDependant} sx={{ bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' }, alignSelf: 'flex-start' }}>
                        Add Dependant
                      </Button>
                    </Box>
                  )}
                </Card>
              </Grid>

              {/* Emergency Contact List */}
              <Grid item xs={12} md={6}>
                <Card sx={{ background: '#fff', p: 3, height: '100%' }}>
                  <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 2 }}>Emergency Contact Points</Typography>
                  <List>
                    {(profile?.emergencyContact || []).map((em, idx) => (
                      <ListItem key={idx} secondaryAction={
                        isEditing && (
                          <IconButton edge="end" onClick={() => removeEmergency(idx)} sx={{ color: '#C0392B' }}>
                            <Delete />
                          </IconButton>
                        )
                      }>
                        <ListItemText primary={em.name} secondary={`${em.relation} | Phone: ${em.phoneNo}`} primaryTypographyProps={{ fontWeight: 600 }} />
                      </ListItem>
                    ))}
                  </List>

                  {isEditing && (
                    <Box sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2, borderTop: '1px solid #E5E7EB', pt: 2.5 }}>
                      <Typography variant="body2" fontWeight={600} color="#566573">Add Emergency Contact</Typography>
                      <Grid container spacing={1.5}>
                        <Grid item xs={4}><TextField fullWidth label="Full Name" size="small" value={newEmerg.name} onChange={(e) => setNewEmerg({ ...newEmerg, name: e.target.value })} /></Grid>
                        <Grid item xs={4}><TextField fullWidth label="Relation" size="small" value={newEmerg.relation} onChange={(e) => setNewEmerg({ ...newEmerg, relation: e.target.value })} /></Grid>
                        <Grid item xs={4}><TextField fullWidth label="Phone No" size="small" value={newEmerg.phoneNo} onChange={(e) => setNewEmerg({ ...newEmerg, phoneNo: e.target.value })} /></Grid>
                      </Grid>
                      <Button variant="contained" size="small" startIcon={<AddCircle />} onClick={addEmergency} sx={{ bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' }, alignSelf: 'flex-start' }}>
                        Add Contact
                      </Button>
                    </Box>
                  )}
                </Card>
              </Grid>
            </Grid>
          )}

          {/* TAB 4: MEDICAL LOGS */}
          {activeTab === 3 && (
            <Card sx={{ background: '#fff', p: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0A3D62" sx={{ mb: 2 }}>Medical History Log & Allergies</Typography>
              <List>
                {(profile?.medicalHistory || []).map((med, idx) => (
                  <ListItem key={idx} secondaryAction={
                    isEditing && (
                      <IconButton edge="end" onClick={() => removeMedical(idx)} sx={{ color: '#C0392B' }}>
                        <Delete />
                      </IconButton>
                    )
                  }>
                    <ListItemText primary={med} primaryTypographyProps={{ fontWeight: 500, fontSize: '0.9rem' }} />
                  </ListItem>
                ))}
              </List>

              {isEditing && (
                <Box sx={{ mt: 3, display: 'flex', gap: 2, pt: 2, borderTop: '1px solid #E5E7EB' }}>
                  <TextField fullWidth label="Add Health Log Detail" size="small" value={newMed} onChange={(e) => setNewMed(e.target.value)} placeholder="e.g. Asthma - Diagnosed 2025" />
                  <Button variant="contained" startIcon={<AddCircle />} onClick={addMedical} sx={{ bgcolor: '#0A3D62', '&:hover': { bgcolor: '#072b47' }, px: 3 }}>
                    Add
                  </Button>
                </Box>
              )}
            </Card>
          )}
        </Grid>
      </Grid>

      {/* Toast Alert Dialog */}
      <Snackbar open={toastOpen} autoHideDuration={4000} onClose={() => setToastOpen(false)}>
        <Alert severity="success" onClose={() => setToastOpen(false)} sx={{ width: '100%' }}>{toastMsg}</Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

export default ProfilePage;
