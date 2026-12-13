import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { StatusChip } from '../../components/common/StatusChip';
import { ExportDialog } from '../../components/modals/ExportDialog';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebounce';
import { catalogService, type StockStatusFilter } from '../../services/catalogService';
import { formatMoney, formatNumber } from '../../utils/currency';
import { exportRows } from '../../utils/dataExport';
import { stockStatus } from '../../data/catalog';
import { useToast } from '../../contexts/ToastContext';
import type { Product } from '../../types/domain';

export function InventoryOverviewPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search, 250);
  const [stock, setStock] = useState<StockStatusFilter>('all');
  const [exportOpen, setExportOpen] = useState(false);

  const inventory = useAsync(
    () => catalogService.listInventory({ search: debounced, stock }),
    [debounced, stock]
  );
  const rows = useMemo(() => inventory.data ?? [], [inventory.data]);

  const totals = useMemo(
    () => ({
      cost: rows.reduce((sum, row) => sum + row.stock * row.costPrice, 0),
      retail: rows.reduce((sum, row) => sum + row.stock * row.salePrice, 0),
      low: rows.filter((row) => row.stock > 0 && row.stock <= row.reorderLevel).length,
      out: rows.filter((row) => row.stock <= 0).length
    }),
    [rows]
  );

  const columns: DataTableColumn<Product>[] = [
  {
    id: 'product',
    label: 'Product',
    sortValue: (row) => row.name,
    render: (row) =>
    <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" fontWeight={600} noWrap>
            {row.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {row.sku} · {row.categoryName}
          </Typography>
        </Box>

  },
  { id: 'stock', label: 'On hand', align: 'right', sortValue: (row) => row.stock, render: (row) => formatNumber(row.stock) },
  { id: 'reserved', label: 'Reserved', align: 'right', render: (row) => formatNumber(row.reserved) },
  {
    id: 'available',
    label: 'Available',
    align: 'right',
    sortValue: (row) => row.stock - row.reserved,
    render: (row) =>
    <Typography variant="body2" fontWeight={600}>
          {formatNumber(Math.max(row.stock - row.reserved, 0))}
        </Typography>

  },
  { id: 'minimum', label: 'Minimum', align: 'right', optional: true, render: (row) => formatNumber(row.minimumStock) },
  { id: 'reorder', label: 'Reorder level', align: 'right', render: (row) => formatNumber(row.reorderLevel) },
  {
    id: 'value',
    label: 'Stock value',
    align: 'right',
    sortValue: (row) => row.stock * row.costPrice,
    render: (row) => formatMoney(row.stock * row.costPrice)
  },
  { id: 'status', label: 'Status', render: (row) => <StatusChip status={stockStatus(row)} /> }];


  return (
    <Box>
      <PageHeader
        title="Inventory"
        description="Live stock position across the catalogue."
        crumbs={[{ label: 'Catalogue' }, { label: 'Inventory' }]}
        actions={
        <>
            <Button onClick={() => setExportOpen(true)} variant="outlined" color="inherit">
              Export
            </Button>
            <Button component={RouterLink} to="/inventory/adjustments" variant="contained">
              Adjust stock
            </Button>
          </>
        } />
      

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 1.5, mb: 2 }}>
        {[
        { label: 'Stock value at cost', value: formatMoney(totals.cost) },
        { label: 'Retail value', value: formatMoney(totals.retail) },
        { label: 'Low stock lines', value: formatNumber(totals.low) },
        { label: 'Out of stock lines', value: formatNumber(totals.out) }].
        map((metric) =>
        <Box key={metric.label} sx={{ p: 1.75, borderRadius: 2, border: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
            <Typography variant="caption" color="text.secondary" noWrap>
              {metric.label}
            </Typography>
            <Typography variant="h3" noWrap>
              {metric.value}
            </Typography>
          </Box>
        )}
      </Box>

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        loading={inventory.loading}
        error={inventory.error}
        onRetry={inventory.reload}
        rowLabel="stock lines"
        onRowClick={(row) => navigate(`/products/${row.id}`)}
        search={{ value: search, onChange: setSearch, placeholder: 'Search product or SKU' }}
        emptyTitle="No stock lines match"
        emptyDescription="Adjust the filters, or add products to start tracking inventory."
        toolbar={
        <>
            <TextField
            select
            label="Stock status"
            value={stock}
            onChange={(event) => setStock(event.target.value as StockStatusFilter)}
            sx={{ minWidth: 160 }}>
            
              <MenuItem value="all">All lines</MenuItem>
              <MenuItem value="in_stock">In stock</MenuItem>
              <MenuItem value="low_stock">Low stock</MenuItem>
              <MenuItem value="out_of_stock">Out of stock</MenuItem>
            </TextField>
            <Stack direction="row" spacing={1}>
              <Button component={RouterLink} to="/inventory/movements" size="small" color="inherit">
                Movements
              </Button>
            </Stack>
          </>
        } />
      

      <ExportDialog
        open={exportOpen}
        title="Export inventory"
        rowCount={rows.length}
        onClose={() => setExportOpen(false)}
        onExport={({ format }) => {
          exportRows(
            'inventory',
            rows,
            [
            { header: 'Product', value: (row) => row.name },
            { header: 'SKU', value: (row) => row.sku },
            { header: 'On hand', value: (row) => row.stock },
            { header: 'Reserved', value: (row) => row.reserved },
            { header: 'Reorder level', value: (row) => row.reorderLevel },
            { header: 'Stock value', value: (row) => row.stock * row.costPrice }],

            format
          );
          toast.success('Export ready', 'Your inventory file has been downloaded.');
        }} />
      
    </Box>);

}