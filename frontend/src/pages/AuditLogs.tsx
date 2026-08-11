import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material';
import { Download as DownloadIcon, Search as SearchIcon } from '@mui/icons-material';
import { auditApi } from '../api/audit';
import { AuditLog } from '../types';
import LoadingScreen from '../components/LoadingScreen';
import { useAlert } from '../context/AlertContext';
import { getErrorMessage } from '../api/client';
import { formatTimestamp } from '../utils/format';

export default function AuditLogs() {
  const [logs, setLogs] = useState<AuditLog[] | null>(null);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [exporting, setExporting] = useState(false);
  const { showError } = useAlert();

  useEffect(() => {
    let mounted = true;
    auditApi
      .list()
      .then(({ data }) => {
        if (mounted) setLogs(data);
      })
      .catch((error) => {
        if (mounted) showError(getErrorMessage(error));
      });
    return () => {
      mounted = false;
    };
  }, [showError]);

  if (!logs) return <LoadingScreen label="Loading audit logs..." />;

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await auditApi.exportExcel();
      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `audit_logs_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setExporting(false);
    }
  };

  const actions = Array.from(new Set(logs.map((log) => log.action))).sort();

  const filtered = logs.filter((log) => {
    const matchesSearch =
      log.user.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.ip.toLowerCase().includes(search.toLowerCase());
    const matchesAction = actionFilter === 'ALL' || log.action === actionFilter;
    return matchesSearch && matchesAction;
  });

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 3 }}>
        Audit Logs
      </Typography>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <TextField
          label="Search"
          placeholder="Search user, action or IP..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          size="small"
          sx={{ maxWidth: 400 }}
          InputProps={{ startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, opacity: 0.5 }} /> }}
        />
        <Select
          value={actionFilter}
          onChange={(event) => setActionFilter(event.target.value)}
          size="small"
          sx={{ minWidth: 220 }}
        >
          <MenuItem value="ALL">All actions</MenuItem>
          {actions.map((action) => (
            <MenuItem key={action} value={action}>
              {action}
            </MenuItem>
          ))}
        </Select>
        <Button
          variant="outlined"
          startIcon={<DownloadIcon />}
          onClick={handleExport}
          disabled={exporting || filtered.length === 0}
          sx={{ ml: { sm: 'auto' } }}
        >
          {exporting ? 'Preparing...' : 'Download Excel'}
        </Button>
      </Stack>

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Timestamp</TableCell>
              <TableCell>User</TableCell>
              <TableCell>Action</TableCell>
              <TableCell>IP Address</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} align="center">
                  <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                    No audit log entries found
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((log) => (
                <TableRow key={log.id} hover>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatTimestamp(log.timestamp)}</TableCell>
                  <TableCell>{log.user}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={log.action}
                      color={log.action.includes('FAILED') || log.action.includes('DELETE') ? 'error' : 'primary'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>{log.ip}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
