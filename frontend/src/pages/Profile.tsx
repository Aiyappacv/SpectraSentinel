import { useEffect, useState, FormEvent } from 'react';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { Badge as BadgeIcon, Visibility, VisibilityOff } from '@mui/icons-material';
import { profileApi } from '../api/profile';
import { User } from '../types';
import LoadingScreen from '../components/LoadingScreen';
import { formatTimestamp } from '../utils/format';
import PasswordStrengthMeter from '../components/PasswordStrengthMeter';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import { getErrorMessage } from '../api/client';

const roleColors: Record<string, string> = {
  ADMIN: 'error',
  MANAGER: 'warning',
  EMPLOYEE: 'success'
};

export default function Profile() {
  const { user: contextUser, setUser } = useAuth();
  const { showError, showSuccess } = useAlert();

  const [profile, setProfile] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    profileApi
      .get()
      .then(({ data }) => {
        if (!mounted) return;
        setProfile(data);
        setName(data.name);
        setEmail(data.email);
        setPhone(data.phone ?? '');
      })
      .catch((error) => {
        if (mounted) showError(getErrorMessage(error));
      });
    return () => {
      mounted = false;
    };
  }, [showError]);

  const handleUpdateProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await profileApi.update({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined
      });
      setUser(data.data);
      setProfile(data.data);
      setName(data.data.name);
      setEmail(data.data.email);
      setPhone(data.data.phone ?? '');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showSuccess(data.message);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (!profile) return <LoadingScreen label="Loading profile..." />;

  const passwordProvided = newPassword.length > 0 || confirmPassword.length > 0;
  const roleColor = (roleColors[profile.role] ?? 'default') as 'error' | 'warning' | 'success' | 'default';

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 3 }}>
        My Profile
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Avatar sx={{ width: 96, height: 96, mx: 'auto', mb: 2, bgcolor: 'secondary.main', fontSize: 40 }}>
                {profile.name.charAt(0).toUpperCase()}
              </Avatar>
              <Typography variant="h6">{profile.name}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {profile.email}
              </Typography>
              {profile.phone && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {profile.phone}
                </Typography>
              )}
              <Chip label={profile.role} color={roleColor} sx={{ fontWeight: 600 }} />
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Permissions
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap justifyContent="center">
                {profile.permissions.map((permission) => (
                  <Chip key={permission} size="small" icon={<BadgeIcon />} label={permission} variant="outlined" />
                ))}
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
                Member since {profile.createdAt ? formatTimestamp(profile.createdAt) : 'N/A'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Edit Profile
              </Typography>
              <form onSubmit={handleUpdateProfile}>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Full name"
                      fullWidth
                      required
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Email"
                      type="email"
                      fullWidth
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      label="Phone number (for SMS codes)"
                      type="tel"
                      fullWidth
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="+15551234567"
                      helperText="Enter your phone number to receive OTPs by SMS."
                    />
                  </Grid>

                  <Grid item xs={12}>
                    <Divider sx={{ my: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        Change Password (optional)
                      </Typography>
                    </Divider>
                  </Grid>

                  <Grid item xs={12}>
                    <TextField
                      label="Current password"
                      type={showPassword ? 'text' : 'password'}
                      fullWidth
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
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
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="New password"
                      type={showPassword ? 'text' : 'password'}
                      fullWidth
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      autoComplete="new-password"
                    />
                    <PasswordStrengthMeter password={newPassword} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Confirm new password"
                      type={showPassword ? 'text' : 'password'}
                      fullWidth
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      autoComplete="new-password"
                      error={passwordProvided && newPassword !== confirmPassword}
                      helperText={passwordProvided && newPassword !== confirmPassword ? 'Passwords do not match' : ' '}
                    />
                  </Grid>
                </Grid>

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={saving || (passwordProvided && newPassword !== confirmPassword)}
                  sx={{ mt: 2 }}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
