import { useCallback, useEffect, useState } from 'react';
import { Box, FormControl, InputLabel, MenuItem, Paper, Select, Stack, TextField, Button } from '@mui/material';
import { projectsApi } from '../../api/projects';
import { Page, ProjectEvent } from '../../types';
import ProjectEventsTable from './ProjectEventsTable';
import ExportEventsButton from './ExportEventsButton';
import { useAlert } from '../../context/AlertContext';
import { getErrorMessage } from '../../api/client';
import { EVENT_TYPE_ORDER } from './eventTypeOptions';

interface EventsSectionProps {
  projectId: string;
  eventType?: string;
  status?: string;
  showEmail?: boolean;
  emptyLabel?: string;
  filterable?: boolean;
  userOptions?: string[];
}

export default function EventsSection({
  projectId,
  eventType,
  status,
  showEmail = false,
  emptyLabel,
  filterable = false,
  userOptions = []
}: EventsSectionProps) {
  const [data, setData] = useState<Page<ProjectEvent> | null>(null);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(50);
  const [userFilter, setUserFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const { showError } = useAlert();

  const load = useCallback(() => {
    projectsApi
      .events(projectId, {
        page,
        size,
        eventType: typeFilter || eventType,
        status: statusFilter || status,
        user: userFilter || undefined
      })
      .then(({ data: result }) => setData(result))
      .catch((error) => showError(getErrorMessage(error)));
  }, [projectId, page, size, typeFilter, statusFilter, userFilter, eventType, status, showError]);

  useEffect(() => {
    load();
  }, [load, page, size]);

  const handleUserChange = (value: string) => {
    setUserFilter(value);
    setPage(0);
  };

  const handleTypeChange = (value: string) => {
    setTypeFilter(value);
    setPage(0);
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    setPage(0);
  };

  return (
    <Box>
      {filterable && (
        <Paper sx={{ p: 2, mb: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>User</InputLabel>
              <Select label="User" value={userFilter} onChange={(e) => handleUserChange(e.target.value)}>
                <MenuItem value="">All users</MenuItem>
                {userOptions.map((user) => (
                  <MenuItem key={user} value={user}>
                    {user}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel>Event Type</InputLabel>
              <Select label="Event Type" value={typeFilter} onChange={(e) => handleTypeChange(e.target.value)}>
                <MenuItem value="">All event types</MenuItem>
                {EVENT_TYPE_ORDER.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Status</InputLabel>
              <Select label="Status" value={statusFilter} onChange={(e) => handleStatusChange(e.target.value)}>
                <MenuItem value="">All</MenuItem>
                <MenuItem value="SUCCESS">Success</MenuItem>
                <MenuItem value="FAILURE">Failure</MenuItem>
              </Select>
            </FormControl>
            <Button
              variant="outlined"
              onClick={() => {
                setUserFilter('');
                setTypeFilter('');
                setStatusFilter('');
                setPage(0);
              }}
            >
              Reset
            </Button>
          </Stack>
        </Paper>
      )}

      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 1 }}>
        <ExportEventsButton projectId={projectId} />
      </Stack>

      <ProjectEventsTable
        events={data?.content ?? []}
        totalElements={data?.totalElements ?? 0}
        page={data?.number ?? 0}
        size={data?.size ?? size}
        onPageChange={setPage}
        onRowsPerPageChange={(newSize) => {
          setSize(newSize);
          setPage(0);
        }}
        emptyLabel={emptyLabel}
        showEmail={showEmail}
      />
    </Box>
  );
}
