import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#0A3D62', // RITES Navy
      light: '#1B4F72',
      dark: '#052A44',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#0056B3', // Bootstrap Primary Blue
      light: '#007BFF',
      dark: '#004085',
      contrastText: '#FFFFFF',
    },
    background: {
      default: '#F4F6F7', // Classic Light Gray
      paper: '#FFFFFF',
    },
    text: {
      primary: '#2C3E50', // Classic Dark Slate
      secondary: '#5D6D7E',
    },
    error: {
      main: '#C0392B', // Red alert borders
      light: '#EC7063',
    },
    success: {
      main: '#1E8449',
    },
    divider: '#BDC3C7', // Slate grey borders
  },
  typography: {
    fontFamily: '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif',
    h4: {
      fontFamily: '"IBM Plex Sans", Arial, sans-serif',
      fontWeight: 700,
      fontSize: '1.6rem',
      color: '#0A3D62',
    },
    h5: {
      fontFamily: '"IBM Plex Sans", Arial, sans-serif',
      fontWeight: 700,
      fontSize: '1.3rem',
      color: '#0A3D62',
    },
    h6: {
      fontWeight: 700,
      fontSize: '1.1rem',
      color: '#0A3D62',
    },
    subtitle1: {
      fontWeight: 600,
      fontSize: '0.9rem',
    },
    body1: {
      fontSize: '0.85rem',
      lineHeight: 1.5,
    },
    button: {
      fontWeight: 600,
      fontSize: '0.8rem',
      textTransform: 'none', // Flat, no uppercase transformation
    },
  },
  shape: {
    borderRadius: 4, // Classic sharp 4px border-radius
  },
  shadows: [
    'none',
    '0 1px 2px rgba(0,0,0,0.05)', // Minimal, flat elevation
    '0 1px 3px rgba(0,0,0,0.1)',
    '0 2px 4px rgba(0,0,0,0.08)',
    ...Array(21).fill('0 2px 5px rgba(0,0,0,0.1)'),
  ],
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 4,
          padding: '6px 16px', // Compact Bootstrap size
          boxShadow: 'none',
          '&:hover': {
            boxShadow: 'none',
            transform: 'none', // No hover zoom animations
          },
          '&:active': {
            transform: 'none',
          },
        },
        containedPrimary: {
          background: '#0A3D62',
          border: '1px solid #052A44',
          '&:hover': {
            background: '#052A44',
          },
        },
        containedSecondary: {
          background: '#0056B3',
          border: '1px solid #004085',
          '&:hover': {
            background: '#004085',
          },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 4,
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: '#0A3D62',
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: '#0056B3',
              borderWidth: '1.5px',
            },
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 4,
          border: '1px solid #BDC3C7', // Thin grey borders
          boxShadow: 'none', // No soft blur shadows
        },
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        root: {
          color: '#BDC3C7',
          '&.Mui-checked': {
            color: '#0A3D62',
          },
        },
      },
    },
  },
});

export default theme;
