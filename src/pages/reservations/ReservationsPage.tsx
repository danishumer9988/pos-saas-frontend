import { useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import ChairOutlinedIcon from '@mui/icons-material/ChairOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import EventSeatIcon from '@mui/icons-material/EventSeat';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import { http } from '../../services/real/http';
import { ApiError, NetworkError } from '../../services/transport';
import { useAuth } from '../../contexts/AuthContext';

// If your ops URLs are mounted under /api/ops/, change prefix to '/ops'.
const OPS_PREFIX = '';
const RESERVATIONS_URL = `${OPS_PREFIX}/reservations`;
const WAITLIST_URL = `${OPS_PREFIX}/waitlist`;
const TABLES_URL = `${OPS_PREFIX}/tables`;

interface TableOption {
  id: string;
  name: string;
  capacity: number;
  status: string;
  floor?: string | null;
}

interface Reservation {
  id: string;
  customerName: string;
  customerPhone: string;
  partySize: number;
  date: string;
  time: string;
  durationMinutes: number;
  tableId: string | null;
  tableName: string;
  status: string;
  specialRequests: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface WaitlistEntry {
  id: string;
  customerName: string;
  customerPhone: string;
  partySize: number;
  quotedWaitMinutes: number;
  status: string;
  tableId: string | null;
  tableName: string;
  notes: string;
  calledAt: string | null;
  seatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ReservationFormState {
  id?: string;
  customerName: string;
  customerPhone: string;
  partySize: number;
  date: string;
  time: string;
  durationMinutes: number;
  tableId: string;
  status: string;
  specialRequests: string;
}

interface WaitlistFormState {
  id?: string;
  customerName: string;
  customerPhone: string;
  partySize: number;
  quotedWaitMinutes: number;
  tableId: string;
  status: string;
  notes: string;
}

function getTodayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatTime12h(value: string): string {
  if (!value) return '';
  const parts = value.split(':');
  const h = Number(parts[0]);
  const m = parts[1] ? parts[1].slice(0, 2) : '00';
  if (Number.isNaN(h)) return value;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${m} ${suffix}`;
}

function reservationStatusColor(status: string): 'info' | 'warning' | 'success' | 'error' | 'default' {
  switch (status) {
    case 'confirmed':
      return 'info';
    case 'pending':
      return 'warning';
    case 'seated':
      return 'success';
    case 'completed':
      return 'default';
    case 'cancelled':
    case 'no_show':
      return 'error';
    default:
      return 'default';
  }
}

function waitlistStatusColor(status: string): 'info' | 'warning' | 'success' | 'error' | 'default' {
  switch (status) {
    case 'waiting':
      return 'warning';
    case 'called':
      return 'info';
    case 'seated':
      return 'success';
    case 'cancelled':
    case 'no_show':
      return 'error';
    default:
      return 'default';
  }
}

export function ReservationsPage() {
  const { can } = useAuth();
  const [activeTab, setActiveTab] = useState(0);

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [tables, setTables] = useState<TableOption[]>([]);
  const [loadingReservations, setLoadingReservations] = useState(true);
  const [loadingWaitlist, setLoadingWaitlist] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dateFilter, setDateFilter] = useState<string>(getTodayISO());
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [waitlistFilter, setWaitlistFilter] = useState<'active' | 'all'>('active');

  // Reservation dialog state
  const [resDialogOpen, setResDialogOpen] = useState(false);
  const [resSaving, setResSaving] = useState(false);
  const [resError, setResError] = useState<string | null>(null);
  const [resForm, setResForm] = useState<ReservationFormState>({
    customerName: '',
    customerPhone: '',
    partySize: 2,
    date: getTodayISO(),
    time: '19:00',
    durationMinutes: 90,
    tableId: '',
    status: 'confirmed',
    specialRequests: '',
  });

  // Waitlist dialog state
  const [waitDialogOpen, setWaitDialogOpen] = useState(false);
  const [waitSaving, setWaitSaving] = useState(false);
  const [waitError, setWaitError] = useState<string | null>(null);
  const [waitForm, setWaitForm] = useState<WaitlistFormState>({
    customerName: '',
    customerPhone: '',
    partySize: 2,
    quotedWaitMinutes: 15,
    tableId: '',
    status: 'waiting',
    notes: '',
  });

  // Seat dialog state (shared for reservation and waitlist)
  const [seatTarget, setSeatTarget] = useState<{
    kind: 'reservation' | 'waitlist';
    id: string;
    currentTableId: string | null;
    customerName: string;
  } | null>(null);
  const [seatTableId, setSeatTableId] = useState('');
  const [seatSaving, setSeatSaving] = useState(false);

  const loadTables = async () => {
    try {
      const data = await http.get<TableOption[]>(TABLES_URL);
      setTables(Array.isArray(data) ? data : []);
    } catch {
      // tables are optional for list rendering
    }
  };

  const loadReservations = async () => {
    setLoadingReservations(true);
    setError(null);
    try {
      const query: Record<string, string> = {};
      if (dateFilter) query.date = dateFilter;
      if (statusFilter !== 'all') query.status = statusFilter;
      if (search.trim()) query.search = search.trim();
      const data = await http.get<Reservation[]>(RESERVATIONS_URL, { query });
      setReservations(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else if (err instanceof NetworkError) setError('Network unavailable.');
      else setError('Failed to load reservations.');
    } finally {
      setLoadingReservations(false);
    }
  };

  const loadWaitlist = async () => {
    setLoadingWaitlist(true);
    try {
      const query: Record<string, string> = {};
      if (search.trim()) query.search = search.trim();
      const data = await http.get<WaitlistEntry[]>(WAITLIST_URL, { query });
      setWaitlist(Array.isArray(data) ? data : []);
    } catch {
      setWaitlist([]);
    } finally {
      setLoadingWaitlist(false);
    }
  };

  useEffect(() => {
    void loadTables();
  }, []);

  useEffect(() => {
    void loadReservations();
  }, [dateFilter, statusFilter]);

  useEffect(() => {
    void loadWaitlist();
  }, []);

  const refreshAll = () => {
    void loadTables();
    void loadReservations();
    void loadWaitlist();
  };

  const filteredReservations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return reservations;
    return reservations.filter((r) =>
      `${r.customerName} ${r.customerPhone} ${r.tableName}`.toLowerCase().includes(q)
    );
  }, [reservations, search]);

  const filteredWaitlist = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = [...waitlist];
    if (waitlistFilter === 'active') {
      list = list.filter((w) => w.status === 'waiting' || w.status === 'called');
    }
    if (q) {
      list = list.filter((w) =>
        `${w.customerName} ${w.customerPhone} ${w.tableName}`.toLowerCase().includes(q)
      );
    }
    // Active queue FIFO first, then history most recent
    if (waitlistFilter === 'active') {
      list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else {
      const active = (s: string) => (s === 'waiting' || s === 'called' ? 0 : 1);
      list.sort((a, b) => {
        const diff = active(a.status) - active(b.status);
        if (diff !== 0) return diff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    }
    return list;
  }, [waitlist, search, waitlistFilter]);

  const kpis = useMemo(() => {
    const today = getTodayISO();
    const todaysRes = reservations.filter((r) => r.date === today);
    const upcoming = todaysRes.filter((r) => ['pending', 'confirmed'].includes(r.status));
    const seatedToday = todaysRes.filter((r) => r.status === 'seated' || r.status === 'completed');
    const waitingNow = waitlist.filter((w) => w.status === 'waiting' || w.status === 'called');
    return {
      todayCount: todaysRes.length,
      upcomingCount: upcoming.length,
      seatedTodayCount: seatedToday.length,
      waitingNowCount: waitingNow.length,
    };
  }, [reservations, waitlist]);

  // ---- Reservation CRUD ----
  const openNewReservation = () => {
    setResError(null);
    setResForm({
      customerName: '',
      customerPhone: '',
      partySize: 2,
      date: dateFilter || getTodayISO(),
      time: '19:00',
      durationMinutes: 90,
      tableId: '',
      status: 'confirmed',
      specialRequests: '',
    });
    setResDialogOpen(true);
  };

  const openEditReservation = (r: Reservation) => {
    setResError(null);
    setResForm({
      id: r.id,
      customerName: r.customerName,
      customerPhone: r.customerPhone,
      partySize: r.partySize,
      date: r.date,
      time: r.time ? r.time.slice(0, 5) : '19:00',
      durationMinutes: r.durationMinutes,
      tableId: r.tableId ?? '',
      status: r.status,
      specialRequests: r.specialRequests,
    });
    setResDialogOpen(true);
  };

  const saveReservation = async () => {
    if (!resForm.customerName.trim()) {
      setResError('Customer name is required.');
      return;
    }
    if (!resForm.date || !resForm.time) {
      setResError('Date and time are required.');
      return;
    }
    setResSaving(true);
    setResError(null);
    try {
      const payload = {
        customerName: resForm.customerName.trim(),
        customerPhone: resForm.customerPhone.trim(),
        partySize: Number(resForm.partySize) || 1,
        date: resForm.date,
        time: resForm.time.length === 5 ? `${resForm.time}:00` : resForm.time,
        durationMinutes: Number(resForm.durationMinutes) || 90,
        tableId: resForm.tableId || null,
        status: resForm.status,
        specialRequests: resForm.specialRequests.trim(),
      };
      if (resForm.id) {
        await http.patch(`${RESERVATIONS_URL}/${resForm.id}`, payload);
      } else {
        await http.post(RESERVATIONS_URL, payload);
      }
      setResDialogOpen(false);
      await loadReservations();
      await loadTables();
    } catch (err) {
      if (err instanceof ApiError) setResError(err.message);
      else if (err instanceof NetworkError) setResError('Network unavailable.');
      else setResError('Failed to save reservation.');
    } finally {
      setResSaving(false);
    }
  };

  const updateReservationStatus = async (id: string, status: string) => {
    try {
      await http.patch(`${RESERVATIONS_URL}/${id}`, { status });
      await loadReservations();
      await loadTables();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  };

  const completeReservation = async (id: string) => {
    try {
      await http.post(`${RESERVATIONS_URL}/${id}/complete`);
      await loadReservations();
      await loadTables();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  };

  const deleteReservation = async (r: Reservation) => {
    if (!window.confirm(`Delete reservation for ${r.customerName}?`)) return;
    try {
      await http.delete(`${RESERVATIONS_URL}/${r.id}`);
      await loadReservations();
      await loadTables();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  };

  // ---- Waitlist CRUD ----
  const openNewWaitlist = () => {
    setWaitError(null);
    setWaitForm({
      customerName: '',
      customerPhone: '',
      partySize: 2,
      quotedWaitMinutes: 15,
      tableId: '',
      status: 'waiting',
      notes: '',
    });
    setWaitDialogOpen(true);
  };

  const openEditWaitlist = (w: WaitlistEntry) => {
    setWaitError(null);
    setWaitForm({
      id: w.id,
      customerName: w.customerName,
      customerPhone: w.customerPhone,
      partySize: w.partySize,
      quotedWaitMinutes: w.quotedWaitMinutes,
      tableId: w.tableId ?? '',
      status: w.status,
      notes: w.notes,
    });
    setWaitDialogOpen(true);
  };

  const saveWaitlist = async () => {
    if (!waitForm.customerName.trim()) {
      setWaitError('Customer name is required.');
      return;
    }
    setWaitSaving(true);
    setWaitError(null);
    try {
      const payload = {
        customerName: waitForm.customerName.trim(),
        customerPhone: waitForm.customerPhone.trim(),
        partySize: Number(waitForm.partySize) || 1,
        quotedWaitMinutes: Number(waitForm.quotedWaitMinutes) || 0,
        tableId: waitForm.tableId || null,
        status: waitForm.status,
        notes: waitForm.notes.trim(),
      };
      if (waitForm.id) {
        await http.patch(`${WAITLIST_URL}/${waitForm.id}`, payload);
      } else {
        await http.post(WAITLIST_URL, payload);
      }
      setWaitDialogOpen(false);
      await loadWaitlist();
      await loadTables();
    } catch (err) {
      if (err instanceof ApiError) setWaitError(err.message);
      else if (err instanceof NetworkError) setWaitError('Network unavailable.');
      else setWaitError('Failed to save waitlist entry.');
    } finally {
      setWaitSaving(false);
    }
  };

  const callWaitlistEntry = async (id: string) => {
    try {
      await http.post(`${WAITLIST_URL}/${id}/call`);
      await loadWaitlist();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  };

  const cancelWaitlistEntry = async (id: string) => {
    try {
      await http.post(`${WAITLIST_URL}/${id}/cancel`);
      await loadWaitlist();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  };

  const setWaitlistNoShow = async (id: string) => {
    try {
      await http.patch(`${WAITLIST_URL}/${id}`, { status: 'no_show' });
      await loadWaitlist();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  };

  const deleteWaitlistEntry = async (w: WaitlistEntry) => {
    if (!window.confirm(`Delete waitlist entry for ${w.customerName}?`)) return;
    try {
      await http.delete(`${WAITLIST_URL}/${w.id}`);
      await loadWaitlist();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    }
  };

  // ---- Seat shared ----
  const openSeatDialog = (kind: 'reservation' | 'waitlist', id: string, currentTableId: string | null, customerName: string) => {
    setSeatTarget({ kind, id, currentTableId, customerName });
    setSeatTableId(currentTableId ?? '');
  };

  const confirmSeat = async () => {
    if (!seatTarget) return;
    setSeatSaving(true);
    try {
      const url =
        seatTarget.kind === 'reservation'
          ? `${RESERVATIONS_URL}/${seatTarget.id}/seat`
          : `${WAITLIST_URL}/${seatTarget.id}/seat`;
      await http.post(url, { tableId: seatTableId || null });
      setSeatTarget(null);
      await loadReservations();
      await loadWaitlist();
      await loadTables();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
    } finally {
      setSeatSaving(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} spacing={1.5}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Reservation &amp; Waiting List</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage table reservations and walk-in waiting queue.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={refreshAll}>Refresh</Button>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={openNewWaitlist}>Add to Waitlist</Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openNewReservation}>New Reservation</Button>
        </Stack>
      </Stack>

      {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 1.5 }}>
        <Card variant="outlined"><CardContent>
          <Typography variant="caption" color="text.secondary">Today&apos;s Reservations</Typography>
          <Typography variant="h5" fontWeight={700}>{kpis.todayCount}</Typography>
        </CardContent></Card>
        <Card variant="outlined"><CardContent>
          <Typography variant="caption" color="text.secondary">Upcoming / Confirmed</Typography>
          <Typography variant="h5" fontWeight={700} color="info.main">{kpis.upcomingCount}</Typography>
        </CardContent></Card>
        <Card variant="outlined"><CardContent>
          <Typography variant="caption" color="text.secondary">Seated Today</Typography>
          <Typography variant="h5" fontWeight={700} color="success.main">{kpis.seatedTodayCount}</Typography>
        </CardContent></Card>
        <Card variant="outlined"><CardContent>
          <Typography variant="caption" color="text.secondary">Currently Waiting</Typography>
          <Typography variant="h5" fontWeight={700} color="warning.main">{kpis.waitingNowCount}</Typography>
        </CardContent></Card>
      </Box>

      <Paper variant="outlined">
        <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Tab icon={<EventSeatIcon fontSize="small" />} iconPosition="start" label={`Reservations (${filteredReservations.length})`} />
          <Tab icon={<HourglassEmptyIcon fontSize="small" />} iconPosition="start" label={`Waiting List (${filteredWaitlist.length})`} />
        </Tabs>

        <Box sx={{ p: 2, display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="Search customer, phone, table..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (activeTab === 0) void loadReservations();
              else void loadWaitlist();
            }}
            sx={{ minWidth: 240, flex: 1 }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
          />
          {activeTab === 0 ? (
            <>
              <TextField
                size="small"
                type="date"
                label="Date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ minWidth: 160 }}
              />
              <Button size="small" variant="text" onClick={() => setDateFilter('')}>All dates</Button>
              <Button size="small" variant="text" onClick={() => setDateFilter(getTodayISO())}>Today</Button>
              <TextField
                select
                size="small"
                label="Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                sx={{ minWidth: 160 }}
              >
                <MenuItem value="all">All statuses</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="confirmed">Confirmed</MenuItem>
                <MenuItem value="seated">Seated</MenuItem>
                <MenuItem value="completed">Completed</MenuItem>
                <MenuItem value="cancelled">Cancelled</MenuItem>
                <MenuItem value="no_show">No Show</MenuItem>
              </TextField>
            </>
          ) : (
            <TextField
              select
              size="small"
              label="Show"
              value={waitlistFilter}
              onChange={(e) => setWaitlistFilter(e.target.value as 'active' | 'all')}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="active">Active Queue</MenuItem>
              <MenuItem value="all">All Entries</MenuItem>
            </TextField>
          )}
        </Box>

        <Divider />

        {activeTab === 0 ? (
          loadingReservations ? (
            <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}><CircularProgress /></Box>
          ) : filteredReservations.length === 0 ? (
            <Box sx={{ py: 6, textAlign: 'center' }}>
              <Typography color="text.secondary">No reservations found for this filter.</Typography>
              <Button sx={{ mt: 1 }} variant="outlined" startIcon={<AddIcon />} onClick={openNewReservation}>New Reservation</Button>
            </Box>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Date &amp; Time</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell align="center">Party</TableCell>
                    <TableCell>Table</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Requests</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredReservations.map((r) => (
                    <TableRow key={r.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>{r.date}</Typography>
                        <Typography variant="caption" color="text.secondary">{formatTime12h(r.time)}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>{r.customerName}</Typography>
                        {r.customerPhone && <Typography variant="caption" color="text.secondary">{r.customerPhone}</Typography>}
                      </TableCell>
                      <TableCell align="center">{r.partySize}</TableCell>
                      <TableCell>{r.tableName || <Typography variant="caption" color="text.secondary">Unassigned</Typography>}</TableCell>
                      <TableCell>
                        <Chip size="small" label={r.status.replace('_', ' ')} color={reservationStatusColor(r.status)} sx={{ textTransform: 'capitalize' }} />
                      </TableCell>
                      <TableCell sx={{ maxWidth: 180 }}>
                        <Typography variant="caption" color="text.secondary" noWrap title={r.specialRequests}>{r.specialRequests || '—'}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.25} justifyContent="flex-end">
                          {r.status === 'pending' && (
                            <Tooltip title="Confirm">
                              <IconButton size="small" color="info" onClick={() => void updateReservationStatus(r.id, 'confirmed')}>
                                <CheckCircleOutlineIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {(r.status === 'pending' || r.status === 'confirmed') && (
                            <Tooltip title="Seat customer">
                              <IconButton size="small" color="success" onClick={() => openSeatDialog('reservation', r.id, r.tableId, r.customerName)}>
                                <ChairOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {r.status === 'seated' && (
                            <Tooltip title="Complete / Free table">
                              <IconButton size="small" color="success" onClick={() => void completeReservation(r.id)}>
                                <CheckCircleOutlineIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="Edit">
                            <IconButton size="small" onClick={() => openEditReservation(r)}>
                              <EditOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {r.status !== 'completed' && r.status !== 'cancelled' && (
                            <Tooltip title="Cancel">
                              <IconButton size="small" color="warning" onClick={() => void updateReservationStatus(r.id, 'cancelled')}>
                                <CancelOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {can('pos', 'delete') && (
                            <Tooltip title="Delete">
                              <IconButton size="small" color="error" onClick={() => void deleteReservation(r)}>
                                <DeleteOutlineIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )
        ) : loadingWaitlist ? (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}><CircularProgress /></Box>
        ) : filteredWaitlist.length === 0 ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <Typography color="text.secondary">No waiting entries found.</Typography>
            <Button sx={{ mt: 1 }} variant="outlined" startIcon={<AddIcon />} onClick={openNewWaitlist}>Add to Waitlist</Button>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Added</TableCell>
                  <TableCell>Customer</TableCell>
                  <TableCell align="center">Party</TableCell>
                  <TableCell align="center">Quoted Wait</TableCell>
                  <TableCell>Table</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Notes</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredWaitlist.map((w) => (
                  <TableRow key={w.id} hover>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(w.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{w.customerName}</Typography>
                      {w.customerPhone && <Typography variant="caption" color="text.secondary">{w.customerPhone}</Typography>}
                    </TableCell>
                    <TableCell align="center">{w.partySize}</TableCell>
                    <TableCell align="center">{w.quotedWaitMinutes} min</TableCell>
                    <TableCell>{w.tableName || <Typography variant="caption" color="text.secondary">—</Typography>}</TableCell>
                    <TableCell>
                      <Chip size="small" label={w.status.replace('_', ' ')} color={waitlistStatusColor(w.status)} sx={{ textTransform: 'capitalize' }} />
                    </TableCell>
                    <TableCell sx={{ maxWidth: 160 }}>
                      <Typography variant="caption" color="text.secondary" noWrap title={w.notes}>{w.notes || '—'}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.25} justifyContent="flex-end">
                        {w.status === 'waiting' && (
                          <Tooltip title="Call customer">
                            <IconButton size="small" color="info" onClick={() => void callWaitlistEntry(w.id)}>
                              <NotificationsActiveIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {(w.status === 'waiting' || w.status === 'called') && (
                          <>
                            <Tooltip title="Seat customer">
                              <IconButton size="small" color="success" onClick={() => openSeatDialog('waitlist', w.id, w.tableId, w.customerName)}>
                                <ChairOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Cancel">
                              <IconButton size="small" color="warning" onClick={() => void cancelWaitlistEntry(w.id)}>
                                <CancelOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="No show">
                              <IconButton size="small" color="error" onClick={() => void setWaitlistNoShow(w.id)}>
                                <CancelOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => openEditWaitlist(w)}>
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {can('pos', 'delete') && (
                          <Tooltip title="Delete">
                            <IconButton size="small" color="error" onClick={() => void deleteWaitlistEntry(w)}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Reservation Dialog */}
      <Dialog open={resDialogOpen} onClose={() => !resSaving && setResDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{resForm.id ? 'Edit Reservation' : 'New Reservation'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {resError && <Alert severity="error">{resError}</Alert>}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Customer Name *"
                fullWidth
                value={resForm.customerName}
                onChange={(e) => setResForm((f) => ({ ...f, customerName: e.target.value }))}
                disabled={resSaving}
              />
              <TextField
                label="Phone"
                fullWidth
                value={resForm.customerPhone}
                onChange={(e) => setResForm((f) => ({ ...f, customerPhone: e.target.value }))}
                disabled={resSaving}
              />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Date *"
                type="date"
                fullWidth
                value={resForm.date}
                onChange={(e) => setResForm((f) => ({ ...f, date: e.target.value }))}
                InputLabelProps={{ shrink: true }}
                disabled={resSaving}
              />
              <TextField
                label="Time *"
                type="time"
                fullWidth
                value={resForm.time}
                onChange={(e) => setResForm((f) => ({ ...f, time: e.target.value }))}
                InputLabelProps={{ shrink: true }}
                disabled={resSaving}
              />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Party Size"
                type="number"
                fullWidth
                value={resForm.partySize}
                onChange={(e) => setResForm((f) => ({ ...f, partySize: Number(e.target.value) }))}
                InputProps={{ inputProps: { min: 1 } }}
                disabled={resSaving}
              />
              <TextField
                label="Duration (minutes)"
                type="number"
                fullWidth
                value={resForm.durationMinutes}
                onChange={(e) => setResForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))}
                InputProps={{ inputProps: { min: 15, step: 15 } }}
                disabled={resSaving}
              />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                select
                label="Table"
                fullWidth
                value={resForm.tableId}
                onChange={(e) => setResForm((f) => ({ ...f, tableId: e.target.value }))}
                disabled={resSaving}
              >
                <MenuItem value="">Unassigned</MenuItem>
                {tables.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.name} (cap {t.capacity}) — {t.status}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Status"
                fullWidth
                value={resForm.status}
                onChange={(e) => setResForm((f) => ({ ...f, status: e.target.value }))}
                disabled={resSaving}
              >
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="confirmed">Confirmed</MenuItem>
                <MenuItem value="seated">Seated</MenuItem>
                <MenuItem value="completed">Completed</MenuItem>
                <MenuItem value="cancelled">Cancelled</MenuItem>
                <MenuItem value="no_show">No Show</MenuItem>
              </TextField>
            </Stack>
            <TextField
              label="Special Requests"
              fullWidth
              multiline
              minRows={2}
              value={resForm.specialRequests}
              onChange={(e) => setResForm((f) => ({ ...f, specialRequests: e.target.value }))}
              disabled={resSaving}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResDialogOpen(false)} disabled={resSaving}>Cancel</Button>
          <Button variant="contained" onClick={() => void saveReservation()} disabled={resSaving}>
            {resSaving ? 'Saving...' : resForm.id ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Waitlist Dialog */}
      <Dialog open={waitDialogOpen} onClose={() => !waitSaving && setWaitDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{waitForm.id ? 'Edit Waitlist Entry' : 'Add to Waiting List'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {waitError && <Alert severity="error">{waitError}</Alert>}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Customer Name *"
                fullWidth
                value={waitForm.customerName}
                onChange={(e) => setWaitForm((f) => ({ ...f, customerName: e.target.value }))}
                disabled={waitSaving}
              />
              <TextField
                label="Phone"
                fullWidth
                value={waitForm.customerPhone}
                onChange={(e) => setWaitForm((f) => ({ ...f, customerPhone: e.target.value }))}
                disabled={waitSaving}
              />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Party Size"
                type="number"
                fullWidth
                value={waitForm.partySize}
                onChange={(e) => setWaitForm((f) => ({ ...f, partySize: Number(e.target.value) }))}
                InputProps={{ inputProps: { min: 1 } }}
                disabled={waitSaving}
              />
              <TextField
                label="Quoted Wait (minutes)"
                type="number"
                fullWidth
                value={waitForm.quotedWaitMinutes}
                onChange={(e) => setWaitForm((f) => ({ ...f, quotedWaitMinutes: Number(e.target.value) }))}
                InputProps={{ inputProps: { min: 0, step: 5 } }}
                disabled={waitSaving}
              />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                select
                label="Table (optional)"
                fullWidth
                value={waitForm.tableId}
                onChange={(e) => setWaitForm((f) => ({ ...f, tableId: e.target.value }))}
                disabled={waitSaving}
              >
                <MenuItem value="">No table yet</MenuItem>
                {tables.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.name} (cap {t.capacity}) — {t.status}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Status"
                fullWidth
                value={waitForm.status}
                onChange={(e) => setWaitForm((f) => ({ ...f, status: e.target.value }))}
                disabled={waitSaving}
              >
                <MenuItem value="waiting">Waiting</MenuItem>
                <MenuItem value="called">Called</MenuItem>
                <MenuItem value="seated">Seated</MenuItem>
                <MenuItem value="cancelled">Cancelled</MenuItem>
                <MenuItem value="no_show">No Show</MenuItem>
              </TextField>
            </Stack>
            <TextField
              label="Notes"
              fullWidth
              multiline
              minRows={2}
              value={waitForm.notes}
              onChange={(e) => setWaitForm((f) => ({ ...f, notes: e.target.value }))}
              disabled={waitSaving}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setWaitDialogOpen(false)} disabled={waitSaving}>Cancel</Button>
          <Button variant="contained" onClick={() => void saveWaitlist()} disabled={waitSaving}>
            {waitSaving ? 'Saving...' : waitForm.id ? 'Update' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Seat Dialog */}
      <Dialog open={!!seatTarget} onClose={() => !seatSaving && setSeatTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Seat {seatTarget?.customerName}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Assign a table (optional) and mark customer as seated.
            </Typography>
            <TextField
              select
              label="Table"
              fullWidth
              value={seatTableId}
              onChange={(e) => setSeatTableId(e.target.value)}
              disabled={seatSaving}
            >
              <MenuItem value="">No specific table</MenuItem>
              {tables.map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {t.name} (cap {t.capacity}) — {t.status}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSeatTarget(null)} disabled={seatSaving}>Cancel</Button>
          <Button variant="contained" color="success" onClick={() => void confirmSeat()} disabled={seatSaving}>
            {seatSaving ? 'Seating...' : 'Seat Now'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}