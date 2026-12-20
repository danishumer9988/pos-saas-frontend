import { useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { http } from '../../services/real/http';
import { toUserMessage } from '../../services/transport';

type Perms = Record<string, string[]>;
type RolesMap = Record<string, Perms>;

interface RolePermissionsResponse {
  roles: RolesMap;
  modules: string[];
  actions: string[];
  lockedRoles: string[];
}

const ROLE_LABELS: Record<string, string> = {
  owner: 'Owner',
  admin: 'Admin',
  manager: 'Manager',
  cashier: 'Cashier',
  inventory_manager: 'Inventory Manager',
  accountant: 'Accountant',
  supervisor: 'Supervisor',
};

const MODULE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  pos: 'Point of Sale',
  products: 'Products',
  inventory: 'Inventory',
  sales: 'Sales',
  purchases: 'Purchases',
  customers: 'Customers',
  suppliers: 'Suppliers',
  expenses: 'Expenses',
  register: 'Register',
  employees: 'Employees',
  reports: 'Reports',
  notifications: 'Notifications',
  audit: 'Audit Logs',
  settings: 'Settings',
};

const ACTION_LABELS: Record<string, string> = {
  view: 'View',
  create: 'Create',
  edit: 'Edit',
  delete: 'Delete',
  export: 'Export',
  print: 'Print',
  approve: 'Approve',
  refund: 'Refund',
};

export function RolesSettingsPage({ inTab = false }: { inTab?: boolean }) {
  const toast = useToast();
  const { role: myRole } = useAuth();

  const [data, setData] = useState<RolePermissionsResponse | null>(null);
  const [drafts, setDrafts] = useState<RolesMap>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeRole, setActiveRole] = useState<string>('admin');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await http.get<RolePermissionsResponse>('/auth/role-permissions/');
      setData(res);
      setDrafts(JSON.parse(JSON.stringify(res.roles)));
    } catch (err) {
      setError(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const roleOrder = useMemo(() => {
    if (!data) return [];
    const keys = Object.keys(data.roles);
    return keys.sort((a, b) => {
      const rank = (r: string) => (r === 'owner' ? 0 : r === 'admin' ? 1 : 2);
      const dr = rank(a) - rank(b);
      return dr !== 0 ? dr : a.localeCompare(b);
    });
  }, [data]);

  const lockedRoles = useMemo(() => new Set(data?.lockedRoles ?? []), [data]);
  const isLocked = lockedRoles.has(activeRole);

  const dirty = useMemo(() => {
    if (!data) return false;
    return JSON.stringify(drafts) !== JSON.stringify(data.roles);
  }, [data, drafts]);

  const toggle = (role: string, module: string, action: string) => {
    if (isLocked) return;
    setDrafts((current) => {
      const next = { ...current };
      next[role] = { ...(next[role] ?? {}) };
      const set = new Set(next[role][module] ?? []);
      if (set.has(action)) set.delete(action);
      else set.add(action);
      next[role][module] = Array.from(set);
      return next;
    });
  };

  const save = async () => {
    if (!data) return;
    setSaving(true);
    setError(null);
    try {
      const payload: RolesMap = {};
      for (const role of roleOrder) {
        if (lockedRoles.has(role)) continue;
        payload[role] = drafts[role] ?? {};
      }
      await http.post('/auth/role-permissions/', { roles: payload });
      toast.success(
        'Permissions saved',
        'Changes apply to users on their next request. Reload the page to see them applied to your own account.'
      );
      await load();
    } catch (err) {
      setError(toUserMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    if (data) setDrafts(JSON.parse(JSON.stringify(data.roles)));
  };

  if (loading) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: 240 }}>
        <CircularProgress size={26} />
      </Box>
    );
  }

  if (error && !data) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (!data) return null;

  const actionsForActive = data.actions;
  const draft = drafts[activeRole] ?? {};

  return (
    <Box>
      {!inTab && (
        <PageHeader
          title="Roles & permissions"
          description="Exactly what each role can see and do across every module."
          crumbs={[{ label: 'Admin' }, { label: 'Business Settings' }, { label: 'Roles & Permissions' }]}
          actions={<Chip label={`You are signed in as ${myRole}`} size="small" variant="outlined" />}
        />
      )}
      {inTab && (
        <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
          <Chip label={`You are signed in as ${myRole}`} size="small" variant="outlined" />
        </Stack>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Alert severity="info" sx={{ mb: 2 }}>
        Toggle the checkboxes to grant or revoke permissions. Changes apply to all users with that role from their next
        request. The Owner role is locked (always full access).
      </Alert>

      <Paper variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
        <Tabs
          value={activeRole}
          onChange={(_, value: string) => setActiveRole(value)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{ px: 1 }}
        >
          {roleOrder.map((role) => (
            <Tab
              key={role}
              value={role}
              label={
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <span>{ROLE_LABELS[role] ?? role}</span>
                  {lockedRoles.has(role) && <LockOutlinedIcon sx={{ fontSize: 14 }} />}
                </Stack>
              }
            />
          ))}
        </Tabs>
      </Paper>

      {isLocked && (
        <Alert severity="info" sx={{ mb: 2 }} icon={<LockOutlinedIcon />}>
          The Owner role always has full access and cannot be modified.
        </Alert>
      )}

      <SectionCard
        title={ROLE_LABELS[activeRole] ?? activeRole}
        subheader={isLocked ? 'Locked — always full access' : 'Click a checkbox to toggle'}
        disablePadding
        sx={{ mb: 2 }}
      >
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>Module</TableCell>
                {actionsForActive.map((action) => (
                  <TableCell key={action} align="center">
                    {ACTION_LABELS[action] ?? action}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {data.modules.map((module) => {
                const currentActions = new Set(draft[module] ?? []);
                return (
                  <TableRow key={module} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {MODULE_LABELS[module] ?? module}
                      </Typography>
                    </TableCell>
                    {actionsForActive.map((action) => (
                      <TableCell key={action} align="center" padding="checkbox">
                        <Checkbox
                          size="small"
                          checked={currentActions.has(action)}
                          onChange={() => toggle(activeRole, module, action)}
                          disabled={isLocked}
                        />
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Box>
      </SectionCard>

      <Paper
        variant="outlined"
        sx={{
          p: 1.5,
          position: 'sticky',
          bottom: 0,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderRadius: 2,
          bgcolor: 'background.paper',
          zIndex: 2,
        }}
      >
        <Typography variant="body2" color="text.secondary">
          {dirty ? 'Unsaved changes' : 'All changes saved'}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button onClick={reset} disabled={!dirty || saving} color="inherit">
            Reset
          </Button>
          <Button variant="contained" onClick={save} disabled={!dirty || saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}