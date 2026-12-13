import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { catalogService } from '../../services/catalogService';
import { ApiError, toUserMessage } from '../../services/transport';
import { useToast } from '../../contexts/ToastContext';
import { formatNumber } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';
import type { AdjustmentReason, StockMovement } from '../../types/domain';

const REASONS: {value: AdjustmentReason;label: string;}[] = [
{ value: 'damaged', label: 'Damaged' },
{ value: 'lost', label: 'Lost' },
{ value: 'expired', label: 'Expired' },
{ value: 'correction', label: 'Manual correction' },
{ value: 'opening', label: 'Opening stock' },
{ value: 'other', label: 'Other' }];


export function StockAdjustmentsPage() {
  const toast = useToast();
  const [productId, setProductId] = useState('');
  const [direction, setDirection] = useState<'increase' | 'decrease'>('decrease');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState<AdjustmentReason>('damaged');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const products = useAsync(() => catalogService.listProducts({ isOngoing: false }), []);
  const history = useAsync(() => catalogService.listMovements({ type: 'adjustment' }), []);

  const selected = (products.data ?? []).find((p) => p.id === productId);

  const submit = async () => {
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      await catalogService.adjustStock({
        productId,
        direction,
        quantity: Number(quantity) || 0,
        reason,
        note
      });
      toast.success('Stock adjusted', 'The movement has been recorded and stock updated.');
      setQuantity('');
      setNote('');
      history.reload();
      products.reload();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(Object.fromEntries(Object.entries(err.fieldErrors ?? {}).map(([key, value]) => [key, Array.isArray(value) ? value.join(" ") : value])));
      } else {
        setError(toUserMessage(err));
      }
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<StockMovement>[] = [
  { id: 'date', label: 'Date', sortValue: (r) => r.createdAt, render: (r) => formatDateTime(r.createdAt) },
  { id: 'product', label: 'Product', render: (r) => r.productName },
  { id: 'reference', label: 'Reference', render: (r) => r.reference },
  { id: 'reason', label: 'Reason', render: (r) => r.reason?.replace(/_/g, ' ') ?? '—' },
  {
    id: 'quantity',
    label: 'Change',
    align: 'right',
    render: (r) =>
    <Typography variant="body2" fontWeight={700} color={r.quantity < 0 ? 'error.main' : 'success.main'}>
          {r.quantity > 0 ? `+${r.quantity}` : r.quantity}
        </Typography>

  },
  { id: 'balance', label: 'Balance', align: 'right', render: (r) => formatNumber(r.balanceAfter) },
  { id: 'user', label: 'By', render: (r) => r.userName }];


  return (
    <Box>
      <PageHeader
        title="Stock adjustments"
        description="Correct stock with a reason and note so the audit trail stays clean."
        crumbs={[{ label: 'Inventory', to: '/inventory' }, { label: 'Adjustments' }]} />
      

      <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, mb: 2, maxWidth: 720 }}>
        <Typography variant="subtitle1" sx={{ mb: 2 }}>
          New adjustment
        </Typography>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            select
            label="Product"
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            error={Boolean(fieldErrors.productId)}
            helperText={
            selected ? `Currently ${selected.stock} ${selected.unit.toLowerCase()} on hand` : 'Choose the product to adjust'
            }
            required
            fullWidth>
            
            {(products.data ?? []).map((product) =>
            <MenuItem key={product.id} value={product.id}>
                {product.name} — {product.sku}
              </MenuItem>
            )}
          </TextField>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <ToggleButtonGroup
              exclusive
              value={direction}
              onChange={(_, value) => value && setDirection(value)}
              size="small">
              
              <ToggleButton value="increase">Increase</ToggleButton>
              <ToggleButton value="decrease">Decrease</ToggleButton>
            </ToggleButtonGroup>
            <TextField
              label="Quantity"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value.replace(/[^0-9]/g, ''))}
              error={Boolean(fieldErrors.quantity)}
              helperText={fieldErrors.quantity || ' '}
              required
              fullWidth />
            
            <TextField
              select
              label="Reason"
              value={reason}
              onChange={(event) => setReason(event.target.value as AdjustmentReason)}
              fullWidth>
              
              {REASONS.map((option) =>
              <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              )}
            </TextField>
          </Stack>

          <TextField
            label="Note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            helperText="Explain what happened — this appears in the audit log"
            multiline
            minRows={2}
            fullWidth />
          

          <Box>
            <Button variant="contained" onClick={submit} disabled={saving || !productId || !quantity}>
              {saving ? 'Recording…' : 'Record adjustment'}
            </Button>
          </Box>
        </Stack>
      </Paper>

      <DataTable
        columns={columns}
        rows={history.data ?? []}
        getRowId={(r) => r.id}
        loading={history.loading}
        error={history.error}
        onRetry={history.reload}
        rowLabel="adjustments"
        initialSort={{ columnId: 'date', direction: 'desc' }}
        emptyTitle="No adjustments recorded"
        emptyDescription="Recorded corrections will be listed here with their reason." />
      
    </Box>);

}