import { useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import PersonAddAltIcon from '@mui/icons-material/PersonAddAlt';
import { useAsync } from '../../hooks/useAsync';
import { partiesService } from '../../services/partiesService';
import { toUserMessage } from '../../services/errors';
import { EmptyState } from '../common/EmptyState';
import type { Customer } from '../../types/domain';

interface CustomerSelectorProps {
  open: boolean;
  onClose: () => void;
  onSelect: (customer: Customer | null) => void;
}

const WALK_IN_CUSTOMER: Customer = {
  id: 'walk-in',
  code: 'WALK-IN',
  name: 'Walk-in Customer',
  phone: '',
  email: '',
  address: '',
  creditLimit: 0,
  outstanding: 0,
  totalPurchases: 0,
  purchaseCount: 0,
  lastPurchaseAt: null,
  status: 'active',
  createdAt: new Date().toISOString(),
};

export function CustomerSelector({ open, onClose, onSelect }: CustomerSelectorProps) {
  const [tab, setTab] = useState<'existing' | 'new'>('existing');
  const [term, setTerm] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { data, loading, error, reload } = useAsync(
    () => partiesService.listCustomers({ search: term, status: 'active' }),
    [term, open]
  );

  const rows = useMemo(() => data ?? [], [data]);

  const createCustomer = async () => {
    setSaving(true);
    setFormError(null);
    try {
      const customer = await partiesService.createCustomer({
        name: form.name, phone: form.phone, email: '', address: form.address, creditLimit: 0,
      });
      setForm({ name: '', phone: '', address: '' });
      setTab('existing');
      reload(); // Refresh the list automatically
      onSelect(customer);
    } catch (err) {
      setFormError(toUserMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Attach a customer</DialogTitle>
      
      {/* Walk-in Quick Button */}
      <Box sx={{ px: 3, pb: 2 }}>
        <Button
          fullWidth
          variant="outlined"
          color="primary"
          startIcon={<PersonAddAltIcon />}
          onClick={() => onSelect(WALK_IN_CUSTOMER)}
          sx={{ justifyContent: 'flex-start', py: 1.5 }}
        >
          Use Walk-in Customer (No details required)
        </Button>
      </Box>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Tab value="existing" label="Search Existing" />
        <Tab value="new" label="Create New" />
      </Tabs>

      {tab === 'existing' ? (
        <>
          <Box sx={{ p: 2, pb: 1 }}>
            <TextField autoFocus fullWidth value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search by name or phone" />
          </Box>
          <Divider />
          <Box sx={{ maxHeight: 320, overflowY: 'auto' }}>
            {loading && <EmptyState compact title="Loading..." />}
            {!loading && error && <Alert severity="error">{error}</Alert>}
            {!loading && !error && rows.length === 0 && <EmptyState compact title="No customers matched" />}
            {!loading && !error && (
              <List disablePadding>
                {rows.map((customer) => (
                  <ListItemButton key={customer.id} onClick={() => onSelect(customer)}>
                    <ListItemText primary={customer.name} secondary={customer.phone || 'No phone'} />
                  </ListItemButton>
                ))}
              </List>
            )}
          </Box>
        </>
      ) : (
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required fullWidth autoFocus />
            <TextField label="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required fullWidth />
            <TextField label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} multiline minRows={2} fullWidth />
          </Stack>
        </DialogContent>
      )}

      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <Button onClick={onClose} color="inherit">Cancel</Button>
        {tab === 'new' && (
          <Button variant="contained" onClick={createCustomer} disabled={saving || !form.name.trim() || !form.phone.trim()}>
            {saving ? 'Saving...' : 'Create and Attach'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}