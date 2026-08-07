import { Box, LinearProgress, Typography } from '@mui/material';

interface PasswordStrengthMeterProps {
  password: string;
}

function evaluate(password: string): { score: number; label: string; color: 'error' | 'warning' | 'success' } {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score === 0) return { score: 0, label: 'Very Weak', color: 'error' };
  if (score === 1) return { score: 1, label: 'Weak', color: 'error' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'warning' };
  if (score === 3) return { score: 3, label: 'Good', color: 'warning' };
  return { score: 4, label: 'Strong', color: 'success' };
}

export default function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  if (!password) return null;
  const { score, label, color } = evaluate(password);

  return (
    <Box sx={{ mt: 1 }}>
      <LinearProgress
        variant="determinate"
        value={(score / 4) * 100}
        color={color}
        sx={{ height: 6, borderRadius: 3 }}
      />
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
        Password strength: <strong style={{ color: color }}>{label}</strong>
      </Typography>
    </Box>
  );
}
