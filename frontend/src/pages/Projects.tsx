import { useEffect, useState } from 'react';
import { Box, Grid, Typography } from '@mui/material';
import { projectsApi } from '../api/projects';
import { Project } from '../types';
import ProjectCard from '../components/projects/ProjectCard';
import LoadingScreen from '../components/LoadingScreen';
import { useAlert } from '../context/AlertContext';
import { getErrorMessage } from '../api/client';

export default function Projects() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const { showError } = useAlert();

  useEffect(() => {
    let mounted = true;
    projectsApi
      .list()
      .then(({ data }) => {
        if (mounted) setProjects(data);
      })
      .catch((error) => {
        if (mounted) showError(getErrorMessage(error));
      });
    return () => {
      mounted = false;
    };
  }, [showError]);

  if (!projects) return <LoadingScreen label="Loading projects..." />;

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 1 }}>
        Projects
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Centralized monitoring of applications that stream activity events into IAM.
      </Typography>

      {projects.length === 0 ? (
        <Box sx={{ py: 8, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            No projects registered yet.
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {projects.map((project) => (
            <Grid item xs={12} md={6} key={project.projectId}>
              <ProjectCard project={project} />
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
