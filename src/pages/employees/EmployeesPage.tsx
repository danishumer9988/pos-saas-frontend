import { useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import SearchIcon from '@mui/icons-material/Search';
import { PageHeader } from '../../components/common/PageHeader';
import { useAsync } from '../../hooks/useAsync';
import { opsService } from '../../services/opsService';
import { http } from '../../services/real/http';
import { toUserMessage } from '../../services/transport';
import { useToast } from '../../contexts/ToastContext';

type AttendanceStatus = '' | 'present' | 'absent' | 'half_day' | 'leave';

interface AttendanceRecord {
  id: string;
  employeeId: string;
  status: 'present' | 'absent' | 'half_day' | 'leave';
  checkIn: string | null;
  checkOut: string | null;
  note: string;
}

interface AttendanceDraft {
  status: AttendanceStatus;
  checkIn: string;
  checkOut: string;
  note: string;
}

interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
}

const EMPTY_DRAFT: AttendanceDraft = {
  status: '',
  checkIn: '',
  checkOut: '',
  note: '',
};

function todayISO(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function EmployeesPage() {
  const toast = useToast();
  const [date, setDate] = useState(todayISO());
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, AttendanceDraft>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const employees = useAsync(() => opsService.listEmployees({}), []);
  const attendance = useAsync(
    () => http.get<AttendanceRecord[]>('/attendance', { query: { date } }),
    [date]
  );

  const staff = useMemo<StaffMember[]>(() => {
    const list = (employees.data ?? []) as any[];
    return list.map((e) => ({
      id: e.id,
      name: e.name,
      email: e.email,
      role: e.role,
    }));
  }, [employees.data]);

  const records = useMemo<AttendanceRecord[]>(() => {
    const res: any = attendance.data;
    return (Array.isArray(res) ? res : res?.rows ?? []) as AttendanceRecord[];
  }, [attendance.data]);

  // Clear drafts immediately when date changes so the table doesn't show
  // the previous day's values while the new records are loading.
  useEffect(() => {
    setDrafts({});
    setSaveError(null);
  }, [date]);

  // Populate drafts from saved records for the selected date.
  useEffect(() => {
    const map: Record<string, AttendanceDraft> = {};
    for (const rec of records) {
      map[rec.employeeId] = {
        status: rec.status,
        checkIn: rec.checkIn ? rec.checkIn.slice(0, 5) : '',
        checkOut: rec.checkOut ? rec.checkOut.slice(0, 5) : '',
        note: rec.note || '',
      };
    }
    setDrafts(map);
  }, [records]);

  const setDraft = (id: string, patch: Partial<AttendanceDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? EMPTY_DRAFT), ...patch },
    }));
  };

  const summary = useMemo(() => {
    let present = 0;
    let absent = 0;
    let half = 0;
    let leave = 0;
    let unmarked = 0;
    for (const emp of staff) {
      const d = drafts[emp.id] ?? EMPTY_DRAFT;
      if (d.status === 'present') present += 1;
      else if (d.status === 'absent') absent += 1;
      else if (d.status === 'half_day') half += 1;
      else if (d.status === 'leave') leave += 1;
      else unmarked += 1;
    }
    return { present, absent, half, leave, unmarked };
  }, [staff, drafts]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return staff;
    return staff.filter((s) =>
      `${s.name} ${s.email} ${s.role}`.toLowerCase().includes(q)
    );
  }, [staff, search]);

  const markAllPresent = () => {
    setDrafts((prev) => {
      const next = { ...prev };
      for (const emp of staff) {
        next[emp.id] = { ...(prev[emp.id] ?? EMPTY_DRAFT), status: 'present' };
      }
      return next;
    });
  };

  const saveAll = async () => {
    const toSave = staff.filter((emp) => (drafts[emp.id]?.status ?? '') !== '');
    if (toSave.length === 0) {
      toast.warning('Nothing to save', 'Mark at least one employee before saving.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await Promise.all(
        toSave.map((emp) => {
          const d = drafts[emp.id] ?? EMPTY_DRAFT;
          return http.post('/attendance', {
            employeeId: emp.id,
            date,
            status: d.status,
            checkIn: d.checkIn || null,
            checkOut: d.checkOut || null,
            note: d.note || '',
          });
        })
      );
      toast.success('Attendance saved', `Saved for ${toSave.length} employee(s) on ${date}.`);
      attendance.reload();
    } catch (err) {
      const message = toUserMessage(err);
      setSaveError(message);
      toast.error('Failed to save attendance', message);
    } finally {
      setSaving(false);
    }
  };

  const loading = employees.loading || attendance.loading;
  const errorText = (employees.error || attendance.error || '') as string;

  return (
    <Box>
      <PageHeader
        title="Staff & Attendance Management"
        description="Mark daily attendance for all staff members."
        crumbs={[{ label: 'Live POS' }, { label: 'Staff & Attendance' }]}
      />

      {errorText && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {errorText}
        </Alert>
      )}

      <Paper variant="outlined" sx={{ p: 2, mb: 2, borderRadius: 2 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={1.5}
          alignItems={{ xs: 'stretch', md: 'center' }}
          justifyContent="space-between"
        >
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            alignItems={{ xs: 'stretch', sm: 'center' }}
          >
            <TextField
              type="date"
              label="Date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              size="small"
              sx={{ minWidth: 170 }}
            />
            <TextField
              size="small"
              placeholder="Search employee"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ minWidth: 220 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />
          </Stack>
          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button
              variant="outlined"
              size="small"
              onClick={markAllPresent}
              disabled={staff.length === 0 || saving || loading}
            >
              Mark all present
            </Button>
            <Button
              variant="contained"
              onClick={saveAll}
              disabled={saving || staff.length === 0 || loading}
            >
              {saving ? 'Saving…' : 'Save attendance'}
            </Button>
          </Stack>
        </Stack>
      </Paper>

      {saveError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setSaveError(null)}>
          {saveError}
        </Alert>
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(5, 1fr)' },
          gap: 1.5,
          mb: 2,
        }}
      >
        {[
          { label: 'Present', value: summary.present, color: 'success.main' },
          { label: 'Absent', value: summary.absent, color: 'error.main' },
          { label: 'Half Day', value: summary.half, color: 'warning.main' },
          { label: 'Leave', value: summary.leave, color: 'info.main' },
          { label: 'Unmarked', value: summary.unmarked, color: 'text.secondary' },
        ].map((c) => (
          <Card key={c.label} variant="outlined" sx={{ borderRadius: 2 }}>
            <CardContent sx={{ pb: '12px !important' }}>
              <Typography variant="caption" color="text.secondary">
                {c.label}
              </Typography>
              <Typography variant="h5" fontWeight={700} color={c.color}>
                {c.value}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
        {loading ? (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
            <CircularProgress size={26} />
          </Box>
        ) : filteredStaff.length === 0 ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <Typography variant="subtitle2" fontWeight={600}>
              No staff members found
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {search.trim()
                ? 'Try a different search.'
                : 'Add employees to start marking attendance.'}
            </Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Employee</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Check-in</TableCell>
                  <TableCell>Check-out</TableCell>
                  <TableCell>Note</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredStaff.map((emp) => {
                  const d = drafts[emp.id] ?? EMPTY_DRAFT;
                  const timesDisabled =
                    d.status === '' || d.status === 'absent' || d.status === 'leave';
                  return (
                    <TableRow key={emp.id} hover>
                      <TableCell sx={{ minWidth: 180 }}>
                        <Typography variant="body2" fontWeight={600}>
                          {emp.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {emp.email}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={emp.role} />
                      </TableCell>
                      <TableCell sx={{ minWidth: 310 }}>
                        <ToggleButtonGroup
                          exclusive
                          size="small"
                          value={d.status}
                          onChange={(_, val) => {
                            const nextStatus = (val ?? '') as AttendanceStatus;
                            const patch: Partial<AttendanceDraft> = { status: nextStatus };
                            if (
                              nextStatus === 'absent' ||
                              nextStatus === 'leave' ||
                              nextStatus === ''
                            ) {
                              patch.checkIn = '';
                              patch.checkOut = '';
                            }
                            setDraft(emp.id, patch);
                          }}
                        >
                          <ToggleButton value="present" color="success">
                            Present
                          </ToggleButton>
                          <ToggleButton value="absent" color="error">
                            Absent
                          </ToggleButton>
                          <ToggleButton value="half_day" color="warning">
                            Half Day
                          </ToggleButton>
                          <ToggleButton value="leave" color="info">
                            Leave
                          </ToggleButton>
                        </ToggleButtonGroup>
                      </TableCell>
                      <TableCell>
                        <TextField
                          type="time"
                          size="small"
                          value={d.checkIn}
                          onChange={(e) => setDraft(emp.id, { checkIn: e.target.value })}
                          disabled={timesDisabled}
                          sx={{ width: 120 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          type="time"
                          size="small"
                          value={d.checkOut}
                          onChange={(e) => setDraft(emp.id, { checkOut: e.target.value })}
                          disabled={timesDisabled}
                          sx={{ width: 120 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          placeholder="Optional note"
                          value={d.note}
                          onChange={(e) => setDraft(emp.id, { note: e.target.value })}
                          sx={{ minWidth: 180 }}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  );
}