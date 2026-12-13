import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import { EmptyState } from '../common/EmptyState';
import { formatMoney } from '../../utils/currency';
import { formatTime } from '../../utils/datetime';
import type { OrderItemDB } from '../../contexts/CartContext';

interface PreparingOrdersDialogProps {
  open: boolean;
  orders: OrderItemDB[];
  onClose: () => void;
  onResume: (id: string) => void;
}

export function PreparingOrdersDialog({ open, orders, onClose, onResume }: PreparingOrdersDialogProps) {
  const [tab, setTab] = useState('all');
  const filtered = orders.filter(o => {
    if (tab === 'all') return true;
    return o.status === tab;
  });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth aria-labelledby="preparing-title">
      <DialogTitle id="preparing-title" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1.5, borderBottom: 1, borderColor: 'divider' }}>
        Preparing Orders
        <IconButton onClick={onClose} size="small" aria-label="Close">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Tab value="all" label="All Active" />
        <Tab value="new" label="New" />
        <Tab value="preparing" label="Preparing" />
        <Tab value="ready" label="Ready" />
      </Tabs>

      {filtered.length === 0 ? (
        <EmptyState icon={<RestaurantIcon fontSize="small" />} title="No orders here" description="Orders sent to the kitchen will appear in this list." />
      ) : (
        <DialogContent sx={{ p: 0 }}>
          <List disablePadding>
            {filtered.map((order) => (
              <ListItem
                key={order.id}
                divider
                sx={{ alignItems: 'flex-start', py: 2 }}
                secondaryAction={
                  <Stack direction="row" spacing={1}>
                    <Button variant="outlined" size="small" onClick={() => onResume(order.id)}>Edit</Button>
                    <Button variant="contained" size="small" onClick={() => onResume(order.id)}>Resume</Button>
                  </Stack>
                }
              >
                <ListItemText
                  disableTypography
                  primary={
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                      <Typography variant="subtitle1" fontWeight={700}>{order.orderNo}</Typography>
                      <Chip size="small" label={order.orderType.replace('_', ' ').toUpperCase()} variant="outlined" />
                      <Chip size="small" label={order.status.toUpperCase()} color={order.status === 'new' ? 'info' : 'warning'} />
                      <Typography variant="caption" color="text.secondary">{formatTime(order.createdAt)}</Typography>
                    </Stack>
                  }
                  secondary={
                    <Box sx={{ mt: 1 }}>
                      {order.items.filter((i: any) => !i.isRemoved).map((item: any, idx: number) => (
                        <Typography key={idx} variant="body2" color={item.isComponent ? 'text.secondary' : 'text.primary'} sx={{ display: 'flex', justifyContent: 'space-between', maxWidth: 400, mb: 0.5, pl: item.isComponent ? 2 : 0, fontStyle: item.isComponent ? 'italic' : 'normal' }}>
                          <span>{item.quantity}x {item.name}</span>
                          <span>{item.unitPrice > 0 ? formatMoney(item.total) : 'incl.'}</span>
                        </Typography>
                      ))}
                      <Divider sx={{ my: 1, maxWidth: 400 }} />
                      <Stack direction="row" justifyContent="space-between" sx={{ maxWidth: 400 }}>
                        <Typography variant="body2" fontWeight={700}>Total</Typography>
                        <Typography variant="body2" fontWeight={700}>{formatMoney(order.total)}</Typography>
                      </Stack>
                    </Box>
                  }
                />
              </ListItem>
            ))}
          </List>
        </DialogContent>
      )}
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <Button onClick={onClose} color="inherit">Close</Button>
      </DialogActions>
    </Dialog>
  );
}