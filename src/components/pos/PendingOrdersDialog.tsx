import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import PauseCircleOutlineIcon from '@mui/icons-material/PauseCircleOutline';
import { EmptyState } from '../common/EmptyState';
import { formatMoney } from '../../utils/currency';
import { formatTime } from '../../utils/datetime';
import type { PendingOrder } from '../../types/pos';

interface PendingOrdersDialogProps {
  open: boolean;
  pendingOrders: PendingOrder[];
  onClose: () => void;
  onResume: (id: string) => void;
  onDelete: (id: string) => void;
}

export function PendingOrdersDialog({ open, pendingOrders, onClose, onResume, onDelete }: PendingOrdersDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="pending-sales-title">
      <DialogTitle id="pending-sales-title">Pending Orders</DialogTitle>
      <Divider />
      {pendingOrders.length === 0 ? (
        <EmptyState
          icon={<PauseCircleOutlineIcon fontSize="small" />}
          title="No pending orders"
          description="Send an order to the kitchen to see it here."
        />
      ) : (
        <List disablePadding>
          {pendingOrders.map((pending) => (
            <ListItem
              key={pending.id}
              divider
              secondaryAction={
                <Stack direction="row" spacing={1}>
                  <Button size="small" variant="contained" onClick={() => onResume(pending.id)}>
                    Resume
                  </Button>
                  <Button size="small" color="error" onClick={() => onDelete(pending.id)}>
                    Delete
                  </Button>
                </Stack>
              }
            >
              <ListItemText
                primary={
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="body2" fontWeight={700}>
                      {pending.orderType === 'dine_in' ? pending.tableName || 'Dine-in' : pending.customer?.name || 'Walk-in'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      ({pending.reference})
                    </Typography>
                  </Stack>
                }
                secondary={`${pending.customer?.phone ? pending.customer.phone + ' · ' : ''}${pending.items.length} item(s) · ${formatMoney(pending.total)} · ${formatTime(pending.heldAt)}`}
                primaryTypographyProps={{ fontSize: '0.875rem' }}
                secondaryTypographyProps={{ fontSize: '0.75rem' }}
                sx={{ pr: 18 }}
              />
            </ListItem>
          ))}
        </List>
      )}
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <Button onClick={onClose} color="inherit">Close</Button>
      </DialogActions>
    </Dialog>
  );
}