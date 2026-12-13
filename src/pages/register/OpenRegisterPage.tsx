import { useState } from 'react';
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
import { ApiError, toUserMessage } from '../../services/transport';
import { useAuth } from '../../contexts/AuthContext';
import { useRegister } from '../../contexts/RegisterContext';
import { useToast } from '../../contexts/ToastContext';
import { formatMoney } from '../../utils/currency';

const REGISTERS = ['Counter 1', 'Counter 2', 'Counter 3'];

export function OpenRegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { setSession } = useRegister();

  const [registerName, setRegisterName] = useState(REGISTERS[0]);
  const [openingCash, setOpeningCash] = useState('50000');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const submit = async () => {
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const session = await opsService.openRegister({
        registerName,
        cashierId: user?.id ?? 'usr-3',
        cashierName: user?.name ?? 'Cashier',
        openingCash: Number(openingCash) || 0
      });
      setSession(session);
      toast.success('Register opened', `${registerName} is ready with a ${formatMoney(session.openingCash)} float.`);
      navigate('/register');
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

  return (
    <>
      <PageHeader
        title="Open register"
        description="Record the starting cash float so the end-of-day count can be reconciled."
        crumbs={[{ label: 'Cash register', to: '/register' }, { label: 'Open' }]} />
      

      <SectionCard title="Opening details" sx={{ maxWidth: 520 }}>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            select
            label="Register"
            value={registerName}
            onChange={(event) => setRegisterName(event.target.value)}
            helperText={`Opening at $`}
            fullWidth>
            
            {REGISTERS.map((option) =>
            <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            )}
          </TextField>
          <TextField
            label="Opening cash float"
            value={openingCash}
            onChange={(event) => setOpeningCash(event.target.value.replace(/[^0-9.]/g, ''))}
            error={Boolean(fieldErrors.openingCash)}
            helperText={fieldErrors.openingCash || 'Count the drawer before you start selling'}
            required
            fullWidth />
          
          <Typography variant="body2" color="text.secondary">
            Cashier: {user?.name ?? 'Unknown'}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" onClick={submit} disabled={saving}>
              {saving ? 'Openingâ€¦' : 'Open register'}
            </Button>
            <Button color="inherit" onClick={() => navigate('/register')} disabled={saving}>
              Cancel
            </Button>
          </Stack>
        </Stack>
      </SectionCard>
    </>);

}