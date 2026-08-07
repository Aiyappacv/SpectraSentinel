import { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Chip,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import {
  AdminPanelSettings,
  Group as GroupIcon,
  History,
  Login as LoginIcon,
  ManageAccounts,
  People as PeopleIcon
} from '@mui/icons-material';
import { dashboardApi } from '../api/dashboard';
import { DashboardStats, AuditLog } from '../types';
import StatCard from '../components/StatCard';
import LoadingScreen from '../components/LoadingScreen';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import { getErrorMessage } from '../api/client';
import { formatTimestamp } from '../utils/format';

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const { hasPermission } = useAuth();
  const { showError } = useAlert();

  useEffect(() => {
    let mounted = true;
    dashboardApi
      .stats()
      .then(({ data }) => {
        if (mounted) setStats(data);
      })
      .catch((error) => {
        if (mounted) showError(getErrorMessage(error));
      });
    return () => {
      mounted = false;
    };
  }, [showError]);

  if (!stats) return <LoadingScreen label="Loading dashboard..." />;

  const cards = [
    { title: 'Total Users', value: stats.totalUsers, icon: <PeopleIcon />, color: '#1565c0' },
    { title: 'Logged In Users', value: stats.loggedInUsers, icon: <LoginIcon />, color: '#2e7d32' },
    { title: 'Admins', value: stats.admins, icon: <AdminPanelSettings />, color: '#c62828' },
    { title: 'Managers', value: stats.managers, icon: <ManageAccounts />, color: '#ef6c00' },
    { title: 'Employees', value: stats.employees, icon: <GroupIcon />, color: '#6a1b9a' }
  ];

  const renderAuditTable = (rows: AuditLog[], emptyText: string) => (
    <TableContainer component={Paper} elevation={0} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Time</TableCell>
            <TableCell>User</TableCell>
            <TableCell>Action</TableCell>
            <TableCell>IP</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} align="center">
                <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                  {emptyText}
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            rows.map((log) => (
              <TableRow key={log.id} hover>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatTimestamp(log.timestamp)}</TableCell>
                <TableCell>{log.user}</TableCell>
                <TableCell>
                  <Chip size="small" label={log.action} color="primary" variant="outlined" />
                </TableCell>
                <TableCell>{log.ip}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 3 }}>
        Overview
      </Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {cards.map((card) => (
          <Grid item xs={12} sm={6} md={4} lg={2.4} key={card.title}>
            <StatCard title={card.title} value={card.value} icon={card.icon} color={card.color} />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <LoginIcon color="primary" />
                <Typography variant="h6">Recent Logins</Typography>
              </Box>
              {renderAuditTable(stats.recentLogins, 'No recent logins')}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <History color="primary" />
                <Typography variant="h6">Recent Audit Logs</Typography>
              </Box>
              {hasPermission('VIEW_AUDIT_LOGS')
                ? renderAuditTable(stats.recentAuditLogs, 'No recent activity')
                : (
                  <Typography variant="body2" color="text.secondary">
                    You need the VIEW_AUDIT_LOGS permission to see audit logs.
                  </Typography>
                )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
