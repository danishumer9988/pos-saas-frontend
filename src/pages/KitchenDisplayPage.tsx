import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CancelIcon from '@mui/icons-material/Cancel';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PrintIcon from '@mui/icons-material/Print';
import RefreshIcon from '@mui/icons-material/Refresh';
import { PageHeader } from '../components/common/PageHeader';
import { salesService } from '../services/salesService';
import { useToast } from '../contexts/ToastContext';
import { printKitchenTicket, printOrderCounterReceipt } from '../utils/printService';
import { formatMoney } from '../utils/currency';

const COLUMNS = [
  { key: 'preparing', label: 'Preparing', color: 'warning.main' },
  { key: 'ready', label: 'Ready', color: 'success.main' },
];

function formatElapsed(createdAt?: string): string {
  if (!createdAt) return '';
  const mins = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function isKitchenItem(item: any): boolean {
  return item.sendToKitchen !== false;
}

export function KitchenDisplayPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<any[]>([]);
  const [tab, setTab] = useState(0);
  const [cancelDialog, setCancelDialog] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [loading, setLoading] = useState(false);

  const loadOrders = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await salesService.listOrders();
      setOrders(res);
    } catch (err) {
      console.error(err);
      if (!silent) toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
    const timer = setInterval(() => void loadOrders(true), 10000);
    return () => clearInterval(timer);
  }, []);

  const preparingOrders = useMemo(() => {
    return orders.filter((o: any) => {
      const st = String(o.status || '').toLowerCase();
      if (['completed', 'cancelled'].includes(st)) return false;
      if (st === 'served') return false;
      return true;
    });
  }, [orders]);

  const servedOrders = useMemo(() => {
    return orders.filter((o: any) => String(o.status || '').toLowerCase() === 'served');
  }, [orders]);

  const servedGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        label: string;
        customerName: string;
        customerPhone: string;
        orderIds: string[];
        orderNos: string[];
        orders: any[];
        items: Array<{
          name: string;
          sku: string;
          quantity: number;
          note?: string;
          unitPrice: number;
          total: number;
          sendToKitchen?: boolean;
        }>;
        total: number;
        latestCreatedAt?: string;
      }
    >();

    for (const o of servedOrders) {
      const tid = o.tableId || o.table_id || '';
      const tname = o.tableName || o.table_name || '';
      const cname = o.customerName || o.customer_name || '';
      const cphone = o.customerPhone || o.customer_phone || '';
      const cid = o.customerId || o.customer_id || '';
      const key = tid
        ? `table:${tid}`
        : cid
        ? `customer:${cid}`
        : cphone
        ? `phone:${cphone}`
        : `order:${o.id}`;
      const label = tid ? `Table: ${tname || tid}` : tname || (o.orderType || 'takeaway').replace('_', ' ');

      if (!map.has(key)) {
        map.set(key, {
          key,
          label,
          customerName: cname,
          customerPhone: cphone,
          orderIds: [],
          orderNos: [],
          orders: [],
          items: [],
          total: 0,
          latestCreatedAt: o.createdAt,
        });
      }
      const group = map.get(key)!;
      group.orders.push(o);
      group.orderIds.push(o.id);
      if (o.orderNo) group.orderNos.push(o.orderNo);
      if (!group.customerName && cname) group.customerName = cname;
      if (!group.customerPhone && cphone) group.customerPhone = cphone;
      group.total += Number(o.total || 0);
      if (
        o.createdAt &&
        (!group.latestCreatedAt || new Date(o.createdAt) > new Date(group.latestCreatedAt))
      ) {
        group.latestCreatedAt = o.createdAt;
      }

      const activeItems = (o.items || []).filter((it: any) => !it.isRemoved && !it.isComponent);
      for (const it of activeItems) {
        const existing = group.items.find(
          (x) =>
            x.name === it.name &&
            x.sku === (it.sku || '') &&
            (x.sendToKitchen !== false) === isKitchenItem(it)
        );
        if (existing) {
          existing.quantity += Number(it.quantity || 0);
          existing.total += Number(it.total || 0);
        } else {
          group.items.push({
            name: it.name,
            sku: it.sku || '',
            quantity: Number(it.quantity || 0),
            note: it.note || '',
            unitPrice: Number(it.unitPrice || 0),
            total: Number(it.total || 0),
            sendToKitchen: isKitchenItem(it),
          });
        }
      }
    }
    return Array.from(map.values());
  }, [servedOrders]);

  const stats = useMemo(() => {
    const prepCount = preparingOrders.filter(
      (o) => o.status === 'preparing' || o.status === 'new'
    ).length;
    const readyCount = preparingOrders.filter((o) => o.status === 'ready').length;
    const servedCount = servedGroups.length;
    const activeTotal = preparingOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    return { prepCount, readyCount, servedCount, activeTotal };
  }, [preparingOrders, servedGroups]);

  const updateStatus = async (id: string, status: string, successMsg = 'Status updated') => {
    try {
      await salesService.updateOrder(id, { status });
      toast.success(successMsg);
      void loadOrders(true);
    } catch (err: any) {
      toast.error('Failed to update status', err?.message ?? '');
    }
  };

  const continueOrders = (orderIds: string[], checkout = false) => {
    const params = new URLSearchParams();
    params.set('orderIds', orderIds.join(','));
    if (checkout) params.set('checkout', '1');
    navigate(`/pos?${params.toString()}`);
  };

  const editOrders = (orderIds: string[]) => {
    const params = new URLSearchParams();
    params.set('orderIds', orderIds.join(','));
    params.set('edit', '1');
    navigate(`/pos?${params.toString()}`);
  };

  const printCombinedGroup = (group: any) => {
    const syntheticOrder = {
      orderNo: group.orderNos.join(', '),
      ticketNo: `${group.orders.length} orders merged`,
      orderType: group.orders[0]?.orderType || 'dine_in',
      tableName: group.orders[0]?.tableName || '',
      customerName: group.customerName,
      customerPhone: group.customerPhone,
      items: group.items,
      subtotal: group.total,
      discount: 0,
      tax: 0,
      total: group.total,
      note: group.orders.map((o: any) => o.note).filter(Boolean).join(' | '),
    };
    printOrderCounterReceipt(syntheticOrder);
  };

  const cancelGroupOrders = async () => {
    if (!cancelDialog) return;
    try {
      const ids: string[] = cancelDialog.orderIds || [cancelDialog.id];
      await Promise.all(ids.map((id) => salesService.cancelOrder(id, cancelReason)));
      toast.success('Order(s) cancelled, stock restored');
      setCancelDialog(null);
      setCancelReason('');
      void loadOrders(true);
    } catch (err: any) {
      toast.error('Failed to cancel', err?.message ?? '');
    }
  };

  const renderKitchenItems = (order: any) => (
    <Stack spacing={0.5} sx={{ mb: 1.5 }}>
      {(order.items || [])
        .filter((item: any) => !item.isRemoved && !item.isComponent && isKitchenItem(item))
        .map((item: any) => (
          <Typography key={item.id} variant="body2">
            <strong>{item.quantity}x</strong> {item.name}
            {item.note ? ` — ${item.note}` : ''}
          </Typography>
        ))}
    </Stack>
  );

  const kitchenTotalOf = (order: any) => {
    const items = (order.items || []).filter(
      (item: any) => !item.isRemoved && !item.isComponent && isKitchenItem(item)
    );
    return items.reduce((s: number, item: any) => s + Number(item.total || 0), 0);
  };

  const hasDirectItems = (order: any) =>
    (order.items || []).some(
      (item: any) => !item.isRemoved && !item.isComponent && !isKitchenItem(item)
    );

  return (
    <Box>
      <PageHeader
        title="Kitchen Display"
        description="Preparing kitchen items and served orders."
        actions={
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={() => void loadOrders()}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
        }
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 1.5,
          mb: 2,
        }}
      >
        <Card variant="outlined">
          <CardContent sx={{ pb: '12px !important' }}>
            <Typography variant="caption" color="text.secondary">Preparing</Typography>
            <Typography variant="h5" fontWeight={700} color="warning.main">{stats.prepCount}</Typography>
          </CardContent>
        </Card>
        <Card variant="outlined">
          <CardContent sx={{ pb: '12px !important' }}>
            <Typography variant="caption" color="text.secondary">Ready</Typography>
            <Typography variant="h5" fontWeight={700} color="success.main">{stats.readyCount}</Typography>
          </CardContent>
        </Card>
        <Card variant="outlined">
          <CardContent sx={{ pb: '12px !important' }}>
            <Typography variant="caption" color="text.secondary">Served Bills / Tables</Typography>
            <Typography variant="h5" fontWeight={700} color="primary.main">{stats.servedCount}</Typography>
          </CardContent>
        </Card>
        <Card variant="outlined">
          <CardContent sx={{ pb: '12px !important' }}>
            <Typography variant="caption" color="text.secondary">Active Total</Typography>
            <Typography variant="h5" fontWeight={700}>{formatMoney(stats.activeTotal)}</Typography>
          </CardContent>
        </Card>
      </Box>

      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab label={`Preparing (${preparingOrders.length})`} />
        <Tab label={`Served (${servedGroups.length})`} />
      </Tabs>

      {tab === 0 && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
            gap: 2,
            alignItems: 'start',
          }}
        >
          {COLUMNS.map((col) => {
            const colOrders = preparingOrders.filter((o: any) => {
              const st = String(o.status || '').toLowerCase();
              if (col.key === 'preparing') return st === 'preparing' || st === 'new';
              return st === col.key;
            });
            return (
              <Box
                key={col.key}
                sx={{
                  bgcolor: 'background.paper',
                  borderRadius: 2,
                  border: 1,
                  borderColor: 'divider',
                  p: 2,
                }}
              >
                <Typography variant="h6" color={col.color} sx={{ mb: 2 }}>
                  {col.label} ({colOrders.length})
                </Typography>
                <Stack spacing={2}>
                  {colOrders.length === 0 && (
                    <Typography variant="body2" color="text.secondary">No orders here.</Typography>
                  )}
                  {colOrders.map((order: any) => {
                    const isDineIn = (order.orderType || order.order_type || 'dine_in') === 'dine_in';
                    const kTotal = kitchenTotalOf(order);
                    const direct = hasDirectItems(order);
                    return (
                      <Card key={order.id} variant="outlined">
                        <CardContent>
                          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                            <Typography variant="subtitle1" fontWeight={700}>{order.orderNo}</Typography>
                            <Stack direction="row" spacing={0.5}>
                              <Chip size="small" label={order.tableName || (order.orderType || 'takeaway').replace('_', ' ')} />
                              <Chip size="small" variant="outlined" label={formatElapsed(order.createdAt)} />
                              {direct && (
                                <Chip
                                  size="small"
                                  color="secondary"
                                  variant="outlined"
                                  label="Direct items on bill"
                                />
                              )}
                            </Stack>
                          </Stack>

                          {(order.customerName || order.customer_name) && (
                            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                              {order.customerName || order.customer_name}
                              {(order.customerPhone || order.customer_phone)
                                ? ` · ${order.customerPhone || order.customer_phone}`
                                : ''}
                            </Typography>
                          )}

                          {renderKitchenItems(order)}

                          <Stack direction="row" justifyContent="space-between" sx={{ mb: 1.5 }}>
                            <Typography variant="body2" color="text.secondary">Kitchen Total</Typography>
                            <Typography variant="body2" fontWeight={700}>{formatMoney(kTotal)}</Typography>
                          </Stack>

                          <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                            <Button
                              size="small"
                              startIcon={<PrintIcon />}
                              onClick={() => printKitchenTicket(order)}
                              variant="outlined"
                              fullWidth
                            >
                              Print
                            </Button>
                            <Button
                              size="small"
                              startIcon={<CancelIcon />}
                              color="error"
                              onClick={() => setCancelDialog(order)}
                              variant="outlined"
                              fullWidth
                            >
                              Cancel
                            </Button>
                          </Stack>

                          {col.key === 'preparing' && (
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              startIcon={<CheckCircleOutlineIcon />}
                              fullWidth
                              onClick={() => updateStatus(order.id, 'ready', 'Marked ready')}
                              sx={{ mb: 1 }}
                            >
                              Mark Ready
                            </Button>
                          )}

                          <Divider sx={{ my: 1 }} />

                          <Stack direction="row" spacing={1}>
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<EditOutlinedIcon />}
                              fullWidth
                              onClick={() => editOrders([order.id])}
                            >
                              Edit
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<ArrowForwardIcon />}
                              fullWidth
                              onClick={() => continueOrders([order.id])}
                            >
                              Continue
                            </Button>
                            {isDineIn && (
                              <Button
                                size="small"
                                variant="contained"
                                color="success"
                                fullWidth
                                onClick={() => updateStatus(order.id, 'served', `Order ${order.orderNo} served`)}
                              >
                                Serve
                              </Button>
                            )}
                          </Stack>
                        </CardContent>
                      </Card>
                    );
                  })}
                </Stack>
              </Box>
            );
          })}
        </Box>
      )}

      {tab === 1 && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' },
            gap: 2,
            alignItems: 'start',
          }}
        >
          {servedGroups.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              No served orders yet.
            </Typography>
          )}
          {servedGroups.map((group) => (
            <Card key={group.key} variant="outlined">
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="h6" fontWeight={700}>{group.label}</Typography>
                    <Chip size="small" color="success" label="Served" />
                    {group.orders.length > 1 && (
                      <Chip size="small" variant="outlined" label={`${group.orders.length} orders combined`} />
                    )}
                  </Stack>
                  <Chip size="small" variant="outlined" label={formatElapsed(group.latestCreatedAt)} />
                </Stack>

                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
                  {[group.customerName, group.customerPhone].filter(Boolean).join(' · ') || 'Walk-in'}
                  {group.orderNos.length ? ` · ${group.orderNos.join(', ')}` : ''}
                </Typography>

                <Divider sx={{ mb: 1.5 }} />

                <Stack spacing={0.5} sx={{ mb: 1.5 }}>
                  {group.items.map((item, idx) => (
                    <Typography key={`${item.name}-${item.sku}-${idx}`} variant="body2">
                      <strong>{item.quantity}x</strong> {item.name}
                      {item.note ? ` — ${item.note}` : ''}
                      {item.sendToKitchen === false ? ' · Direct' : ''}
                    </Typography>
                  ))}
                </Stack>

                <Stack
                  direction="row"
                  justifyContent="space-between"
                  sx={{ mb: 2, p: 1.25, borderRadius: 1, bgcolor: 'action.hover' }}
                >
                  <Typography fontWeight={700}>Combined Total</Typography>
                  <Typography fontWeight={800} color="success.main">{formatMoney(group.total)}</Typography>
                </Stack>

                <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                  <Button
                    size="small"
                    startIcon={<PrintIcon />}
                    onClick={() => printCombinedGroup(group)}
                    variant="outlined"
                    fullWidth
                  >
                    Print
                  </Button>
                  <Button
                    size="small"
                    startIcon={<CancelIcon />}
                    color="error"
                    onClick={() =>
                      setCancelDialog({
                        id: group.orderIds[0],
                        orderIds: group.orderIds,
                        orderNo: group.orderNos.join(', '),
                      })
                    }
                    variant="outlined"
                    fullWidth
                  >
                    Cancel All
                  </Button>
                </Stack>

                <Stack direction="row" spacing={1}>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<EditOutlinedIcon />}
                    fullWidth
                    onClick={() => editOrders(group.orderIds)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<ArrowForwardIcon />}
                    fullWidth
                    onClick={() => continueOrders(group.orderIds, true)}
                  >
                    Continue Checkout
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Box>
      )}

      <Dialog open={Boolean(cancelDialog)} onClose={() => setCancelDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Cancel Order(s) {cancelDialog?.orderNo}?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            This will restore inventory and mark the order(s) as cancelled.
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
          <Button onClick={() => void cancelGroupOrders()} variant="contained" color="error">
            Confirm Cancel
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}