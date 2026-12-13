import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusChip } from '../../components/common/StatusChip';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebounce';
import { opsService } from '../../services/opsService';
import { ApiError, toUserMessage } from '../../services/transport';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { ROLE_PERMISSIONS, type RoleName } from '../../types/permissions';
import { formatRelative } from '../../utils/datetime';
import type { Employee } from '../../data/employees';

const ROLES = Object.keys(ROLE_PERMISSIONS) as RoleName[];

export function EmployeesPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = useAuth();

  const [search, setSearch] = useState('');
  const [role, setRole] = useState('all');
  const [status, setStatus] = useState('all');
  const debounced = useDebouncedValue(search, 250);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'Cashier' as RoleName,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const { data, loading, error: listError, reload } = useAsync(
    () => opsService.listEmployees({ search: debounced, role, status }),
    [debounced, role, status]
  );

  const submit = async () => {
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const employee = await opsService.createEmployee(form);
      toast.success('Employee added', `${employee.name} can now sign in as ${employee.role}.`);
      setOpen(false);
      setForm({ ...form, name: '', email: '', password: '', phone: '' });
      reload();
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

  const columns: DataTableColumn<Employee>[] = [
  {
    id: 'name',
    label: 'Employee',
    sortValue: (r) => r.name,
    render: (r) =>
    <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={600}>
            {r.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {r.username} · {r.email}
          </Typography>
        </Stack>

  },
  { id: 'role', label: 'Role', sortValue: (r) => r.role, render: (r) => <Chip label={r.role} size="small" /> },
  { id: 'phone', label: 'Phone', optional: true, render: (r) => r.phone },
  { id: 'active', label: 'Last active', sortValue: (r) => r.lastActiveAt ?? '', render: (r) => (r.lastActiveAt ? formatRelative(r.lastActiveAt) : 'Never') },
  { id: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> }];


  return (
    <>
      <PageHeader
        title="Employees"
        description="Team accounts, roles and the permissions each role grants."
        crumbs={[{ label: 'Employees' }]}
        actions={
        can('employees', 'create') ?
        <Button startIcon={<AddIcon />} variant="contained" onClick={() => setOpen(true)}>
              Add employee
            </Button> :
        undefined
        } />
      

      <DataTable
        columns={columns}
        rows={data ?? []}
        getRowId={(row) => row.id}
        loading={loading}
        error={listError}
        onRetry={reload}
        rowLabel="employees"
        onRowClick={(row) => navigate(`/employees/${row.id}`)}
        search={{ value: search, onChange: setSearch, placeholder: 'Search name or email' }}
        emptyTitle="No employees found"
        emptyDescription="Adjust the filters, or add a team member to give them access."
        toolbar={
        <>
            <TextField
            select
            label="Role"
            value={role}
            onChange={(event) => setRole(event.target.value)}
            sx={{ minWidth: 170 }}>
            
              <MenuItem value="all">All roles</MenuItem>
              {ROLES.map((option) =>
            <MenuItem key={option} value={option}>
                  {option}
                </MenuItem>
            )}
            </TextField>
            <TextField
            select
            label="Status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            sx={{ minWidth: 140 }}>
            
              <MenuItem value="all">All statuses</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </TextField>
          </>
        } />
      

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Add employee</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Full name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              error={Boolean(fieldErrors.name)}
              helperText={fieldErrors.name || ' '}
              required
              fullWidth />
            
            <TextField
              label="Email"
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              error={Boolean(fieldErrors.email)}
              helperText={fieldErrors.email || ' '}
              required
              fullWidth />
            
            <TextField
              label="Temporary password"
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              helperText="Share this securely with the employee; they can change it later."
              required
              fullWidth />
            <TextField
              label="Phone"
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
              helperText=" "
              fullWidth />
            
            <TextField
              select
              label="Role"
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value as RoleName })}
              helperText="Determines what this person can see and do"
              fullWidth>
              
              {ROLES.map((option) =>
              <MenuItem key={option} value={option}>
                  {option}
                </MenuItem>
              )}
            </TextField>
</Stack>
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2 }}>
          <Button color="inherit" onClick={() => setOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button variant="contained" onClick={submit} disabled={saving}>
            {saving ? 'Saving…' : 'Add employee'}
          </Button>
        </DialogActions>
      </Dialog>
    </>);

}