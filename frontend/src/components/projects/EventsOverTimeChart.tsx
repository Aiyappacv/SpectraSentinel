import { Box, Tooltip, Typography } from '@mui/material';
import { EventCount } from '../../types';

interface EventsOverTimeChartProps {
  data: EventCount[];
}

export default function EventsOverTimeChart({ data }: EventsOverTimeChartProps) {
  const max = Math.max(...data.map((d) => d.count), 1);
  const hasData = data.some((d) => d.count > 0);

  if (!hasData) {
    return (
      <Box sx={{ py: 4, textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          No event activity in the last 30 days.
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.5, height: 160 }}>
      {data.map((item) => {
        const height = Math.max((item.count / max) * 140, item.count > 0 ? 4 : 2);
        return (
          <Tooltip key={item.date} title={`${item.date}: ${item.count} events`}>
            <Box
              sx={{
                flex: 1,
                minWidth: 0,
                height: `${height}px`,
                borderRadius: '4px 4px 0 0',
                backgroundColor: item.count > 0 ? 'primary.main' : 'action.disabledBackground',
                '&:hover': { backgroundColor: 'primary.dark' }
              }}
            />
          </Tooltip>
        );
      })}
    </Box>
  );
}
