import { useState } from 'react';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusChip } from '../../components/common/StatusChip';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { ExportDialog } from '../../components/modals/ExportDialog';
import { CustomerSelector } from '../../components/pos/CustomerSelector';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebounce';
import { partiesService } from '../../services/partiesService';
import { formatMoney } from '../../utils/currency';
import { formatDate } from '../../utils/datetime';
import { exportRows } from '../../utils/dataExport';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import type { Customer } from '../../types/domain';

export function CustomersPage() {
  const { can } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const debounced = useDebouncedValue(search, 250);

  const { data, loading, error, reload } = useAsync(
    () => partiesService.listCustomers({ search: debounced, status }),
    [debounced, status]
  );
  const rows = data ?? [];

  const columns: DataTableColumn<Customer>[] = [
  {
    id: 'name',
    label: 'Customer',
    sortValue: (row) => row.name,
    render: (row) =>
    <>
          <Typography variant="body2" fontWeight={600}>
            {row.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {row.code}
          </Typography>
        </>

  },
  { id: 'phone', label: 'Phone', render: (row) => row.phone || '—' },
  {
    id: 'totalPurchases',
    label: 'Total purchases',
    align: 'right',
    sortValue: (row) => row.totalPurchases,
    render: (row) => formatMoney(row.totalPurchases)
  },
  {
    id: 'paid',
    label: 'Paid',
    align: 'right',
    optional: true,
    sortValue: (row) => row.totalPurchases - row.outstanding,
    render: (row) => formatMoney(row.totalPurchases - row.outstanding)
  },
  {
    id: 'outstanding',
    label: 'Outstanding',
    align: 'right',
    sortValue: (row) => row.outstanding,
    render: (row) =>
    <Typography variant="body2" fontWeight={600} color={row.outstanding > 0 ? 'warning.main' : 'text.secondary'}>
          {formatMoney(row.outstanding)}
        </Typography>

  },
  {
    id: 'last',
    label: 'Last purchase',
    sortValue: (row) => row.lastPurchaseAt ?? '',
    render: (row) => formatDate(row.lastPurchaseAt)
  },
  { id: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> }];


  return (
    <>
      <PageHeader
        title="Customers"
        description="Accounts, credit limits and outstanding balances across the business."
        crumbs={[{ label: 'Customers' }]}
        actions={
        <>
            {can('customers', 'export') &&
          <Button
            onClick={() => setExportOpen(true)}
            startIcon={<FileDownloadOutlinedIcon fontSize="small" />}
            variant="outlined"
            color="inherit">
            
                Export
              </Button>
          }
            {can('customers', 'create') &&
          <Button onClick={() => setCreateOpen(true)} startIcon={<AddIcon />} variant="contained">
                Add customer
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
        rowLabel="customers"
        initialSort={{ columnId: 'totalPurchases', direction: 'desc' }}
        onRowClick={(row) => navigate(`/customers/${row.id}`)}
        search={{ value: search, onChange: setSearch, placeholder: 'Search name, phone or code' }}
        emptyTitle="No customers found"
        emptyDescription="Add your first customer to start tracking credit and purchase history."
        emptyAction={
        can('customers', 'create') ?
        <Button variant="contained" onClick={() => setCreateOpen(true)}>
              Add customer
            </Button> :
        undefined
        }
        toolbar={
        <TextField
          select
          size="small"
          label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value as typeof status)}
          sx={{ minWidth: 140 }}>
          
            <MenuItem value="all">All customers</MenuItem>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
          </TextField>
        } />
      

      <CustomerSelector
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSelect={(customer) => {
          setCreateOpen(false);
          if (customer) {
            toast.success('Customer created', `${customer.name} was added successfully.`);
            reload();
          }
        }} />
      

      <ExportDialog
        open={exportOpen}
        title="Export customers"
        rowCount={rows.length}
        onClose={() => setExportOpen(false)}
        onExport={({ format }) =>
        exportRows(
          'customers',
          rows,
          [
          { header: 'Code', value: (row) => row.code },
          { header: 'Name', value: (row) => row.name },
          { header: 'Phone', value: (row) => row.phone },
          { header: 'Email', value: (row) => row.email },
          { header: 'Total purchases', value: (row) => row.totalPurchases },
          { header: 'Outstanding', value: (row) => row.outstanding },
          { header: 'Credit limit', value: (row) => row.creditLimit },
          { header: 'Status', value: (row) => row.status }],

          format
        )
        } />
      
    </>);

}