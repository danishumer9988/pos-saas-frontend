import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { useSettings } from '../../contexts/SettingsContext';
import { useToast } from '../../contexts/ToastContext';
import { toUserMessage } from '../../services/transport';
import type { TaxRate } from '../../types/domain';

export function TaxSettingsPage() {
  const { settings, saving, updateSettings } = useSettings();
  const toast = useToast();
  const [tax, setTax] = useState(settings.tax);
  const [error, setError] = useState<string | null>(null);

  const setRate = (index: number, patch: Partial<TaxRate>) =>
  setTax({ ...tax, rates: tax.rates.map((rate, i) => i === index ? { ...rate, ...patch } : rate) });

  const save = async () => {
    setError(null);
    if (tax.rates.some((rate) => !rate.name.trim())) {
      setError('Every tax rate needs a name.');
      return;
    }
    try {
      await updateSettings('tax', tax);
      toast.success('Tax settings saved', 'New sales will use these rates.');
    } catch (err) {
      setError(toUserMessage(err));
    }
  };

  return (
    <>
      <PageHeader
        title="Tax rates"
        description="Rates applied to products and shown on receipts and the tax report."
        crumbs={[{ label: 'Settings', to: '/settings' }, { label: 'Tax' }]}
        actions={
        <Button variant="contained" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        } />
      

      {error &&
      <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      }

      <SectionCard
        title="Rates"
        subheader="Products reference these by category"
        sx={{ maxWidth: 780 }}
        action={
        <Button
          size="small"
          startIcon={<AddIcon fontSize="small" />}
          onClick={() =>
          setTax({
            ...tax,
            rates: [
            ...tax.rates,
            { id: `tax-${Date.now().toString(36)}`, name: '', rate: 0, category: 'custom' }]

          })
          }>
          
            Add rate
          </Button>
        }>
        
        <Stack spacing={1.5}>
          {tax.rates.map((rate, index) =>
          <Stack key={rate.id} direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
              <TextField
              label="Name"
              value={rate.name}
              onChange={(event) => setRate(index, { name: event.target.value })}
              sx={{ flex: 2 }}
              required />
            
              <TextField
              label="Category key"
              value={rate.category}
              onChange={(event) => setRate(index, { category: event.target.value })}
              sx={{ flex: 1 }} />
            
              <TextField
              label="Rate %"
              value={String(rate.rate)}
              onChange={(event) => setRate(index, { rate: Number(event.target.value.replace(/[^0-9.]/g, '')) || 0 })}
              sx={{ width: { sm: 120 } }} />
            
              <IconButton
              aria-label={`Remove ${rate.name || 'rate'}`}
              onClick={() => setTax({ ...tax, rates: tax.rates.filter((_, i) => i !== index) })}
              disabled={tax.rates.length === 1}>
              
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Stack>
          )}

          <FormControlLabel
            control={
            <Switch
              checked={tax.inclusiveByDefault}
              onChange={(event) => setTax({ ...tax, inclusiveByDefault: event.target.checked })} />

            }
            label="New products treat their sale price as tax inclusive" />
          
        </Stack>
      </SectionCard>
    </>);

}