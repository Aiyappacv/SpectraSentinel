import {
  AppBar,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Grid,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import {
  AdminPanelSettings,
  Analytics,
  AssignmentInd,
  Dashboard as DashboardIcon,
  Lock as LockIcon,
  Login as LoginIcon,
  ManageAccounts,
  NightsStay as NightsStayIcon,
  PersonAdd,
  Shield as ShieldIcon,
  VerifiedUser,
  WbSunny as WbSunnyIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';

const features = [
  {
    icon: <VerifiedUser />,
    title: 'Multi-Factor Authentication',
    description: 'Username + password followed by a 6-digit one-time password (OTP) delivered via email/SMS (simulated on the backend console).'
  },
  {
    icon: <LockIcon />,
    title: 'JWT + Refresh Tokens',
    description: 'Short-lived access tokens with automatic refresh, token validation and graceful session timeout.'
  },
  {
    icon: <AdminPanelSettings />,
    title: 'Role Based Access Control',
    description: 'ADMIN, MANAGER and EMPLOYEE roles with fine-grained permissions. Unauthorized access returns 403 Forbidden.'
  },
  {
    icon: <Analytics />,
    title: 'Audit Logging',
    description: 'Every login, logout, registration, OTP verification, password change and role change is recorded with IP and timestamp.'
  }
];

const demoAccounts = [
  { role: 'ADMIN', email: 'prathamaiyappacv@gmail.com', password: 'Pratham@172k3' },
  { role: 'MANAGER', email: 'manager@iamdemo.com', password: 'Manager@123' },
  { role: 'EMPLOYEE', email: 'employee@iamdemo.com', password: 'Employee@123' }
];

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <Box>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'primary.main',
                color: '#fff'
              }}
            >
              <ShieldIcon />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              IAM Demo
            </Typography>
          </Box>
          <Box sx={{ flexGrow: 1 }} />
          <IconButton onClick={toggleMode} sx={{ mr: 1 }}>
            {mode === 'light' ? <NightsStayIcon /> : <WbSunnyIcon />}
          </IconButton>
          {user ? (
            <Button variant="contained" startIcon={<DashboardIcon />} onClick={() => navigate('/dashboard')}>
              Go to Dashboard
            </Button>
          ) : (
            <>
              <Button color="inherit" onClick={() => navigate('/login')}>
                Login
              </Button>
              <Button variant="contained" startIcon={<PersonAdd />} onClick={() => navigate('/register')}>
                Register
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>

      <Box
        sx={{
          background: (theme) =>
            `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 55%, ${theme.palette.secondary.main} 100%)`,
          color: '#fff',
          py: { xs: 6, md: 10 }
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={7}>
              <Typography variant="h3" sx={{ fontWeight: 800, mb: 2 }}>
                Enterprise Identity &amp; Access Management
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 400, opacity: 0.95, mb: 3 }}>
                A complete demonstration of modern IAM concepts: MFA login, JWT security, role based
                access control and comprehensive audit logging.
              </Typography>
              <Stack direction={isMobile ? 'column' : 'row'} spacing={2}>
                <Button
                  size="large"
                  variant="contained"
                  color="inherit"
                  sx={{ color: 'primary.main', fontWeight: 700 }}
                  startIcon={<LoginIcon />}
                  onClick={() => navigate('/login')}
                >
                  Get Started
                </Button>
                <Button
                  size="large"
                  variant="outlined"
                  sx={{ borderColor: '#fff', color: '#fff', fontWeight: 700 }}
                  startIcon={<ManageAccounts />}
                  onClick={() => navigate('/register')}
                >
                  Create an Account
                </Button>
              </Stack>
            </Grid>
            <Grid item xs={12} md={5}>
              <Card sx={{ backgroundColor: 'rgba(255,255,255,0.12)', boxShadow: 'none', border: 1, borderColor: 'rgba(255,255,255,0.3)' }}>
                <CardContent sx={{ color: '#fff' }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
                    How the secure login flow works
                  </Typography>
                  {[
                    '1. Enter your username & password',
                    '2. Backend validates credentials',
                    '3. A 6-digit OTP is generated (printed in the backend console)',
                    '4. You enter the OTP on the verification screen',
                    '5. JWT access + refresh tokens are issued',
                    '6. You land on your role-based dashboard'
                  ].map((step) => (
                    <Typography key={step} variant="body2" sx={{ mb: 1, opacity: 0.95 }}>
                      {step}
                    </Typography>
                  ))}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Typography variant="h4" align="center" sx={{ mb: 1 }}>
          Built with enterprise-grade technology
        </Typography>
        <Typography variant="body1" align="center" color="text.secondary" sx={{ mb: 5 }}>
          Spring Boot 3 · Java 21 · Spring Security · JWT · React 18 · TypeScript · Material UI
        </Typography>

        <Grid container spacing={3}>
          {features.map((feature) => (
            <Grid item xs={12} sm={6} md={3} key={feature.title}>
              <Card sx={{ height: '100%', textAlign: 'center', p: 2 }}>
                <Box
                  sx={{
                    width: 56,
                    height: 56,
                    mx: 'auto',
                    mb: 2,
                    borderRadius: 3,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'primary.main',
                    color: '#fff'
                  }}
                >
                  {feature.icon}
                </Box>
                <Typography variant="h6" sx={{ mb: 1 }}>
                  {feature.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {feature.description}
                </Typography>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Paper sx={{ mt: 8, p: 3 }} elevation={0} variant="outlined">
          <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 2 }}>
            <AssignmentInd color="primary" />
            <Typography variant="h6">Demo Accounts</Typography>
          </Stack>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Role</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Password</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {demoAccounts.map((account) => (
                  <TableRow key={account.role} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {account.role}
                      </Typography>
                    </TableCell>
                    <TableCell>{account.email}</TableCell>
                    <TableCell>{account.password}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </Container>

      <Box sx={{ borderTop: 1, borderColor: 'divider', py: 3 }}>
        <Container maxWidth="lg">
          <Typography variant="body2" color="text.secondary" align="center">
            IAM Demo — a reference implementation of Identity &amp; Access Management
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}
