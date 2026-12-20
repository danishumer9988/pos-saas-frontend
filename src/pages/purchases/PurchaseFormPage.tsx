import { useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { useAsync } from '../../hooks/useAsync';
import { catalogService } from '../../services/catalogService';
import { partiesService } from '../../services/partiesService';
import { opsService } from '../../services/opsService';
import { ApiError } from '../../services/transport';
import { formatMoney, round2 } from '../../utils/currency';
import { todayInput } from '../../utils/datetime';
import { useToast } from '../../contexts/ToastContext';
import type { PaymentMethod, PurchaseLine } from '../../types/domain';

interface DraftLine {
  productId: string;
  quantity: string;
  cost: string;
  discount: string;
}

export function PurchaseFormPage({ inTab = false }: { inTab?: boolean }) {
  const navigate = useNavigate();
  const toast = useToast();

  const { data: products } = useAsync(() => catalogService.listProducts(), []);
  const { data: suppliers } = useAsync(() => partiesService.listSuppliers({ status: 'active' }), []);

  const [supplierId, setSupplierId] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [date, setDate] = useState(todayInput());
  const [paid, setPaid] = useState('0');
  const [method, setMethod] = useState<PaymentMethod>('bank');
  const [lines, setLines] = useState<DraftLine[]>([{ productId: '', quantity: '1', cost: '', discount: '0' }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolved: PurchaseLine[] = useMemo(() => {
    if (!products) return [];
    return lines.
    map((line) => {
      const product = products.find((p) => p.id === line.productId);
      if (!product) return null;
      const quantity = Number(line.quantity) || 0;
      const cost = Number(line.cost) || product.costPrice;
      const discount = Number(line.discount) || 0;
      const net = round2(cost * quantity - discount);
      return {
        productId: product.id,
        name: product.name,
        sku: product.sku,
        quantity,
        cost,
        discount,
        taxRate: product.taxRate,
        total: round2(net + net * product.taxRate / 100)
      };
    }).
    filter((line): line is PurchaseLine => Boolean(line && line.quantity > 0));
  }, [lines, products]);

  const subtotal = round2(resolved.reduce((s, l) => s + l.cost * l.quantity, 0));
  const discountTotal = round2(resolved.reduce((s, l) => s + l.discount, 0));
  const tax = round2(resolved.reduce((s, l) => s + (l.cost * l.quantity - l.discount) * l.taxRate / 100, 0));
  const total = round2(subtotal - discountTotal + tax);

  const submit = async () => {
    setSaving(true);
    setError(null);
    try {
      const supplier = suppliers?.find((s) => s.id === supplierId);
      const purchase = await opsService.createPurchase({
        supplierId,
        supplierName: supplier?.company ?? '',
        supplierInvoiceNo: invoiceNo,
        lines: resolved,
        paid: Number(paid) || 0,
        paymentMethod: method,
        date
      });
      toast.success('Purchase recorded', `${purchase.purchaseNo} received into $.`);
      navigate(`/purchases/${purchase.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'We could not save this purchase. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {!inTab && (
        <PageHeader
          title="New purchase"
          description="Record goods received from a supplier. Stock and movements update on save."
          crumbs={[{ label: 'Purchases', to: '/purchases' }, { label: 'New purchase' }]}
          actions={
            <>
              <Button color="inherit" variant="outlined" onClick={() => navigate('/purchases')}>
                Cancel
              </Button>
              <Button variant="contained" onClick={submit} disabled={saving || !supplierId || resolved.length === 0}>
                {saving ? 'Saving…' : 'Save purchase'}
              </Button>
            </>
          }
        />
      )}
      {inTab && (
        <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mb: 2 }}>
          <Button color="inherit" variant="outlined" onClick={() => navigate('/purchases')}>
            Cancel
          </Button>
          <Button variant="contained" onClick={submit} disabled={saving || !supplierId || resolved.length === 0}>
            {saving ? 'Saving…' : 'Save purchase'}
          </Button>
        </Stack>
      )}

      {error &&
      <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      }

      <Stack spacing={2}>
        <SectionCard title="Supplier and invoice">
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField
              select
              label="Supplier"
              value={supplierId}
              onChange={(event) => setSupplierId(event.target.value)}
              fullWidth
              required
              helperText="Only active suppliers are listed">
              {(suppliers ?? []).map((supplier) =>
              <MenuItem key={supplier.id} value={supplier.id}>
                  {supplier.company}
                </MenuItem>
              )}
            </TextField>
            <TextField
              label="Supplier invoice number"
              value={invoiceNo}
              onChange={(event) => setInvoiceNo(event.target.value)}
              fullWidth />
            <TextField
              label="Date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth />
          </Stack>
        </SectionCard>

        <SectionCard
          title="Products"
          action={
          <Button
            size="small"
            startIcon={<AddIcon fontSize="small" />}
            onClick={() => setLines([...lines, { productId: '', quantity: '1', cost: '', discount: '0' }])}>
              Add line
            </Button>
          }>
          <Stack spacing={1.5}>
            {lines.map((line, index) => {
              const product = products?.find((p) => p.id === line.productId);
              return (
                <Stack key={index} direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }}>
                  <TextField
                    select
                    label="Product"
                    value={line.productId}
                    onChange={(event) => {
                      const next = [...lines];
                      const picked = products?.find((p) => p.id === event.target.value);
                      next[index] = { ...line, productId: event.target.value, cost: String(picked?.costPrice ?? '') };
                      setLines(next);
                    }}
                    sx={{ flex: 2, minWidth: 200 }}>
                    {(products ?? []).map((option) =>
                    <MenuItem key={option.id} value={option.id}>
                        {option.name}
                      </MenuItem>
                    )}
                  </TextField>
                  <TextField
                    label="Quantity"
                    value={line.quantity}
                    onChange={(event) => {
                      const next = [...lines];
                      next[index] = { ...line, quantity: event.target.value.replace(/[^0-9]/g, '') };
                      setLines(next);
                    }}
                    sx={{ width: { md: 110 } }} />
                  <TextField
                    label="Unit cost"
                    value={line.cost}
                    onChange={(event) => {
                      const next = [...lines];
                      next[index] = { ...line, cost: event.target.value.replace(/[^0-9.]/g, '') };
                      setLines(next);
                    }}
                    sx={{ width: { md: 130 } }} />
                  <TextField
                    label="Discount"
                    value={line.discount}
                    onChange={(event) => {
                      const next = [...lines];
                      next[index] = { ...line, discount: event.target.value.replace(/[^0-9.]/g, '') };
                      setLines(next);
                    }}
                    sx={{ width: { md: 120 } }} />
                  <Box sx={{ minWidth: 110, textAlign: { md: 'right' } }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Line total {product ? `· ${product.taxRate}% tax` : ''}
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {formatMoney(resolved.find((r) => r.productId === line.productId)?.total ?? 0)}
                    </Typography>
                  </Box>
                  <IconButton
                    size="small"
                    onClick={() => setLines(lines.length === 1 ? lines : lines.filter((_, i) => i !== index))}
                    aria-label="Remove line">
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Stack>);
            })}
          </Stack>
        </SectionCard>

        <SectionCard title="Payment">
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
            <Stack spacing={2} sx={{ flex: 1 }}>
              <TextField
                label="Amount paid now"
                value={paid}
                onChange={(event) => setPaid(event.target.value.replace(/[^0-9.]/g, ''))}
                helperText={`Balance due ${formatMoney(Math.max(total - (Number(paid) || 0), 0))}`}
                fullWidth />
              <TextField
                select
                label="Payment method"
                value={method}
                onChange={(event) => setMethod(event.target.value as PaymentMethod)}
                fullWidth>
                {['bank', 'cash', 'card', 'other'].map((option) =>
                <MenuItem key={option} value={option} sx={{ textTransform: 'capitalize' }}>
                    {option}
                  </MenuItem>
                )}
              </TextField>
            </Stack>
            <Stack spacing={1} sx={{ flex: 1 }}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Subtotal</Typography>
                <Typography variant="body2" fontWeight={600}>{formatMoney(subtotal)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Discount</Typography>
                <Typography variant="body2" fontWeight={600}>{discountTotal > 0 ? `− ${formatMoney(discountTotal)}` : formatMoney(0)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Tax</Typography>
                <Typography variant="body2" fontWeight={600}>{formatMoney(tax)}</Typography>
              </Stack>
              <Divider />
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="subtitle1">Total</Typography>
                <Typography variant="h3">{formatMoney(total)}</Typography>
              </Stack>
            </Stack>
          </Stack>
        </SectionCard>
      </Stack>
    </>
  );
}