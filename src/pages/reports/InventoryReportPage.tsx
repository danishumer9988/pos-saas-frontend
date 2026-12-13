import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusChip } from '../../components/common/StatusChip';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { ExportDialog } from '../../components/modals/ExportDialog';
import { useAsync } from '../../hooks/useAsync';
import { reportsService } from '../../services/reportsService';
import { useToast } from '../../contexts/ToastContext';
import { formatMoney, formatNumber } from '../../utils/currency';
import { exportRows } from '../../utils/dataExport';

type View = 'stock' | 'low' | 'out' | 'valuation' | 'fast' | 'slow';

interface Row {
  id: string;
  name: string;
  sku: string;
  category: string;
  stock: number;
  reserved: number;
  available: number;
  minimum: number;
  reorderLevel: number;
  costValue: number;
  retailValue: number;
  sold: number;
  unit: string;
  status: string;
}

const VIEWS: {value: View;label: string;}[] = [
{ value: 'stock', label: 'Stock on hand' },
{ value: 'low', label: 'Low stock' },
{ value: 'out', label: 'Out of stock' },
{ value: 'valuation', label: 'Valuation' },
{ value: 'fast', label: 'Fast movers' },
{ value: 'slow', label: 'Slow movers' }];


export function InventoryReportPage() {
  const toast = useToast();
  const [view, setView] = useState<View>('stock');
  const [exportOpen, setExportOpen] = useState(false);

  const { data, loading, error, reload } = useAsync(
    () => reportsService.inventoryReport(view) as Promise<Row[]>,
    [view]
  );
  const rows = data ?? [];

  const totals = useMemo(
    () => ({
      cost: rows.reduce((s, r) => s + r.costValue, 0),
      retail: rows.reduce((s, r) => s + r.retailValue, 0),
      units: rows.reduce((s, r) => s + r.stock, 0)
    }),
    [rows]
  );

  const columns: DataTableColumn<Row>[] = [
  {
    id: 'name',
    label: 'Product',
    sortValue: (r) => r.name,
    render: (r) =>
    <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" fontWeight={600} noWrap>
            {r.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {r.sku} · {r.category}
          </Typography>
        </Box>

  },
  { id: 'stock', label: 'On hand', align: 'right', sortValue: (r) => r.stock, render: (r) => `${formatNumber(r.stock)} ${r.unit}` },
  { id: 'reserved', label: 'Reserved', align: 'right', optional: true, render: (r) => formatNumber(r.reserved) },
  { id: 'available', label: 'Available', align: 'right', sortValue: (r) => r.available, render: (r) => formatNumber(r.available) },
  { id: 'reorder', label: 'Reorder level', align: 'right', optional: true, render: (r) => formatNumber(r.reorderLevel) },
  { id: 'sold', label: 'Units sold', align: 'right', sortValue: (r) => r.sold, render: (r) => formatNumber(r.sold) },
  { id: 'cost', label: 'Cost value', align: 'right', sortValue: (r) => r.costValue, render: (r) => formatMoney(r.costValue) },
  { id: 'retail', label: 'Retail value', align: 'right', optional: true, render: (r) => formatMoney(r.retailValue) },
  {
    id: 'status',
    label: 'Stock status',
    render: (r) =>
    <StatusChip status={r.stock <= 0 ? 'out_of_stock' : r.stock <= r.reorderLevel ? 'low_stock' : 'in_stock'} />

  }];


  return (
    <>
      <PageHeader
        title="Inventory report"
        description="Stock levels, valuation and movement performance across the catalogue."
        crumbs={[{ label: 'Reports', to: '/reports' }, { label: 'Inventory' }]}
        actions={
        <Button startIcon={<FileDownloadOutlinedIcon fontSize="small" />} variant="contained" onClick={() => setExportOpen(true)}>
            Export
          </Button>
        } />
      

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2, mb: 2 }}>
        {[
        { label: 'Units in view', value: formatNumber(totals.units) },
        { label: 'Stock at cost', value: formatMoney(totals.cost) },
        { label: 'Stock at retail', value: formatMoney(totals.retail) }].
        map((card) =>
        <Card key={card.label}>
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                {card.label}
              </Typography>
              <Typography variant="h3">{card.value}</Typography>
            </CardContent>
          </Card>
        )}
      </Box>

      <Tabs
        value={view}
        onChange={(_, value: View) => setView(value)}
        variant="scrollable"
        allowScrollButtonsMobile
        sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        
        {VIEWS.map((option) =>
        <Tab key={option.value} value={option.value} label={option.label} />
        )}
      </Tabs>

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={reload}
        rowLabel="products"
        initialSort={{ columnId: 'cost', direction: 'desc' }}
        emptyTitle="Nothing to report"
        emptyDescription="No products match this view right now." />
      

      <ExportDialog
        open={exportOpen}
        title="Export inventory report"
        rowCount={rows.length}
        onClose={() => setExportOpen(false)}
        onExport={({ format }) => {
          exportRows(
            'inventory-report',
            rows,
            [
            { header: 'Product', value: (r) => r.name },
            { header: 'SKU', value: (r) => r.sku },
            { header: 'Category', value: (r) => r.category },
            { header: 'On hand', value: (r) => r.stock },
            { header: 'Available', value: (r) => r.available },
            { header: 'Units sold', value: (r) => r.sold },
            { header: 'Cost value', value: (r) => r.costValue },
            { header: 'Retail value', value: (r) => r.retailValue }],

            format
          );
          toast.success('Export ready', 'Your inventory report has been downloaded.');
        }} />
      
    </>);

}