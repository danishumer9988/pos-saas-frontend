import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { useSettings } from '../../contexts/SettingsContext';
import { useToast } from '../../contexts/ToastContext';
import { toUserMessage } from '../../services/transport';

export function PosSettingsPage({ inTab = false }: { inTab?: boolean }) {
  const { settings, saving, updateSettings } = useSettings();
  const toast = useToast();
  const [pos, setPos] = useState(settings.pos);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    try {
      await updateSettings('pos', pos);
      toast.success('POS settings saved', 'The till will use these settings on the next sale.');
    } catch (err) {
      setError(toUserMessage(err));
    }
  };

  return (
    <>
      {!inTab && (
        <PageHeader
          title="Point of sale"
          description="How the till behaves: defaults, numbering, overrides and shortcuts."
          crumbs={[{ label: 'Settings', to: '/settings' }, { label: 'Point of sale' }]}
          actions={
            <Button variant="contained" onClick={save} disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          }
        />
      )}
      {inTab && (
        <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
          <Button variant="contained" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </Stack>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 }}>
        <SectionCard title="Till behaviour">
          <Stack spacing={2}>
            <TextField
              select
              label="Product grid size"
              value={pos.gridSize}
              onChange={(event) => setPos({ ...pos, gridSize: event.target.value as typeof pos.gridSize })}
              helperText="Larger tiles are easier on a touchscreen"
              fullWidth
            >
              <MenuItem value="compact">Compact</MenuItem>
              <MenuItem value="comfortable">Comfortable</MenuItem>
              <MenuItem value="large">Large</MenuItem>
            </TextField>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Invoice prefix"
                value={pos.invoicePrefix}
                onChange={(event) => setPos({ ...pos, invoicePrefix: event.target.value })}
                fullWidth
              />
              <TextField
                label="Next invoice number"
                value={String(pos.nextInvoiceNumber)}
                onChange={(event) =>
                  setPos({ ...pos, nextInvoiceNumber: Number(event.target.value.replace(/[^0-9]/g, '')) || 0 })
                }
                fullWidth
              />
            </Stack>
            <TextField
              label="Default tax rate (%)"
              value={String(pos.defaultTaxRate)}
              onChange={(event) => setPos({ ...pos, defaultTaxRate: Number(event.target.value.replace(/[^0-9.]/g, '')) || 0 })}
              fullWidth
            />
            <FormControlLabel
              control={
                <Switch
                  checked={pos.taxInclusive}
                  onChange={(event) => setPos({ ...pos, taxInclusive: event.target.checked })}
                />
              }
              label="Prices already include tax"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={pos.allowPriceOverride}
                  onChange={(event) => setPos({ ...pos, allowPriceOverride: event.target.checked })}
                />
              }
              label="Allow cashiers to override prices (above the product minimum)"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={pos.autoPrintReceipt}
                  onChange={(event) => setPos({ ...pos, autoPrintReceipt: event.target.checked })}
                />
              }
              label="Print the receipt automatically after each sale"
            />
          </Stack>
        </SectionCard>

        <SectionCard title="Keyboard shortcuts" subheader="Shown in the POS help overlay">
          <Stack spacing={1}>
            {Object.entries(pos.shortcuts).map(([action, key]) => (
              <Stack key={action} direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
                <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                  {action.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ')}
                </Typography>
                <Chip label={key} size="small" variant="outlined" sx={{ fontFamily: 'monospace' }} />
              </Stack>
            ))}
          </Stack>
        </SectionCard>
      </Box>
    </>
  );
}