import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CancelIcon from '@mui/icons-material/Cancel';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PrintIcon from '@mui/icons-material/Print';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import { PageHeader } from '../../components/common/PageHeader';
import { http } from '../../services/real/http';
import { toUserMessage } from '../../services/transport';
import { useToast } from '../../contexts/ToastContext';
import { formatMoney } from '../../utils/currency';
import { printOrderCounterReceipt } from '../../utils/printService';

type Channel = 'takeaway' | 'delivery';

function formatElapsed(createdAt?: string): string {
  if (!createdAt) return '';
  const mins = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function normalizeType(o: any): string {
  return String(o.orderType || o.order_type || '').toLowerCase();
}

function statusColor(status: string): 'info' | 'warning' | 'success' | 'error' | 'default' {
  const s = status.toLowerCase();
  if (s === 'ready' || s === 'completed') return 'success';
  if (s === 'preparing' || s === 'new') return 'warning';
  if (s === 'cancelled') return 'error';
  return 'default';
}

function ChannelOrdersBoard({ channel }: { channel: Channel }) {
  const navigate = useNavigate();
  const toast = useToast();
  const isDelivery = channel === 'delivery';

  const title = isDelivery ? 'Delivery Management' : 'Takeaway Management';
  const description = isDelivery
    ? 'Track delivery orders, addresses and dispatch status.'
    : 'Track takeaway orders, pickup readiness and checkout.';

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState(0);
  const [search, setSearch] = useState('');

  const [editOrder, setEditOrder] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({ customerName: '', customerPhone: '', note: '' });
  const [savingEdit, setSavingEdit] = useState(false);

  const [cancelOrder, setCancelOrder] = useState<any | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadOrders = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res: any = await http.get('/orders');
      const list = Array.isArray(res) ? res : (res?.rows ?? []);
      setOrders(list);
      setError(null);
    } catch (err) {
      if (!silent) setError(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
    const timer = window.setInterval(() => void loadOrders(true), 10000);
    return () => window.clearInterval(timer);
  }, []);

  const channelOrders = useMemo(() => {
    return orders.filter((o) => {
      const t = normalizeType(o);
      if (isDelivery) return t === 'delivery';
      return t === 'takeaway' || t === 'take_away';
    });
  }, [orders, isDelivery]);

  const activeOrders = useMemo(
    () =>
      channelOrders
        .filter(
          (o) => !['completed', 'cancelled'].includes(String(o.status || '').toLowerCase())
        )
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [channelOrders]
  );

  const historyOrders = useMemo(
    () =>
      channelOrders
        .filter((o) =>
          ['completed', 'cancelled'].includes(String(o.status || '').toLowerCase())
        )
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 50),
    [channelOrders]
  );

  const filteredActive = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeOrders;
    return activeOrders.filter((o) =>
      `${o.orderNo || o.order_no || ''} ${o.customerName || o.customer_name || ''} ${
        o.customerPhone || o.customer_phone || ''
      } ${o.note || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [activeOrders, search]);

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return historyOrders;
    return historyOrders.filter((o) =>
      `${o.orderNo || o.order_no || ''} ${o.customerName || o.customer_name || ''} ${
        o.customerPhone || o.customer_phone || ''
      } ${o.note || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [historyOrders, search]);

  const stats = useMemo(() => {
    const active = activeOrders.length;
    const preparing = activeOrders.filter((o) => {
      const s = String(o.status || '').toLowerCase();
      return s === 'new' || s === 'preparing';
    }).length;
    const ready = activeOrders.filter(
      (o) => String(o.status || '').toLowerCase() === 'ready'
    ).length;
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(today.getDate()).padStart(2, '0')}`;
    const todayRevenue = channelOrders
      .filter((o) => String(o.status || '').toLowerCase() === 'completed')
      .filter((o) => {
        const d = new Date(o.createdAt || o.created_at || '');
        if (Number.isNaN(d.getTime())) return false;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
          2,
          '0'
        )}-${String(d.getDate()).padStart(2, '0')}`;
        return key === todayKey;
      })
      .reduce((s, o) => s + Number(o.total || 0), 0);
    return { active, preparing, ready, todayRevenue };
  }, [activeOrders, channelOrders]);

  const updateStatus = async (order: any, status: string, message: string) => {
    try {
      await http.patch(`/orders/${order.id}`, { status });
      toast.success(message, `Order ${order.orderNo || order.order_no || ''}`);
      void loadOrders(true);
    } catch (err) {
      toast.error('Failed to update order', toUserMessage(err));
    }
  };

  const openEdit = (order: any) => {
    setEditOrder(order);
    setEditForm({
      customerName: order.customerName || order.customer_name || '',
      customerPhone: order.customerPhone || order.customer_phone || '',
      note: order.note || '',
    });
  };

  const saveEdit = async () => {
    if (!editOrder) return;
    setSavingEdit(true);
    try {
      await http.patch(`/orders/${editOrder.id}`, {
        customerName: editForm.customerName.trim(),
        customerPhone: editForm.customerPhone.trim(),
        note: editForm.note.trim(),
      });
      toast.success(
        'Order details updated',
        editOrder.orderNo || editOrder.order_no || ''
      );
      setEditOrder(null);
      void loadOrders(true);
    } catch (err) {
      toast.error('Failed to update order', toUserMessage(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const submitCancel = async () => {
    if (!cancelOrder) return;
    setCancelling(true);
    try {
      await http.post(`/orders/${cancelOrder.id}/cancel`, { reason: cancelReason });
      toast.success(
        'Order cancelled',
        cancelOrder.orderNo || cancelOrder.order_no || ''
      );
      setCancelOrder(null);
      setCancelReason('');
      void loadOrders(true);
    } catch (err) {
      toast.error('Failed to cancel order', toUserMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const renderItems = (order: any) => (
    <Stack spacing={0.5} sx={{ mb: 1.5 }}>
      {(order.items || [])
        .filter((item: any) => !item.isRemoved && !item.isComponent)
        .map((item: any) => (
          <Typography key={item.id} variant="body2">
            <strong>{item.quantity}x</strong> {item.name}
            {item.note ? ` — ${item.note}` : ''}
          </Typography>
        ))}
    </Stack>
  );

  const renderCard = (order: any, history: boolean) => {
    const status = String(order.status || '').toLowerCase();
    const cname = order.customerName || order.customer_name || 'Walk-in';
    const cphone = order.customerPhone || order.customer_phone || '';
    const orderNo = order.orderNo || order.order_no || '';
    return (
      <Card key={order.id} variant="outlined">
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Typography variant="subtitle1" fontWeight={700}>
              {orderNo}
            </Typography>
            <Stack direction="row" spacing={0.5}>
              <Chip
                size="small"
                label={status.replace('_', ' ')}
                color={statusColor(status)}
                sx={{ textTransform: 'capitalize' }}
              />
              <Chip size="small" variant="outlined" label={formatElapsed(order.createdAt)} />
            </Stack>
          </Stack>

          <Typography variant="body2" fontWeight={600}>
            {cname}
          </Typography>
          {cphone && (
            <Typography variant="caption" color="text.secondary" display="block">
              {cphone}
            </Typography>
          )}

          {order.note && (
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
              <strong>{isDelivery ? 'Address / Notes:' : 'Pickup note:'}</strong> {order.note}
            </Typography>
          )}

          <Divider sx={{ my: 1.25 }} />

          {renderItems(order)}

          <Stack direction="row" justifyContent="space-between" sx={{ mb: 1.5 }}>
            <Typography variant="body2" color="text.secondary">
              Total
            </Typography>
            <Typography variant="body2" fontWeight={700}>
              {formatMoney(order.total)}
            </Typography>
          </Stack>

          {!history ? (
            <>
              <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                <Button
                  size="small"
                  startIcon={<PrintIcon />}
                  variant="outlined"
                  fullWidth
                  onClick={() => printOrderCounterReceipt(order)}
                >
                  Print
                </Button>
                <Button
                  size="small"
                  startIcon={<EditOutlinedIcon />}
                  variant="outlined"
                  fullWidth
                  onClick={() => openEdit(order)}
                >
                  Edit
                </Button>
                <Button
                  size="small"
                  startIcon={<CancelIcon />}
                  color="error"
                  variant="outlined"
                  fullWidth
                  onClick={() => {
                    setCancelOrder(order);
                    setCancelReason('');
                  }}
                >
                  Cancel
                </Button>
              </Stack>

              <Stack direction="row" spacing={1}>
                {status !== 'preparing' && status !== 'ready' && (
                  <Button
                    size="small"
                    variant="contained"
                    color="warning"
                    startIcon={<CheckCircleOutlineIcon />}
                    fullWidth
                    onClick={() => updateStatus(order, 'preparing', 'Started preparing')}
                  >
                    Start Preparing
                  </Button>
                )}
                {status === 'preparing' && (
                  <Button
                    size="small"
                    variant="contained"
                    color="success"
                    startIcon={<CheckCircleOutlineIcon />}
                    fullWidth
                    onClick={() =>
                      updateStatus(
                        order,
                        'ready',
                        isDelivery ? 'Marked out for delivery' : 'Marked ready for pickup'
                      )
                    }
                  >
                    {isDelivery ? 'Out for Delivery' : 'Ready for Pickup'}
                  </Button>
                )}
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<ArrowForwardIcon />}
                  fullWidth
                  onClick={() => navigate(`/pos?orderId=${order.id}&checkout=1`)}
                >
                  Continue Checkout
                </Button>
              </Stack>
            </>
          ) : (
            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                startIcon={<PrintIcon />}
                variant="outlined"
                fullWidth
                onClick={() => printOrderCounterReceipt(order)}
              >
                Print
              </Button>
            </Stack>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <Box>
      <PageHeader
        title={title}
        description={description}
        crumbs={[{ label: 'Live POS' }, { label: title }]}
        actions={
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={() => void loadOrders()}
            >
              Refresh
            </Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/pos')}>
              New Order
            </Button>
          </Stack>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 1.5,
          mb: 2,
        }}
      >
        {[
          { label: 'Active Orders', value: stats.active, color: 'primary.main' },
          { label: 'Preparing', value: stats.preparing, color: 'warning.main' },
          {
            label: isDelivery ? 'Out for Delivery' : 'Ready for Pickup',
            value: stats.ready,
            color: 'success.main',
          },
          {
            label: "Today's Revenue",
            value: formatMoney(stats.todayRevenue),
            color: 'text.primary',
          },
        ].map((card) => (
          <Card key={card.label} variant="outlined" sx={{ borderRadius: 2 }}>
            <CardContent sx={{ pb: '12px !important' }}>
              <Typography variant="caption" color="text.secondary">
                {card.label}
              </Typography>
              <Typography variant="h5" fontWeight={700} color={card.color}>
                {card.value}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Paper variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 1 }}
        >
          <Tab value={0} label={`Active (${filteredActive.length})`} />
          <Tab value={1} label={`History (${filteredHistory.length})`} />
        </Tabs>
      </Paper>

      <Paper variant="outlined" sx={{ p: 1.5, mb: 2, borderRadius: 2 }}>
        <TextField
          size="small"
          fullWidth
          placeholder="Search order no, customer, phone or note"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
      </Paper>

      {loading ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : tab === 0 ? (
        filteredActive.length === 0 ? (
          <Paper variant="outlined" sx={{ py: 6, textAlign: 'center', borderRadius: 2 }}>
            <Typography color="text.secondary">
              No active {isDelivery ? 'delivery' : 'takeaway'} orders.
            </Typography>
            <Button
              sx={{ mt: 1.5 }}
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate('/pos')}
            >
              New Order
            </Button>
          </Paper>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                md: 'repeat(2, minmax(0, 1fr))',
                xl: 'repeat(3, minmax(0, 1fr))',
              },
              gap: 2,
              alignItems: 'start',
            }}
          >
            {filteredActive.map((order) => renderCard(order, false))}
          </Box>
        )
      ) : filteredHistory.length === 0 ? (
        <Paper variant="outlined" sx={{ py: 6, textAlign: 'center', borderRadius: 2 }}>
          <Typography color="text.secondary">No past orders yet.</Typography>
        </Paper>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              md: 'repeat(2, minmax(0, 1fr))',
              xl: 'repeat(3, minmax(0, 1fr))',
            },
            gap: 2,
            alignItems: 'start',
          }}
        >
          {filteredHistory.map((order) => renderCard(order, true))}
        </Box>
      )}

      {/* Edit dialog */}
      <Dialog
        open={!!editOrder}
        onClose={() => !savingEdit && setEditOrder(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Edit {isDelivery ? 'delivery' : 'takeaway'} order</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Customer name"
              fullWidth
              value={editForm.customerName}
              onChange={(e) => setEditForm((f) => ({ ...f, customerName: e.target.value }))}
              disabled={savingEdit}
            />
            <TextField
              label="Customer phone"
              fullWidth
              value={editForm.customerPhone}
              onChange={(e) => setEditForm((f) => ({ ...f, customerPhone: e.target.value }))}
              disabled={savingEdit}
            />
            <TextField
              label={isDelivery ? 'Address / Delivery notes' : 'Pickup note'}
              fullWidth
              multiline
              minRows={2}
              value={editForm.note}
              onChange={(e) => setEditForm((f) => ({ ...f, note: e.target.value }))}
              disabled={savingEdit}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOrder(null)} disabled={savingEdit}>
            Cancel
          </Button>
          <Button variant="contained" onClick={() => void saveEdit()} disabled={savingEdit}>
            {savingEdit ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Cancel dialog */}
      <Dialog
        open={!!cancelOrder}
        onClose={() => !cancelling && setCancelOrder(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Cancel order {cancelOrder?.orderNo || cancelOrder?.order_no}?</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            This will restore inventory and mark the order as cancelled.
          </Typography>
          <TextField
            label="Cancellation reason"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            fullWidth
            multiline
            minRows={2}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelOrder(null)} disabled={cancelling}>
            Keep order
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => void submitCancel()}
            disabled={cancelling}
          >
            {cancelling ? 'Cancelling…' : 'Confirm cancel'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export function TakeawayManagementPage() {
  return <ChannelOrdersBoard channel="takeaway" />;
}

export function DeliveryManagementPage() {
  return <ChannelOrdersBoard channel="delivery" />;
}