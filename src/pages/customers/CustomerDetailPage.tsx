import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { StatusChip } from '../../components/common/StatusChip';
import { ErrorState } from '../../components/common/ErrorState';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { partiesService } from '../../services/partiesService';
import { salesService } from '../../services/salesService';
import { ApiError } from '../../services/transport';
import { formatMoney } from '../../utils/currency';
import { formatDate, formatDateTime } from '../../utils/datetime';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import type { Sale } from '../../types/domain';

type TabKey = 'profile' | 'purchases' | 'returns' | 'payments' | 'statement';

export function CustomerDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = useAuth();
  const [tab, setTab] = useState<TabKey>('profile');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data, loading, error, reload } = useAsync(() => partiesService.getCustomer(id), [id]);
  const sales = useAsync(() => salesService.listSales({ customerId: id }), [id]);
  const returns = useAsync(() => salesService.listReturns(), []);

  if (loading) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', flex: 1, minHeight: 240 }}>
        <CircularProgress size={26} />
      </Box>);

  }
  if (error || !data) return <ErrorState message={error ?? 'This customer could not be loaded.'} onRetry={reload} />;

  const saleRows = sales.data ?? [];
  const returnRows = (returns.data ?? []).filter((row) => row.customerName === data.name);
  const payments = saleRows.flatMap((sale) =>
  sale.payments.map((payment, index) => ({
    id: `${sale.id}-${index}`,
    invoiceNo: sale.invoiceNo,
    method: payment.method,
    amount: payment.amount,
    createdAt: sale.createdAt
  }))
  );

  const saleColumns: DataTableColumn<Sale>[] = [
  { id: 'invoice', label: 'Invoice', sortValue: (row) => row.invoiceNo, render: (row) => row.invoiceNo },
  { id: 'items', label: 'Items', align: 'right', render: (row) => row.lines.length },
  { id: 'total', label: 'Total', align: 'right', sortValue: (row) => row.total, render: (row) => formatMoney(row.total) },
  { id: 'due', label: 'Due', align: 'right', render: (row) => formatMoney(row.due) },
  { id: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
  { id: 'date', label: 'Date', sortValue: (row) => row.createdAt, render: (row) => formatDateTime(row.createdAt) }];


  const remove = async () => {
    setDeleting(true);
    try {
      await partiesService.deleteCustomer(data.id);
      toast.success('Customer deleted', `${data.name} was removed.`);
      navigate('/customers');
    } catch (err) {
      toast.error('Could not delete customer', err instanceof ApiError ? err.message : 'Please try again.');
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const summary = [
  { label: 'Total purchases', value: formatMoney(data.totalPurchases) },
  { label: 'Outstanding', value: formatMoney(data.outstanding) },
  { label: 'Credit limit', value: formatMoney(data.creditLimit) },
  { label: 'Available credit', value: formatMoney(Math.max(data.creditLimit - data.outstanding, 0)) },
  { label: 'Invoices', value: String(data.purchaseCount) },
  { label: 'Last purchase', value: formatDate(data.lastPurchaseAt) }];


  return (
    <>
      <PageHeader
        title={data.name}
        description={`${data.code} · ${data.phone || 'No phone'} · ${data.address || 'No address on file'}`}
        crumbs={[{ label: 'Customers', to: '/customers' }, { label: data.name }]}
        actions={
        <>
            <Button
            onClick={() => window.print()}
            startIcon={<PrintOutlinedIcon fontSize="small" />}
            variant="outlined"
            color="inherit">
            
              Statement
            </Button>
            {can('customers', 'delete') &&
          <Button
            onClick={() => setConfirmDelete(true)}
            startIcon={<DeleteOutlineIcon fontSize="small" />}
            color="error"
            variant="outlined">
            
                Delete
              </Button>
          }
          </>
        } />
      

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(6, 1fr)' },
          gap: 2,
          mb: 2
        }}>
        
        {summary.map((item) =>
        <Box key={item.label} sx={{ p: 1.5, borderRadius: 2, border: 1, borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary" display="block" noWrap>
              {item.label}
            </Typography>
            <Typography variant="subtitle1" noWrap>
              {item.value}
            </Typography>
          </Box>
        )}
      </Box>

      <Tabs
        value={tab}
        onChange={(_, value: TabKey) => setTab(value)}
        variant="scrollable"
        allowScrollButtonsMobile
        sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        
        <Tab value="profile" label="Profile" />
        <Tab value="purchases" label={`Purchase history (${saleRows.length})`} />
        <Tab value="returns" label={`Returns (${returnRows.length})`} />
        <Tab value="payments" label="Payments" />
        <Tab value="statement" label="Statement" />
      </Tabs>

      {tab === 'profile' &&
      <SectionCard title="Profile">
          <Stack spacing={1.5}>
            {[
          ['Customer code', data.code],
          ['Phone', data.phone || '—'],
          ['Email', data.email || '—'],
          ['Address', data.address || '—'],
          ['Customer since', formatDate(data.createdAt)]].
          map(([label, value]) =>
          <Stack key={label} direction="row" spacing={2} justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  {label}
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {value}
                </Typography>
              </Stack>
          )}
            <Divider />
            <Stack direction="row" spacing={2} justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="text.secondary">
                Account status
              </Typography>
              <StatusChip status={data.status} />
            </Stack>
          </Stack>
        </SectionCard>
      }

      {tab === 'purchases' &&
      <DataTable
        columns={saleColumns}
        rows={saleRows}
        getRowId={(row) => row.id}
        loading={sales.loading}
        error={sales.error}
        onRetry={sales.reload}
        rowLabel="invoices"
        onRowClick={(row) => navigate(`/sales/${row.id}`)}
        initialSort={{ columnId: 'date', direction: 'desc' }}
        emptyTitle="No purchases yet"
        emptyDescription="Invoices raised for this customer will appear here." />

      }

      {tab === 'returns' &&
      <DataTable
        columns={[
        { id: 'returnNo', label: 'Return', render: (row) => row.returnNo },
        { id: 'invoice', label: 'Invoice', render: (row) => row.invoiceNo },
        { id: 'items', label: 'Items', align: 'right', render: (row) => row.lines.length },
        { id: 'refund', label: 'Refund', align: 'right', render: (row) => formatMoney(row.refundTotal) },
        { id: 'method', label: 'Method', render: (row) => row.refundMethod.replace('_', ' ') },
        { id: 'date', label: 'Date', render: (row) => formatDateTime(row.createdAt) }]
        }
        rows={returnRows}
        getRowId={(row) => row.id}
        loading={returns.loading}
        error={returns.error}
        onRetry={returns.reload}
        rowLabel="returns"
        emptyTitle="No returns recorded"
        emptyDescription="Refunds processed for this customer will be listed here." />

      }

      {tab === 'payments' &&
      <DataTable
        columns={[
        { id: 'invoice', label: 'Invoice', render: (row) => row.invoiceNo },
        { id: 'method', label: 'Method', render: (row) => row.method.toUpperCase() },
        { id: 'amount', label: 'Amount', align: 'right', render: (row) => formatMoney(row.amount) },
        { id: 'date', label: 'Date', render: (row) => formatDateTime(row.createdAt) }]
        }
        rows={payments}
        getRowId={(row) => row.id}
        loading={sales.loading}
        rowLabel="payments"
        emptyTitle="No payments recorded"
        emptyDescription="Payments taken against this account will appear here." />

      }

      {tab === 'statement' &&
      <SectionCard title="Account statement" subheader="Print-ready summary of activity and balance">
          <Stack spacing={1}>
            {saleRows.slice(0, 12).map((sale) =>
          <Stack key={sale.id} direction="row" justifyContent="space-between" spacing={2}>
                <Typography variant="body2">
                  {formatDate(sale.createdAt)} · {sale.invoiceNo}
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {formatMoney(sale.total)}
                </Typography>
              </Stack>
          )}
            <Divider />
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="subtitle2">Closing balance</Typography>
              <Typography variant="subtitle2">{formatMoney(data.outstanding)}</Typography>
            </Stack>
          </Stack>
        </SectionCard>
      }

      <ConfirmDialog
        open={confirmDelete}
        title="Delete customer?"
        description={`${data.name} will be removed from the customer list. Invoice history is retained for audit.`}
        confirmLabel="Delete"
        tone="danger"
        loading={deleting}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)} />
      
    </>);

}