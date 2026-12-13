import { useState } from 'react';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusChip } from '../../components/common/StatusChip';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { ExportDialog } from '../../components/modals/ExportDialog';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebounce';
import { partiesService } from '../../services/partiesService';
import { exportRows } from '../../utils/dataExport';
import { formatMoney } from '../../utils/currency';
import type { Supplier } from '../../types/domain';

export function SuppliersPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [exportOpen, setExportOpen] = useState(false);
  const debounced = useDebouncedValue(search);

  const { data, loading, error, reload } = useAsync(
    () => partiesService.listSuppliers({ search: debounced, status }),
    [debounced, status]
  );
  const rows = data ?? [];

  const columns: DataTableColumn<Supplier>[] = [
  {
    id: 'company',
    label: 'Supplier',
    sortValue: (row) => row.company,
    render: (row) =>
    <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={600}>
            {row.company}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {row.name} · {row.phone}
          </Typography>
        </Stack>

  },
  { id: 'email', label: 'Email', optional: true, render: (row) => row.email || '—' },
  { id: 'tax', label: 'Tax number', optional: true, render: (row) => row.taxNumber },
  {
    id: 'purchases',
    label: 'Total purchases',
    align: 'right',
    sortValue: (row) => row.totalPurchases,
    render: (row) => formatMoney(row.totalPurchases)
  },
  {
    id: 'outstanding',
    label: 'Outstanding',
    align: 'right',
    sortValue: (row) => row.outstanding,
    render: (row) =>
    <Typography variant="body2" fontWeight={700} color={row.outstanding > 0 ? 'warning.main' : 'text.secondary'}>
          {formatMoney(row.outstanding)}
        </Typography>

  },
  { id: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> }];


  return (
    <>
      <PageHeader
        title="Suppliers"
        description="Vendor records, balances and purchase relationships."
        actions={
        <Button startIcon={<FileDownloadOutlinedIcon />} variant="outlined" onClick={() => setExportOpen(true)}>
            Export
          </Button>
        } />
      

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={reload}
        rowLabel="suppliers"
        search={{ value: search, onChange: setSearch, placeholder: 'Search company, contact or phone' }}
        onRowClick={(row) => navigate(`/suppliers/${row.id}`)}
        emptyTitle="No suppliers found"
        emptyDescription="Adjust your filters, or add a supplier to start recording purchases."
        toolbar={
        <TextField
          select
          value={status}
          onChange={(event) => setStatus(event.target.value as typeof status)}
          label="Status"
          sx={{ minWidth: 140 }}>
          
            <MenuItem value="all">All statuses</MenuItem>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
          </TextField>
        } />
      

      <ExportDialog
        open={exportOpen}
        title="Export suppliers"
        rowCount={rows.length}
        onClose={() => setExportOpen(false)}
        onExport={({ format }) =>
        exportRows(
          'suppliers',
          rows,
          [
          { header: 'Company', value: (r) => r.company },
          { header: 'Contact', value: (r) => r.name },
          { header: 'Phone', value: (r) => r.phone },
          { header: 'Outstanding', value: (r) => r.outstanding }],

          format
        )
        } />
      
    </>);

}