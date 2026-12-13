import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { StatusChip } from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebounce';
import { salesService } from '../../services/salesService';
import { useAuth } from '../../contexts/AuthContext';
import { formatMoney } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';
import type { SaleReturn } from '../../types/domain';

export function ReturnsPage() {
  const { can } = useAuth();
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search, 250);
  const returns = useAsync(() => salesService.listReturns({ search: debounced }), [debounced]);

  const columns: DataTableColumn<SaleReturn>[] = [
  { id: 'ref', label: 'Return', sortValue: (r) => r.returnNo, render: (r) => <Typography variant="body2" fontWeight={700}>{r.returnNo}</Typography> },
  {
    id: 'invoice',
    label: 'Invoice',
    render: (r) =>
    <Box component={RouterLink} to={`/sales/${r.saleId}`} sx={{ color: 'primary.main', textDecoration: 'none' }}>
          {r.invoiceNo}
        </Box>

  },
  { id: 'customer', label: 'Customer', sortValue: (r) => r.customerName, render: (r) => r.customerName },
  { id: 'items', label: 'Items', align: 'right', render: (r) => r.lines.reduce((s, l) => s + l.returnQty, 0) },
  { id: 'reason', label: 'Reason', render: (r) => r.lines[0]?.reason.replace(/_/g, ' ') ?? '—' },
  {
    id: 'refund',
    label: 'Refund',
    align: 'right',
    sortValue: (r) => r.refundTotal,
    render: (r) =>
    <Typography variant="body2" fontWeight={700}>
          {formatMoney(r.refundTotal)}
        </Typography>

  },
  { id: 'method', label: 'Method', render: (r) => r.refundMethod.replace('_', ' ') },
  { id: 'by', label: 'Processed by', optional: true, render: (r) => r.processedBy },
  { id: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> },
  { id: 'date', label: 'Date', sortValue: (r) => r.createdAt, render: (r) => formatDateTime(r.createdAt) }];


  return (
    <Box>
      <PageHeader
        title="Returns"
        description="Refunds and exchanges processed against past invoices."
        crumbs={[{ label: 'Sales', to: '/sales' }, { label: 'Returns' }]}
        actions={
        can('sales', 'refund') ?
        <Button component={RouterLink} to="/sales/returns/new" variant="contained">
              New return
            </Button> :
        undefined
        } />
      
      <DataTable
        columns={columns}
        rows={returns.data ?? []}
        getRowId={(r) => r.id}
        loading={returns.loading}
        error={returns.error}
        onRetry={returns.reload}
        rowLabel="returns"
        initialSort={{ columnId: 'date', direction: 'desc' }}
        search={{ value: search, onChange: setSearch, placeholder: 'Search return, invoice or customer' }}
        emptyTitle="No returns recorded"
        emptyDescription="Start a return from an invoice to refund a customer." />
      
    </Box>);

}