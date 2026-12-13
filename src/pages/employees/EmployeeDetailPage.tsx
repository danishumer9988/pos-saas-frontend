import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import CheckIcon from '@mui/icons-material/Check';
import RemoveIcon from '@mui/icons-material/Remove';
import { useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { StatusChip } from '../../components/common/StatusChip';
import { ErrorState } from '../../components/common/ErrorState';
import { useAsync } from '../../hooks/useAsync';
import { opsService } from '../../services/opsService';
import { salesService } from '../../services/salesService';
import { toUserMessage } from '../../services/transport';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { ACTIONS, MODULES, ROLE_PERMISSIONS } from '../../types/permissions';
import { formatMoney } from '../../utils/currency';
import { formatDate, formatRelative } from '../../utils/datetime';

export function EmployeeDetailPage() {
  const { id = '' } = useParams();
  const toast = useToast();
  const { can } = useAuth();
  const [working, setWorking] = useState(false);

  const employee = useAsync(() => opsService.getEmployee(id), [id]);
  const sales = useAsync(() => salesService.listSales({ cashierId: id }), [id]);

  if (employee.loading) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', flex: 1, minHeight: 240 }}>
        <CircularProgress size={26} />
      </Box>);

  }
  if (employee.error || !employee.data) {
    return <ErrorState message={employee.error ?? 'This employee could not be loaded.'} onRetry={employee.reload} />;
  }

  const row = employee.data;
  const matrix = ROLE_PERMISSIONS[row.role];
  const saleRows = sales.data ?? [];
  const revenue = saleRows.filter((s) => s.status !== 'cancelled').reduce((sum, s) => sum + s.total, 0);

  const toggleStatus = async () => {
    setWorking(true);
    try {
      const next = row.status === 'active' ? 'inactive' : 'active';
      await opsService.updateEmployee(row.id, { status: next });
      toast.success(
        next === 'active' ? 'Account enabled' : 'Account disabled',
        next === 'active' ? `${row.name} can sign in again.` : `${row.name} can no longer sign in.`
      );
      employee.reload();
    } catch (err) {
      toast.error('Could not update account', toUserMessage(err));
    } finally {
      setWorking(false);
    }
  };

  return (
    <>
      <PageHeader
        title={row.name}
        description={`${row.role} · ${row.username} · ${row.email}`}
        crumbs={[{ label: 'Employees', to: '/employees' }, { label: row.name }]}
        actions={
        can('employees', 'edit') ?
        <Button
          variant="outlined"
          color={row.status === 'active' ? 'error' : 'primary'}
          onClick={toggleStatus}
          disabled={working}>
          
              {row.status === 'active' ? 'Disable account' : 'Enable account'}
            </Button> :
        undefined
        } />
      

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '340px 1fr' }, gap: 2 }}>
        <Stack spacing={2}>
          <SectionCard title="Account">
            <Stack spacing={1.25}>
              {[
              ['Username', row.username],
              ['Email', row.email],
              ['Phone', row.phone || '—'],
              ['Joined', formatDate(row.joinedAt)],
              ['Last active', (row.lastActiveAt ? formatRelative(row.lastActiveAt) : 'Never')]].
              map(([label, value]) =>
              <Stack key={label} direction="row" justifyContent="space-between" spacing={2}>
                  <Typography variant="body2" color="text.secondary">
                    {label}
                  </Typography>
                  <Typography variant="body2" fontWeight={600} sx={{ textAlign: 'right' }}>
                    {value}
                  </Typography>
                </Stack>
              )}
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
                <Typography variant="body2" color="text.secondary">
                  Status
                </Typography>
                <StatusChip status={row.status} />
              </Stack>
            </Stack>
          </SectionCard>

          <SectionCard title="Sales performance" subheader="Invoices raised by this employee">
            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Invoices
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {saleRows.length}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Revenue
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {formatMoney(revenue)}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Average sale
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {formatMoney(saleRows.length ? revenue / saleRows.length : 0)}
                </Typography>
              </Stack>
            </Stack>
          </SectionCard>
        </Stack>

        <SectionCard
          title="Permissions"
          subheader={`Granted by the ${row.role} role`}
          action={<Chip label={row.role} size="small" color="primary" variant="outlined" />}
          disablePadding>
          
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Module</TableCell>
                  {ACTIONS.map((action) =>
                  <TableCell key={action.key} align="center">
                      {action.label}
                    </TableCell>
                  )}
                </TableRow>
              </TableHead>
              <TableBody>
                {MODULES.map((module) => {
                  const allowed = matrix[module.key] ?? [];
                  return (
                    <TableRow key={module.key} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {module.label}
                        </Typography>
                      </TableCell>
                      {ACTIONS.map((action) =>
                      <TableCell key={action.key} align="center">
                          {allowed.includes(action.key) ?
                        <CheckIcon sx={{ fontSize: 16, color: 'success.main' }} titleAccess="Allowed" /> :

                        <RemoveIcon sx={{ fontSize: 16, color: 'text.disabled' }} titleAccess="Not allowed" />
                        }
                        </TableCell>
                      )}
                    </TableRow>);

                })}
              </TableBody>
            </Table>
          </Box>
        </SectionCard>
      </Box>
    </>);

}