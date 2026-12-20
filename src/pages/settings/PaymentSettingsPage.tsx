import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { useSettings } from '../../contexts/SettingsContext';
import { useToast } from '../../contexts/ToastContext';
import { toUserMessage } from '../../services/transport';
import type { PaymentMethod } from '../../types/domain';

const METHODS: { key: PaymentMethod; label: string; description: string }[] = [
  { key: 'cash', label: 'Cash', description: 'Always available for walk-in customers.' },
  { key: 'card', label: 'Card', description: 'Debit and credit cards through the terminal.' },
  { key: 'bank', label: 'Bank transfer', description: 'Direct transfer with a reference number.' },
  { key: 'jazzcash', label: 'JazzCash', description: 'Mobile wallet payments.' },
  { key: 'easypaisa', label: 'Easypaisa', description: 'Mobile wallet payments.' },
  { key: 'credit', label: 'Customer credit', description: 'Charge to an account, limited by credit limit.' },
  { key: 'other', label: 'Other', description: 'Cheques and anything recorded manually.' },
];

export function PaymentSettingsPage({ inTab = false }: { inTab?: boolean }) {
  const { settings, saving, updateSettings } = useSettings();
  const toast = useToast();
  const [payments, setPayments] = useState(settings.payments);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    if (!Object.values(payments).some(Boolean)) {
      setError('At least one payment method must stay enabled.');
      return;
    }
    try {
      await updateSettings('payments', payments);
      toast.success('Payment methods saved', 'The till now offers only the enabled methods.');
    } catch (err) {
      setError(toUserMessage(err));
    }
  };

  return (
    <>
      {!inTab && (
        <PageHeader
          title="Payment methods"
          description="Only enabled methods appear in the payment dialog at the till."
          crumbs={[{ label: 'Settings', to: '/settings' }, { label: 'Payments' }]}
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

      <SectionCard title="Accepted at the till" sx={{ maxWidth: 640 }}>
        <Stack divider={<Divider flexItem />} spacing={1.25}>
          {METHODS.map((method) => (
            <Stack
              key={method.key}
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              spacing={2}
              sx={{ pt: 0.5 }}
            >
              <div>
                <Typography variant="body2" fontWeight={600}>{method.label}</Typography>
                <Typography variant="caption" color="text.secondary">{method.description}</Typography>
              </div>
              <FormControlLabel
                sx={{ m: 0 }}
                label=""
                control={
                  <Switch
                    checked={payments[method.key]}
                    onChange={(event) => setPayments({ ...payments, [method.key]: event.target.checked })}
                    inputProps={{ 'aria-label': `${method.label} enabled` }}
                  />
                }
              />
            </Stack>
          ))}
        </Stack>
      </SectionCard>
    </>
  );
}