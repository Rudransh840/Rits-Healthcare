import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  IconButton,
  InputAdornment,
  FormControlLabel,
  Checkbox,
  Alert,
  CircularProgress,
  Divider,
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  Person,
  LockOutlined,
  ArrowForward,
} from '@mui/icons-material';

import CompanyLogo from '../components/CompanyLogo';
import authService from '../services/authService';
import { getDashboardRoute } from '../utils/roleUtils';
import { validateLoginForm, isFormValid } from '../utils/validators';

const styles = `
@keyframes float1 {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(40px, -60px) scale(1.1); }
  100% { transform: translate(0, 0) scale(1); }
}
@keyframes float2 {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-50px, 40px) scale(0.9); }
  100% { transform: translate(0, 0) scale(1); }
}
`;

const BackgroundBlobs = () => (
  <Box
    sx={{
      position: 'fixed',
      inset: 0,
      overflow: 'hidden',
      zIndex: 0,
      pointerEvents: 'none',
    }}
  >
    {/* Blob 1 */}
    <Box
      sx={{
        position: 'absolute',
        top: '-10%',
        left: '-10%',
        width: '55vw',
        height: '55vw',
        borderRadius: '60% 40% 70% 30% / 50% 60% 40% 50%',
        background: 'radial-gradient(circle at 40% 40%, rgba(10,61,98,0.15) 0%, transparent 70%)',
        animation: 'float1 25s ease-in-out infinite',
      }}
    />
    {/* Blob 2 */}
    <Box
      sx={{
        position: 'absolute',
        bottom: '-10%',
        right: '-10%',
        width: '50vw',
        height: '50vw',
        borderRadius: '50% 60% 30% 70% / 40% 50% 60% 50%',
        background: 'radial-gradient(circle at 60% 60%, rgba(23,165,137,0.1) 0%, transparent 70%)',
        animation: 'float2 30s ease-in-out infinite',
      }}
    />
  </Box>
);

const LoginPage = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [, setMounted] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    setMounted(true);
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

      if (data.firstLogin) {
        navigate('/first-login', { replace: true });
      } else {
        navigate(getDashboardRoute(data.role), { replace: true });
      }
    } catch (err) {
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
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#F0F4F8',
        overflow: 'hidden',
        py: 4,
        px: 2,
      }}
    >
      <BackgroundBlobs />
      
      {/* styles tag for animations */}
      <style>{styles}</style>
      
      <Card
        sx={{
          position: 'relative',
          width: '100%',
          maxWidth: 440,
          zIndex: 1,
          borderRadius: 4,
          boxShadow: '0 20px 60px rgba(10,61,98,0.15), 0 4px 16px rgba(10,61,98,0.08)',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.8)',
        }}
      >
        <CardContent sx={{ p: 4 }}>
          {/* Brand Logo & Title */}
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 4 }}>
            <CompanyLogo size="medium" />
            <Typography variant="h5" sx={{ color: '#0A3D62', mt: 2, fontWeight: 700, fontFamily: '"IBM Plex Serif", Georgia, serif' }}>
              RITES Healthcare
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: 1.5, textTransform: 'uppercase', mt: 0.5, fontWeight: 600 }}>
              Employee Health Portal
            </Typography>
          </Box>

          {apiError && (
            <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
              {apiError}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} noValidate>
            <TextField
              margin="normal"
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
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Person sx={{ color: 'text.secondary' }} />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />
            
            <TextField
              margin="normal"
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
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlined sx={{ color: 'text.secondary' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    color="primary"
                  />
                }
                label={
                  <Typography variant="body2" color="text.secondary" sx={{ userSelect: 'none' }}>
                    Remember me
                  </Typography>
                }
              />
            </Box>

            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={loading}
              endIcon={!loading && <ArrowForward />}
              sx={{
                py: 1.5,
                background: 'linear-gradient(135deg, #0A3D62 0%, #17A589 100%)',
                boxShadow: '0 4px 14px rgba(10,61,98,0.3)',
                transition: 'all 0.25s ease',
                '&:hover': {
                  background: 'linear-gradient(135deg, #061E30 0%, #0E6655 100%)',
                  transform: 'translateY(-1px)',
                  boxShadow: '0 6px 20px rgba(10,61,98,0.4)',
                },
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : 'Sign In'}
            </Button>
          </Box>

          {/* Divider */}
          <Divider sx={{ my: 3 }}>
            <Typography variant="caption" color="text.secondary" sx={{ px: 1 }}>
              Need help?
            </Typography>
          </Divider>

          {/* Support */}
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
              Contact IT Support
            </Typography>
            <Typography
              component="a"
              href="mailto:it.support@company.com"
              variant="body2"
              sx={{
                color: '#0A3D62',
                fontWeight: 600,
                textDecoration: 'none',
                '&:hover': { color: '#17A589' },
                transition: 'color 0.2s',
              }}
            >
              it.support@rites.com
            </Typography>
          </Box>

          {/* Footer */}
          <Box sx={{ mt: 5, textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.6 }}>
              By signing in you agree to our{' '}
              <Box component="a" href="#terms" sx={{ color: '#0A3D62', textDecoration: 'none' }}>
                Terms of Use
              </Box>{' '}
              and{' '}
              <Box component="a" href="#privacy" sx={{ color: '#0A3D62', textDecoration: 'none' }}>
                Privacy Policy
              </Box>
              <br />
              © {new Date().getFullYear()} RITES Healthcare - Ministry of Railways, Govt of India. All rights reserved.
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default LoginPage;
