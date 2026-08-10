import { Box, Card, CardContent, Container, Typography } from '@mui/material';
import { Translate } from '@mui/icons-material';

export default function Translatrix() {
  return (
    <Container maxWidth="lg">
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Translate color="primary" />
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Translatrix
        </Typography>
      </Box>
      <Card>
        <CardContent>
          <Typography variant="body2" color="text.secondary">
            Project workspace for Translatrix. Content coming soon.
          </Typography>
        </CardContent>
      </Card>
    </Container>
  );
}
