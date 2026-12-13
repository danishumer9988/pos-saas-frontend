import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import PrintIcon from '@mui/icons-material/Print';
import CancelIcon from '@mui/icons-material/Cancel';
import { PageHeader } from '../components/common/PageHeader';
import { salesService } from '../services/salesService';
import { useToast } from '../contexts/ToastContext';
import { printKitchenTicket } from '../utils/printService';

const COLUMNS = [
  { key: 'new', label: 'New Orders', color: 'info.main' },
  { key: 'preparing', label: 'Preparing', color: 'warning.main' },
  { key: 'ready', label: 'Ready', color: 'success.main' },
];

export function KitchenDisplayPage() {
  const toast = useToast();
  const [orders, setOrders] = useState<any[]>([]);
    const [cancelDialog, setCancelDialog] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState('');

  const loadOrders = async () => {
    try {
      const res = await salesService.listOrders();
      setOrders(res.filter((o: any) => ['new', 'preparing', 'ready'].includes(o.status)));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    void loadOrders();
    const timer = setInterval(loadOrders, 15000);
    return () => clearInterval(timer);
  }, []);

  const updateStatus = async (id: string, status: string) => {
    try {
      await salesService.updateOrder(id, { status });
      toast.success('Status updated');
      void loadOrders();
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const cancelOrder = async () => {
    if (!cancelDialog) return;
    try {
      await salesService.cancelOrder(cancelDialog.id, cancelReason);
      toast.success('Order cancelled, stock restored');
      setCancelDialog(null);
      setCancelReason('');
      void loadOrders();
    } catch (err) {
      toast.error('Failed to cancel');
    }
  };

  return (
    <Box>
      <PageHeader
        title="Kitchen Display"
        description="Live view of all active orders."
        actions={<Button variant="outlined" onClick={loadOrders}>Refresh</Button>}
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
        {COLUMNS.map(col => {
          const colOrders = orders.filter(o => o.status === col.key);
          return (
            <Box key={col.key} sx={{ bgcolor: 'background.paper', borderRadius: 2, border: 1, borderColor: 'divider', p: 2 }}>
              <Typography variant="h6" color={col.color} sx={{ mb: 2 }}>
                {col.label} ({colOrders.length})
              </Typography>
              
              <Stack spacing={2}>
                {colOrders.map(order => (
                  <Card key={order.id} variant="outlined">
                    <CardContent>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                        <Typography variant="subtitle1" fontWeight={700}>{order.orderNo}</Typography>
                        <Chip size="small" label={order.tableName || order.orderType} />
                      </Stack>
                      
                      <Stack spacing={0.5} sx={{ mb: 2 }}>
                        {order.items.map((item: any) => (
                          <Typography key={item.id} variant="body2">
                            <strong>{item.quantity}x</strong> {item.name}
                          </Typography>
                        ))}
                      </Stack>

                      <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                        <Button size="small" startIcon={<PrintIcon />} onClick={() => printKitchenTicket(order)} variant="outlined" fullWidth>
                          Print
                        </Button>
                        <Button size="small" startIcon={<CancelIcon />} color="error" onClick={() => setCancelDialog(order)} variant="outlined" fullWidth>
                          Cancel
                        </Button>
                      </Stack>

                      {col.key === 'new' && (
                        <Button size="small" variant="contained" color="warning" fullWidth onClick={() => updateStatus(order.id, 'preparing')}>
                          Start Preparing
                        </Button>
                      )}
                      {col.key === 'preparing' && (
                        <Button size="small" variant="contained" color="success" fullWidth onClick={() => updateStatus(order.id, 'ready')}>
                          Mark Ready
                        </Button>
                      )}
                      {col.key === 'ready' && (
                        <Button size="small" variant="contained" color="primary" fullWidth onClick={() => updateStatus(order.id, 'served')}>
                          Mark Served
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            </Box>
          );
        })}
      </Box>

      <Dialog open={Boolean(cancelDialog)} onClose={() => setCancelDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Cancel Order {cancelDialog?.orderNo}?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            This will restore inventory and mark the order as cancelled.
          </Typography>
          <TextField
            label="Cancellation Reason"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            fullWidth
            multiline
            minRows={2}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelDialog(null)} color="inherit">Cancel</Button>
          <Button onClick={cancelOrder} variant="contained" color="error">Confirm Cancel</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}