import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { opsService } from '../../services/opsService';
import { http } from '../../services/real/http';
import { ApiError, toUserMessage } from '../../services/transport';
import { useAuth } from '../../contexts/AuthContext';
import { useRegister } from '../../contexts/RegisterContext';
import { useToast } from '../../contexts/ToastContext';
import { formatMoney } from '../../utils/currency';

type POSCounter = { id: string; name: string; code: string; location_name: string; status: string };

export function OpenRegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { setSession } = useRegister();
  const [counters, setCounters] = useState<POSCounter[]>([]);
  const [counterId, setCounterId] = useState('');
  const [openingCash, setOpeningCash] = useState('0');
  const [note, setNote] = useState('');
  const [loadingCounters, setLoadingCounters] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    http.get<POSCounter[]>('/pos-counters')
      .then((result) => {
        if (!active) return;
        const available = result.filter((counter) => counter.status === 'active');
        setCounters(available);
        if (available[0]) setCounterId(available[0].id);
      })
      .catch((err) => { if (active) setError(toUserMessage(err)); })
      .finally(() => { if (active) setLoadingCounters(false); });
    return () => { active = false; };
  }, []);

  const submit = async () => {
    if (!counterId) { setError('Create and assign an active POS counter before opening a register.'); return; }
    const amount = Number(openingCash);
    if (!Number.isSafeInteger(amount) || amount < 0) { setError('Enter a valid whole amount for the opening float.'); return; }
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const session = await opsService.openRegister({ counterId, openingCash: amount, note });
      setSession(session);
      const counterName = counters.find((counter) => counter.id === counterId)?.name ?? 'POS counter';
      toast.success('Register opened', `${counterName} is ready with a ${formatMoney(session.openingCash)} float.`);
      navigate('/register');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(Object.fromEntries(Object.entries(err.fieldErrors ?? {}).map(([key, value]) => [key, Array.isArray(value) ? value.join(' ') : value])));
      } else setError(toUserMessage(err));
    } finally { setSaving(false); }
  };

  return (
    <>
      <PageHeader title="Open register" description="Start a cashier session on an assigned POS counter and record the opening cash float." crumbs={[{ label: 'Cash register', to: '/register' }, { label: 'Open' }]} />
      <SectionCard title="Opening details" sx={{ maxWidth: 560 }}>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          {!loadingCounters && counters.length === 0 && <Alert severity="info">No active POS counters are assigned to your account. Ask an owner or manager to assign you to a counter first.</Alert>}
          <TextField select label="POS counter" value={counterId} onChange={(event) => setCounterId(event.target.value)} fullWidth disabled={loadingCounters || !counters.length}>
            {counters.map((counter) => <MenuItem key={counter.id} value={counter.id}>{counter.name} · {counter.code} · {counter.location_name}</MenuItem>)}
          </TextField>
          <TextField label="Opening cash float" value={openingCash} onChange={(event) => setOpeningCash(event.target.value.replace(/[^0-9]/g, ''))} error={Boolean(fieldErrors.openingCash)} helperText={fieldErrors.openingCash || 'Count the cash already in the drawer before starting.'} required fullWidth />
          <TextField label="Opening note (optional)" value={note} onChange={(event) => setNote(event.target.value)} multiline minRows={2} fullWidth />
          <Typography variant="body2" color="text.secondary">Cashier: {user?.name ?? 'Signed-in user'}</Typography>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" onClick={submit} disabled={saving || loadingCounters || !counterId}>{saving ? 'Opening…' : 'Open register'}</Button>
            <Button color="inherit" onClick={() => navigate('/register')} disabled={saving}>Cancel</Button>
          </Stack>
        </Stack>
      </SectionCard>
    </>
  );
}
