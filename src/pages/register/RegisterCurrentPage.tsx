import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { StatusChip } from '../../components/common/StatusChip';
import { useRegister } from '../../contexts/RegisterContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { opsService } from '../../services/opsService';
import { expectedCash } from '../../data/registers';
import { formatMoney } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';

export function RegisterCurrentPage() {
  const { session, loading, error, reload, setSession } = useRegister();
  const { role } = useAuth();
  const canManageRegister = ['owner', 'admin', 'manager', 'super admin'].includes(role.toLowerCase());
  const toast = useToast();
  const [movements, setMovements] = useState<any[]>([]);
  const [movementOpen, setMovementOpen] = useState(false);
  const [movementDirection, setMovementDirection] = useState<'in' | 'out'>('in');
  const [movementAmount, setMovementAmount] = useState('');
  const [movementReason, setMovementReason] = useState('');
  const [movementNote, setMovementNote] = useState('');
  const [movementSaving, setMovementSaving] = useState(false);
  const [handoverOpen, setHandoverOpen] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [nextCashier, setNextCashier] = useState('');
  const [handoverNote, setHandoverNote] = useState('');
  const [handoverSaving, setHandoverSaving] = useState(false);

  useEffect(() => {
    if (!session) { setMovements([]); return; }
    let active = true;
    opsService.listRegisterCashMovements(session.id)
      .then((rows) => { if (active) setMovements(rows); })
      .catch(() => { if (active) setMovements([]); });
    return () => { active = false; };
  }, [session?.id]);

  const saveMovement = async () => {
    if (!session) return;
    const amount = Number(movementAmount);
    if (!Number.isSafeInteger(amount) || amount <= 0 || !movementReason.trim()) return;
    setMovementSaving(true);
    try {
      await opsService.createRegisterCashMovement(session.id, {
        direction: movementDirection, amount, reason: movementReason.trim(), note: movementNote,
      });
      const [updated, rows] = await Promise.all([
        opsService.getOpenRegister(),
        opsService.listRegisterCashMovements(session.id),
      ]);
      setSession(updated);
      setMovements(rows);
      setMovementOpen(false);
      setMovementAmount('');
      setMovementReason('');
      setMovementNote('');
      toast.success(movementDirection === 'in' ? 'Cash added' : 'Cash removed', 'The movement is saved in this register session.');
    } catch (err) {
      toast.error('Could not save cash movement', err instanceof Error ? err.message : 'Please try again.');
    } finally { setMovementSaving(false); }
  };

  const openHandover = async () => {
    try {
      const users = await opsService.listEmployees();
      setEmployees(users.filter((item: any) => item.id !== session?.cashierId && item.status !== 'inactive' && item.is_active !== false));
      setNextCashier('');
      setHandoverNote('');
      setHandoverOpen(true);
    } catch (err) {
      toast.error('Unable to load cashiers', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const saveHandover = async () => {
    if (!session || !nextCashier) return;
    setHandoverSaving(true);
    try {
      await opsService.handoverRegister(session.id, { cashierId: nextCashier, note: handoverNote });
      setSession(null);
      setHandoverOpen(false);
      toast.success('Cashier handover completed', 'The register remains open and the handover is recorded.');
    } catch (err) {
      toast.error('Handover failed', err instanceof Error ? err.message : 'Please try again.');
    } finally { setHandoverSaving(false); }
  };

  if (loading) {
    return <Box sx={{ display: 'grid', placeItems: 'center', flex: 1, minHeight: 240 }}><CircularProgress size={26} /></Box>;
  }
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!session) {
    return (
      <>
        <PageHeader title="Cash register" description="Open a register to start taking payments at the till." crumbs={[{ label: 'Cash register' }]} actions={<Button component={RouterLink} to="/register/history" variant="outlined" color="inherit">Session history</Button>} />
        <EmptyState title="No register is open" description="Open an assigned POS counter to record its starting cash float." action={<Button component={RouterLink} to="/register/open" variant="contained">Open register</Button>} />
      </>
    );
  }

  const expected = expectedCash(session);
  const rows: { label: string; value: number; sign?: 'plus' | 'minus' }[] = [
    { label: 'Opening float', value: session.openingCash },
    { label: 'Cash added', value: session.cashIn || 0, sign: 'plus' },
    { label: 'Cash removed', value: session.cashOut || 0, sign: 'minus' },
    { label: 'Cash sales', value: session.cashSales, sign: 'plus' },
    { label: 'Cash refunds', value: session.cashRefunds, sign: 'minus' },
    { label: 'Cash expenses', value: session.expenses, sign: 'minus' },
  ];

  return (
    <>
      <PageHeader
        title="Cash register"
        description={`${session.counterName || session.registerName} · cashier ${session.cashierName}`}
        crumbs={[{ label: 'Cash register' }]}
        actions={
          <>
            <Button component={RouterLink} to="/register/history" variant="outlined" color="inherit">Session history</Button>
            <Button variant="outlined" onClick={() => { setMovementDirection('in'); setMovementOpen(true); }}>Cash in/out</Button>
            {canManageRegister && <Button variant="outlined" onClick={openHandover}>Handover</Button>}
            <Button component={RouterLink} to="/register/close" variant="contained">Close register</Button>
          </>
        }
      />
      <Alert severity="info" sx={{ mb: 2 }}>
        Opened {formatDateTime(session.openedAt)}. Cash sales, manual cash movements and cash expenses contribute to the expected drawer balance.
      </Alert>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        <SectionCard title="Expected cash in drawer" subheader="What the drawer should hold right now">
          <Stack spacing={1}>
            {rows.map((row) => (
              <Stack key={row.label} direction="row" justifyContent="space-between" spacing={2}>
                <Typography variant="body2" color="text.secondary">{row.label}</Typography>
                <Typography variant="body2" fontWeight={600}>
                  {row.sign === 'minus' ? '− ' : row.sign === 'plus' ? '+ ' : ''}{formatMoney(row.value)}
                </Typography>
              </Stack>
            ))}
            <Divider />
            <Stack direction="row" justifyContent="space-between" alignItems="baseline">
              <Typography variant="subtitle1">Expected total</Typography>
              <Typography variant="h2">{formatMoney(expected)}</Typography>
            </Stack>
          </Stack>
        </SectionCard>
        <SectionCard title="Session details">
          <Stack spacing={1.25}>
            {[
              ['POS counter', session.counterName || session.registerName],
              ['Current cashier', session.cashierName],
              ['Opened at', formatDateTime(session.openedAt)],
              ['Card & digital sales', formatMoney(session.cardSales)],
            ].map(([label, value]) => (
              <Stack key={label} direction="row" justifyContent="space-between" spacing={2}>
                <Typography variant="body2" color="text.secondary">{label}</Typography>
                <Typography variant="body2" fontWeight={600}>{value}</Typography>
              </Stack>
            ))}
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
              <Typography variant="body2" color="text.secondary">Status</Typography>
              <StatusChip status={session.status} />
            </Stack>
          </Stack>
        </SectionCard>
      </Box>

      <SectionCard title="Cash movement history" subheader="Cash deposits and withdrawals recorded during this session">
        <Stack spacing={1}>
          {movements.length === 0 ? <Typography variant="body2" color="text.secondary">No manual cash movements have been recorded.</Typography> : movements.map((item) => (
            <Stack key={item.id} direction="row" justifyContent="space-between" spacing={2}>
              <Box>
                <Typography variant="body2" fontWeight={600}>{item.reason}</Typography>
                <Typography variant="caption" color="text.secondary">{item.direction === 'in' ? 'Cash in' : 'Cash out'} · {item.createdBy || 'Staff'} · {formatDateTime(item.createdAt)}</Typography>
              </Box>
              <Typography fontWeight={700} color={item.direction === 'in' ? 'success.main' : 'error.main'}>{item.direction === 'in' ? '+' : '−'} {formatMoney(item.amount)}</Typography>
            </Stack>
          ))}
        </Stack>
      </SectionCard>

      <Dialog open={movementOpen} onClose={() => setMovementOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Record cash movement</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField select label="Movement" value={movementDirection} onChange={(event) => setMovementDirection(event.target.value as 'in' | 'out')}>
              <MenuItem value="in">Cash in — add money to drawer</MenuItem>
              <MenuItem value="out">Cash out — remove money from drawer</MenuItem>
            </TextField>
            <TextField label="Amount" value={movementAmount} onChange={(event) => setMovementAmount(event.target.value.replace(/[^0-9]/g, ''))} />
            <TextField label="Reason" value={movementReason} onChange={(event) => setMovementReason(event.target.value)} required />
            <TextField label="Note (optional)" value={movementNote} onChange={(event) => setMovementNote(event.target.value)} multiline minRows={2} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMovementOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={saveMovement} disabled={movementSaving || !movementAmount || Number(movementAmount) <= 0 || !movementReason.trim()}>{movementSaving ? 'Saving…' : 'Save movement'}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={handoverOpen} onClose={() => setHandoverOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Hand over register</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Alert severity="info">The register stays open. Responsibility moves to the selected cashier and the handover is recorded in the audit history.</Alert>
            <TextField select label="New cashier" value={nextCashier} onChange={(event) => setNextCashier(event.target.value)} fullWidth>
              {employees.map((item) => <MenuItem key={item.id} value={item.id}>{item.full_name || item.fullName || item.name || item.email}</MenuItem>)}
            </TextField>
            <TextField label="Handover note (optional)" value={handoverNote} onChange={(event) => setHandoverNote(event.target.value)} multiline minRows={2} fullWidth />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHandoverOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={saveHandover} disabled={handoverSaving || !nextCashier}>{handoverSaving ? 'Saving…' : 'Confirm handover'}</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
