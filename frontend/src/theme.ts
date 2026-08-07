import { createTheme, Theme } from '@mui/material/styles';

export const lightTheme: Theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1565c0' },
    secondary: { main: '#1e88e5' },
    background: { default: '#f4f7fb', paper: '#ffffff' },
    success: { main: '#2e7d32' },
    error: { main: '#c62828' },
    warning: { main: '#ef6c00' }
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: `'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`,
    h4: { fontWeight: 700 },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 }
  },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 10 } } },
    MuiCard: {
      styleOverrides: {
        root: { borderRadius: 16, boxShadow: '0 2px 12px rgba(21,101,192,0.08)' }
      }
    },
    MuiTextField: { styleOverrides: { root: { borderRadius: 10 } } }
  }
});

export const darkTheme: Theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#64b5f6' },
    secondary: { main: '#42a5f5' },
    background: { default: '#0f172a', paper: '#1e293b' },
    success: { main: '#66bb6a' },
    error: { main: '#ef5350' },
    warning: { main: '#ffa726' }
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: `'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`,
    h4: { fontWeight: 700 },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 }
  },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 10 } } },
    MuiCard: {
      styleOverrides: { root: { borderRadius: 16, boxShadow: '0 2px 12px rgba(0,0,0,0.35)' } }
    }
  }
});
