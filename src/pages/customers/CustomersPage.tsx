import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import SearchIcon from '@mui/icons-material/Search';
import { PageHeader } from '../../components/common/PageHeader';
import { http } from '../../services/real/http';
import { useToast } from '../../contexts/ToastContext';
import { formatMoney } from '../../utils/currency';

interface CustomerRow {
  id: string;
  code?: string;
  customerCode?: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  totalPurchases?: number;
  total_purchases?: number;
  paid?: number;
  totalPaid?: number;
  total_paid?: number;
  outstanding?: number;
  purchaseCount?: number;
  purchase_count?: number;
  lastPurchaseAt?: string | null;
  last_purchase_at?: string | null;
  status?: string;
  is_active?: boolean;
  credit_limit?: number;
  creditLimit?: number;
}

function toNum(...values: unknown[]): number {
  for (const v of values) {
    if (v !== undefined && v !== null && v !== '') {
      const n = Number(v);
      if (Number.isFinite(n)) return n;
    }
  }
  return 0;
}

function getCode(c: CustomerRow): string {
  return c.code || c.customerCode || '';
}

function getTotalPurchases(c: CustomerRow): number {
  return toNum(c.totalPurchases, c.total_purchases, 0);
}

function getPaid(c: CustomerRow): number {
  return toNum(c.paid, c.totalPaid, c.total_paid, 0);
}

function getOutstanding(c: CustomerRow): number {
  return toNum(c.outstanding, 0);
}

function getLastPurchase(c: CustomerRow): string {
  const raw = c.lastPurchaseAt ?? c.last_purchase_at;
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatus(c: CustomerRow): 'active' | 'inactive' {
  if (typeof c.is_active === 'boolean') return c.is_active ? 'active' : 'inactive';
  const s = String(c.status || 'active').toLowerCase();
  return s === 'inactive' ? 'inactive' : 'active';
}

export function CustomersPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortDesc, setSortDesc] = useState(true);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    creditLimit: '',
  });

  const loadCustomers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await http.get('/customers');
      const list: CustomerRow[] = Array.isArray(res) ? res : (res?.rows ?? []);
      setCustomers(list);
    } catch (err: any) {
      setError(err?.message || 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCustomers();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = customers.filter((c) => {
      const st = getStatus(c);
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      const hay = `${c.name || ''} ${c.phone || ''} ${getCode(c)}`.toLowerCase();
      return hay.includes(q);
    });
    list = [...list].sort((a, b) => {
      const ta = getTotalPurchases(a);
      const tb = getTotalPurchases(b);
      return sortDesc ? tb - ta : ta - tb;
    });
    return list;
  }, [customers, search, statusFilter, sortDesc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const openAddDialog = () => {
    // Blur any focused field (esp. the search input) so Chrome's autofill
    // doesn't queue a phone number against it when the dialog closes.
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setForm({ name: '', phone: '', email: '', address: '', creditLimit: '' });
    setFormError(null);
    setDialogOpen(true);
  };

  const saveCustomer = async () => {
    if (!form.name.trim()) {
      setFormError('Customer name is required.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
      };
      if (form.creditLimit !== '') {
        payload.credit_limit = Math.round(Number(form.creditLimit) * 100);
      }
      await http.post('/customers', payload);
      toast.success('Customer added', form.name.trim());
      setDialogOpen(false);
      await loadCustomers();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to create customer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <PageHeader
        title="Customers"
        description="Accounts, credit limits and outstanding balances across the business."
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={openAddDialog}>
            Add customer
          </Button>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper variant="outlined" sx={{ p: 2, mb: 2 }} component="form" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }}>
          <TextField
            size="small"
            placeholder="Search name, code or contact"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            autoComplete="new-password"
            inputProps={{ autoComplete: 'new-password' }}
            sx={{ minWidth: 260, flex: 1 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          <Select
            size="small"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: 170 }}
          >
            <MenuItem value="all">All customers</MenuItem>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
          </Select>
        </Stack>
      </Paper>

      <Paper variant="outlined">
        {loading ? (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : paged.length === 0 ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <Typography color="text.secondary">No customers found.</Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>CUSTOMER</TableCell>
                  <TableCell>PHONE</TableCell>
                  <TableCell align="right">
                    <Button
                      size="small"
                      color="inherit"
                      onClick={() => setSortDesc((s) => !s)}
                      endIcon={<ArrowDownwardIcon fontSize="small" />}
                      sx={{ textTransform: 'uppercase', fontWeight: 600, fontSize: '0.75rem' }}
                    >
                      TOTAL PURCHASES
                    </Button>
                  </TableCell>
                  <TableCell align="right">PAID</TableCell>
                  <TableCell align="right">OUTSTANDING</TableCell>
                  <TableCell>LAST PURCHASE</TableCell>
                  <TableCell align="right">STATUS</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paged.map((c) => {
                  const status = getStatus(c);
                  const totalPurchases = getTotalPurchases(c);
                  const paid = getPaid(c);
                  const outstanding = getOutstanding(c);
                  const code = getCode(c);
                  return (
                    <TableRow
                      key={c.id}
                      hover
                      sx={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/customers/${c.id}`)}
                    >
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>{c.name}</Typography>
                        {code && (
                          <Typography variant="caption" color="text.secondary">{code}</Typography>
                        )}
                      </TableCell>
                      <TableCell>{c.phone || '—'}</TableCell>
                      <TableCell align="right">{formatMoney(totalPurchases)}</TableCell>
                      <TableCell align="right">{formatMoney(paid)}</TableCell>
                      <TableCell align="right">{formatMoney(outstanding)}</TableCell>
                      <TableCell>{getLastPurchase(c)}</TableCell>
                      <TableCell align="right">
                        <Chip
                          size="small"
                          label={status === 'active' ? 'Active' : 'Inactive'}
                          color={status === 'active' ? 'success' : 'default'}
                          variant="outlined"
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 2 }}>
          <Typography variant="caption" color="text.secondary">
            Showing {filtered.length === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1}–
            {Math.min(currentPage * rowsPerPage, filtered.length)} of {filtered.length} customers
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="caption" color="text.secondary">Rows</Typography>
            <Select
              size="small"
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setPage(1);
              }}
              sx={{ height: 32, fontSize: '0.8125rem' }}
            >
              <MenuItem value={10}>10</MenuItem>
              <MenuItem value={25}>25</MenuItem>
              <MenuItem value={50}>50</MenuItem>
              <MenuItem value={100}>100</MenuItem>
            </Select>
            <IconButton size="small" disabled={currentPage <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeftIcon fontSize="small" />
            </IconButton>
            <Typography variant="caption">{currentPage}/{totalPages}</Typography>
            <IconButton size="small" disabled={currentPage >= totalPages} onClick={() => setPage((p) => p + 1)}>
              <ChevronRightIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Stack>
      </Paper>

      <Dialog
        open={dialogOpen}
        onClose={() => !saving && setDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ component: 'form', autoComplete: 'off', onSubmit: (e: React.FormEvent) => e.preventDefault() }}
      >
        <DialogTitle>Add customer</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }} component="div">
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              label="Name *"
              fullWidth
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              disabled={saving}
              autoComplete="off"
              inputProps={{ autoComplete: 'off' }}
            />
            <TextField
              label="Phone"
              fullWidth
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              disabled={saving}
              autoComplete="off"
              inputProps={{ autoComplete: 'off' }}
            />
            <TextField
              label="Email"
              fullWidth
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              disabled={saving}
              autoComplete="off"
              inputProps={{ autoComplete: 'off' }}
            />
            <TextField
              label="Address"
              fullWidth
              multiline
              minRows={2}
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              disabled={saving}
              autoComplete="off"
              inputProps={{ autoComplete: 'off' }}
            />
            <TextField
              label="Credit Limit (Rs.)"
              type="number"
              fullWidth
              value={form.creditLimit}
              onChange={(e) => setForm((f) => ({ ...f, creditLimit: e.target.value }))}
              disabled={saving}
              autoComplete="off"
              inputProps={{ autoComplete: 'off' }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={() => void saveCustomer()} disabled={saving}>
            {saving ? 'Saving...' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}