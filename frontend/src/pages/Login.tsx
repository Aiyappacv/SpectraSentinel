import { useState, FormEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Container,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Link,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { LockOutlined, Visibility, VisibilityOff } from '@mui/icons-material';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import { getErrorMessage } from '../api/client';

const demoAccounts = [
  { role: 'ADMIN', email: 'prathamaiyappacv@gmail.com', password: 'Pratham@172k3' },
  { role: 'MANAGER', email: 'manager@iamdemo.com', password: 'Manager@123' },
  { role: 'EMPLOYEE', email: 'employee@iamdemo.com', password: 'Employee@123' }
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const { showError, showSuccess } = useAlert();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const pending = await login(email, password, rememberMe);
      showSuccess(pending.message);
      navigate('/verify-otp');
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Paper sx={{ p: { xs: 3, md: 4 } }}>
        <Stack spacing={2} alignItems="center" sx={{ mb: 3 }}>
          <Box
            sx={{
              width: 64,
              height: 64,
              borderRadius: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'primary.main',
              color: '#fff'
            }}
          >
            <LockOutlined fontSize="large" />
          </Box>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h5">Welcome back</Typography>
            <Typography variant="body2" color="text.secondary">
              Sign in to your Spectra Sentinel account
            </Typography>
          </Box>
        </Stack>

        {searchParams.get('expired') === 'true' && (
          <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
            Your session has expired. Please login again.
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <TextField
            label="Email"
            type="email"
            fullWidth
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            sx={{ mb: 2 }}
            autoComplete="email"
          />
          <TextField
            label="Password"
            type={showPassword ? 'text' : 'password'}
            fullWidth
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            sx={{ mb: 1 }}
            autoComplete="current-password"
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPassword((value) => !value)} edge="end">
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              )
            }}
          />

          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
            <FormControlLabel
              control={
                <Checkbox checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
              }
              label="Remember me"
            />
            <Link href="/forgot-password" variant="body2" underline="hover">
              Forgot password?
            </Link>
          </Stack>

          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={loading}
            sx={{ py: 1.25 }}
          >
            {loading ? 'Verifying...' : 'Sign In'}
          </Button>
        </form>

        <Typography variant="body2" align="center" sx={{ mt: 2 }}>
          Don&apos;t have an account?{' '}
          <Link href="/register" underline="hover">
            Register here
          </Link>
        </Typography>

        <Box sx={{ mt: 4 }}>
          <Alert severity="info" variant="outlined" sx={{ borderRadius: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Demo accounts — click to autofill
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              {demoAccounts.map((account) => (
                <Button
                  key={account.role}
                  size="small"
                  variant="outlined"
                  onClick={() => {
                    setEmail(account.email);
                    setPassword(account.password);
                  }}
                >
                  {account.role}
                </Button>
              ))}
            </Stack>
            <Typography variant="caption" sx={{ display: 'block', mt: 1.5 }}>
              After signing in, a 6-digit OTP is printed in the <strong>backend console</strong>.
            </Typography>
          </Alert>
        </Box>
      </Paper>
    </Container>
  );
}
