import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  TextField,
  Button,
  Typography,
  IconButton,
  InputAdornment,
  FormControlLabel,
  Checkbox,
  Alert,
  CircularProgress,
  Card,
  CardContent,
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  Person,
  LockOutlined,
  ArrowForward,
  Shield,
  ContactSupport,
  MedicalServices,
} from '@mui/icons-material';

import CompanyLogo from '../components/CompanyLogo';
import authService from '../services/authService';
import { getDashboardRoute } from '../utils/roleUtils';
import { validateLoginForm, isFormValid } from '../utils/validators';

const styles = `
html, body {
  margin: 0 !important;
  padding: 0 !important;
  width: 100% !important;
  max-width: 100vw !important;
  overflow-x: hidden !important;
  background-color: #F8FAFC !important;
  box-sizing: border-box !important;
}

@media (min-width: 900px) {
  html, body {
    height: 100vh !important;
    overflow: hidden !important;
  }
}

*, *::before, *::after {
  box-sizing: border-box !important;
}

@keyframes pulse {
  0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(30, 132, 73, 0.7); }
  70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(30, 132, 73, 0); }
  100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(30, 132, 73, 0); }
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

.fade-in {
  animation: fadeIn 0.3s cubic-bezier(0.25, 1, 0.5, 1) forwards;
}
`;

const LoginPage = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  // Redirect if already authenticated
  useEffect(() => {
    if (authService.isAuthenticated()) {
      if (authService.getFirstLogin()) {
        navigate('/first-login', { replace: true });
      } else {
        navigate(getDashboardRoute(authService.getRole()), { replace: true });
      }
    }
    // Pre-fill username if remembered
    const savedUser = localStorage.getItem('hc_remember');
    if (savedUser) {
      setForm((f) => ({ ...f, username: savedUser }));
      setRememberMe(true);
    }
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((err) => ({ ...err, [name]: '' }));
    if (apiError) setApiError('');
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();

    const validationErrors = validateLoginForm(form);
    setErrors(validationErrors);
    if (!isFormValid(validationErrors)) return;

    setLoading(true);
    setApiError('');

    try {
      const data = await authService.login(form.username.trim(), form.password);

      // Handle remember me
      if (rememberMe) {
        localStorage.setItem('hc_remember', form.username.trim());
      } else {
        localStorage.removeItem('hc_remember');
      }

      console.log("[DEBUG] Authentication result: SUCCESS");
      console.log("[DEBUG] Logged-in role:", data.role);
      console.log("[DEBUG] JWT payload / token:", data.token);
      const redirectPath = data.firstLogin ? '/first-login' : getDashboardRoute(data.role);
      console.log("[DEBUG] Redirect path:", redirectPath);

      if (data.firstLogin) {
        navigate('/first-login', { replace: true });
      } else {
        navigate(redirectPath, { replace: true });
      }
    } catch (err) {
      console.log("[DEBUG] Authentication result: FAILED");
      console.log("[DEBUG] Error message:", err.message || err);
      setApiError(
        err.response?.data?.message ||
        err.response?.message ||
        err.message ||
        'Invalid credentials. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        width: '100%',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#F8FAFC',
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      <style>{styles}</style>

      {/* 1. TOP GOVERNMENT STRIP (36px height) */}
      <Box
        sx={{
          height: '36px',
          backgroundColor: '#051423',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          px: { xs: 2, md: 4 },
          color: '#FFFFFF',
          zIndex: 10,
          boxSizing: 'border-box',
        }}
      >
        <Typography
          sx={{
            fontSize: { xs: '0.65rem', sm: '0.72rem' },
            fontWeight: 500,
            fontFamily: '"IBM Plex Sans", sans-serif',
            letterSpacing: 0.2,
          }}
        >
          भारत सरकार | Government of India &middot; Ministry of Railways
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography
            component="a"
            href="#main-content"
            sx={{
              position: 'absolute',
              width: '1px',
              height: '1px',
              padding: 0,
              margin: '-1px',
              overflow: 'hidden',
              clip: 'rect(0, 0, 0, 0)',
              border: 0,
              fontSize: '0.7rem',
              color: '#FFFFFF',
              textDecoration: 'none',
              transition: 'all 0.15s ease',
              zIndex: 9999,
              '&:focus': {
                position: 'static',
                width: 'auto',
                height: 'auto',
                overflow: 'visible',
                clip: 'auto',
                margin: 0,
                padding: '4px 8px',
                bgcolor: 'rgba(255, 255, 255, 0.15)',
                borderRadius: '4px',
                color: '#FFFFFF',
                outline: 'none',
              },
            }}
          >
            Skip to content
          </Typography>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: 'rgba(255,255,255,0.1)',
              borderRadius: '4px',
              px: 1,
              py: 0.25,
              cursor: 'pointer',
            }}
            onClick={() => {
              setInfoMessage("Hindi language pack is loading. translations are initializing.");
              setTimeout(() => setInfoMessage(''), 5000);
            }}
          >
            <Typography sx={{ fontSize: '0.68rem', fontWeight: 600, color: '#FFFFFF' }}>
              EN / हिन्दी
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* 2. MAIN HEADER (64px height) */}
      <Box
        sx={{
          height: '64px',
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #E2E8F0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          px: { xs: 2, md: 4 },
          boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
          zIndex: 9,
          boxSizing: 'border-box',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, md: 3 } }}>
          <CompanyLogo size="small" variant="full" />
        </Box>

        <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1 }}>
          <MedicalServices sx={{ color: '#0A3D62', fontSize: 16 }} />
          <Typography
            sx={{
              fontWeight: 800,
              fontSize: '0.72rem',
              color: '#0A3D62',
              letterSpacing: 0.5,
              textTransform: 'uppercase',
            }}
          >
            Employee Health Management System
          </Typography>
          <Box
            sx={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              backgroundColor: '#1E8449',
              animation: 'pulse 2s infinite',
              ml: 0.5,
            }}
          />
        </Box>

        {/* Dynamic spacer on the right to keep the center title balanced and aligned */}
        <Box sx={{ width: { xs: 'auto', md: '120px' } }} />
      </Box>

      {/* 3. MAIN SPLIT-SCREEN LAYOUT SECTION (50/50 split) */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          height: { xs: 'auto', md: 'calc(100vh - 100px)' },
          width: '100%',
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {/* LEFT COLUMN: VISUAL HERO PANEL (50% Width) */}
        <Box
          sx={{
            width: { xs: '100%', md: '50%' },
            height: { xs: '260px', sm: '320px', md: '100%' },
            position: 'relative',
            display: { xs: 'none', '@media (min-width: 640px)': { display: 'flex' } },
            flexDirection: 'column',
            justifyContent: 'space-between',
            p: { xs: 2.5, sm: 3.5, md: 5 },
            color: '#FFFFFF',
            overflow: 'hidden',
            backgroundImage: 'url(/rites_healthcare_banner.png)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            boxSizing: 'border-box',
            '&::before': {
              content: '""',
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(135deg, rgba(10, 61, 98, 0.7) 0%, rgba(23, 165, 137, 0.55) 100%)',
              zIndex: 1,
            },
            '&::after': {
              content: '""',
              position: 'absolute',
              inset: 0,
              background: 'radial-gradient(circle, rgba(255,255,255,0.04) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
              opacity: 0.5,
              zIndex: 1,
            },
          }}
        >
          {/* Top Operational Badge */}
          <Box sx={{ display: 'flex', zIndex: 2 }}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                backgroundColor: 'rgba(30, 132, 73, 0.2)',
                border: '1px solid rgba(46, 204, 113, 0.25)',
                borderRadius: '4px',
                px: 1.5,
                py: 0.5,
              }}
            >
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#2ecc71', animation: 'pulse 1.5s infinite' }} />
              <Typography sx={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', color: '#2ecc71' }}>
                System Operational
              </Typography>
            </Box>
          </Box>

          {/* Heading Content - Centered & Glassmorphic Container */}
          <Box
            sx={{
              zIndex: 2,
              my: 'auto',
              maxWidth: '520px',
              p: { xs: 2.5, sm: 3, md: 4 },
              background: 'rgba(255, 255, 255, 0.03)',
              backdropFilter: 'blur(16px)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 3,
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5,
              boxSizing: 'border-box',
            }}
          >
            <Typography
              variant="h3"
              sx={{
                fontFamily: '"IBM Plex Serif", Georgia, serif',
                fontWeight: 700,
                lineHeight: 1.25,
                fontSize: { xs: '1.35rem', sm: '1.75rem', md: '2.3rem' },
                letterSpacing: '-0.5px',
                color: '#FFFFFF',
              }}
            >
              Caring for those who build the nation's railways.
            </Typography>
            <Typography
              sx={{
                fontSize: { xs: '0.78rem', sm: '0.85rem', md: '0.96rem' },
                opacity: 0.9,
                lineHeight: 1.5,
                color: '#E2E8F0',
                fontWeight: 400,
                letterSpacing: '0.1px',
              }}
            >
              Unified access to medical reimbursements, empanelled hospitals, dependant records and wellness benefits &mdash; all behind a single secure sign-in.
            </Typography>
          </Box>

          {/* Left Hero Footer */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              zIndex: 2,
              borderTop: '1px solid rgba(255, 255, 255, 0.15)',
              pt: 1.5,
              flexWrap: 'wrap',
              gap: 1,
              boxSizing: 'border-box',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Shield sx={{ color: 'rgba(255, 255, 255, 0.75)', fontSize: 13 }} />
              <Typography sx={{ fontSize: '0.65rem', color: 'rgba(255, 255, 255, 0.75)', fontWeight: 500 }}>
                Protected by CERT-In compliant infrastructure
              </Typography>
            </Box>
            <Typography sx={{ fontSize: '0.65rem', color: 'rgba(255, 255, 255, 0.6)', fontWeight: 500 }}>
              &copy; 2026 RITES Limited
            </Typography>
          </Box>
        </Box>

        {/* RIGHT COLUMN: SECURE AUTHENTICATION CARD PANEL (50% Width) */}
        <Box
          sx={{
            width: { xs: '100%', md: '50%' },
            height: { xs: 'calc(100vh - 100px)', '@media (min-width: 640px)': { height: 'auto' }, md: '100%' },
            backgroundColor: '#F8FAFC',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            p: { xs: 2, sm: 4, md: 5 },
            overflowY: 'auto',
            boxSizing: 'border-box',
          }}
        >
          {/* Centered Premium Login Card */}
          <Card
            component="form"
            onSubmit={handleSubmit}
            noValidate
            sx={{
              width: '100%',
              maxWidth: { xs: '100%', '@media (min-width: 640px)': { maxWidth: '460px' } },
              backgroundColor: '#FFFFFF',
              borderRadius: 3,
              border: '1px solid rgba(226, 232, 240, 0.8)',
              boxShadow: '0 10px 30px rgba(10, 61, 98, 0.05)',
              boxSizing: 'border-box',
              className: 'fade-in',
            }}
          >
            <CardContent sx={{ p: { xs: 2.5, sm: 5 } }}>
              {/* Header Title */}
              <Box sx={{ mb: { xs: 2.5, sm: 3.5 } }}>
                <Typography sx={{ fontSize: '0.62rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.8, color: '#17A589', mb: 0.5 }}>
                  EMPLOYEE PORTAL SIGN IN
                </Typography>
                <Typography variant="h5" sx={{ fontFamily: '"IBM Plex Sans", sans-serif', fontWeight: 700, color: '#0A3D62', mb: 0.5, fontSize: { xs: '1.25rem', sm: '1.45rem' }, letterSpacing: '-0.3px' }}>
                  RITES
                </Typography>
                <Typography sx={{ color: '#5D6D7E', fontSize: '0.78rem', fontWeight: 500 }}>
                  Sign in with your official corporate credentials.
                </Typography>
              </Box>

              {/* Dynamic Status/Alert Messages */}
              {infoMessage && (
                <Alert severity="info" sx={{ mb: 2, borderRadius: 2, fontSize: '0.78rem' }} onClose={() => setInfoMessage('')}>
                  {infoMessage}
                </Alert>
              )}

              {apiError && (
                <Alert severity="error" sx={{ mb: 2, borderRadius: 2, fontSize: '0.78rem' }} onClose={() => setApiError('')}>
                  {apiError}
                </Alert>
              )}

              {/* Credentials Inputs */}
              <TextField
                margin="dense"
                required
                fullWidth
                id="username"
                label="Employee ID"
                name="username"
                autoComplete="username"
                autoFocus
                value={form.username}
                onChange={handleChange}
                error={!!errors.username}
                helperText={errors.username}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Person sx={{ color: '#0A3D62', fontSize: 18 }} />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <TextField
                margin="dense"
                required
                fullWidth
                name="password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                id="password"
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                error={!!errors.password}
                helperText={errors.password}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockOutlined sx={{ color: '#0A3D62', fontSize: 18 }} />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small">
                          {showPassword ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{ mb: 1.5 }}
              />

              {/* Remember Me and Forgot Password Action Row */}
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: { xs: 2.5, sm: 3.5 }, flexWrap: 'wrap', gap: 1 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      color="primary"
                      size="small"
                    />
                  }
                  label={
                    <Typography variant="body2" color="text.secondary" sx={{ userSelect: 'none', fontSize: '0.78rem', fontWeight: 500 }}>
                      Remember my Employee ID
                    </Typography>
                  }
                />
                <Typography
                  component="a"
                  href="#forgot"
                  onClick={(e) => {
                    e.preventDefault();
                    setInfoMessage("To reset your password, please contact the RITES Central IT helpdesk at 1800-180-5655 or raise an intranet support ticket.");
                  }}
                  sx={{
                    fontSize: '0.78rem',
                    color: '#0A3D62',
                    fontWeight: 700,
                    textDecoration: 'none',
                    cursor: 'pointer',
                    '&:hover': {
                      color: '#17A589',
                      textDecoration: 'underline',
                    },
                  }}
                >
                  Forgot password?
                </Typography>
              </Box>

              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={loading}
                endIcon={!loading && <ArrowForward />}
                sx={{
                  py: 1.2,
                  background: 'linear-gradient(135deg, #0A3D62 0%, #17A589 100%)',
                  borderRadius: 1.5,
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  boxShadow: '0 4px 12px rgba(10,61,98,0.15)',
                  transition: 'all 0.25s ease',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #061E30 0%, #0E6655 100%)',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 6px 18px rgba(10,61,98,0.22)',
                  },
                }}
              >
                {loading ? <CircularProgress size={22} color="inherit" /> : 'Secure Sign In'}
              </Button>

              {/* IT Compliance security warning notice */}
              <Box
                sx={{
                  background: '#FFFBEB',
                  border: '1px solid #FCD34D',
                  borderRadius: 2,
                  p: 1.5,
                  mt: { xs: 2.5, sm: 4 },
                  display: 'flex',
                  gap: 1,
                  alignItems: 'flex-start',
                  boxSizing: 'border-box',
                }}
              >
                <Shield sx={{ color: '#D97706', fontSize: 16, flexShrink: 0, mt: 0.1 }} />
                <Typography sx={{ color: '#78350F', fontSize: '0.65rem', lineHeight: 1.45, fontWeight: 500 }}>
                  <strong>Authorized use only.</strong> All sign-in attempts are logged and monitored under the IT Act, 2000. Unauthorized access is strictly prohibited and punishable by law.
                </Typography>
              </Box>
            </CardContent>
          </Card>

          {/* Support Helpdesk Footer at Bottom */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              pt: { xs: 2, sm: 3 },
              flexWrap: 'wrap',
              gap: 1,
              width: '100%',
              maxWidth: '460px',
              mx: 'auto',
              boxSizing: 'border-box',
            }}
          >
            <Typography sx={{ fontSize: '0.68rem', color: '#5D6D7E', fontWeight: 600 }}>
              Trouble signing in?
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <ContactSupport sx={{ color: '#0A3D62', fontSize: 14 }} />
              <Typography sx={{ fontSize: '0.68rem', color: '#0A3D62', fontWeight: 700 }}>
                IT Helpdesk &middot; 1800-180-5655
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default LoginPage;
