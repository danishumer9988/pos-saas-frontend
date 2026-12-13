import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router-dom';

interface ShortcutHelpDialogProps {
  open: boolean;
  shortcuts: Record<string, string>;
  onClose: () => void;
}

const LABELS: {key: string;label: string;}[] = [
{ key: 'help', label: 'Show this help' },
{ key: 'searchProduct', label: 'Focus product search' },
{ key: 'searchCustomer', label: 'Search customers' },
{ key: 'customerPanel', label: 'Attach customer' },
{ key: 'holdSale', label: 'Hold current sale' },
{ key: 'discount', label: 'Order discount' },
{ key: 'payment', label: 'Open payment' },
{ key: 'quantity', label: 'Edit last line quantity' },
{ key: 'complete', label: 'Complete sale' },
{ key: 'fullscreen', label: 'Toggle fullscreen' },
{ key: 'cancel', label: 'Cancel / close' },
{ key: 'globalSearch', label: 'Global search' },
{ key: 'newSale', label: 'Start a new sale' },
{ key: 'print', label: 'Print last receipt' }];


export function ShortcutHelpDialog({ open, shortcuts, onClose }: ShortcutHelpDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="shortcuts-title">
      <DialogTitle id="shortcuts-title">Keyboard shortcuts</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          A full sale can be completed without touching the mouse. Bindings are read from your POS settings.
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            columnGap: 3,
            rowGap: 1
          }}>
          
          {LABELS.map((entry) =>
          <Stack key={entry.key} direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
              <Typography variant="body2">{entry.label}</Typography>
              <Chip size="small" variant="outlined" label={shortcuts[entry.key] ?? '—'} />
            </Stack>
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <Button component={RouterLink} to="/settings/pos" color="inherit">
          Customise shortcuts
        </Button>
        <Button onClick={onClose} variant="contained">
          Got it
        </Button>
      </DialogActions>
    </Dialog>);

}