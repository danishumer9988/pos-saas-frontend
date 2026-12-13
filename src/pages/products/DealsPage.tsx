import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { catalogService } from '../../services/catalogService';
import { useToast } from '../../contexts/ToastContext';
import { formatMoney, parseAmount, paisaToInput } from '../../utils/currency';
import type { Product } from '../../types/domain';

type DealComponentForm = { productId: string; variantSku: string; quantity: string };
type DealComponentData = { id?: string; productId: string; productName: string; quantity: number; variantSku?: string; variantLabel?: string };
type DealData = { id: string; name: string; description: string; price: number; status: string; components: DealComponentData[] };

export function DealsPage() {
  const toast = useToast();
  const deals = useAsync(() => catalogService.listDeals(), []);
  const products = useAsync(() => catalogService.listProducts(), []);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', price: '', status: 'active' });
  const [components, setComponents] = useState<DealComponentForm[]>([]);

  const findProduct = (id: string): Product | undefined => (products.data ?? []).find((product) => product.id === id);

  const handleOpen = (deal?: DealData) => {
    if (deal) {
      setEditingId(deal.id);
      setForm({ name: deal.name, description: deal.description ?? '', price: paisaToInput(deal.price), status: deal.status });
      setComponents((deal.components ?? []).map((component) => {
        const product = findProduct(component.productId);
        const matchingVariant = product?.variants.find((variant) => variant.sku === component.variantSku)
          ?? product?.variants.find((variant) => variant.label === component.variantLabel);
        return { productId: component.productId, variantSku: matchingVariant?.sku ?? component.variantSku ?? '', quantity: String(component.quantity) };
      }));
    } else {
      setEditingId(null);
      setForm({ name: '', description: '', price: '', status: 'active' });
      setComponents([{ productId: '', variantSku: '', quantity: '1' }]);
    }
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.price || components.length === 0) {
      toast.warning('Missing information', 'Enter a deal name, price and at least one component.');
      return;
    }
    for (const component of components) {
      const product = findProduct(component.productId);
      if (!product) { toast.warning('Select a product', 'Every deal component needs a product.'); return; }
      if (product.hasVariants && !product.variants.some((variant) => variant.sku === component.variantSku)) {
        toast.warning('Select a measurement', `Choose a measurement for ${product.name}.`);
        return;
      }
      if (!Number.isInteger(Number(component.quantity)) || Number(component.quantity) < 1) {
        toast.warning('Invalid quantity', 'Component quantities must be whole numbers greater than zero.');
        return;
      }
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(), description: form.description, price: parseAmount(form.price), status: form.status,
        components_data: components.map((component) => ({
          productId: component.productId,
          variantSku: component.variantSku || '',
          quantity: Number(component.quantity),
        })),
      };
      if (editingId) { await catalogService.updateDeal(editingId, payload); toast.success('Deal updated'); }
      else { await catalogService.createDeal(payload); toast.success('Deal created'); }
      setOpen(false);
      deals.reload();
    } catch (err: any) { toast.error('Failed to save deal', err.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this deal?')) return;
    try { await catalogService.deleteDeal(id); toast.success('Deal deleted'); deals.reload(); }
    catch { toast.error('Failed to delete deal'); }
  };

  const columns: DataTableColumn<DealData>[] = [
    { id: 'name', label: 'Deal Name', sortValue: (row) => row.name, render: (row) => <Typography variant="body2" fontWeight={600}>{row.name}</Typography> },
    { id: 'components', label: 'Includes', render: (row) => <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>{row.components.map((component) => <Chip key={component.id ?? `${component.productId}-${component.variantSku}`} size="small" label={`${component.quantity}x ${component.productName}${component.variantLabel ? ` (${component.variantLabel})` : ''}`} variant="outlined" />)}</Stack> },
    { id: 'price', label: 'Deal Price', align: 'right', render: (row) => <Typography variant="body2" fontWeight={700}>{formatMoney(row.price)}</Typography> },
    { id: 'status', label: 'Status', render: (row) => <Chip size="small" label={row.status} color={row.status === 'active' ? 'success' : 'default'} /> },
    { id: 'actions', label: '', align: 'right', render: (row) => <Stack direction="row" spacing={1} justifyContent="flex-end"><IconButton size="small" onClick={() => handleOpen(row)}><EditIcon fontSize="small" /></IconButton><IconButton size="small" color="error" onClick={() => handleDelete(row.id)}><DeleteOutlineIcon fontSize="small" /></IconButton></Stack> },
  ];

  return <Box>
    <PageHeader title="Deals" description="Create combo deals and special offers." crumbs={[{ label: 'Live POS' }, { label: 'Deals' }]} actions={<Button startIcon={<AddIcon />} variant="contained" onClick={() => handleOpen()}>Create Deal</Button>} />
    {deals.error && <Alert severity="error" sx={{ mb: 2 }}>{deals.error}</Alert>}
    <DataTable columns={columns} rows={deals.data ?? []} getRowId={(row) => row.id} loading={deals.loading} rowLabel="deals" emptyTitle="No deals yet" emptyDescription="Create your first combo deal to start selling." />

    <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
      <DialogTitle>{editingId ? 'Edit Deal' : 'Create Deal'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField label="Deal Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required fullWidth />
          <TextField label="Description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} multiline minRows={2} fullWidth />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="Deal Price" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value.replace(/[^0-9.]/g, '') })} required fullWidth />
            <TextField select label="Status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} fullWidth><MenuItem value="active">Active</MenuItem><MenuItem value="inactive">Inactive</MenuItem></TextField>
          </Stack>
          <Typography variant="subtitle2" sx={{ mt: 2 }}>Components (What's Included)</Typography>
          {components.map((component, index) => {
            const product = findProduct(component.productId);
            return <Stack key={index} direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
              <TextField select label="Product" value={component.productId} onChange={(event) => setComponents((current) => current.map((item, i) => i === index ? { ...item, productId: event.target.value, variantSku: '' } : item))} fullWidth>
                {(products.data ?? []).filter((item) => item.status === 'active').map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
              </TextField>
              {product?.hasVariants && <TextField select label="Measurement" value={component.variantSku} onChange={(event) => setComponents((current) => current.map((item, i) => i === index ? { ...item, variantSku: event.target.value } : item))} fullWidth>
                <MenuItem value="" disabled>Select measurement</MenuItem>
                {product.variants.map((variant) => <MenuItem key={variant.id} value={variant.sku}>{variant.label} — {formatMoney(variant.price)}</MenuItem>)}
              </TextField>}
              <TextField label="Qty" type="number" value={component.quantity} onChange={(event) => setComponents((current) => current.map((item, i) => i === index ? { ...item, quantity: event.target.value } : item))} inputProps={{ min: 1, step: 1 }} sx={{ width: { xs: '100%', sm: 100 } }} />
              <IconButton color="error" aria-label="Remove component" onClick={() => setComponents((current) => current.filter((_, i) => i !== index))} disabled={components.length === 1}><DeleteOutlineIcon /></IconButton>
            </Stack>;
          })}
          <Button startIcon={<AddIcon />} onClick={() => setComponents((current) => [...current, { productId: '', variantSku: '', quantity: '1' }])}>Add Component</Button>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}><Button onClick={() => setOpen(false)} color="inherit">Cancel</Button><Button onClick={handleSave} variant="contained" disabled={saving}>{saving ? 'Saving...' : 'Save Deal'}</Button></DialogActions>
    </Dialog>
  </Box>;
}
