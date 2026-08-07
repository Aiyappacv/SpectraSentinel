import { useState, FormEvent } from 'react';
import {
  Box,
  Button,
  Container,
  IconButton,
  InputAdornment,
  Link,
  Paper,
  Stack,
  TextField,
  Typography,
  Stepper,
  Step,
  StepLabel
} from '@mui/material';
import { LockReset, Visibility, VisibilityOff } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/auth';
import { useAlert } from '../context/AlertContext';
import PasswordStrengthMeter from '../components/PasswordStrengthMeter';
import { getErrorMessage } from '../api/client';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPassword() {
  const [activeStep, setActiveStep] = useState(0);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { showError, showSuccess } = useAlert();
  const navigate = useNavigate();

  const handleRequestCode = async (event: FormEvent) => {
    event.preventDefault();
    if (!EMAIL_REGEX.test(email.trim())) {
      showError('Please enter a valid email address');
      return;
    }
    setLoading(true);
    try {
      const { data } = await authApi.forgotPassword(email.trim());
      showSuccess(data.message);
      setActiveStep(1);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      showError('Please enter the 6-digit reset code');
      return;
    }
    if (newPassword.length < 8) {
      showError('New password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      const { data } = await authApi.resetPassword({
        email: email.trim(),
        otp,
        newPassword
      });
      showSuccess(data.message);
      navigate('/login');
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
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
              backgroundColor: 'warning.main',
              color: '#fff'
            }}
          >
            <LockReset fontSize="large" />
          </Box>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h5">Reset your password</Typography>
            <Typography variant="body2" color="text.secondary">
              Verify your identity with a reset code
            </Typography>
          </Box>
        </Stack>

        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
          <Step>
            <StepLabel>Request code</StepLabel>
          </Step>
          <Step>
            <StepLabel>Reset password</StepLabel>
          </Step>
        </Stepper>

        {activeStep === 0 ? (
          <form onSubmit={handleRequestCode}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Enter the email associated with your account and a 6-digit reset code will be generated
              in the backend console (simulating email delivery).
            </Typography>
            <TextField
              label="Email"
              type="email"
              fullWidth
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              sx={{ mb: 3 }}
            />
            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={loading}
              sx={{ py: 1.25 }}
            >
              {loading ? 'Sending...' : 'Send reset code'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleReset}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Check the backend console for the 6-digit reset code sent to <strong>{email}</strong>.
            </Typography>
            <TextField
              label="Reset code"
              fullWidth
              required
              value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
              inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 6 }}
              sx={{ mb: 2 }}
            />
            <TextField
              label="New password"
              type={showPassword ? 'text' : 'password'}
              fullWidth
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              autoComplete="new-password"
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
            <PasswordStrengthMeter password={newPassword} />
            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={loading}
              sx={{ py: 1.25, mt: 3 }}
            >
              {loading ? 'Resetting...' : 'Reset password'}
            </Button>
          </form>
        )}

        <Typography variant="body2" align="center" sx={{ mt: 2 }}>
          Remembered your password?{' '}
          <Link href="/login" underline="hover">
            Back to login
          </Link>
        </Typography>
      </Paper>
    </Container>
  );
}
