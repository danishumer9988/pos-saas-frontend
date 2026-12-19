import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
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
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import SearchIcon from '@mui/icons-material/Search';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AssignmentReturnIcon from '@mui/icons-material/AssignmentReturn';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import { http } from '../../services/real/http';
import { ApiError, NetworkError } from '../../services/transport';
import { formatMoney } from '../../utils/currency';

interface SaleLine {
  id?: string;
  name: string;
  sku?: string;
  quantity: number;
  unit_price?: number;
  unitPrice?: number;
  discount?: number;
  tax_amount?: number;
  total: number;
}

interface PaymentLine {
  id?: string;
  method: string;
  amount: number;
  received?: number;
  change?: number;
}

interface Sale {
  id: string;
  invoice_no?: string;
  invoiceNo?: string;
  customer_name?: string;
  customerName?: string;
  customer_phone?: string;
  cashier_name?: string;
  cashierName?: string;
  order_type?: string;
  orderType?: string;
  status: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  due: number;
  change?: number;
  note?: string;
  created_at?: string;
  createdAt?: string;
  lines?: SaleLine[];
  payments?: PaymentLine[];
}

interface SaleReturn {
  id: string;
  reference?: string;
  sale_invoice?: string;
  saleInvoice?: string;
  sale?: string;
  customer_name?: string;
  customerName?: string;
  reason?: string;
  status?: string;
  total?: number;
  refund_amount?: number;
  refundAmount?: number;
  created_at?: string;
  createdAt?: string;
  lines?: unknown[];
}

function getInvoiceNo(s: Sale): string {
  return s.invoice_no ?? s.invoiceNo ?? s.id.slice(0, 8);
}

function getCustomer(s: Sale): string {
  return s.customer_name ?? s.customerName ?? 'Walk-in Customer';
}

function getDate(v?: string): string {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleString();
}

function statusColor(status: string): 'success' | 'warning' | 'error' | 'default' | 'info' {
  const s = status.toLowerCase();
  if (s === 'paid' || s === 'completed' || s === 'refunded') return 'success';
  if (s === 'partial' || s === 'pending') return 'warning';
  if (s === 'credit' || s === 'due' || s === 'cancelled') return 'error';
  return 'default';
}

export function SalesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = location.pathname.includes('/returns') || searchParams.get('tab') === 'returns' ? 1 : 0;
  const [tab, setTab] = useState(initialTab);

  const [sales, setSales] = useState<Sale[]>([]);
  const [returns, setReturns] = useState<SaleReturn[]>([]);
  const [loadingSales, setLoadingSales] = useState(true);
  const [loadingReturns, setLoadingReturns] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [orderTypeFilter, setOrderTypeFilter] = useState('all');

  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadSales = async () => {
    setLoadingSales(true);
    setError(null);
    try {
      const data = await http.get<Sale[] | { rows: Sale[] }>('/sales', { query: { page_size: 200 } });
      const list = Array.isArray(data) ? data : data.rows ?? [];
      setSales(list);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else if (err instanceof NetworkError) setError('Network unavailable.');
      else setError('Failed to load orders.');
    } finally {
      setLoadingSales(false);
    }
  };

  const loadReturns = async () => {
    setLoadingReturns(true);
    try {
      const data = await http.get<SaleReturn[] | { rows: SaleReturn[] }>('/sales/returns', { query: { page_size: 200 } });
      const list = Array.isArray(data) ? data : data.rows ?? [];
      setReturns(list);
    } catch {
      setReturns([]);
    } finally {
      setLoadingReturns(false);
    }
  };

  useEffect(() => {
    void loadSales();
    void loadReturns();
  }, []);

  useEffect(() => {
    if (tab === 1) {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', 'returns');
        return next;
      }, { replace: true });
    } else {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.delete('tab');
        return next;
      }, { replace: true });
    }
  }, [tab, setSearchParams]);

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (orderTypeFilter !== 'all' && (s.order_type ?? s.orderType ?? '') !== orderTypeFilter) return false;
      if (!q) return true;
      const hay = `${getInvoiceNo(s)} ${getCustomer(s)} ${s.customer_phone ?? ''} ${s.cashier_name ?? s.cashierName ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [sales, search, statusFilter, orderTypeFilter]);

  const filteredReturns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return returns.filter((r) => {
      if (!q) return true;
      const hay = `${r.reference ?? ''} ${r.sale_invoice ?? r.saleInvoice ?? ''} ${r.customer_name ?? r.customerName ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [returns, search]);

  const totals = useMemo(() => {
    const orderCount = filteredSales.length;
    const totalSales = filteredSales.reduce((acc, s) => acc + Number(s.total || 0), 0);
    const totalDue = filteredSales.reduce((acc, s) => acc + Number(s.due || 0), 0);
    const returnCount = filteredReturns.length;
    const returnValue = filteredReturns.reduce((acc, r) => acc + Number(r.refund_amount ?? r.refundAmount ?? r.total ?? 0), 0);
    return { orderCount, totalSales, totalDue, returnCount, returnValue };
  }, [filteredSales, filteredReturns]);

  const openSaleDetail = async (sale: Sale) => {
    setSelectedSale(sale);
    setDetailLoading(true);
    try {
      const full = await http.get<Sale>(`/sales/${sale.id}`);
      setSelectedSale(full);
    } catch {
      // fallback to list row
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} spacing={1.5}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Orders &amp; Returns</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage all sales orders and customer returns from one place.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={() => { void loadSales(); void loadReturns(); }}>
            Refresh
          </Button>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={() => navigate('/sales/returns/new')}>
            New Return
          </Button>
          <Button variant="contained" startIcon={<ReceiptLongIcon />} onClick={() => navigate('/pos')}>
            New Order
          </Button>
        </Stack>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 1.5 }}>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="caption" color="text.secondary">Orders</Typography>
            <Typography variant="h5" fontWeight={700}>{totals.orderCount}</Typography>
          </CardContent>
        </Card>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="caption" color="text.secondary">Sales Total</Typography>
            <Typography variant="h5" fontWeight={700}>{formatMoney(totals.totalSales)}</Typography>
          </CardContent>
        </Card>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="caption" color="text.secondary">Outstanding Due</Typography>
            <Typography variant="h5" fontWeight={700} color="warning.main">{formatMoney(totals.totalDue)}</Typography>
          </CardContent>
        </Card>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="caption" color="text.secondary">Returns ({totals.returnCount})</Typography>
            <Typography variant="h5" fontWeight={700} color="error.main">{formatMoney(totals.returnValue)}</Typography>
          </CardContent>
        </Card>
      </Box>

      <Paper variant="outlined">
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Tab icon={<ReceiptLongIcon fontSize="small" />} iconPosition="start" label={`Orders (${filteredSales.length})`} />
          <Tab icon={<AssignmentReturnIcon fontSize="small" />} iconPosition="start" label={`Returns (${filteredReturns.length})`} />
        </Tabs>

        <Box sx={{ p: 2, display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="Search invoice, customer, cashier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: 260, flex: 1 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          {tab === 0 && (
            <>
              <Select size="small" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} sx={{ minWidth: 150 }}>
                <MenuItem value="all">All statuses</MenuItem>
                <MenuItem value="paid">Paid</MenuItem>
                <MenuItem value="partial">Partial</MenuItem>
                <MenuItem value="credit">Credit</MenuItem>
                <MenuItem value="cancelled">Cancelled</MenuItem>
              </Select>
              <Select size="small" value={orderTypeFilter} onChange={(e) => setOrderTypeFilter(e.target.value)} sx={{ minWidth: 150 }}>
                <MenuItem value="all">All types</MenuItem>
                <MenuItem value="dine_in">Dine-in</MenuItem>
                <MenuItem value="takeaway">Takeaway</MenuItem>
                <MenuItem value="delivery">Delivery</MenuItem>
              </Select>
            </>
          )}
        </Box>

        <Divider />

        {tab === 0 ? (
          loadingSales ? (
            <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}><CircularProgress /></Box>
          ) : filteredSales.length === 0 ? (
            <Box sx={{ py: 6, textAlign: 'center' }}>
              <Typography color="text.secondary">No orders found.</Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Invoice</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Cashier</TableCell>
                    <TableCell align="right">Total</TableCell>
                    <TableCell align="right">Due</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredSales.map((s) => (
                    <TableRow key={s.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>{getInvoiceNo(s)}</Typography>
                      </TableCell>
                      <TableCell>{getDate(s.created_at ?? s.createdAt)}</TableCell>
                      <TableCell>
                        {getCustomer(s)}
                        {s.customer_phone && <Typography variant="caption" color="text.secondary" display="block">{s.customer_phone}</Typography>}
                      </TableCell>
                      <TableCell>{(s.order_type ?? s.orderType ?? 'dine_in').replace('_', ' ')}</TableCell>
                      <TableCell>{s.cashier_name ?? s.cashierName ?? '—'}</TableCell>
                      <TableCell align="right">{formatMoney(s.total)}</TableCell>
                      <TableCell align="right">{formatMoney(s.due)}</TableCell>
                      <TableCell>
                        <Chip size="small" label={s.status} color={statusColor(s.status)} sx={{ textTransform: 'capitalize' }} />
                      </TableCell>
                      <TableCell align="right">
                        <Button size="small" startIcon={<VisibilityOutlinedIcon />} onClick={() => void openSaleDetail(s)}>
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )
        ) : loadingReturns ? (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}><CircularProgress /></Box>
        ) : filteredReturns.length === 0 ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <Typography color="text.secondary">No returns found.</Typography>
            <Button sx={{ mt: 1 }} variant="outlined" startIcon={<AddIcon />} onClick={() => navigate('/sales/returns/new')}>
              Create Return
            </Button>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Reference</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Customer</TableCell>
                  <TableCell>Original Sale</TableCell>
                  <TableCell>Reason</TableCell>
                  <TableCell align="right">Refund</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredReturns.map((r) => (
                  <TableRow key={r.id} hover>
                    <TableCell><Typography variant="body2" fontWeight={700}>{r.reference ?? r.id.slice(0, 8)}</Typography></TableCell>
                    <TableCell>{getDate(r.created_at ?? r.createdAt)}</TableCell>
                    <TableCell>{r.customer_name ?? r.customerName ?? '—'}</TableCell>
                    <TableCell>{r.sale_invoice ?? r.saleInvoice ?? '—'}</TableCell>
                    <TableCell>{r.reason ?? '—'}</TableCell>
                    <TableCell align="right">{formatMoney(r.refund_amount ?? r.refundAmount ?? r.total ?? 0)}</TableCell>
                    <TableCell><Chip size="small" label={r.status ?? 'completed'} color={statusColor(r.status ?? 'completed')} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Dialog open={!!selectedSale} onClose={() => setSelectedSale(null)} maxWidth="md" fullWidth>
        <DialogTitle>
          Order {selectedSale ? getInvoiceNo(selectedSale) : ''}
        </DialogTitle>
        <DialogContent dividers>
          {detailLoading ? (
            <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}><CircularProgress /></Box>
          ) : selectedSale ? (
            <Stack spacing={2}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between">
                <Box>
                  <Typography variant="caption" color="text.secondary">Customer</Typography>
                  <Typography fontWeight={600}>{getCustomer(selectedSale)}</Typography>
                  {selectedSale.customer_phone && <Typography variant="body2">{selectedSale.customer_phone}</Typography>}
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Date</Typography>
                  <Typography>{getDate(selectedSale.created_at ?? selectedSale.createdAt)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Status</Typography>
                  <Box><Chip size="small" label={selectedSale.status} color={statusColor(selectedSale.status)} /></Box>
                </Box>
              </Stack>

              {selectedSale.lines && selectedSale.lines.length > 0 && (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Item</TableCell>
                      <TableCell align="right">Qty</TableCell>
                      <TableCell align="right">Price</TableCell>
                      <TableCell align="right">Total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {selectedSale.lines.map((l, i) => (
                      <TableRow key={l.id ?? i}>
                        <TableCell>{l.name}{l.sku ? ` (${l.sku})` : ''}</TableCell>
                        <TableCell align="right">{l.quantity}</TableCell>
                        <TableCell align="right">{formatMoney(l.unit_price ?? l.unitPrice ?? 0)}</TableCell>
                        <TableCell align="right">{formatMoney(l.total)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              <Stack direction="row" spacing={2} justifyContent="flex-end">
                <Typography variant="body2">Subtotal: {formatMoney(selectedSale.subtotal)}</Typography>
                <Typography variant="body2">Discount: {formatMoney(selectedSale.discount)}</Typography>
                <Typography variant="body2">Tax: {formatMoney(selectedSale.tax)}</Typography>
                <Typography variant="body2" fontWeight={700}>Total: {formatMoney(selectedSale.total)}</Typography>
              </Stack>
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedSale(null)}>Close</Button>
          {selectedSale && (
            <Button variant="contained" onClick={() => { const id = selectedSale.id; setSelectedSale(null); navigate(`/sales/${id}`); }}>
              Open Full Invoice
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}