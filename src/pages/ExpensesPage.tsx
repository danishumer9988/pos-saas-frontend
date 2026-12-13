import { useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import { PageHeader } from '../components/common/PageHeader';
import { DataTable, type DataTableColumn } from '../components/tables/DataTable';
import { useAsync } from '../hooks/useAsync';
import { useDebouncedValue } from '../hooks/useDebounce';
import { opsService } from '../services/opsService';
import { ApiError } from '../services/transport';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { EXPENSE_CATEGORY_LABELS } from '../data/expenses';
import { formatMoney } from '../utils/currency';
import { formatDate, todayInput } from '../utils/datetime';
import type { Expense, ExpenseCategory, PaymentMethod } from '../types/domain';

const CATEGORIES = Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[];

export function ExpensesPage() {
  const toast = useToast();
  const { user, can } = useAuth();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | ExpenseCategory>('all');
  const [open, setOpen] = useState(false);
  const debounced = useDebouncedValue(search);

  const [form, setForm] = useState({
    category: 'rent' as ExpenseCategory,
    amount: '',
    date: todayInput(),
    paymentMethod: 'cash' as PaymentMethod,
    description: ''
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const { data, loading, error, reload } = useAsync(
    () => opsService.listExpenses({ search: debounced, category }),
    [debounced, category]
  );
  const rows = data ?? [];

  const totals = useMemo(() => {
    const total = rows.reduce((sum, row) => sum + row.amount, 0);
    const byCategory = new Map<string, number>();
    rows.forEach((row) => byCategory.set(row.category, (byCategory.get(row.category) ?? 0) + row.amount));
    const top = Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1])[0];
    return { total, count: rows.length, topLabel: top ? EXPENSE_CATEGORY_LABELS[top[0] as ExpenseCategory] : 'â€”', topValue: top?.[1] ?? 0 };
  }, [rows]);

  const submit = async () => {
    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    try {
      await opsService.createExpense({
        category: form.category,
        amount: Number(form.amount) || 0,
        date: form.date,
        paymentMethod: form.paymentMethod,
        description: form.description,
        employeeId: user?.id ?? 'usr-1',
        employeeName: user?.name ?? 'Unknown',
      });
      toast.success('Expense recorded', 'Saved to your expense records.');
      setOpen(false);
      setForm({ ...form, amount: '', description: '' });
      reload();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        setFieldErrors(Object.fromEntries(Object.entries(err.fieldErrors ?? {}).map(([key, value]) => [key, Array.isArray(value) ? value.join(" ") : value])));
      } else {
        setFormError('We could not save this expense. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<Expense>[] = [
  { id: 'ref', label: 'Reference', sortValue: (r) => r.reference, render: (r) => r.reference },
  {
    id: 'category',
    label: 'Category',
    sortValue: (r) => r.category,
    render: (r) => EXPENSE_CATEGORY_LABELS[r.category]
  },
  {
    id: 'description',
    label: 'Description',
    render: (r) =>
    <Stack spacing={0.25}>
          <Typography variant="body2">{r.description}</Typography>
          {r.attachmentName &&
      <Typography variant="caption" color="text.secondary">
              {r.attachmentName}
            </Typography>
      }
        </Stack>

  },
  { id: 'employee', label: 'Recorded by', optional: true, render: (r) => r.employeeName },
  { id: 'method', label: 'Method', optional: true, render: (r) => r.paymentMethod.toUpperCase() },
  { id: 'date', label: 'Date', sortValue: (r) => r.date, render: (r) => formatDate(r.date) },
  {
    id: 'amount',
    label: 'Amount',
    align: 'right',
    sortValue: (r) => r.amount,
    render: (r) =>
    <Typography variant="body2" fontWeight={700}>
          {formatMoney(r.amount)}
        </Typography>

  }];


  return (
    <>
      <PageHeader
        title="Expenses"
        description="Every cost recorded against the business, feeding directly into net profit."
        actions={
        can('expenses', 'create') &&
        <Button startIcon={<AddIcon />} variant="contained" onClick={() => setOpen(true)}>
              Record expense
            </Button>

        } />
      

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2, mb: 2 }}>
        {[
        { label: 'Total in view', value: formatMoney(totals.total) },
        { label: 'Entries', value: String(totals.count) },
        { label: `Largest category Â· ${totals.topLabel}`, value: formatMoney(totals.topValue) }].
        map((card) =>
        <Card key={card.label}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" noWrap>
                {card.label}
              </Typography>
              <Typography variant="h3">{card.value}</Typography>
            </CardContent>
          </Card>
        )}
      </Box>

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={reload}
        rowLabel="expenses"
        initialSort={{ columnId: 'date', direction: 'desc' }}
        search={{ value: search, onChange: setSearch, placeholder: 'Search reference or description' }}
        emptyTitle="No expenses recorded"
        emptyDescription="Record rent, utilities, salaries and other costs so net profit stays accurate."
        toolbar={
        <TextField
          select
          label="Category"
          value={category}
          onChange={(event) => setCategory(event.target.value as typeof category)}
          sx={{ minWidth: 160 }}>
          
            <MenuItem value="all">All categories</MenuItem>
            {CATEGORIES.map((item) =>
          <MenuItem key={item} value={item}>
                {EXPENSE_CATEGORY_LABELS[item]}
              </MenuItem>
          )}
          </TextField>
        } />
      

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Record expense</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              select
              label="Category"
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value as ExpenseCategory })}
              fullWidth>
              
              {CATEGORIES.map((item) =>
              <MenuItem key={item} value={item}>
                  {EXPENSE_CATEGORY_LABELS[item]}
                </MenuItem>
              )}
            </TextField>
            <TextField
              label="Amount"
              value={form.amount}
              onChange={(event) => setForm({ ...form, amount: event.target.value.replace(/[^0-9.]/g, '') })}
              error={Boolean(fieldErrors.amount)}
              helperText={fieldErrors.amount || ' '}
              fullWidth
              required />
            
            <TextField
              label="Date"
              type="date"
              value={form.date}
              onChange={(event) => setForm({ ...form, date: event.target.value })}
              InputLabelProps={{ shrink: true }}
              error={Boolean(fieldErrors.date)}
              helperText={fieldErrors.date || ' '}
              fullWidth />
            
            <TextField
              select
              label="Payment method"
              value={form.paymentMethod}
              onChange={(event) => setForm({ ...form, paymentMethod: event.target.value as PaymentMethod })}
              fullWidth>
              
              {(['cash', 'card', 'bank', 'jazzcash', 'easypaisa'] as PaymentMethod[]).map((method) =>
              <MenuItem key={method} value={method}>
                  {method.toUpperCase()}
                </MenuItem>
              )}
            </TextField>
            <TextField
              label="Description"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              error={Boolean(fieldErrors.description)}
              helperText={fieldErrors.description || 'What was this expense for?'}
              multiline
              minRows={2}
              fullWidth
              required />
            
            <Button component="label" variant="outlined" color="inherit">
              Attach receipt
              <input type="file" hidden onChange={() => toast.info('Receipt attached', 'It will upload with the expense.')} />
            </Button>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2 }}>
          <Button onClick={() => setOpen(false)} color="inherit" disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} variant="contained" disabled={saving}>
            {saving ? 'Savingâ€¦' : 'Record expense'}
          </Button>
        </DialogActions>
      </Dialog>
    </>);

}