import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import { opsService } from '../../services/opsService';
import { ApiError, toUserMessage } from '../../services/transport';
import { useRegister } from '../../contexts/RegisterContext';
import { useToast } from '../../contexts/ToastContext';
import { expectedCash } from '../../data/registers';
import { formatMoney, round2 } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';

export function CloseRegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { session, setSession } = useRegister();

  const [counted, setCounted] = useState('');
  const [note, setNote] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (!session) {
    return (
      <>
        <PageHeader
          title="Close register"
          crumbs={[{ label: 'Cash register', to: '/register' }, { label: 'Close' }]} />
        
        <EmptyState
          title="No register is open"
          description="There is no active session to close right now."
          action={
          <Button variant="contained" onClick={() => navigate('/register')}>
              Back to register
            </Button>
          } />
        
      </>);

  }

  const expected = expectedCash(session);
  const countedValue = Number(counted) || 0;
  const difference = round2(countedValue - expected);

  const submit = async () => {
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const updated = await opsService.closeRegister(session.id, { countedCash: countedValue, note });
      setSession(null);
      toast.success(
        difference === 0 ? 'Register closed and balanced' : 'Register closed with a variance',
        difference === 0 ?
        'The counted cash matched the expected total exactly.' :
        `Difference of ${formatMoney(Math.abs(difference))} recorded on ${updated.registerName}.`
      );
      navigate('/register/history');
    } catch (err) {
      setConfirmOpen(false);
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

  return (
    <>
      <PageHeader
        title="Close register"
        description={`${session.counterName || session.registerName} · opened ${formatDateTime(session.openedAt)} by ${session.cashierName}`}
        crumbs={[{ label: 'Cash register', to: '/register' }, { label: 'Close' }]} />
      

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        <SectionCard title="Expected cash">
          <Stack spacing={1}>
            {[
            ['Opening float', session.openingCash],
            ['Cash added', session.cashIn || 0],
            ['Cash removed', -(session.cashOut || 0)],
            ['Cash sales', session.cashSales],
            ['Cash refunds', -session.cashRefunds],
            ['Cash expenses', -session.expenses]].
            map(([label, value]) =>
            <Stack key={label as string} direction="row" justifyContent="space-between" spacing={2}>
                <Typography variant="body2" color="text.secondary">
                  {label as string}
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {formatMoney(value as number)}
                </Typography>
              </Stack>
            )}
            <Divider />
            <Stack direction="row" justifyContent="space-between" alignItems="baseline">
              <Typography variant="subtitle1">Expected total</Typography>
              <Typography variant="h2">{formatMoney(expected)}</Typography>
            </Stack>
          </Stack>
        </SectionCard>

        <SectionCard title="Counted cash">
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Counted cash in drawer"
              value={counted}
              onChange={(event) => setCounted(event.target.value.replace(/[^0-9.]/g, ''))}
              error={Boolean(fieldErrors.countedCash)}
              helperText={fieldErrors.countedCash || 'Count notes and coins before entering the total'}
              autoFocus
              required
              fullWidth />
            

            {counted !== '' &&
            <Alert severity={difference === 0 ? 'success' : Math.abs(difference) < 500 ? 'warning' : 'error'}>
                {difference === 0 ?
              'The drawer balances exactly.' :
              `The drawer is ${formatMoney(Math.abs(difference))} ${difference > 0 ? 'over' : 'short'}.`}
              </Alert>
            }

            <TextField
              label="Note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              helperText="Explain any variance — this is kept in the audit trail"
              multiline
              minRows={3}
              fullWidth />
            

            <Stack direction="row" spacing={1}>
              <Button variant="contained" onClick={() => setConfirmOpen(true)} disabled={counted === ''}>
                Close register
              </Button>
              <Button color="inherit" onClick={() => navigate('/register')}>
                Cancel
              </Button>
            </Stack>
          </Stack>
        </SectionCard>
      </Box>

      <ConfirmDialog
        open={confirmOpen}
        title="Close this register session?"
        description="Once closed, the session is locked and appears in the register history."
        details={[
        { label: 'Expected', value: formatMoney(expected) },
        { label: 'Counted', value: formatMoney(countedValue) },
        {
          label: 'Difference',
          value: difference === 0 ? 'Balanced' : `${difference > 0 ? '+' : '−'} ${formatMoney(Math.abs(difference))}`
        }]
        }
        confirmLabel="Close register"
        tone="financial"
        loading={saving}
        onConfirm={submit}
        onClose={() => setConfirmOpen(false)} />
      
    </>);

}