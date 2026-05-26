import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Box,
  Typography,
  IconButton,
  Badge,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Avatar,
  Collapse,
} from '@mui/material';
import {
  Notifications,
  Logout,
  LocalHospital,
  LocationCity,
  MedicalInformation,
  FactCheck,
  UploadFile,
  Receipt,
  ExpandLess,
  ExpandMore,
  ChevronRight,
  AccountCircle,
  Dashboard,
  AssignmentInd,
  CalendarMonth,
  Folder,
  Analytics,
  Settings,
  People,
} from '@mui/icons-material';
import authService from '../services/authService';
import CompanyLogo from '../components/CompanyLogo';

const drawerWidth = 260;

const DashboardLayout = ({ children, title }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const name = authService.getName() || 'User';
  const role = authService.getRole() || 'EMPLOYEE';

  // Toggle collapsible menu groups
  const [openHospital, setOpenHospital] = useState(true);
  const [openCheckup, setOpenCheckup] = useState(true);
  const [openEmployee, setOpenEmployee] = useState(true);

  const handleLogout = () => {
    authService.logout();
    navigate('/login', { replace: true });
  };

  const isActive = (path) => location.pathname === path;

  // Render list button helper
  const renderItem = (text, path, icon, nested = false) => {
    const active = isActive(path);
    return (
      <ListItemButton
        onClick={() => navigate(path)}
        sx={{
          py: 0.6,
          pl: nested ? 4 : 2,
          borderLeft: active ? '4px solid #007BFF' : '4px solid transparent',
          bgcolor: active ? 'rgba(255,255,255,0.06)' : 'transparent',
          color: active ? '#FFFFFF' : 'rgba(255,255,255,0.78)',
          '&:hover': {
            bgcolor: 'rgba(255,255,255,0.04)',
            color: '#FFFFFF',
          },
          transition: 'all 0.15s ease',
        }}
      >
        <ListItemIcon sx={{ color: active ? '#FFFFFF' : 'rgba(255,255,255,0.5)', minWidth: 32, fontSize: 16 }}>
          {icon || <ChevronRight sx={{ fontSize: 14 }} />}
        </ListItemIcon>
        <ListItemText
          primary={text}
          primaryTypographyProps={{
            fontSize: '0.82rem',
            fontWeight: active ? 600 : 500,
          }}
        />
      </ListItemButton>
    );
  };

  const r = role.toUpperCase();
  const isHospital = r === 'HOSPITAL';
  const isAdmin = r === 'ADMIN';
  const isEmployee = r === 'EMPLOYEE' || r === 'HR' || r === 'FINANCE' || r === 'SBU' || r === 'ADMIN';
  const isSbu = r === 'SBU' || r === 'ADMIN';
  const isHr = r === 'HR' || r === 'ADMIN';
  const isFinance = r === 'FINANCE' || r === 'ADMIN';

  const sidebarContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#0A3D62', borderRight: '1px solid #BDC3C7' }}>
      {/* RITES BRANDING */}
      <Box sx={{ p: 2, bgcolor: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '2px solid #0056B3' }}>
        <CompanyLogo size="small" variant="full" />
      </Box>

      {/* NAVIGATION SECTIONS */}
      <Box sx={{ flex: 1, overflowY: 'auto', py: 1 }}>
        <List disablePadding>
          
          {isHospital ? (
            <>
              <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase', fontSize: '0.68rem' }}>
                  HOSPITAL PORTAL
                </Typography>
              </Box>
              {renderItem('Dashboard', '/hospital/dashboard', <Dashboard sx={{ fontSize: 18 }} />)}
              {renderItem('Employee Verification', '/hospital/verify', <AssignmentInd sx={{ fontSize: 18 }} />)}
              {renderItem('Health Checkup Requests', '/hospital/checkup-requests', <MedicalInformation sx={{ fontSize: 18 }} />)}
              {renderItem('Appointments', '/hospital/appointments', <CalendarMonth sx={{ fontSize: 18 }} />)}
              {renderItem('Medical Reports', '/hospital/reports', <Folder sx={{ fontSize: 18 }} />)}
              {renderItem('Upload Bills', '/hospital/upload-bills', <UploadFile sx={{ fontSize: 18 }} />)}
              {renderItem('Billing Status', '/hospital/billing-status', <Receipt sx={{ fontSize: 18 }} />)}
              {renderItem('Approved Hospitals', '/hospital/approved-hospitals', <LocalHospital sx={{ fontSize: 18 }} />)}
              {renderItem('Claim Status', '/hospital/claim-status', <FactCheck sx={{ fontSize: 18 }} />)}
              {renderItem('Analytics', '/hospital/analytics', <Analytics sx={{ fontSize: 18 }} />)}
              {renderItem('Settings', '/hospital/settings', <Settings sx={{ fontSize: 18 }} />)}
            </>
          ) : (
            <>
              {/* SECTION 1: ADMIN */}
              {isAdmin && (
                <>
                  <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase', fontSize: '0.68rem' }}>
                      ADMIN
                    </Typography>
                  </Box>
                  
                  {/* Collapsible Hospital Master */}
                  <ListItemButton onClick={() => setOpenHospital(!openHospital)} sx={{ py: 0.6, color: 'rgba(255,255,255,0.78)' }}>
                    <ListItemIcon sx={{ color: 'rgba(255,255,255,0.5)', minWidth: 32 }}><LocalHospital sx={{ fontSize: 18 }} /></ListItemIcon>
                    <ListItemText primary="Hospital Master" primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 500 }} />
                    {openHospital ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}
                  </ListItemButton>
                  
                  <Collapse in={openHospital} timeout="auto" unmountOnExit>
                    <List disablePadding>
                      {renderItem('Add Hospital', '/add-hospital', null, true)}
                      {renderItem('Update Hospital', '/add-hospital', null, true)}
                      {renderItem('Update Hospital Rates', '/add-hospital', null, true)}
                    </List>
                  </Collapse>

                  {renderItem('City Master', '#', <LocationCity sx={{ fontSize: 18 }} />)}

                  {/* Collapsible Employee Onboarding & Management */}
                  <ListItemButton onClick={() => setOpenEmployee(!openEmployee)} sx={{ py: 0.6, color: 'rgba(255,255,255,0.78)' }}>
                    <ListItemIcon sx={{ color: 'rgba(255,255,255,0.5)', minWidth: 32 }}><People sx={{ fontSize: 18 }} /></ListItemIcon>
                    <ListItemText primary="Employee Management" primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 500 }} />
                    {openEmployee ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}
                  </ListItemButton>
                  
                  <Collapse in={openEmployee} timeout="auto" unmountOnExit>
                    <List disablePadding>
                      {renderItem('Onboard Employee', '/admin/onboard', null, true)}
                      {renderItem('Bulk Import', '/admin/bulk-import', null, true)}
                      {renderItem('Employee Directory', '/admin/directory', null, true)}
                      {renderItem('Access Control & Roles', '/admin/access-control', null, true)}
                    </List>
                  </Collapse>
                </>
              )}

              {/* SECTION 2: EMPLOYEE */}
              {isEmployee && (
                <>
                  <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase', fontSize: '0.68rem' }}>
                      EMPLOYEE
                    </Typography>
                  </Box>

                  {/* Collapsible Executive Health Checkup */}
                  <ListItemButton onClick={() => setOpenCheckup(!openCheckup)} sx={{ py: 0.6, color: 'rgba(255,255,255,0.78)' }}>
                    <ListItemIcon sx={{ color: 'rgba(255,255,255,0.5)', minWidth: 32 }}><MedicalInformation sx={{ fontSize: 18 }} /></ListItemIcon>
                    <ListItemText primary="Executive Health Checkup" primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 500 }} />
                    {openCheckup ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}
                  </ListItemButton>

                  <Collapse in={openCheckup} timeout="auto" unmountOnExit>
                    <List disablePadding>
                      {renderItem('Health Checkup Request', '/checkup-request', null, true)}
                    </List>
                  </Collapse>

                  {renderItem('Upload Bill', '/upload-bill', <UploadFile sx={{ fontSize: 18 }} />)}
                </>
              )}

              {/* SECTION 3: SBU */}
              {isSbu && (
                <>
                  <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase', fontSize: '0.68rem' }}>
                      SBU
                    </Typography>
                  </Box>
                  {renderItem('SBU View Requests', '/approve-reject', <FactCheck sx={{ fontSize: 18 }} />)}
                </>
              )}

              {/* SECTION 4: HR */}
              {isHr && (
                <>
                  <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase', fontSize: '0.68rem' }}>
                      HR
                    </Typography>
                  </Box>
                  {renderItem('Approve/Reject Request', '/approve-reject', <FactCheck sx={{ fontSize: 18 }} />)}
                </>
              )}

              {/* SECTION 5: FINANCE */}
              {isFinance && (
                <>
                  <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase', fontSize: '0.68rem' }}>
                      FINANCE
                    </Typography>
                  </Box>
                  {renderItem('Prepare Bill', '/prepare-bill', <Receipt sx={{ fontSize: 18 }} />)}
                </>
              )}
            </>
          )}

        </List>
      </Box>

      {/* FOOTER METADATA */}
      <Box sx={{ p: 1.5, bgcolor: '#061E30', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', display: 'block', fontSize: '0.65rem', textAlign: 'center' }}>
          RITES HEALTHCARE MANAGEMENT
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#F4F6F7' }}>
      
      {/* FIXED SIDEBAR DRAWER */}
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box',
            borderRight: 'none',
          },
        }}
      >
        {sidebarContent}
      </Drawer>

      {/* WORKSPACE & HEADER PANEL */}
      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', width: `calc(100% - ${drawerWidth}px)` }}>
        
        {/* CLEAN WHITE HEADER NAVBAR */}
        <AppBar position="sticky" color="inherit" elevation={1} sx={{ bgcolor: '#FFFFFF', borderBottom: '1px solid #BDC3C7', zIndex: 1000 }}>
          <Toolbar sx={{ justifyContent: 'space-between', minHeight: '54px !important', px: 3 }}>
            
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0A3D62' }}>
              {title || 'Healthcare Management Portal'}
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
              
              <IconButton size="small" color="primary">
                <Badge badgeContent={2} color="error">
                  <Notifications sx={{ fontSize: 20 }} />
                </Badge>
              </IconButton>

              <Divider orientation="vertical" flexItem sx={{ my: 1.5 }} />

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Avatar sx={{ width: 28, height: 28, bgcolor: '#0056B3', fontSize: '0.78rem' }}>
                  <AccountCircle sx={{ fontSize: 20 }} />
                </Avatar>
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50', fontSize: '0.8rem' }}>
                  {name} ({role})
                </Typography>
              </Box>

              <IconButton onClick={handleLogout} color="error" size="small" title="Sign Out">
                <Logout sx={{ fontSize: 18 }} />
              </IconButton>
            </Box>

          </Toolbar>
        </AppBar>

        {/* WORKSPACE CONTAINER */}
        <Box sx={{ p: 3, flexGrow: 1, overflow: 'auto' }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
};

export default DashboardLayout;
