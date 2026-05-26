import React from 'react';
import { Box, Typography } from '@mui/material';
import ritesLogo from '../logo.svg';

const CompanyLogo = ({ size = 'medium', variant = 'full' }) => {
  // Sizing definitions mapped to display context
  const sizes = {
    small: { logoHeight: 22, title: '0.9rem', subtitle: '0.48rem', gap: 1 },
    medium: { logoHeight: 30, title: '1.15rem', subtitle: '0.56rem', gap: 1.25 },
    large: { logoHeight: 44, title: '1.5rem', subtitle: '0.72rem', gap: 1.5 },
  };
  const s = sizes[size];

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: s.gap,
        userSelect: 'none',
      }}
    >
      {/* Real RITES SVG Corporate Logo */}
      <img
        src={ritesLogo}
        alt="RITES Logo"
        style={{
          height: s.logoHeight,
          width: 'auto',
          objectFit: 'contain',
          display: 'block',
        }}
      />

      {variant !== 'icon-only' && (
        <Box sx={{ borderLeft: '1.5px solid #BDC3C7', pl: 1, ml: 0.5 }}>
          <Typography
            sx={{
              fontFamily: '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif',
              fontWeight: 800,
              fontSize: s.title,
              color: '#0A3D62', // RITES Corporate Navy
              lineHeight: 1,
              letterSpacing: '-0.3px',
            }}
          >
            Healthcare
          </Typography>
          {variant === 'full' && (
            <Typography
              sx={{
                color: '#566573',
                letterSpacing: '0.4px',
                textTransform: 'uppercase',
                fontWeight: 700,
                mt: 0.3,
                fontSize: s.subtitle,
                display: 'block',
              }}
            >
              A Govt. of India Enterprise
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
};

export default CompanyLogo;
