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

export function DealsPage() {
  const toast = useToast();
  const deals = useAsync(() => catalogService.listDeals(), []);
  const products = useAsync(() => catalogService.listProducts(), []);
  
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', price: '', status: 'active' });
  const [components, setComponents] = useState<{productId: string; quantity: string}[]>([]);

  const handleOpen = (deal?: any) => {
    if (deal) {
      setEditingId(deal.id);
      setForm({ name: deal.name, description: deal.description, price: paisaToInput(deal.price), status: deal.status });
      setComponents(deal.components.map((c: any) => ({ productId: c.productId, quantity: String(c.quantity) })));
    } else {
      setEditingId(null);
      setForm({ name: '', description: '', price: '', status: 'active' });
      setComponents([{ productId: '', quantity: '1' }]);
    }
    setOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        price: parseAmount(form.price),
        status: form.status,
        components_data: components.filter(c => c.productId).map(c => ({
          productId: c.productId,
          quantity: Number(c.quantity) || 1
        }))
      };
      if (editingId) {
        await catalogService.updateDeal(editingId, payload);
        toast.success('Deal updated');
      } else {
        await catalogService.createDeal(payload);
        toast.success('Deal created');
      }
      setOpen(false);
      deals.reload();
    } catch (err: any) {
      toast.error('Failed to save deal', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this deal?')) return;
    try {
      await catalogService.deleteDeal(id);
      toast.success('Deal deleted');
      deals.reload();
    } catch (err) {
      toast.error('Failed to delete deal');
    }
  };

  const columns: DataTableColumn<any>[] = [
    {
      id: 'name',
      label: 'Deal Name',
      sortValue: (r) => r.name,
      render: (r) => <Typography variant="body2" fontWeight={600}>{r.name}</Typography>
    },
    {
      id: 'components',
      label: 'Includes',
      render: (r) => (
        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
          {r.components.map((c: any) => (
            <Chip key={c.id} size="small" label={`${c.quantity}x ${c.productName}`} variant="outlined" />
          ))}
        </Stack>
      )
    },
    {
      id: 'price',
      label: 'Deal Price',
      align: 'right',
      render: (r) => <Typography variant="body2" fontWeight={700}>{formatMoney(r.price)}</Typography>
    },
    { id: 'status', label: 'Status', render: (r) => <Chip size="small" label={r.status} color={r.status === 'active' ? 'success' : 'default'} /> },
    {
      id: 'actions',
      label: '',
      align: 'right',
      render: (r) => (
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <IconButton size="small" onClick={() => handleOpen(r)}><EditIcon fontSize="small" /></IconButton>
          <IconButton size="small" color="error" onClick={() => handleDelete(r.id)}><DeleteOutlineIcon fontSize="small" /></IconButton>
        </Stack>
      )
    }
  ];

  return (
    <Box>
      <PageHeader
        title="Deals"
        description="Create combo deals and special offers."
        crumbs={[{ label: 'Live POS' }, { label: 'Deals' }]}
        actions={<Button startIcon={<AddIcon />} variant="contained" onClick={() => handleOpen()}>Create Deal</Button>}
      />

      {deals.error && <Alert severity="error" sx={{ mb: 2 }}>{deals.error}</Alert>}

      <DataTable
        columns={columns}
        rows={deals.data ?? []}
        getRowId={(r) => r.id}
        loading={deals.loading}
        rowLabel="deals"
        emptyTitle="No deals yet"
        emptyDescription="Create your first combo deal to start selling."
      />

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editingId ? 'Edit Deal' : 'Create Deal'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Deal Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required fullWidth />
            <TextField label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} multiline minRows={2} fullWidth />
            <Stack direction="row" spacing={2}>
              <TextField label="Deal Price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value.replace(/[^0-9.]/g, '') })} required fullWidth />
              <TextField select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} fullWidth>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </TextField>
            </Stack>
            
            <Typography variant="subtitle2" sx={{ mt: 2 }}>Components (What's Included)</Typography>
            {components.map((comp, idx) => (
              <Stack key={idx} direction="row" spacing={1.5}>
                <TextField
                  select
                  label="Product"
                  value={comp.productId}
                  onChange={(e) => { const next = [...components]; next[idx].productId = e.target.value; setComponents(next); }}
                  fullWidth
                >
                  {(products.data ?? []).map(p => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
                </TextField>
                <TextField
                  label="Qty"
                  value={comp.quantity}
                  onChange={(e) => { const next = [...components]; next[idx].quantity = e.target.value; setComponents(next); }}
                  sx={{ width: 100 }}
                />
                <IconButton color="error" onClick={() => setComponents(components.filter((_, i) => i !== idx))}>
                  <DeleteOutlineIcon />
                </IconButton>
              </Stack>
            ))}
            <Button startIcon={<AddIcon />} onClick={() => setComponents([...components, { productId: '', quantity: '1' }])}>Add Component</Button>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2 }}>
          <Button onClick={() => setOpen(false)} color="inherit">Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}>{saving ? 'Saving...' : 'Save Deal'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}