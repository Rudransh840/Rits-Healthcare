import React, { useState, useEffect, useRef } from 'react';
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
  Button,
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
  CheckCircle,
  Cancel,
  Warning,
  AttachMoney,
  CloudUpload,
} from '@mui/icons-material';
import authService, { apiClient } from '../services/authService';
import CompanyLogo from '../components/CompanyLogo';
import { getDashboardRoute } from '../utils/roleUtils';

const drawerWidth = 260;

const getStoredState = (key, defaultValue) => {
  const val = localStorage.getItem(key);
  return val !== null ? val === 'true' : defaultValue;
};

const setStoredState = (key, value) => {
  localStorage.setItem(key, value);
};

const DashboardLayout = ({ children, title }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const name = authService.getName() || 'User';
  const role = authService.getRole() || 'EMPLOYEE';

  // Toggle collapsible menu groups
  const [openHospital, setOpenHospital] = useState(() => getStoredState('openHospital', false));
  const [openCheckup, setOpenCheckup] = useState(() => getStoredState('openCheckup', false));
  const [openEmployee, setOpenEmployee] = useState(() => getStoredState('openEmployee', false));

  const [openHr, setOpenHr] = useState(() => getStoredState('openHr', false));
  const [openFinance, setOpenFinance] = useState(() => getStoredState('openFinance', false));

  const sidebarScrollRef = useRef(null);
  const lastScrollTopRef = useRef(0);

  const saveScroll = () => {
    if (sidebarScrollRef.current) {
      lastScrollTopRef.current = sidebarScrollRef.current.scrollTop;
      localStorage.setItem('sidebarScrollTop', sidebarScrollRef.current.scrollTop);
    }
  };

  const restoreScroll = () => {
    if (sidebarScrollRef.current) {
      const stored = localStorage.getItem('sidebarScrollTop');
      const targetScroll = stored !== null ? parseFloat(stored) : lastScrollTopRef.current;
      sidebarScrollRef.current.scrollTop = targetScroll;
    }
  };

  const handleHospitalClick = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
      if (e.currentTarget) {
        e.currentTarget.blur();
      }
    }
    saveScroll();
    setOpenHospital((prev) => {
      const next = !prev;
      setStoredState('openHospital', next);
      return next;
    });
    setTimeout(restoreScroll, 0);
  };

  const handleEmployeeClick = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
      if (e.currentTarget) {
        e.currentTarget.blur();
      }
    }
    saveScroll();
    setOpenEmployee((prev) => {
      const next = !prev;
      setStoredState('openEmployee', next);
      return next;
    });
    setTimeout(restoreScroll, 0);
  };

  const handleCheckupClick = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
      if (e.currentTarget) {
        e.currentTarget.blur();
      }
    }
    saveScroll();
    setOpenCheckup((prev) => {
      const next = !prev;
      setStoredState('openCheckup', next);
      return next;
    });
    setTimeout(restoreScroll, 0);
  };

  const handleHrClick = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
      if (e.currentTarget) {
        e.currentTarget.blur();
      }
    }
    saveScroll();
    setOpenHr((prev) => {
      const next = !prev;
      setStoredState('openHr', next);
      return next;
    });
    setTimeout(restoreScroll, 0);
  };

  const handleFinanceClick = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
      if (e.currentTarget) {
        e.currentTarget.blur();
      }
    }
    saveScroll();
    setOpenFinance((prev) => {
      const next = !prev;
      setStoredState('openFinance', next);
      return next;
    });
    setTimeout(restoreScroll, 0);
  };

  useEffect(() => {
    restoreScroll();
  }, [openHr, openFinance, openHospital, openEmployee, openCheckup]);

  // Notifications Count State (default to 0, hidden when 0)
  const [notificationsCount, setNotificationsCount] = useState(0);
  const [notificationsList, setNotificationsList] = useState([]);
  const [notifAnchorEl, setNotifAnchorEl] = useState(null);
  const openNotif = Boolean(notifAnchorEl);

  const handleNotifClick = async (event) => {
    setNotifAnchorEl(event.currentTarget);
    try {
      const res = await apiClient.get('/api/notifications');
      setNotificationsList(res.data || []);
    } catch (err) {
      console.error('Failed to load notifications list:', err);
    }
  };

  const handleNotifClose = () => {
    setNotifAnchorEl(null);
  };

  const formatTimeAgo = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString('en-IN');
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case 'CLAIM_APPROVED':
        return <CheckCircle sx={{ color: '#27AE60', fontSize: 20 }} />;
      case 'CLAIM_REJECTED':
        return <Cancel sx={{ color: '#C0392B', fontSize: 20 }} />;
      case 'HR_CLARIFICATION':
      case 'FINANCE_CLARIFICATION':
        return <Warning sx={{ color: '#D35400', fontSize: 20 }} />;
      case 'PAYMENT_RELEASED':
      case 'VOUCHER_GENERATED':
        return <AttachMoney sx={{ color: '#2980B9', fontSize: 20 }} />;
      case 'CLAIM_ASSIGNED':
      case 'FINANCE_ASSIGNMENT':
        return <Assignment sx={{ color: '#7F8C8D', fontSize: 20 }} />;
      case 'DOCUMENTS_UPLOADED':
      case 'CLARIFICATION_RESUBMITTED':
        return <CloudUpload sx={{ color: '#16A085', fontSize: 20 }} />;
      default:
        return <Notifications sx={{ color: '#7F8C8D', fontSize: 20 }} />;
    }
  };

  const handleNotifItemClick = async (notif) => {
    handleNotifClose();
    try {
      await apiClient.put(`/api/notifications/${notif.id}/read`);
      if (!notif.isRead) {
        setNotificationsCount(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
    if (notif.actionUrl) {
      navigate(notif.actionUrl);
    }
  };

  const handleMarkAllRead = async () => {
    handleNotifClose();
    try {
      await apiClient.put('/api/notifications/read-all');
      setNotificationsCount(0);
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const res = await apiClient.get('/api/notifications/count');
        setNotificationsCount(res.data.unread || 0);
      } catch (err) {
        console.error('Error fetching unread notifications count:', err);
        setNotificationsCount(0);
      }
    };

    if (authService.getToken()) {
      fetchUnreadCount();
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
    localStorage.removeItem('openHospital');
    localStorage.removeItem('openCheckup');
    localStorage.removeItem('openEmployee');
    localStorage.removeItem('openHr');
    localStorage.removeItem('openFinance');
    localStorage.removeItem('sidebarScrollTop');
    authService.logout();
    navigate('/login', { replace: true });
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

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
  const isAdmin = r === 'ADMIN';
  const isEmployee = ['EMPLOYEE', 'HR', 'FINANCE_PREPARER', 'ADMIN'].includes(r);
  const isHr = r === 'HR' || r === 'ADMIN';
  const isFinance = ['FINANCE_PREPARER',  'ADMIN'].includes(r);

  const sidebarContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#0A3D62', borderRight: '1px solid #BDC3C7' }}>
      {/* RITES BRANDING */}
      <Box sx={{ p: 2, bgcolor: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '2px solid #0056B3' }}>
        <CompanyLogo size="small" variant="full" />
      </Box>

      {/* NAVIGATION SECTIONS */}
      <Box ref={sidebarScrollRef} onScroll={saveScroll} sx={{ flex: 1, overflowY: 'auto', py: 1 }}>
        <List disablePadding>
          
          {/* SECTION 1: ADMIN */}
          {isAdmin && (
            <>
              <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase', fontSize: '0.68rem' }}>
                  ADMIN
                </Typography>
              </Box>
              
              {/* Collapsible Hospital Master */}
              <ListItemButton onClick={handleHospitalClick} sx={{ py: 0.6, color: 'rgba(255,255,255,0.78)' }}>
                <ListItemIcon sx={{ color: 'rgba(255,255,255,0.5)', minWidth: 32 }}><LocalHospital sx={{ fontSize: 18 }} /></ListItemIcon>
                <ListItemText primary="Hospital Master" primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 500 }} />
                {openHospital ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}
              </ListItemButton>
              
              <Collapse in={openHospital} timeout="auto" unmountOnExit onEntering={restoreScroll} onEntered={restoreScroll} onExiting={restoreScroll} onExited={restoreScroll}>
                <List disablePadding>
                  {renderItem('Add Hospital', '/add-hospital', null, true)}
                  {renderItem('Update Hospital', '/update-hospital', null, true)}
                  {renderItem('Update Hospital Rates', '/update-hospital-rates', null, true)}
                </List>
              </Collapse>

              {renderItem('City Master', '/admin/city-master', <LocationCity sx={{ fontSize: 18 }} />)}

              {/* Collapsible Employee Onboarding & Management */}
              <ListItemButton onClick={handleEmployeeClick} sx={{ py: 0.6, color: 'rgba(255,255,255,0.78)' }}>
                <ListItemIcon sx={{ color: 'rgba(255,255,255,0.5)', minWidth: 32 }}><People sx={{ fontSize: 18 }} /></ListItemIcon>
                <ListItemText primary="Employee Management" primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 500 }} />
                {openEmployee ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}
              </ListItemButton>
              
              <Collapse in={openEmployee} timeout="auto" unmountOnExit onEntering={restoreScroll} onEntered={restoreScroll} onExiting={restoreScroll} onExited={restoreScroll}>
                <List disablePadding>
                  {renderItem('Employee Directory', '/admin/directory', null, true)}
                  {renderItem('Access Control & Roles', '/admin/access-control', null, true)}
                </List>
              </Collapse>

              {renderItem('EHC Reports & Exports', '/admin/ehc-reports', <Analytics sx={{ fontSize: 18 }} />)}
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
              <ListItemButton onClick={handleCheckupClick} sx={{ py: 0.6, color: 'rgba(255,255,255,0.78)' }}>
                <ListItemIcon sx={{ color: 'rgba(255,255,255,0.5)', minWidth: 32 }}><MedicalInformation sx={{ fontSize: 18 }} /></ListItemIcon>
                <ListItemText primary="Executive Health Checkup" primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 500 }} />
                {openCheckup ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}
              </ListItemButton>

              <Collapse in={openCheckup} timeout="auto" unmountOnExit onEntering={restoreScroll} onEntered={restoreScroll} onExiting={restoreScroll} onExited={restoreScroll}>
                <List disablePadding>
                  {renderItem('Health Checkup Request', '/checkup-request', null, true)}
                  {renderItem('Upload Checkup Documents', '/employee/upload-checkup', null, true)}
                  {renderItem('My Claims', '/employee/my-claims', null, true)}

                </List>
              </Collapse>
            </>
          )}

          {/* SECTION 4: HR */}
          {isHr && (
            <>
              <ListItemButton onClick={handleHrClick} sx={{ py: 0.6, color: 'rgba(255,255,255,0.78)' }}>
                <ListItemIcon sx={{ color: 'rgba(255,255,255,0.5)', minWidth: 32 }}><People sx={{ fontSize: 18 }} /></ListItemIcon>
                <ListItemText primary="HR" primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.5px' }} />
                {openHr ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}
              </ListItemButton>
              
              <Collapse in={openHr} timeout="auto" unmountOnExit onEntering={restoreScroll} onEntered={restoreScroll} onExiting={restoreScroll} onExited={restoreScroll}>
                <List disablePadding>
                  {renderItem('Approve/Reject Request', '/approve-reject', <FactCheck sx={{ fontSize: 18 }} />, true)}
                  {renderItem('Waiting for Documents', '/hr/waiting-documents', <HourglassEmpty sx={{ fontSize: 18 }} />, true)}
                  {renderItem('Issue Letter', '/hr/issue-letter', <Assignment sx={{ fontSize: 18 }} />, true)}
                  {renderItem('Employee Claim History', '/hr/claim-history', <History sx={{ fontSize: 18 }} />, true)}
                  {renderItem('Clarification Requests', '/hr/clarification-requests', <QuestionAnswer sx={{ fontSize: 18 }} />, true)}
                  {renderItem('Department Employees', '/hr/department-employees', <People sx={{ fontSize: 18 }} />, true)}
                  {renderItem('Audit Logs', '/hr/audit-logs', <History sx={{ fontSize: 18 }} />, true)}
                  {renderItem('Reports & Analytics', '/hr/analytics', <Analytics sx={{ fontSize: 18 }} />, true)}
                </List>
              </Collapse>
            </>
          )}

          {/* SECTION 5: FINANCE */}
          {isFinance && (
            <>
              <ListItemButton onClick={handleFinanceClick} sx={{ py: 0.6, color: 'rgba(255,255,255,0.78)' }}>
                <ListItemIcon sx={{ color: 'rgba(255,255,255,0.5)', minWidth: 32 }}><AccountBalanceWallet sx={{ fontSize: 18 }} /></ListItemIcon>
                <ListItemText primary="Finance" primaryTypographyProps={{ fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.5px' }} />
                {openFinance ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}
              </ListItemButton>
              
              <Collapse in={openFinance} timeout="auto" unmountOnExit onEntering={restoreScroll} onEntered={restoreScroll} onExiting={restoreScroll} onExited={restoreScroll}>
                <List disablePadding>
                  {renderItem('Reimbursement Review', '/finance/reimbursement-review', <FactCheck sx={{ fontSize: 18 }} />, true)}
                  {['FINANCE_PREPARER', 'ADMIN'].includes(r) && renderItem('Pending Reimbursements', '/finance/pending', <HourglassEmpty sx={{ fontSize: 18 }} />, true)}
                  {['FINANCE_PREPARER', 'ADMIN'].includes(r) && renderItem('Voucher Management', '/finance/vouchers', <Assignment sx={{ fontSize: 18 }} />, true)}
                  {['FINANCE_PREPARER', 'ADMIN'].includes(r) && renderItem('Process Payments', '/finance/process', <AccountBalanceWallet sx={{ fontSize: 18 }} />, true)}
                  {['FINANCE_PREPARER', 'ADMIN'].includes(r) && renderItem('Payment History', '/finance/history', <History sx={{ fontSize: 18 }} />, true)}
                  {['FINANCE_PREPARER', 'ADMIN'].includes(r) && renderItem('Claim Settlement', '/finance/settlement', <Assignment sx={{ fontSize: 18 }} />, true)}
                  {['FINANCE_PREPARER', 'ADMIN'].includes(r) && renderItem('My Approved Claims', '/finance/export', <FileDownload sx={{ fontSize: 18 }} />, true)}
                </List>
              </Collapse>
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
            overflow: 'hidden',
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
              
              <IconButton size="small" color="primary" onClick={handleNotifClick}>
                <Badge badgeContent={notificationsCount} color="error" invisible={notificationsCount === 0}>
                  <Notifications sx={{ fontSize: 20 }} />
                </Badge>
              </IconButton>

              {/* Notifications Dropdown Popover */}
              <Menu
                anchorEl={notifAnchorEl}
                open={openNotif}
                onClose={handleNotifClose}
                PaperProps={{
                  sx: {
                    width: 360,
                    maxHeight: 480,
                    mt: 1.5,
                    borderRadius: '12px',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
                    border: '1px solid rgba(0,0,0,0.06)'
                  }
                }}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              >
                {/* Popover Header */}
                <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0A3D62' }}>
                    Notifications
                  </Typography>
                  {notificationsCount > 0 && (
                    <Button 
                      size="small" 
                      onClick={handleMarkAllRead}
                      sx={{ textTransform: 'none', fontSize: '0.75rem', fontWeight: 700, color: '#008080' }}
                    >
                      Mark all as read
                    </Button>
                  )}
                </Box>

                {/* Notifications List */}
                <Box sx={{ overflowY: 'auto', maxHeight: 380 }}>
                  {notificationsList.length === 0 ? (
                    <Box sx={{ p: 4, textAlign: 'center' }}>
                      <Notifications sx={{ fontSize: 36, color: '#BDC3C7', mb: 1 }} />
                      <Typography variant="body2" color="text.secondary" fontWeight={500}>
                        No notifications yet
                      </Typography>
                    </Box>
                  ) : (
                    notificationsList.map((notif) => (
                      <MenuItem 
                        key={notif.id} 
                        onClick={() => handleNotifItemClick(notif)}
                        sx={{ 
                          py: 1.5, 
                          px: 2, 
                          borderBottom: '1px solid rgba(0,0,0,0.04)',
                          whiteSpace: 'normal',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 1.5,
                          bgcolor: notif.isRead ? 'transparent' : 'rgba(0, 128, 128, 0.04)',
                          '&:hover': {
                            bgcolor: notif.isRead ? 'transparent' : 'rgba(0, 128, 128, 0.07)'
                          }
                        }}
                      >
                        <Box sx={{ mt: 0.25 }}>
                          {getNotifIcon(notif.notificationType)}
                        </Box>
                        <Box sx={{ flexGrow: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: notif.isRead ? 600 : 800, color: '#2C3E50', fontSize: '0.82rem', mb: 0.25 }}>
                            {notif.title}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#7F8C8D', display: 'block', mb: 0.5, lineHeight: 1.3 }}>
                            {notif.message}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#BDC3C7', fontWeight: 600, fontSize: '0.68rem' }}>
                            {formatTimeAgo(notif.createdAt)}
                          </Typography>
                        </Box>
                      </MenuItem>
                    ))
                  )}
                </Box>
              </Menu>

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
                <MenuItem onClick={() => { 
                  handleMenuClose(); 
                  const r = role?.toUpperCase();
                  const targetPath = r === 'HR'
                    ? '/hr/dashboard'
                    : ['FINANCE', 'FINANCE_PREPARER'].includes(r)
                      ? '/finance/dashboard'
                      : getDashboardRoute(role);
                  navigate(targetPath); 
                }}>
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
