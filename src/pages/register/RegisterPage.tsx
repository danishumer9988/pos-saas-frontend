import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { StatusChip } from '../../components/common/StatusChip';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { useRegister } from '../../contexts/RegisterContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { opsService } from '../../services/opsService';
import { ApiError, toUserMessage } from '../../services/transport';
import { expectedCash } from '../../data/registers';
import { formatMoney, round2 } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';
import type { RegisterSession } from '../../types/domain';

type RegisterTab = 'current' | 'open' | 'close' | 'history';

const COUNTERS_STORAGE_KEY = 'pos.register.counters.v1';
const DEFAULT_COUNTERS = ['Counter 1', 'Counter 2', 'Counter 3'];

/* --------------------------- Counter persistence -------------------------- */

function readCounters(): string[] {
  try {
    const raw = localStorage.getItem(COUNTERS_STORAGE_KEY);
    if (!raw) return [...DEFAULT_COUNTERS];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every((x) => typeof x === 'string' && x.trim())) {
      return parsed.length ? parsed : [...DEFAULT_COUNTERS];
    }
  } catch {
    // ignore
  }
  return [...DEFAULT_COUNTERS];
}

function writeCounters(counters: string[]) {
  try {
    localStorage.setItem(COUNTERS_STORAGE_KEY, JSON.stringify(counters));
  } catch {
    // ignore
  }
}

/* ---------------------------- Current session ----------------------------- */

function CurrentTab({
  onOpenTab,
  openSessions,
  reloadSessions,
}: {
  onOpenTab: (t: RegisterTab) => void;
  openSessions: RegisterSession[];
  reloadSessions: () => void;
}) {
  const { session, loading, error, reload } = useRegister();
  const toast = useToast();

  if (loading) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', flex: 1, minHeight: 240 }}>
        <CircularProgress size={26} />
      </Box>
    );
  }
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const list = openSessions.length ? openSessions : session ? [session] : [];

  if (list.length === 0) {
    return (
      <Box>
        <EmptyState
          title="No register is open"
          description="Opening a register records the starting float so the end-of-day count can be reconciled."
          action={
            <Stack direction="row" spacing={1}>
              <Button variant="outlined" onClick={() => onOpenTab('history')}>
                Session history
              </Button>
              <Button variant="contained" onClick={() => onOpenTab('open')}>
                Open register
              </Button>
            </Stack>
          }
        />
      </Box>
    );
  }

  const closeSession = async (s: RegisterSession) => {
    const counted = window.prompt(
      `Counted cash for ${s.registerName} (expected ${formatMoney(expectedCash(s))})`,
      ''
    );
    if (counted === null) return;
    try {
      await opsService.closeRegister(s.id, {
        countedCash: Math.round((Number(counted) || 0) * 100),
        note: 'Closed from current session list',
      });
      toast.success('Register closed', s.registerName);
      reloadSessions();
      reload();
    } catch (err) {
      toast.error('Could not close register', toUserMessage(err));
    }
  };

  return (
    <Box>
      <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mb: 2 }}>
        <Button variant="outlined" onClick={() => onOpenTab('history')}>
          Session history
        </Button>
        <Button variant="contained" onClick={() => onOpenTab('open')}>
          Open new register
        </Button>
      </Stack>

      <Alert severity="info" sx={{ mb: 2 }}>
        {list.length === 1
          ? `This session opened ${formatDateTime(list[0].openedAt)}. Every cash sale, refund and cash expense taken since then is included in the expected total below.`
          : `${list.length} register sessions are currently open. Close each one individually when its shift ends.`}
      </Alert>

      <Stack spacing={2}>
        {list.map((s) => {
          const expected = expectedCash(s);
          const rows: { label: string; value: number; sign?: 'plus' | 'minus' }[] = [
            { label: 'Opening float', value: s.openingCash },
            { label: 'Cash sales', value: s.cashSales, sign: 'plus' },
            { label: 'Cash refunds', value: s.cashRefunds, sign: 'minus' },
            { label: 'Cash expenses', value: s.expenses, sign: 'minus' },
          ];
          return (
            <Box
              key={s.id}
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 2,
                alignItems: 'stretch',
              }}
            >
              <SectionCard
                title={`Expected cash — ${s.registerName}`}
                subheader="What the drawer should hold right now"
                sx={{ height: '100%' }}
                action={
                  <Button
                    size="small"
                    variant="contained"
                    color="error"
                    onClick={() => void closeSession(s)}
                  >
                    Close
                  </Button>
                }
              >
                <Stack spacing={1}>
                  {rows.map((row) => (
                    <Stack
                      key={row.label}
                      direction="row"
                      justifyContent="space-between"
                      spacing={2}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {row.label}
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {row.sign === 'minus' ? '− ' : row.sign === 'plus' ? '+ ' : ''}
                        {formatMoney(row.value)}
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

              <SectionCard title="Session details" sx={{ height: '100%' }}>
                <Stack spacing={1.25}>
                  {[
                    ['Register', s.registerName],
                    ['Cashier', s.cashierName],
                    ['Opened at', formatDateTime(s.openedAt)],
                    ['Card & digital sales', formatMoney(s.cardSales)],
                  ].map(([label, value]) => (
                    <Stack
                      key={label}
                      direction="row"
                      justifyContent="space-between"
                      spacing={2}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {label}
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {value}
                      </Typography>
                    </Stack>
                  ))}
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    spacing={2}
                  >
                    <Typography variant="body2" color="text.secondary">
                      Status
                    </Typography>
                    <StatusChip status={s.status} />
                  </Stack>
                </Stack>
              </SectionCard>
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}

/* ------------------------------ Open register ----------------------------- */

function OpenTab({
  onDone,
  counters,
  onAddCounter,
  onRemoveCounter,
}: {
  onDone: () => void;
  counters: string[];
  onAddCounter: (name: string) => void;
  onRemoveCounter: (name: string) => void;
}) {
  const toast = useToast();
  const { user } = useAuth();
  const { setSession } = useRegister();

  const [registerName, setRegisterName] = useState(counters[0] ?? '');
  const [openingCash, setOpeningCash] = useState('5000');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [addOpen, setAddOpen] = useState(false);
  const [newCounterName, setNewCounterName] = useState('');

  useEffect(() => {
    if (!counters.includes(registerName)) {
      setRegisterName(counters[0] ?? '');
    }
  }, [counters, registerName]);

  const submit = async () => {
    if (!registerName) {
      setError('Select a register/counter first.');
      return;
    }
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const session = await opsService.openRegister({
        registerName,
        cashierId: user?.id ?? 'usr-3',
        cashierName: user?.name ?? 'Cashier',
        openingCash: Math.round((Number(openingCash) || 0) * 100),
      });
      setSession(session);
      toast.success(
        'Register opened',
        `${registerName} is ready with a ${formatMoney(session.openingCash)} float.`
      );
      onDone();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(
          Object.fromEntries(
            Object.entries(err.fieldErrors ?? {}).map(([key, value]) => [
              key,
              Array.isArray(value) ? value.join(' ') : value,
            ])
          )
        );
      } else {
        setError(toUserMessage(err));
      }
    } finally {
      setSaving(false);
    }
  };

  const submitAddCounter = () => {
    const name = newCounterName.trim();
    if (!name) return;
    if (counters.some((c) => c.toLowerCase() === name.toLowerCase())) {
      toast.warning('Counter already exists', name);
      return;
    }
    onAddCounter(name);
    setRegisterName(name);
    setNewCounterName('');
    setAddOpen(false);
    toast.success('Counter added', name);
  };

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
        gap: 2,
        alignItems: 'stretch',
      }}
    >
      <SectionCard title="Opening details" sx={{ height: '100%' }}>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <Stack direction="row" spacing={1} alignItems="flex-start">
            <TextField
              select
              label="Register / Counter"
              value={registerName}
              onChange={(event) => setRegisterName(event.target.value)}
              fullWidth
            >
              {counters.map((option) => (
                <MenuItem key={option} value={option}>
                  <Stack
                    direction="row"
                    sx={{ width: '100%' }}
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <span>{option}</span>
                    {counters.length > 1 && (
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveCounter(option);
                        }}
                      >
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Stack>
                </MenuItem>
              ))}
            </TextField>
            <Button
              variant="outlined"
              onClick={() => setAddOpen(true)}
              startIcon={<AddIcon />}
              sx={{ flexShrink: 0, height: 56 }}
            >
              Add
            </Button>
          </Stack>

          <TextField
            label="Opening cash float (Rs.)"
            value={openingCash}
            onChange={(event) => setOpeningCash(event.target.value.replace(/[^0-9.]/g, ''))}
            error={Boolean(fieldErrors.openingCash)}
            helperText={fieldErrors.openingCash || 'Count the drawer before you start selling'}
            required
            fullWidth
          />
          <Typography variant="body2" color="text.secondary">
            Cashier: {user?.name ?? 'Unknown'}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" onClick={submit} disabled={saving || !registerName}>
              {saving ? 'Opening…' : 'Open register'}
            </Button>
            <Button color="inherit" onClick={onDone} disabled={saving}>
              Cancel
            </Button>
          </Stack>
        </Stack>
      </SectionCard>

      <SectionCard title="Session summary" sx={{ height: '100%' }}>
        <Stack spacing={1.25}>
          {[
            ['Register', registerName || '—'],
            ['Cashier', user?.name ?? 'Unknown'],
            ['Opening float', formatMoney(Math.round((Number(openingCash) || 0) * 100))],
            ['Status', 'Will open'],
          ].map(([label, value]) => (
            <Stack key={label} direction="row" justifyContent="space-between" spacing={2}>
              <Typography variant="body2" color="text.secondary">
                {label}
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {value}
              </Typography>
            </Stack>
          ))}
          <Alert severity="info" sx={{ mt: 1 }}>
            Opening a register records the starting float. All cash sales, refunds and expenses
            during the session will be reconciled when you close it.
          </Alert>
        </Stack>
      </SectionCard>

      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Add counter</DialogTitle>
        <DialogContent dividers>
          <TextField
            autoFocus
            fullWidth
            label="Counter name"
            placeholder="e.g. Counter 4 / Bar 1"
            value={newCounterName}
            onChange={(e) => setNewCounterName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submitAddCounter();
            }}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={submitAddCounter}
            disabled={!newCounterName.trim()}
          >
            Add
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

/* ------------------------------ Close register ---------------------------- */

function CloseTab({
  onDone,
  openSessions,
  reloadSessions,
}: {
  onDone: () => void;
  openSessions: RegisterSession[];
  reloadSessions: () => void;
}) {
  const toast = useToast();

  const [selectedId, setSelectedId] = useState<string>('');
  const [counted, setCounted] = useState('');
  const [note, setNote] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (openSessions.length === 0) {
      setSelectedId('');
      return;
    }
    if (!openSessions.some((s) => s.id === selectedId)) {
      setSelectedId(openSessions[0].id);
    }
  }, [openSessions, selectedId]);

  const session = openSessions.find((s) => s.id === selectedId) ?? null;

  if (openSessions.length === 0) {
    return (
      <EmptyState
        title="No register is open"
        description="There is no active session to close right now."
        action={
          <Button variant="contained" onClick={onDone}>
            Back to current session
          </Button>
        }
      />
    );
  }

  if (!session) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
        <CircularProgress size={26} />
      </Box>
    );
  }

  const expected = expectedCash(session);
  const countedValue = Math.round((Number(counted) || 0) * 100);
  const difference = round2(countedValue - expected);

  const submit = async () => {
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      await opsService.closeRegister(session.id, { countedCash: countedValue, note });
      toast.success(
        difference === 0 ? 'Register closed and balanced' : 'Register closed with a variance',
        difference === 0
          ? 'The counted cash matched the expected total exactly.'
          : `Difference of ${formatMoney(Math.abs(difference))} recorded on ${session.registerName}.`
      );
      setConfirmOpen(false);
      setCounted('');
      setNote('');
      reloadSessions();
      onDone();
    } catch (err) {
      setConfirmOpen(false);
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(
          Object.fromEntries(
            Object.entries(err.fieldErrors ?? {}).map(([key, value]) => [
              key,
              Array.isArray(value) ? value.join(' ') : value,
            ])
          )
        );
      } else {
        setError(toUserMessage(err));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      {openSessions.length > 1 && (
        <Paper variant="outlined" sx={{ p: 2, mb: 2, borderRadius: 2 }}>
          <TextField
            select
            size="small"
            label="Register session to close"
            value={selectedId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setCounted('');
              setNote('');
              setError(null);
            }}
            fullWidth
          >
            {openSessions.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.registerName} — opened {formatDateTime(s.openedAt)} · expected{' '}
                {formatMoney(expectedCash(s))}
              </MenuItem>
            ))}
          </TextField>
        </Paper>
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 2,
          alignItems: 'stretch',
        }}
      >
        <SectionCard
          title={`Expected cash — ${session.registerName}`}
          subheader={`Opened ${formatDateTime(session.openedAt)} by ${session.cashierName}`}
          sx={{ height: '100%' }}
        >
          <Stack spacing={1}>
            {[
              ['Opening float', session.openingCash],
              ['Cash sales', session.cashSales],
              ['Cash refunds', -session.cashRefunds],
              ['Cash expenses', -session.expenses],
            ].map(([label, value]) => (
              <Stack
                key={label as string}
                direction="row"
                justifyContent="space-between"
                spacing={2}
              >
                <Typography variant="body2" color="text.secondary">
                  {label as string}
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {formatMoney(value as number)}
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

        <SectionCard title="Counted cash" sx={{ height: '100%' }}>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Counted cash in drawer (Rs.)"
              value={counted}
              onChange={(event) => setCounted(event.target.value.replace(/[^0-9.]/g, ''))}
              error={Boolean(fieldErrors.countedCash)}
              helperText={
                fieldErrors.countedCash || 'Count notes and coins before entering the total'
              }
              autoFocus
              required
              fullWidth
            />

            {counted !== '' && (
              <Alert
                severity={
                  difference === 0 ? 'success' : Math.abs(difference) < 500 ? 'warning' : 'error'
                }
              >
                {difference === 0
                  ? 'The drawer balances exactly.'
                  : `The drawer is ${formatMoney(Math.abs(difference))} ${
                      difference > 0 ? 'over' : 'short'
                    }.`}
              </Alert>
            )}

            <TextField
              label="Note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              helperText="Explain any variance — this is kept in the audit trail"
              multiline
              minRows={3}
              fullWidth
            />

            <Stack direction="row" spacing={1}>
              <Button
                variant="contained"
                onClick={() => setConfirmOpen(true)}
                disabled={counted === ''}
              >
                Close register
              </Button>
              <Button color="inherit" onClick={onDone}>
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
          { label: 'Register', value: session.registerName },
          { label: 'Expected', value: formatMoney(expected) },
          { label: 'Counted', value: formatMoney(countedValue) },
          {
            label: 'Difference',
            value:
              difference === 0
                ? 'Balanced'
                : `${difference > 0 ? '+' : '−'} ${formatMoney(Math.abs(difference))}`,
          },
        ]}
        confirmLabel="Close register"
        tone="financial"
        loading={saving}
        onConfirm={submit}
        onClose={() => setConfirmOpen(false)}
      />
    </Box>
  );
}

/* ------------------------------ Session history --------------------------- */

function HistoryTab({ onOpenCurrent }: { onOpenCurrent: () => void }) {
  const { data, loading, error, reload } = useAsync(() => opsService.listRegisters(), []);

  const columns: DataTableColumn<RegisterSession>[] = [
    { id: 'register', label: 'Register', sortValue: (r) => r.registerName, render: (r) => r.registerName },
    { id: 'cashier', label: 'Cashier', sortValue: (r) => r.cashierName, render: (r) => r.cashierName },
    { id: 'opened', label: 'Opened', sortValue: (r) => r.openedAt, render: (r) => formatDateTime(r.openedAt) },
    { id: 'closed', label: 'Closed', render: (r) => (r.closedAt ? formatDateTime(r.closedAt) : '—') },
    { id: 'opening', label: 'Float', align: 'right', optional: true, render: (r) => formatMoney(r.openingCash) },
    { id: 'cash', label: 'Cash sales', align: 'right', sortValue: (r) => r.cashSales, render: (r) => formatMoney(r.cashSales) },
    { id: 'expected', label: 'Expected', align: 'right', render: (r) => formatMoney(expectedCash(r)) },
    { id: 'counted', label: 'Counted', align: 'right', render: (r) => (r.countedCash === null ? '—' : formatMoney(r.countedCash)) },
    {
      id: 'difference',
      label: 'Difference',
      align: 'right',
      render: (r) => {
        if (r.countedCash === null) return '—';
        const diff = round2(r.countedCash - expectedCash(r));
        if (diff === 0) {
          return (
            <Typography variant="body2" fontWeight={700} color="success.main">
              Balanced
            </Typography>
          );
        }
        return (
          <Typography variant="body2" fontWeight={700} color={diff > 0 ? 'warning.main' : 'error.main'}>
            {diff > 0 ? '+' : '−'} {formatMoney(Math.abs(diff))}
          </Typography>
        );
      },
    },
    { id: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> },
  ];

  return (
    <Box>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
        <Button variant="outlined" onClick={onOpenCurrent}>
          Current sessions
        </Button>
      </Stack>
      <DataTable
        columns={columns}
        rows={data ?? []}
        getRowId={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={reload}
        rowLabel="sessions"
        initialSort={{ columnId: 'opened', direction: 'desc' }}
        emptyTitle="No register sessions yet"
        emptyDescription="Open a register to record your first session."
      />
    </Box>
  );
}

/* --------------------------------- Main page ------------------------------ */

export function RegisterPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') as RegisterTab | null;
  const activeTab: RegisterTab =
    rawTab === 'open' || rawTab === 'close' || rawTab === 'history' ? rawTab : 'current';

  const [counters, setCounters] = useState<string[]>(() => readCounters());

  const allSessions = useAsync(() => opsService.listRegisters(), []);
  const openSessions = useMemo(() => {
    const rows = allSessions.data ?? [];
    return rows.filter((s) => String(s.status || '').toLowerCase() === 'open');
  }, [allSessions.data]);

  const reloadSessions = () => {
    allSessions.reload();
  };

  const addCounter = (name: string) => {
    setCounters((prev) => {
      const next = [...prev, name];
      writeCounters(next);
      return next;
    });
  };

  const removeCounter = (name: string) => {
    setCounters((prev) => {
      const next = prev.filter((c) => c !== name);
      const safe = next.length ? next : [...DEFAULT_COUNTERS];
      writeCounters(safe);
      return safe;
    });
  };

  const setTab = (tab: RegisterTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'current') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
    if (tab === 'history' || tab === 'current' || tab === 'close') {
      reloadSessions();
    }
  };

  return (
    <Box>
      <PageHeader
        title="Payment & Financial Transactions"
        description="Cash register sessions, opening float, closing counts and history in one place."
        crumbs={[{ label: 'Live POS' }, { label: 'Payment & Financial' }]}
      />

      <Paper variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
        <Tabs
          value={activeTab}
          onChange={(_, value) => setTab(value as RegisterTab)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 1 }}
        >
          <Tab value="current" label={`Current session${openSessions.length ? ` (${openSessions.length})` : ''}`} />
          <Tab value="open" label="Open register" />
          <Tab value="close" label={`Close register${openSessions.length ? ` (${openSessions.length})` : ''}`} />
          <Tab value="history" label="Session history" />
        </Tabs>
      </Paper>

      {activeTab === 'current' && (
        <CurrentTab
          onOpenTab={setTab}
          openSessions={openSessions}
          reloadSessions={reloadSessions}
        />
      )}
      {activeTab === 'open' && (
        <OpenTab
          onDone={() => setTab('current')}
          counters={counters}
          onAddCounter={addCounter}
          onRemoveCounter={removeCounter}
        />
      )}
      {activeTab === 'close' && (
        <CloseTab
          onDone={() => setTab('history')}
          openSessions={openSessions}
          reloadSessions={reloadSessions}
        />
      )}
      {activeTab === 'history' && <HistoryTab onOpenCurrent={() => setTab('current')} />}
    </Box>
  );
}