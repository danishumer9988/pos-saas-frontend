import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusChip } from '../../components/common/StatusChip';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { ExportDialog } from '../../components/modals/ExportDialog';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebounce';
import { partiesService } from '../../services/partiesService';
import { http } from '../../services/real/http';
import { toUserMessage } from '../../services/errors';
import { useToast } from '../../contexts/ToastContext';
import { exportRows } from '../../utils/dataExport';
import { formatMoney, parseAmount } from '../../utils/currency';
import type { Supplier } from '../../types/domain';

function supplierDisplayName(row: Supplier): string {
  const anyRow = row as unknown as { companyName?: string; company_name?: string };
  return anyRow.companyName || anyRow.company_name || row.name || '';
}

const EMPTY_FORM = {
  name: '',
  companyName: '',
  phone: '',
  email: '',
  address: '',
  taxNumber: '',
  openingBalance: '0',
};

export function SuppliersPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [exportOpen, setExportOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const debounced = useDebouncedValue(search);

  const { data, loading, error, reload } = useAsync(
    () => partiesService.listSuppliers({ search: debounced, status }),
    [debounced, status]
  );
  const rows = data ?? [];

  const openAdd = () => {
    // Blur any focused field so Chrome doesn't queue a phone number against
    // the search input when the dialog closes.
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setForm(EMPTY_FORM);
    setFormError(null);
    setAddOpen(true);
  };

  const submitAdd = async () => {
    if (!form.name.trim()) {
      setFormError('Contact name is required.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        name: form.name.trim(),
        company_name: form.companyName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        tax_number: form.taxNumber.trim(),
        opening_balance: parseAmount(form.openingBalance || '0'),
        status: 'active',
      };
      await http.post('/suppliers/', payload);
      toast.success('Supplier added', payload.company_name || payload.name);
      setAddOpen(false);
      reload();
    } catch (err) {
      setFormError(toUserMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<Supplier>[] = [
    {
      id: 'company',
      label: 'Supplier',
      sortValue: (row) => supplierDisplayName(row),
      render: (row) => (
        <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={600}>
            {supplierDisplayName(row)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {row.name} · {row.phone}
          </Typography>
        </Stack>
      ),
    },
    { id: 'email', label: 'Email', optional: true, render: (row) => row.email || '—' },
    { id: 'tax', label: 'Tax number', optional: true, render: (row) => row.taxNumber },
    {
      id: 'purchases',
      label: 'Total purchases',
      align: 'right',
      sortValue: (row) => row.totalPurchases,
      render: (row) => formatMoney(row.totalPurchases),
    },
    {
      id: 'outstanding',
      label: 'Outstanding',
      align: 'right',
      sortValue: (row) => row.outstanding,
      render: (row) => (
        <Typography
          variant="body2"
          fontWeight={700}
          color={row.outstanding > 0 ? 'warning.main' : 'text.secondary'}
        >
          {formatMoney(row.outstanding)}
        </Typography>
      ),
    },
    { id: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Suppliers"
        description="Vendor records, balances and purchase relationships."
        actions={
          <>
            <Button
              startIcon={<FileDownloadOutlinedIcon />}
              variant="outlined"
              onClick={() => setExportOpen(true)}
            >
              Export
            </Button>
            <Button startIcon={<AddIcon />} variant="contained" onClick={openAdd}>
              Add supplier
            </Button>
          </>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Own search bar — not DataTable's — so we control the input attributes */}
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }} component="form" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }}>
          <TextField
            size="small"
            placeholder="Search company or contact"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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
          <TextField
            select
            size="small"
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            label="Status"
            sx={{ minWidth: 170 }}
          >
            <MenuItem value="all">All statuses</MenuItem>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
          </TextField>
        </Stack>
      </Paper>

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        loading={loading}
        rowLabel="suppliers"
        onRowClick={(row) => navigate(`/suppliers/${row.id}`)}
        emptyTitle="No suppliers found"
        emptyDescription="Adjust your filters, or add a supplier to start recording purchases."
        emptyAction={
          <Button startIcon={<AddIcon />} variant="contained" onClick={openAdd}>
            Add supplier
          </Button>
        }
      />

      <ExportDialog
        open={exportOpen}
        title="Export suppliers"
        rowCount={rows.length}
        onClose={() => setExportOpen(false)}
        onExport={({ format }) =>
          exportRows(
            'suppliers',
            rows,
            [
              { header: 'Company', value: (r) => supplierDisplayName(r) },
              { header: 'Contact', value: (r) => r.name },
              { header: 'Phone', value: (r) => r.phone },
              { header: 'Outstanding', value: (r) => r.outstanding },
            ],
            format
          )
        }
      />

      <Dialog
        open={addOpen}
        onClose={() => !saving && setAddOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ component: 'form', autoComplete: 'off', onSubmit: (e: React.FormEvent) => e.preventDefault() }}
      >
        <DialogTitle>Add supplier</DialogTitle>
        <DialogContent>
          <Stack spacing={2.25} sx={{ pt: 0.5 }}>
            {formError && <Alert severity="error">{formError}</Alert>}

            <TextField
              label="Company name"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              placeholder="e.g. ABC Traders"
              autoComplete="off"
              inputProps={{ autoComplete: 'off' }}
              fullWidth
              autoFocus
            />
            <TextField
              label="Contact person"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Ahmed Khan"
              helperText="Required"
              required
              autoComplete="off"
              inputProps={{ autoComplete: 'off' }}
              fullWidth
            />
            <TextField
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              autoComplete="off"
              inputProps={{ autoComplete: 'off' }}
              fullWidth
            />
            <TextField
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              autoComplete="off"
              inputProps={{ autoComplete: 'off' }}
              fullWidth
            />
            <TextField
              label="Address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              multiline
              minRows={2}
              autoComplete="off"
              inputProps={{ autoComplete: 'off' }}
              fullWidth
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Tax number"
                value={form.taxNumber}
                onChange={(e) => setForm({ ...form, taxNumber: e.target.value })}
                autoComplete="off"
                inputProps={{ autoComplete: 'off' }}
                fullWidth
              />
              <TextField
                label="Opening balance (Rs.)"
                value={form.openingBalance}
                onChange={(e) =>
                  setForm({ ...form, openingBalance: e.target.value.replace(/[^0-9.]/g, '') })
                }
                helperText="Amount owed to the supplier at the start"
                autoComplete="off"
                inputProps={{ autoComplete: 'off' }}
                fullWidth
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2 }}>
          <Button onClick={() => setAddOpen(false)} color="inherit" disabled={saving}>
            Cancel
          </Button>
          <Button variant="contained" onClick={submitAdd} disabled={saving}>
            {saving ? 'Saving…' : 'Save supplier'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}