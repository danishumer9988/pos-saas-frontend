import { useState } from 'react';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { StatusChip } from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebounce';
import { catalogService } from '../../services/catalogService';
import { formatNumber } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';
import type { StockMovement } from '../../types/domain';

const TYPES = ['all', 'sale', 'purchase', 'return', 'adjustment', 'opening'];

export function StockMovementsPage() {
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search, 250);
  const [type, setType] = useState('all');

  const movements = useAsync(() => catalogService.listMovements({ search: debounced, type }), [debounced, type]);

  const columns: DataTableColumn<StockMovement>[] = [
  { id: 'date', label: 'Date & time', sortValue: (r) => r.createdAt, render: (r) => formatDateTime(r.createdAt) },
  {
    id: 'product',
    label: 'Product',
    sortValue: (r) => r.productName,
    render: (r) =>
    <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" fontWeight={600} noWrap>
            {r.productName}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {r.sku}
          </Typography>
        </Box>

  },
  {
    id: 'type',
    label: 'Type',
    render: (r) =>
    <StatusChip
      status={r.quantity < 0 ? 'processing' : 'completed'}
      label={r.type.replace(/_/g, ' ')} />


  },
  { id: 'reference', label: 'Reference', render: (r) => r.reference },
  { id: 'reason', label: 'Reason', optional: true, render: (r) => r.reason?.replace(/_/g, ' ') ?? '—' },
  {
    id: 'quantity',
    label: 'Change',
    align: 'right',
    sortValue: (r) => r.quantity,
    render: (r) =>
    <Typography variant="body2" fontWeight={700} color={r.quantity < 0 ? 'error.main' : 'success.main'}>
          {r.quantity > 0 ? `+${r.quantity}` : r.quantity}
        </Typography>

  },
  { id: 'balance', label: 'Balance', align: 'right', render: (r) => formatNumber(r.balanceAfter) },
  { id: 'user', label: 'By', render: (r) => r.userName }];


  return (
    <Box>
      <PageHeader
        title="Stock movements"
        description="Every increase and decrease, with its source document."
        crumbs={[{ label: 'Inventory', to: '/inventory' }, { label: 'Movements' }]} />
      
      <DataTable
        columns={columns}
        rows={movements.data ?? []}
        getRowId={(r) => r.id}
        loading={movements.loading}
        error={movements.error}
        onRetry={movements.reload}
        rowLabel="movements"
        initialSort={{ columnId: 'date', direction: 'desc' }}
        search={{ value: search, onChange: setSearch, placeholder: 'Search product, SKU or reference' }}
        emptyTitle="No movements recorded"
        emptyDescription="Sales, purchases, returns and adjustments all appear here."
        toolbar={
        <TextField
          select
          label="Type"
          value={type}
          onChange={(event) => setType(event.target.value)}
          sx={{ minWidth: 170 }}>
          
            {TYPES.map((option) =>
          <MenuItem key={option} value={option} sx={{ textTransform: 'capitalize' }}>
                {option === 'all' ? 'All types' : option.replace(/_/g, ' ')}
              </MenuItem>
          )}
          </TextField>
        } />
      
    </Box>);

}