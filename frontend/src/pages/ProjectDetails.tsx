import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Chip,
  Grid,
  Paper,
  Stack,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  People as PeopleIcon,
  Person as PersonIcon,
  Timeline as TimelineIcon
} from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { projectsApi } from '../api/projects';
import { Project, ProjectAnalytics, ProjectUser } from '../types';
import LoadingScreen from '../components/LoadingScreen';
import StatCard from '../components/StatCard';
import ProjectEventsTable from '../components/projects/ProjectEventsTable';
import EventsOverTimeChart from '../components/projects/EventsOverTimeChart';
import EventsSection from '../components/projects/EventsSection';
import ExportEventsButton from '../components/projects/ExportEventsButton';
import { useAlert } from '../context/AlertContext';
import { getErrorMessage } from '../api/client';
import { formatTimestamp } from '../utils/format';

const PROJECT_TABS = [
  'Overview',
  'Users',
  'Login Activity',
  'Application Activity',
  'Successful Operations',
  'Failed Operations',
  'Audit Logs',
  'Analytics'
];

export default function ProjectDetails() {
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  const { showError } = useAlert();

  const [project, setProject] = useState<Project | null>(null);
  const [analytics, setAnalytics] = useState<ProjectAnalytics | null>(null);
  const [users, setUsers] = useState<ProjectUser[] | null>(null);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    if (!projectId) return;
    let mounted = true;
    projectsApi
      .get(projectId)
      .then(({ data }) => {
        if (mounted) setProject(data);
      })
      .catch((error) => {
        if (mounted) showError(getErrorMessage(error));
      });
    return () => {
      mounted = false;
    };
  }, [projectId, showError]);

  useEffect(() => {
    if (!projectId) return;
    let mounted = true;
    projectsApi
      .analytics(projectId)
      .then(({ data }) => {
        if (mounted) setAnalytics(data);
      })
      .catch((error) => {
        if (mounted) showError(getErrorMessage(error));
      });
    return () => {
      mounted = false;
    };
  }, [projectId, showError]);

  useEffect(() => {
    if (!projectId || tab !== 1) return;
    let mounted = true;
    projectsApi
      .users(projectId)
      .then(({ data }) => {
        if (mounted) setUsers(data);
      })
      .catch((error) => {
        if (mounted) showError(getErrorMessage(error));
      });
    return () => {
      mounted = false;
    };
  }, [projectId, tab, showError]);

  if (!project || !analytics) return <LoadingScreen label="Loading project..." />;

  const stats = [
    { title: 'Total Users', value: analytics.totalUsers, icon: <PeopleIcon />, color: '#1565c0' },
    { title: 'Active Users', value: analytics.activeUsers, icon: <PersonIcon />, color: '#6a1b9a' },
    { title: 'Total Events', value: analytics.totalEvents, icon: <TimelineIcon />, color: '#ef6c00' },
    { title: 'Successful', value: analytics.successfulEvents, icon: <CheckCircleIcon />, color: '#2e7d32' },
    { title: 'Failed', value: analytics.failedEvents, icon: <ErrorIcon />, color: '#c62828' },
    { title: 'Success Rate', value: `${analytics.successRate}%`, icon: <TimelineIcon />, color: '#1565c0' }
  ];

  const userOptions = Array.from(
    new Set((users ?? []).map((u) => u.userId || u.userEmail).filter(Boolean) as string[])
  );

  return (
    <Box>
      <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1 }}>
        <IconButton onClick={() => navigate('/projects')} size="small" sx={{ mr: 0.5 }}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5">{project.projectName}</Typography>
        <Chip
          size="small"
          label={project.status}
          color={project.status === 'active' ? 'success' : 'error'}
          variant="outlined"
          sx={{ textTransform: 'capitalize' }}
        />
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
        {project.description} · {project.projectId}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {analytics.lastActivity
          ? `Last activity: ${formatTimestamp(analytics.lastActivity)}`
          : 'No activity recorded yet'}
      </Typography>

      {analytics.totalEvents === 0 && (
        <Alert severity="info" sx={{ mt: 2 }}>
          No events have been received yet. The project shows real data only — 0 users, 0 events,
          0 successful, 0 failed until Translatrix streams events to POST /api/events.
        </Alert>
      )}

      <Tabs
        value={tab}
        onChange={(_event, newValue) => setTab(newValue)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ mt: 3, mb: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        {PROJECT_TABS.map((label) => (
          <Tab key={label} label={label} />
        ))}
      </Tabs>

      {tab === 0 && (
        <Stack spacing={3}>
          <Grid container spacing={2}>
            {stats.map((stat) => (
              <Grid item xs={6} md={4} key={stat.title}>
                <StatCard {...stat} />
              </Grid>
            ))}
          </Grid>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Events over the last 30 days
            </Typography>
            <EventsOverTimeChart data={analytics.eventsOverTime} />
          </Paper>
          <Box>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
              <Typography variant="h6">
                Recent Activity
              </Typography>
              <ExportEventsButton projectId={projectId} />
            </Stack>
            <ProjectEventsTable
              events={analytics.recentActivity}
              totalElements={analytics.recentActivity.length}
              page={0}
              size={10}
              onPageChange={() => undefined}
              onRowsPerPageChange={() => undefined}
              emptyLabel="No recent activity"
            />
          </Box>
        </Stack>
      )}

      {tab === 1 && (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>User ID</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Last Activity</TableCell>
                <TableCell align="right">Total Events</TableCell>
                <TableCell align="right">Successful</TableCell>
                <TableCell align="right">Failed</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(users ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                      No users recorded yet
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                (users ?? []).map((user) => (
                  <TableRow key={user.userId || user.userEmail || 'unknown'} hover>
                    <TableCell>{user.userId || '—'}</TableCell>
                    <TableCell>{user.userName || '—'}</TableCell>
                    <TableCell>{user.userEmail || '—'}</TableCell>
                    <TableCell>{user.lastActivity ? formatTimestamp(user.lastActivity) : '—'}</TableCell>
                    <TableCell align="right">{user.totalEvents}</TableCell>
                    <TableCell align="right" sx={{ color: 'success.main', fontWeight: 600 }}>
                      {user.successfulEvents}
                    </TableCell>
                    <TableCell align="right" sx={{ color: 'error.main', fontWeight: 600 }}>
                      {user.failedEvents}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {tab === 2 && <EventsSection projectId={projectId} eventType="LOGIN" showEmail />}

      {tab === 3 && <EventsSection projectId={projectId} showEmail />}

      {tab === 4 && (
        <EventsSection
          projectId={projectId}
          status="SUCCESS"
          emptyLabel="No successful operations recorded"
        />
      )}

      {tab === 5 && (
        <EventsSection
          projectId={projectId}
          status="FAILURE"
          emptyLabel="No failed operations recorded"
        />
      )}

      {tab === 6 && (
        <EventsSection projectId={projectId} filterable showEmail userOptions={userOptions} />
      )}

      {tab === 7 && (
        <Stack spacing={3}>
          <Grid container spacing={2}>
            {stats.map((stat) => (
              <Grid item xs={6} md={4} key={stat.title}>
                <StatCard {...stat} />
              </Grid>
            ))}
          </Grid>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Events over the last 30 days
            </Typography>
            <EventsOverTimeChart data={analytics.eventsOverTime} />
          </Paper>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Recent Successful Operations
              </Typography>
<ProjectEventsTable
              events={analytics.recentActivity}
              totalElements={analytics.recentActivity.length}
              page={0}
              size={50}
              onPageChange={() => undefined}
              onRowsPerPageChange={() => undefined}
              emptyLabel="No recent activity"
            />
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Recent Failures
              </Typography>
<ProjectEventsTable
                events={analytics.recentFailures}
                totalElements={analytics.recentFailures.length}
                page={0}
                size={50}
                onPageChange={() => undefined}
                onRowsPerPageChange={() => undefined}
                emptyLabel="No failures"
              />
            </Grid>
          </Grid>
          <Box>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Recent Activity
            </Typography>
            <ProjectEventsTable
              events={analytics.recentActivity}
              totalElements={analytics.recentActivity.length}
              page={0}
              size={10}
              onPageChange={() => undefined}
              onRowsPerPageChange={() => undefined}
              emptyLabel="No recent activity"
            />
          </Box>
        </Stack>
      )}
    </Box>
  );
}
