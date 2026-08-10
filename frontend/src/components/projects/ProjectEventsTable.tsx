import { Box, Chip, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, Tooltip, Typography } from '@mui/material';
import { ProjectEvent } from '../../types';
import { formatTimestamp } from '../../utils/format';

interface ProjectEventsTableProps {
  events: ProjectEvent[];
  totalElements: number;
  page: number;
  size: number;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (size: number) => void;
  emptyLabel?: string;
  showEmail?: boolean;
}

function metadataError(metadata?: Record<string, unknown>): string | undefined {
  if (!metadata) return undefined;
  const error = metadata['error'] ?? metadata['message'] ?? metadata['errorMessage'];
  return typeof error === 'string' && error ? error : undefined;
}

export default function ProjectEventsTable({
  events,
  totalElements,
  page,
  size,
  onPageChange,
  onRowsPerPageChange,
  emptyLabel = 'No events found',
  showEmail = false
}: ProjectEventsTableProps) {
  return (
    <TableContainer component={Paper}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Timestamp</TableCell>
            <TableCell>User</TableCell>
            {showEmail && <TableCell>Email</TableCell>}
            <TableCell>Event Type</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Request ID</TableCell>
            <TableCell>Trace ID</TableCell>
            {showEmail && <TableCell>IP Address</TableCell>}
            <TableCell>Error</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {events.length === 0 ? (
            <TableRow>
              <TableCell colSpan={showEmail ? 9 : 8} align="center">
                <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                  {emptyLabel}
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            events.map((event) => {
              const error = metadataError(event.metadata);
              return (
                <TableRow key={event.id} hover>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatTimestamp(event.timestamp)}</TableCell>
                  <TableCell>
                    {event.userName || event.userId || event.userEmail || '—'}
                  </TableCell>
                  {showEmail && <TableCell>{event.userEmail || '—'}</TableCell>}
                  <TableCell>
                    <Chip size="small" label={event.eventType} color="primary" variant="outlined" />
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={event.status}
                      color={event.status === 'SUCCESS' ? 'success' : 'error'}
                    />
                  </TableCell>
                  <TableCell sx={{ maxWidth: 160 }}>
                    <Tooltip title={event.requestId ?? ''}>
                      <Typography variant="body2" noWrap>
                        {event.requestId || '—'}
                      </Typography>
                    </Tooltip>
                  </TableCell>
                  <TableCell sx={{ maxWidth: 160 }}>
                    <Tooltip title={event.traceId ?? ''}>
                      <Typography variant="body2" noWrap>
                        {event.traceId || '—'}
                      </Typography>
                    </Tooltip>
                  </TableCell>
                  {showEmail && <TableCell>{event.ipAddress || '—'}</TableCell>}
                  <TableCell>
                    {error ? (
                      <Tooltip title={error}>
                        <Typography
                          variant="body2"
                          color="error"
                          noWrap
                          sx={{ maxWidth: 220, fontWeight: 600 }}
                        >
                          {error}
                        </Typography>
                      </Tooltip>
                    ) : (
                      <Typography variant="body2" color="text.disabled">
                        —
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
      {totalElements > 0 && (
        <TablePagination
          component="div"
          count={totalElements}
          page={page}
          rowsPerPage={size}
          onPageChange={(_event, newPage) => onPageChange(newPage)}
          onRowsPerPageChange={(event) => onRowsPerPageChange(parseInt(event.target.value, 10))}
          rowsPerPageOptions={[10, 25, 50, 100, 200, 500, 1000]}
        />
      )}
    </TableContainer>
  );
}
