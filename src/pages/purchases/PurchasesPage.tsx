import { useState } from 'react';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusChip } from '../../components/common/StatusChip';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { ExportDialog } from '../../components/modals/ExportDialog';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebounce';
import { opsService } from '../../services/opsService';
import { formatMoney } from '../../utils/currency';
import { daysAgoInput, formatDate, todayInput } from '../../utils/datetime';
import { exportRows } from '../../utils/dataExport';
import { useAuth } from '../../contexts/AuthContext';
import type { Purchase } from '../../types/domain';

export function PurchasesPage() {
  const { can } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [from, setFrom] = useState(daysAgoInput(90));
  const [to, setTo] = useState(todayInput());
  const [exportOpen, setExportOpen] = useState(false);
  const debounced = useDebouncedValue(search, 250);

  const { data, loading, error, reload } = useAsync(
    () => opsService.listPurchases({ search: debounced, status, from, to }),
    [debounced, status, from, to]
  );
  const rows = data ?? [];

  const columns: DataTableColumn<Purchase>[] = [
  {
    id: 'purchaseNo',
    label: 'Purchase',
    sortValue: (row) => row.purchaseNo,
    render: (row) =>
    <>
          <Typography variant="body2" fontWeight={600}>
            {row.purchaseNo}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Supplier invoice {row.supplierInvoiceNo}
          </Typography>
        </>

  },
  { id: 'supplier', label: 'Supplier', sortValue: (row) => row.supplierName, render: (row) => row.supplierName },
  { id: 'items', label: 'Items', align: 'right', sortValue: (row) => row.lines.length, render: (row) => row.lines.length },
  {
    id: 'total',
    label: 'Total',
    align: 'right',
    sortValue: (row) => row.total,
    render: (row) => formatMoney(row.total)
  },
  {
    id: 'paid',
    label: 'Paid',
    align: 'right',
    optional: true,
    sortValue: (row) => row.paid,
    render: (row) => formatMoney(row.paid)
  },
  {
    id: 'due',
    label: 'Due',
    align: 'right',
    sortValue: (row) => row.due,
    render: (row) =>
    <Typography variant="body2" color={row.due > 0 ? 'warning.main' : 'text.secondary'} fontWeight={600}>
          {formatMoney(row.due)}
        </Typography>

  },
  { id: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
  { id: 'date', label: 'Date', sortValue: (row) => row.createdAt, render: (row) => formatDate(row.createdAt) }];


  return (
    <>
      <PageHeader
        title="Purchases"
        description="Goods received from suppliers, with payment and outstanding balances."
        crumbs={[{ label: 'Purchases' }]}
        actions={
        <>
            {can('purchases', 'export') &&
          <Button
            onClick={() => setExportOpen(true)}
            startIcon={<FileDownloadOutlinedIcon fontSize="small" />}
            variant="outlined"
            color="inherit">
            
                Export
              </Button>
          }
            {can('purchases', 'create') &&
          <Button component={RouterLink} to="/purchases/new" startIcon={<AddIcon />} variant="contained">
                New purchase
              </Button>
          }
          </>
        } />
      

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={reload}
        rowLabel="purchases"
        initialSort={{ columnId: 'date', direction: 'desc' }}
        onRowClick={(row) => navigate(`/purchases/${row.id}`)}
        search={{ value: search, onChange: setSearch, placeholder: 'Search purchase or supplier' }}
        emptyTitle="No purchases found"
        emptyDescription="Record a purchase to bring stock into inventory."
        emptyAction={
        can('purchases', 'create') ?
        <Button component={RouterLink} to="/purchases/new" variant="contained">
              New purchase
            </Button> :
        undefined
        }
        toolbar={
        <>
            <TextField
            select
            size="small"
            label="Status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            sx={{ minWidth: 130 }}>
            
              {['all', 'received', 'partial', 'ordered', 'cancelled'].map((option) =>
            <MenuItem key={option} value={option} sx={{ textTransform: 'capitalize' }}>
                  {option === 'all' ? 'All statuses' : option}
                </MenuItem>
            )}
            </TextField>
            <TextField
            type="date"
            label="From"
            size="small"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            InputLabelProps={{ shrink: true }} />
          
            <TextField
            type="date"
            label="To"
            size="small"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            InputLabelProps={{ shrink: true }} />
          
          </>
        } />
      

      <ExportDialog
        open={exportOpen}
        title="Export purchases"
        rowCount={rows.length}
        withDateRange
        defaultFrom={from}
        defaultTo={to}
        onClose={() => setExportOpen(false)}
        onExport={({ format }) =>
        exportRows(
          'purchases',
          rows,
          [
          { header: 'Purchase', value: (row) => row.purchaseNo },
          { header: 'Supplier', value: (row) => row.supplierName },
          { header: 'Items', value: (row) => row.lines.length },
          { header: 'Total', value: (row) => row.total },
          { header: 'Paid', value: (row) => row.paid },
          { header: 'Due', value: (row) => row.due },
          { header: 'Status', value: (row) => row.status },
          { header: 'Date', value: (row) => row.createdAt }],

          format
        )
        } />
      
    </>);

}