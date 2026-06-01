import React, { useState, useEffect } from 'react';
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
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Avatar,
  Collapse,
  Menu,
  MenuItem,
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
  Person,
  Dashboard,
  AssignmentInd,
  CalendarMonth,
  Folder,
  Analytics,
  Settings,
  People,
  Assignment,
  History,
  QuestionAnswer,
  HourglassEmpty,
  AccountBalanceWallet,
  FileDownload,
} from '@mui/icons-material';
import authService, { apiClient } from '../services/authService';
import CompanyLogo from '../components/CompanyLogo';
import { getDashboardRoute } from '../utils/roleUtils';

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

  // Notifications Count State (default to 0, hidden when 0)
  const [notificationsCount, setNotificationsCount] = useState(0);

  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const res = await apiClient.get('/api/notifications/unread-count');
        setNotificationsCount(res.data.unreadCount || 0);
      } catch (err) {
        console.error('Error fetching unread notifications count:', err);
        setNotificationsCount(0);
      }
    };

    if (authService.getToken()) {
      fetchUnreadCount();
      // Poll every 30 seconds to fetch live notifications count
      const interval = setInterval(fetchUnreadCount, 30000);
      return () => clearInterval(interval);
    }
  }, []);

  // Profile Dropdown Menu State
  const [anchorEl, setAnchorEl] = useState(null);
  const openMenu = Boolean(anchorEl);

  const handleMenuClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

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
          py: 0.7,
          pl: nested ? 4 : 2.5,
          borderLeft: active ? '4px solid #00B5B5' : '4px solid transparent',
          bgcolor: active ? 'rgba(0, 128, 128, 0.15)' : 'transparent',
          color: active ? '#FFFFFF' : 'rgba(255,255,255,0.7)',
          boxShadow: active ? 'inset 4px 0 10px rgba(0, 128, 128, 0.1)' : 'none',
          '&:hover': {
            bgcolor: 'rgba(255,255,255,0.04)',
            color: '#FFFFFF',
            transform: 'translateX(4px)',
            '& .MuiListItemIcon-root': {
              color: '#00B5B5',
              transform: 'scale(1.12)'
            }
          },
          transition: 'all 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <ListItemIcon 
          className="MuiListItemIcon-root"
          sx={{ 
            color: active ? '#00B5B5' : 'rgba(255,255,255,0.45)', 
            minWidth: 30, 
            fontSize: 16,
            transition: 'all 0.22s ease'
          }}
        >
          {icon || <ChevronRight sx={{ fontSize: 13 }} />}
        </ListItemIcon>
        <ListItemText
          primary={text}
          primaryTypographyProps={{
            fontSize: '0.8rem',
            fontWeight: active ? 700 : 500,
            letterSpacing: '0.2px'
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
                      {renderItem('Update Hospital', '/update-hospital', null, true)}
                      {renderItem('Update Hospital Rates', '/update-hospital-rates', null, true)}
                    </List>
                  </Collapse>

                  {renderItem('City Master', '/admin/city-master', <LocationCity sx={{ fontSize: 18 }} />)}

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
                  {renderItem('Issue Letter', '/hr/issue-letter', <Assignment sx={{ fontSize: 18 }} />)}
                  {renderItem('Employee Claim History', '/hr/claim-history', <History sx={{ fontSize: 18 }} />)}
                  {renderItem('Clarification Requests', '/hr/clarification-requests', <QuestionAnswer sx={{ fontSize: 18 }} />)}
                  {renderItem('Department Employees', '/hr/department-employees', <People sx={{ fontSize: 18 }} />)}
                  {renderItem('Audit Logs', '/hr/audit-logs', <History sx={{ fontSize: 18 }} />)}
                  {renderItem('Reports & Analytics', '/hr/analytics', <Analytics sx={{ fontSize: 18 }} />)}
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
                  {renderItem('Finance Dashboard', '/finance-dashboard', <Dashboard sx={{ fontSize: 18 }} />)}
                  {renderItem('Prepare Bill', '/prepare-bill', <Receipt sx={{ fontSize: 18 }} />)}
                  {renderItem('Pending Reimbursements', '/finance/pending', <HourglassEmpty sx={{ fontSize: 18 }} />)}
                  {renderItem('Process Payments', '/finance/process', <AccountBalanceWallet sx={{ fontSize: 18 }} />)}
                  {renderItem('Payment History', '/finance/history', <History sx={{ fontSize: 18 }} />)}
                  {renderItem('Claim Settlement', '/finance/settlement', <Assignment sx={{ fontSize: 18 }} />)}
                  {renderItem('Financial Reports', '/finance/reports', <Analytics sx={{ fontSize: 18 }} />)}
                  {renderItem('Export Ledger', '/finance/export', <FileDownload sx={{ fontSize: 18 }} />)}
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
                <Badge badgeContent={notificationsCount} color="error" invisible={notificationsCount === 0}>
                  <Notifications sx={{ fontSize: 20 }} />
                </Badge>
              </IconButton>

              <Divider orientation="vertical" flexItem sx={{ my: 1.5 }} />

              <Box 
                onClick={handleMenuClick}
                sx={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 1, 
                  cursor: 'pointer',
                  p: 0.75,
                  borderRadius: 1.5,
                  transition: 'all 0.15s ease',
                  '&:hover': {
                    bgcolor: 'rgba(0, 86, 179, 0.06)'
                  }
                }}
              >
                <Avatar sx={{ width: 28, height: 28, bgcolor: '#0056B3', fontSize: '0.78rem' }}>
                  <AccountCircle sx={{ fontSize: 20 }} />
                </Avatar>
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#2C3E50', fontSize: '0.8rem' }}>
                  {name} ({role})
                </Typography>
              </Box>

              <Menu
                anchorEl={anchorEl}
                open={openMenu}
                onClose={handleMenuClose}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                PaperProps={{
                  elevation: 3,
                  sx: {
                    mt: 1.5,
                    minWidth: 200,
                    border: '1px solid #E2E8F0',
                    borderRadius: 2,
                    boxShadow: '0 4px 20px rgba(0,0,0,0.06)'
                  }
                }}
              >
                <MenuItem onClick={() => { handleMenuClose(); navigate(getDashboardRoute(role)); }}>
                  <ListItemIcon><Dashboard sx={{ fontSize: 18, color: '#0A3D62' }} /></ListItemIcon>
                  <ListItemText primary="Dashboard" primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 600, color: '#2C3E50' }} />
                </MenuItem>
                <MenuItem onClick={() => { handleMenuClose(); navigate('/employee/profile'); }}>
                  <ListItemIcon><Person sx={{ fontSize: 18, color: '#0A3D62' }} /></ListItemIcon>
                  <ListItemText primary="My Profile" primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 600, color: '#2C3E50' }} />
                </MenuItem>
                <MenuItem onClick={() => { handleMenuClose(); navigate('/employee/profile', { state: { activeTab: 3 } }); }}>
                  <ListItemIcon><Settings sx={{ fontSize: 18, color: '#0A3D62' }} /></ListItemIcon>
                  <ListItemText primary="Change Password" primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 600, color: '#2C3E50' }} />
                </MenuItem>
                <Divider sx={{ my: 1 }} />
                <MenuItem onClick={() => { handleMenuClose(); handleLogout(); }} sx={{ color: '#C0392B' }}>
                  <ListItemIcon><Logout sx={{ fontSize: 18, color: '#C0392B' }} /></ListItemIcon>
                  <ListItemText primary="Logout" primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 600 }} />
                </MenuItem>
              </Menu>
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
