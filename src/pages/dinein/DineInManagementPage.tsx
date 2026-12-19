import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputAdornment from '@mui/material/InputAdornment';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import ChairOutlinedIcon from '@mui/icons-material/ChairOutlined';
import EditLocationAltOutlinedIcon from '@mui/icons-material/EditLocationAltOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { http } from '../../services/real/http';
import { ApiError, NetworkError } from '../../services/transport';
import { useAuth } from '../../contexts/AuthContext';
import { formatMoney } from '../../utils/currency';

const OPS_PREFIX = '';
const DINE_IN_URL = `${OPS_PREFIX}/dine-in`;

interface ActiveOrderItem {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  unit_price: number;
  total: number;
  is_component: boolean;
  note: string;
}

interface ActiveOrder {
  id: string;
  order_no: string;
  status: string;
  total: number;
  subtotal: number;
  discount: number;
  tax: number;
  customer_name: string;
  customer_phone: string;
  note: string;
  table_id: string | null;
  table_name: string;
  items_count: number;
  lines_count: number;
  elapsed_minutes: number;
  created_at: string | null;
  items: ActiveOrderItem[];
}

interface DineInTable {
  id: string;
  name: string;
  capacity: number;
  status: string;
  effective_status: string;
  floor_id: string | null;
  floor_name: string;
  x: number;
  y: number;
  active_orders: ActiveOrder[];
  active_order: ActiveOrder | null;
  active_total: number;
  active_items_count: number;
}

interface FloorGroup {
  id: string;
  name: string;
  tables: DineInTable[];
}

interface Summary {
  total_tables: number;
  free: number;
  occupied: number;
  seated?: number;
  reserved: number;
  cleaning: number;
  active_orders: number;
  active_orders_total: number;
  active_items: number;
}

interface DineInOverview {
  tables: DineInTable[];
  floors: FloorGroup[];
  unassigned_orders: ActiveOrder[];
  summary: Summary;
  generated_at: string;
}

function statusColor(status: string): 'success' | 'error' | 'info' | 'warning' | 'secondary' | 'default' {
  switch (status) {
    case 'free':
      return 'success';
    case 'occupied':
      return 'error';
    case 'seated':
      return 'secondary';
    case 'reserved':
      return 'info';
    case 'cleaning':
      return 'warning';
    default:
      return 'default';
  }
}

function statusLabel(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');
}

function formatElapsed(minutes: number): string {
  if (!minutes || minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function DineInManagementPage() {
  const navigate = useNavigate();
  const { can } = useAuth();

  const [data, setData] = useState<DineInOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [floorFilter, setFloorFilter] = useState('all');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const timerRef = useRef<number | null>(null);

  const [viewOrder, setViewOrder] = useState<ActiveOrder | null>(null);
  const [moveTarget, setMoveTarget] = useState<{ order: ActiveOrder; currentTableId: string } | null>(null);
  const [moveTableId, setMoveTableId] = useState('');
  const [moving, setMoving] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<{ el: HTMLElement; table: DineInTable } | null>(null);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError(null);
    try {
      const res = await http.get<DineInOverview>(DINE_IN_URL);
      setData(res);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else if (err instanceof NetworkError) setError('Network unavailable.');
      else setError('Failed to load dine-in overview.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!autoRefresh) return;
    timerRef.current = window.setInterval(() => {
      void loadData(true);
    }, 15000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [autoRefresh, loadData]);

  const tables = data?.tables ?? [];
  const floors = data?.floors ?? [];
  const summary = data?.summary;

  const filteredTables = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tables.filter((t) => {
      if (floorFilter !== 'all' && (t.floor_id ?? 'unassigned') !== floorFilter) return false;
      if (statusFilter !== 'all' && t.effective_status !== statusFilter) return false;
      if (!q) return true;
      const orderText = t.active_orders
        .map((o) => `${o.order_no} ${o.customer_name}`)
        .join(' ');
      const hay = `${t.name} ${t.floor_name} ${t.effective_status} ${orderText}`.toLowerCase();
      return hay.includes(q);
    });
  }, [tables, search, statusFilter, floorFilter]);

  const filteredFloors = useMemo(() => {
    const map = new Map<string, { id: string; name: string; tables: DineInTable[] }>();
    for (const t of filteredTables) {
      const id = t.floor_id ?? 'unassigned';
      if (!map.has(id)) {
        map.set(id, { id, name: t.floor_name || 'Main / Unassigned', tables: [] });
      }
      map.get(id)!.tables.push(t);
    }
    return Array.from(map.values());
  }, [filteredTables]);

  const changeTableStatus = async (tableId: string, status: string) => {
    try {
      await http.post(`${DINE_IN_URL}/tables/${tableId}/status`, { status });
      await loadData(true);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError('Failed to update table status.');
    }
  };

  const openNewOrder = (table: DineInTable) => {
    navigate(
      `/pos?tableId=${table.id}&tableName=${encodeURIComponent(table.name)}`,
      { state: { tableId: table.id, tableName: table.name } }
    );
  };

  const openExistingOrderInPos = (table: DineInTable, order: ActiveOrder) => {
    navigate(
      `/pos?orderId=${order.id}&tableId=${table.id}&tableName=${encodeURIComponent(table.name)}`,
      { state: { orderId: order.id, tableId: table.id, tableName: table.name } }
    );
  };

  const openMoveDialog = (table: DineInTable, order: ActiveOrder) => {
    setMoveTarget({ order, currentTableId: table.id });
    setMoveTableId('');
  };

  const confirmMove = async () => {
    if (!moveTarget || !moveTableId) return;
    setMoving(true);
    try {
      await http.post(`${DINE_IN_URL}/orders/${moveTarget.order.id}/move-table`, {
        tableId: moveTableId,
      });
      setMoveTarget(null);
      setMoveTableId('');
      await loadData(true);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError('Failed to move order.');
    } finally {
      setMoving(false);
    }
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, table: DineInTable) => {
    setMenuAnchor({ el: event.currentTarget, table });
  };

  const handleMenuClose = () => setMenuAnchor(null);

  if (loading && !data) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', md: 'center' }}
        spacing={1.5}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>Dine-In Management</Typography>
          <Typography variant="body2" color="text.secondary">
            Live floor view of tables and active dine-in orders.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <FormControlLabel
            control={<Switch checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} />}
            label="Auto refresh"
          />
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => void loadData(true)}
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/pos')}
          >
            Take an Order
          </Button>
        </Stack>
      </Stack>

      {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(6, 1fr)' }, gap: 1.5 }}>
        <Card variant="outlined"><CardContent sx={{ pb: '12px !important' }}>
          <Typography variant="caption" color="text.secondary">Total Tables</Typography>
          <Typography variant="h5" fontWeight={700}>{summary?.total_tables ?? 0}</Typography>
        </CardContent></Card>
        <Card variant="outlined"><CardContent sx={{ pb: '12px !important' }}>
          <Typography variant="caption" color="text.secondary">Free</Typography>
          <Typography variant="h5" fontWeight={700} color="success.main">{summary?.free ?? 0}</Typography>
        </CardContent></Card>
        <Card variant="outlined"><CardContent sx={{ pb: '12px !important' }}>
          <Typography variant="caption" color="text.secondary">Occupied</Typography>
          <Typography variant="h5" fontWeight={700} color="error.main">{summary?.occupied ?? 0}</Typography>
        </CardContent></Card>
        <Card variant="outlined"><CardContent sx={{ pb: '12px !important' }}>
          <Typography variant="caption" color="text.secondary">Seated</Typography>
          <Typography variant="h5" fontWeight={700} color="secondary.main">{summary?.seated ?? 0}</Typography>
        </CardContent></Card>
        <Card variant="outlined"><CardContent sx={{ pb: '12px !important' }}>
          <Typography variant="caption" color="text.secondary">Active Orders</Typography>
          <Typography variant="h5" fontWeight={700}>{summary?.active_orders ?? 0}</Typography>
        </CardContent></Card>
        <Card variant="outlined"><CardContent sx={{ pb: '12px !important' }}>
          <Typography variant="caption" color="text.secondary">Active Total</Typography>
          <Typography variant="h5" fontWeight={700}>{formatMoney(summary?.active_orders_total ?? 0)}</Typography>
        </CardContent></Card>
      </Box>

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', md: 'center' }}>
          <TextField
            size="small"
            placeholder="Search table, floor, order no, customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flex: 1, minWidth: 240 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>
              ),
            }}
          />
          <TextField
            select
            size="small"
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="all">All statuses</MenuItem>
            <MenuItem value="free">Free</MenuItem>
            <MenuItem value="occupied">Occupied</MenuItem>
            <MenuItem value="seated">Seated</MenuItem>
            <MenuItem value="reserved">Reserved</MenuItem>
            <MenuItem value="cleaning">Cleaning</MenuItem>
          </TextField>
          <TextField
            select
            size="small"
            label="Floor"
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="all">All floors</MenuItem>
            {floors.map((f) => (
              <MenuItem key={f.id} value={f.id}>{f.name}</MenuItem>
            ))}
          </TextField>
        </Stack>
      </Paper>

      {filteredFloors.length === 0 ? (
        <Paper variant="outlined" sx={{ py: 6, textAlign: 'center' }}>
          <Typography color="text.secondary">No tables match the current filters.</Typography>
          <Button sx={{ mt: 1 }} variant="outlined" onClick={() => navigate('/tables')}>
            Manage Tables &amp; Floor Plan
          </Button>
        </Paper>
      ) : (
        filteredFloors.map((floor) => (
          <Box key={floor.id}>
            <Typography variant="subtitle2" fontWeight={700} color="text.secondary" sx={{ mb: 1, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              {floor.name}
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: 'repeat(2, minmax(0, 1fr))',
                  lg: 'repeat(3, minmax(0, 1fr))',
                  xl: 'repeat(4, minmax(0, 1fr))',
                },
                gap: 1.5,
              }}
            >
              {floor.tables.map((table) => {
                const occupied = table.effective_status === 'occupied';
                const seated = table.effective_status === 'seated';
                const busy = occupied || seated;
                const primary = table.active_order;
                return (
                  <Card
                    key={table.id}
                    variant="outlined"
                    sx={{
                      borderColor: occupied ? 'error.main' : seated ? 'secondary.main' : 'divider',
                      borderWidth: busy ? 2 : 1,
                      bgcolor: occupied ? 'rgba(211, 47, 47, 0.04)' : seated ? 'rgba(156, 39, 176, 0.04)' : 'background.paper',
                    }}
                  >
                    <CardContent>
                      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          <Avatar sx={{ bgcolor: occupied ? 'error.main' : seated ? 'secondary.main' : 'primary.main', width: 36, height: 36 }}>
                            <ChairOutlinedIcon fontSize="small" />
                          </Avatar>
                          <Box>
                            <Typography variant="subtitle1" fontWeight={700} lineHeight={1.2}>
                              {table.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Cap {table.capacity} · {table.floor_name}
                            </Typography>
                          </Box>
                        </Stack>
                        <Chip
                          size="small"
                          label={statusLabel(table.effective_status)}
                          color={statusColor(table.effective_status)}
                        />
                      </Stack>

                      {busy && primary ? (
                        <Box sx={{ mt: 1.5, p: 1.25, borderRadius: 1, bgcolor: 'action.hover' }}>
                          <Stack direction="row" justifyContent="space-between" alignItems="center">
                            <Typography variant="body2" fontWeight={700}>
                              {primary.order_no}
                            </Typography>
                            <Chip
                              size="small"
                              variant="outlined"
                              label={formatElapsed(primary.elapsed_minutes)}
                              color={primary.elapsed_minutes > 60 ? 'warning' : 'default'}
                            />
                          </Stack>
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                            {primary.customer_name || 'Walk-in customer'}
                            {primary.customer_phone ? ` · ${primary.customer_phone}` : ''}
                          </Typography>
                          <Stack direction="row" spacing={1.5} sx={{ mt: 1 }}>
                            <Typography variant="caption">
                              Items: <strong>{table.active_items_count}</strong>
                            </Typography>
                            <Typography variant="caption">
                              Total: <strong>{formatMoney(table.active_total)}</strong>
                            </Typography>
                            <Typography variant="caption">
                              Status: <strong>{primary.status}</strong>
                            </Typography>
                          </Stack>
                        </Box>
                      ) : (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                          Table is available for guests.
                        </Typography>
                      )}
                      {busy && !primary && (
                        <Alert severity="warning" sx={{ mt: 1.5, py: 0 }}>
                          No active order found on this table.
                        </Alert>
                      )}
                    </CardContent>
                    <Divider />
                    <CardActions sx={{ justifyContent: 'space-between', px: 1.5, py: 1 }}>
                      {busy && primary ? (
                        <>
                          <Stack direction="row" spacing={0.5}>
                            <Tooltip title="View order">
                              <Button size="small" startIcon={<VisibilityOutlinedIcon />} onClick={() => setViewOrder(primary)}>
                                View
                              </Button>
                            </Tooltip>
                            <Tooltip title="Move to another table">
                              <Button size="small" startIcon={<EditLocationAltOutlinedIcon />} onClick={() => openMoveDialog(table, primary)}>
                                Move
                              </Button>
                            </Tooltip>
                          </Stack>
                          <Button
                            size="small"
                            variant="contained"
                            startIcon={<OpenInNewIcon />}
                            onClick={() => openExistingOrderInPos(table, primary)}
                          >
                            Open POS
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="small"
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => openNewOrder(table)}
                          >
                            New Order
                          </Button>
                          <Tooltip title="Table actions">
                            <span>
                              <Button
                                size="small"
                                startIcon={<MoreVertIcon />}
                                onClick={(e) => handleMenuOpen(e, table)}
                              >
                                Actions
                              </Button>
                            </span>
                          </Tooltip>
                        </>
                      )}
                    </CardActions>
                  </Card>
                );
              })}
            </Box>
          </Box>
        ))
      )}

      {(data?.unassigned_orders?.length ?? 0) > 0 && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
            Unassigned Active Orders
          </Typography>
          <Stack spacing={1}>
            {data!.unassigned_orders.map((order) => (
              <Box key={order.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.25, borderRadius: 1, bgcolor: 'action.hover' }}>
                <Box>
                  <Typography variant="body2" fontWeight={700}>{order.order_no}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {order.customer_name || 'Walk-in'} · {order.items_count} items · {formatMoney(order.total)} · {formatElapsed(order.elapsed_minutes)}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                  <Button size="small" startIcon={<VisibilityOutlinedIcon />} onClick={() => setViewOrder(order)}>
                    View
                  </Button>
                  <Button size="small" variant="contained" startIcon={<OpenInNewIcon />} onClick={() => navigate(`/pos?orderId=${order.id}`)}>
                    Open POS
                  </Button>
                </Stack>
              </Box>
            ))}
          </Stack>
        </Paper>
      )}

      <Menu anchorEl={menuAnchor?.el ?? null} open={!!menuAnchor} onClose={handleMenuClose}>
        <MenuItem
          onClick={() => {
            if (menuAnchor) void changeTableStatus(menuAnchor.table.id, 'reserved');
            handleMenuClose();
          }}
        >
          Mark Reserved
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (menuAnchor) void changeTableStatus(menuAnchor.table.id, 'cleaning');
            handleMenuClose();
          }}
        >
          Mark Cleaning
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (menuAnchor) void changeTableStatus(menuAnchor.table.id, 'free');
            handleMenuClose();
          }}
        >
          Mark Free
        </MenuItem>
        {can('pos', 'delete') && (
          <MenuItem
            onClick={() => {
              if (menuAnchor) void changeTableStatus(menuAnchor.table.id, 'free');
              handleMenuClose();
            }}
          >
            Force Release Table
          </MenuItem>
        )}
      </Menu>

      <Dialog open={!!viewOrder} onClose={() => setViewOrder(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Order {viewOrder?.order_no}</DialogTitle>
        <DialogContent dividers>
          {viewOrder ? (
            <Stack spacing={2}>
              <Stack direction="row" spacing={2} justifyContent="space-between">
                <Box>
                  <Typography variant="caption" color="text.secondary">Customer</Typography>
                  <Typography fontWeight={600}>{viewOrder.customer_name || 'Walk-in customer'}</Typography>
                  {viewOrder.customer_phone && <Typography variant="body2">{viewOrder.customer_phone}</Typography>}
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Table</Typography>
                  <Typography fontWeight={600}>{viewOrder.table_name || 'Unassigned'}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Elapsed</Typography>
                  <Typography fontWeight={600}>{formatElapsed(viewOrder.elapsed_minutes)}</Typography>
                </Box>
              </Stack>

              <Divider />

              <Stack spacing={1}>
                {viewOrder.items.map((item) => (
                  <Stack key={item.id} direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="body2" fontWeight={600}>
                        {item.name} {item.is_component ? '(component)' : ''}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {item.quantity} × {formatMoney(item.unit_price)} {item.sku ? `· ${item.sku}` : ''}
                      </Typography>
                    </Box>
                    <Typography variant="body2">{formatMoney(item.total)}</Typography>
                  </Stack>
                ))}
              </Stack>

              <Divider />

              <Stack direction="row" justifyContent="flex-end" spacing={2}>
                <Typography variant="body2">Subtotal: {formatMoney(viewOrder.subtotal)}</Typography>
                <Typography variant="body2">Tax: {formatMoney(viewOrder.tax)}</Typography>
                <Typography variant="body2" fontWeight={700}>Total: {formatMoney(viewOrder.total)}</Typography>
              </Stack>

              {viewOrder.note && (
                <Alert severity="info" variant="outlined">Note: {viewOrder.note}</Alert>
              )}
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewOrder(null)}>Close</Button>
          {viewOrder && (
            <Button
              variant="contained"
              startIcon={<OpenInNewIcon />}
              onClick={() => {
                const id = viewOrder.id;
                const tid = viewOrder.table_id;
                setViewOrder(null);
                navigate(`/pos?orderId=${id}${tid ? `&tableId=${tid}` : ''}`);
              }}
            >
              Open in POS
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <Dialog open={!!moveTarget} onClose={() => !moving && setMoveTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Move Order {moveTarget?.order.order_no}</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Select another table to move this order to. Target table must not have an active order.
          </Typography>
          <TextField
            select
            fullWidth
            label="Target Table"
            value={moveTableId}
            onChange={(e) => setMoveTableId(e.target.value)}
            disabled={moving}
          >
            {tables
              .filter((t) => t.id !== moveTarget?.currentTableId)
              .map((t) => {
                const busy = t.active_orders.length > 0;
                return (
                  <MenuItem key={t.id} value={t.id} disabled={busy}>
                    {t.name} ({t.floor_name}) — {statusLabel(t.effective_status)}{busy ? ' (has active order)' : ''}
                  </MenuItem>
                );
              })}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMoveTarget(null)} disabled={moving}>Cancel</Button>
          <Button variant="contained" onClick={() => void confirmMove()} disabled={moving || !moveTableId}>
            {moving ? 'Moving...' : 'Move Table'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}