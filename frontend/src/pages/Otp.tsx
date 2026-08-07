import { useState, FormEvent } from 'react';
import {
  Box,
  Button,
  Container,
  Paper,
  Stack,
  TextField,
  Typography,
  Alert
} from '@mui/material';
import { VerifiedUser } from '@mui/icons-material';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import { getErrorMessage } from '../api/client';

export default function Otp() {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const { otpEmail, verifyOtp, resendOtp } = useAuth();
  const { showError, showSuccess } = useAlert();
  const navigate = useNavigate();

  if (!otpEmail) {
    return <Navigate to="/login" replace />;
  }

  const handleVerify = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      showError('Please enter the 6-digit verification code');
      return;
    }
    setLoading(true);
    try {
      await verifyOtp(otp);
      showSuccess('Login successful. Redirecting to dashboard...');
      navigate('/dashboard');
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await resendOtp();
      showSuccess('A new verification code has been generated. Check the backend console.');
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setResending(false);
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
              backgroundColor: 'success.main',
              color: '#fff'
            }}
          >
            <VerifiedUser fontSize="large" />
          </Box>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h5">Two-Factor Verification</Typography>
            <Typography variant="body2" color="text.secondary">
              A 6-digit code was generated for <strong>{otpEmail}</strong>. Check the backend console.
            </Typography>
          </Box>
        </Stack>

        <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
          The OTP is printed in the backend console to simulate email/SMS delivery.
        </Alert>

        <form onSubmit={handleVerify}>
          <TextField
            label="Verification code"
            fullWidth
            required
            autoFocus
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
            inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 6 }}
            placeholder="000000"
            sx={{ mb: 3 }}
            helperText="Enter the 6-digit code from the backend console"
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={loading}
            sx={{ py: 1.25 }}
          >
            {loading ? 'Verifying...' : 'Verify & Sign In'}
          </Button>
        </form>

        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 2 }}>
          <Button color="inherit" onClick={() => navigate('/login')}>
            Back to login
          </Button>
          <Button onClick={handleResend} disabled={resending} color="secondary">
            {resending ? 'Resending...' : 'Resend code'}
          </Button>
        </Stack>
      </Paper>
    </Container>
  );
}
