import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { Link as RouterLink } from 'react-router-dom';
import ExploreOffOutlinedIcon from '@mui/icons-material/ExploreOffOutlined';
import { EmptyState } from '../components/common/EmptyState';

export function NotFoundPage() {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', flex: 1 }}>
      <EmptyState
        icon={<ExploreOffOutlinedIcon fontSize="small" />}
        title="That screen doesn't exist"
        description="The page you were looking for may have been moved or renamed."
        action={
        <Stack direction="row" spacing={1}>
            <Button component={RouterLink} to="/dashboard" variant="contained">
              Back to dashboard
            </Button>
            <Button component={RouterLink} to="/pos" color="inherit" variant="outlined">
              Open POS
            </Button>
          </Stack>
        } />
      
    </Box>);

}