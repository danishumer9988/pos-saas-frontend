import { Box, Paper, Typography } from '@mui/material';

export function IntegrationsSettingsPage() {
  return <Box sx={{ p: 3, width: '100%' }}>
    <Typography variant="h4" fontWeight={700} mb={2}>Integrations</Typography>
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
      <Typography fontWeight={600}>No external integrations configured</Typography>
      <Typography color="text.secondary" mt={1}>External tax integrations are not part of this POS configuration. Payment methods and receipt settings are managed in their respective settings sections.</Typography>
    </Paper>
  </Box>;
}
