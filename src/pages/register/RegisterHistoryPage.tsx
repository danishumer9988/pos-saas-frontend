import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusChip } from '../../components/common/StatusChip';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { opsService } from '../../services/opsService';
import { expectedCash } from '../../data/registers';
import { formatMoney, round2 } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';
import type { RegisterSession } from '../../types/domain';

export function RegisterHistoryPage() {
  const { data, loading, error, reload } = useAsync(() => opsService.listRegisters(), []);

  const columns: DataTableColumn<RegisterSession>[] = [
  { id: 'register', label: 'Register', sortValue: (r) => r.registerName, render: (r) => r.counterName || r.registerName },
  { id: 'cashier', label: 'Cashier', sortValue: (r) => r.cashierName, render: (r) => r.cashierName },
  { id: 'opened', label: 'Opened', sortValue: (r) => r.openedAt, render: (r) => formatDateTime(r.openedAt) },
  { id: 'closed', label: 'Closed', render: (r) => r.closedAt ? formatDateTime(r.closedAt) : '—' },
  { id: 'opening', label: 'Float', align: 'right', optional: true, render: (r) => formatMoney(r.openingCash) },
  { id: 'cash', label: 'Cash sales', align: 'right', sortValue: (r) => r.cashSales, render: (r) => formatMoney(r.cashSales) },
  { id: 'cashIn', label: 'Cash in', align: 'right', optional: true, render: (r) => formatMoney(r.cashIn || 0) },
  { id: 'cashOut', label: 'Cash out', align: 'right', optional: true, render: (r) => formatMoney(r.cashOut || 0) },
  { id: 'expected', label: 'Expected', align: 'right', render: (r) => formatMoney(expectedCash(r)) },
  {
    id: 'counted',
    label: 'Counted',
    align: 'right',
    render: (r) => r.countedCash === null ? '—' : formatMoney(r.countedCash)
  },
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
            </Typography>);

      }
      return (
        <Typography variant="body2" fontWeight={700} color={diff > 0 ? 'warning.main' : 'error.main'}>
            {diff > 0 ? '+' : '−'} {formatMoney(Math.abs(diff))}
          </Typography>);

    }
  },
  { id: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> }];


  return (
    <>
      <PageHeader
        title="Register history"
        description="Every till session with its expected total, counted cash and variance."
        crumbs={[{ label: 'Cash register', to: '/register' }, { label: 'History' }]}
        actions={
        <Button component={RouterLink} to="/register" variant="outlined" color="inherit">
            Current session
          </Button>
        } />
      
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
        emptyDescription="Open a register to record your first session." />
      
    </>);

}