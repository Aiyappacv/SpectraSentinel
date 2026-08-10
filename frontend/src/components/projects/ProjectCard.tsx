import { ReactNode } from 'react';
import { Box, Card, CardActionArea, CardContent, Chip, Divider, Grid, Stack, Typography } from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Extension as ExtensionIcon,
  People as PeopleIcon,
  Person as PersonIcon,
  Schedule as ScheduleIcon,
  Timeline as TimelineIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { Project } from '../../types';
import { formatTimestamp } from '../../utils/format';

interface ProjectCardProps {
  project: Project;
}

export default function ProjectCard({ project }: ProjectCardProps) {
  const navigate = useNavigate();
  const { stats } = project;
  const statusColor = project.status === 'active' ? 'success' : 'error';

  return (
    <Card>
      <CardActionArea onClick={() => navigate(`/projects/${project.projectId}`)}>
        <CardContent>
          <Stack direction="row" alignItems="flex-start" justifyContent="space-between" gap={1}>
            <Stack direction="row" alignItems="center" gap={1.5}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'primary.main',
                  color: '#fff',
                  flexShrink: 0
                }}
              >
                <ExtensionIcon />
              </Box>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                  {project.projectName}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {project.projectId}
                </Typography>
              </Box>
            </Stack>
            <Chip size="small" label={project.status} color={statusColor} variant="outlined" sx={{ textTransform: 'capitalize' }} />
          </Stack>

          {project.description && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
              {project.description}
            </Typography>
          )}

          <Divider sx={{ my: 2 }} />

          <Grid container spacing={1.5}>
            <Grid item xs={6} sm={4}>
              <Stat label="Total Users" value={stats.totalUsers} icon={<PeopleIcon />} />
            </Grid>
            <Grid item xs={6} sm={4}>
              <Stat label="Active Users" value={stats.activeUsers} icon={<PersonIcon />} />
            </Grid>
            <Grid item xs={6} sm={4}>
              <Stat label="Total Events" value={stats.totalEvents} icon={<TimelineIcon />} />
            </Grid>
            <Grid item xs={6} sm={4}>
              <Stat label="Successful" value={stats.successfulEvents} icon={<CheckCircleIcon />} color="#2e7d32" />
            </Grid>
            <Grid item xs={6} sm={4}>
              <Stat label="Failed" value={stats.failedEvents} icon={<ErrorIcon />} color="#c62828" />
            </Grid>
            <Grid item xs={6} sm={4}>
              <Stat label="Success Rate" value={`${stats.successRate}%`} icon={<TimelineIcon />} />
            </Grid>
          </Grid>

          {project.lastActivity && (
            <Stack direction="row" alignItems="center" gap={0.75} sx={{ mt: 2 }}>
              <ScheduleIcon fontSize="small" color="disabled" />
              <Typography variant="caption" color="text.secondary">
                Last activity: {formatTimestamp(project.lastActivity)}
              </Typography>
            </Stack>
          )}
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

function Stat({ label, value, icon, color = 'text.secondary' }: { label: string; value: number | string; icon: ReactNode; color?: string }) {
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color }}>
        <Box component="span" sx={{ display: 'flex', fontSize: 16 }}>{icon}</Box>
        <Typography variant="h6" sx={{ fontWeight: 700, color, lineHeight: 1 }}>
          {value}
        </Typography>
      </Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}
