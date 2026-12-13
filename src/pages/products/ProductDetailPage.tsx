import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { StatusChip } from '../../components/common/StatusChip';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { catalogService } from '../../services/catalogService';
import { salesService } from '../../services/salesService';
import { formatMoney, formatNumber } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';
import { stockStatus } from '../../data/catalog';
import { useAuth } from '../../contexts/AuthContext';
import type { StockMovement } from '../../types/domain';

function Metric({ label, value, tone }: {label: string;value: string;tone?: 'warning' | 'success';}) {
  return (
    <Box sx={{ p: 1.75, borderRadius: 2, border: 1, borderColor: 'divider', minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" noWrap>
        {label}
      </Typography>
      <Typography variant="h4" color={tone ? `${tone}.main` : 'text.primary'} noWrap>
        {value}
      </Typography>
    </Box>);

}

export function ProductDetailPage() {
  const { id = '' } = useParams();
  const { can } = useAuth();
  const [tab, setTab] = useState(0);

  const product = useAsync(() => catalogService.getProduct(id), [id]);
  const movements = useAsync(() => catalogService.listMovements({ productId: id }), [id]);
  const sales = useAsync(() => salesService.listSales({}), []);

  if (product.error) return <ErrorState message={product.error} onRetry={product.reload} />;
  if (product.loading || !product.data) {
    return (
      <Stack spacing={2}>
        <Skeleton variant="text" width={280} height={40} />
        <Skeleton variant="rounded" height={180} />
        <Skeleton variant="rounded" height={280} />
      </Stack>);

  }

  const row = product.data;
  const relatedSales = (sales.data ?? []).filter((sale) => sale.lines.some((line) => line.productId === id));
  const soldQty = relatedSales.reduce(
    (sum, sale) => sum + sale.lines.filter((l) => l.productId === id).reduce((s, l) => s + l.quantity, 0),
    0
  );
  const revenue = relatedSales.reduce(
    (sum, sale) => sum + sale.lines.filter((l) => l.productId === id).reduce((s, l) => s + l.total, 0),
    0
  );

  const movementColumns: DataTableColumn<StockMovement>[] = [
  { id: 'date', label: 'Date', sortValue: (r) => r.createdAt, render: (r) => formatDateTime(r.createdAt) },
  { id: 'type', label: 'Type', render: (r) => <StatusChip status={r.type === 'sale' ? 'processing' : 'completed'} label={r.type.replace('_', ' ')} /> },
  { id: 'reference', label: 'Reference', render: (r) => r.reference },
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
  { id: 'user', label: 'By', optional: true, render: (r) => r.userName }];


  return (
    <Box>
      <PageHeader
        title={row.name}
        description={`${row.sku} · ${row.categoryName} · ${row.brandName}`}
        crumbs={[{ label: 'Products', to: '/products' }, { label: row.name }]}
        actions={
        <>
            <Button component={RouterLink} to="/inventory/adjustments" variant="outlined" color="inherit">
              Adjust stock
            </Button>
            {can('products', 'edit') &&
          <Button component={RouterLink} to={`/products/${row.id}/edit`} variant="contained">
                Edit product
              </Button>
          }
          </>
        } />
      

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '320px 1fr' }, gap: 2, mb: 2 }}>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Box
            component="img"
            src={row.imageUrl}
            alt={row.name}
            sx={{ width: '100%', height: 210, objectFit: 'cover', borderRadius: 2, mb: 1.5 }} />
          
          <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap' }} useFlexGap>
            <StatusChip status={stockStatus(row)} />
            <Chip size="small" variant="outlined" label={`${row.taxRate}% ${row.taxCategory}`} />
            {row.hasVariants && <Chip size="small" variant="outlined" label={`${row.variants.length} variants`} />}
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
            {row.description}
          </Typography>
        </Paper>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(3, 1fr)' }, gap: 1.5, alignContent: 'start' }}>
          <Metric label="On hand" value={`${row.stock} ${row.unit.toLowerCase()}`} tone={row.stock <= row.reorderLevel ? 'warning' : undefined} />
          <Metric label="Reserved" value={formatNumber(row.reserved)} />
          <Metric label="Available" value={formatNumber(Math.max(row.stock - row.reserved, 0))} />
          <Metric label="Cost price" value={formatMoney(row.costPrice)} />
          <Metric label="Sale price" value={formatMoney(row.salePrice)} tone="success" />
          <Metric label="Wholesale" value={formatMoney(row.wholesalePrice)} />
          <Metric label="Units sold" value={formatNumber(soldQty)} />
          <Metric label="Revenue generated" value={formatMoney(revenue)} />
          <Metric label="Stock value at cost" value={formatMoney(row.stock * row.costPrice)} />
        </Box>
      </Box>

      <Paper variant="outlined" sx={{ mb: 2 }}>
        <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto">
          <Tab label="Stock movements" />
          <Tab label="Sales history" />
          <Tab label="Variants" />
          <Tab label="Supplier & rules" />
        </Tabs>
        <Divider />
        <Box sx={{ p: tab === 0 ? 0 : 2 }}>
          {tab === 0 &&
          <DataTable
            columns={movementColumns}
            rows={movements.data ?? []}
            getRowId={(r) => r.id}
            loading={movements.loading}
            error={movements.error}
            onRetry={movements.reload}
            rowLabel="movements"
            initialSort={{ columnId: 'date', direction: 'desc' }}
            emptyTitle="No stock movements yet"
            emptyDescription="Sales, purchases and adjustments will appear here." />

          }

          {tab === 1 &&
          <Stack divider={<Divider />}>
              {relatedSales.slice(0, 12).map((sale) =>
            <Stack key={sale.id} direction="row" spacing={2} alignItems="center" sx={{ py: 1.1 }}>
                  <Typography
                component={RouterLink}
                to={`/sales/${sale.id}`}
                variant="body2"
                fontWeight={700}
                sx={{ width: 116, color: 'primary.main', textDecoration: 'none' }}>
                
                    {sale.invoiceNo}
                  </Typography>
                  <Typography variant="body2" sx={{ flex: 1 }} noWrap>
                    {sale.customerName}
                  </Typography>
                  <Typography variant="body2">
                    {sale.lines.filter((l) => l.productId === id).reduce((s, l) => s + l.quantity, 0)} ×
                  </Typography>
                  <Typography variant="body2" fontWeight={700} sx={{ width: 110, textAlign: 'right' }}>
                    {formatMoney(sale.lines.filter((l) => l.productId === id).reduce((s, l) => s + l.total, 0))}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ width: 150 }} noWrap>
                    {formatDateTime(sale.createdAt)}
                  </Typography>
                </Stack>
            )}
              {relatedSales.length === 0 && <EmptyState compact title="This product has not sold yet" />}
            </Stack>
          }

          {tab === 2 && (
          row.variants.length === 0 ?
          <EmptyState
            compact
            title="No variants configured"
            description="Enable variants on the edit screen to sell this product in multiple sizes or pack sizes." /> :


          <Stack divider={<Divider />}>
                {row.variants.map((variant) =>
            <Stack key={variant.id} direction="row" spacing={2} alignItems="center" sx={{ py: 1.1 }}>
                    <Typography variant="body2" fontWeight={700} sx={{ width: 90 }}>
                      {variant.label}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }} noWrap>
                      {variant.sku} · {variant.barcode}
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {formatMoney(variant.price)}
                    </Typography>
                    <StatusChip
                status={variant.stock <= 0 ? 'out_of_stock' : 'in_stock'}
                label={`${variant.stock} in stock`} />
              
                  </Stack>
            )}
              </Stack>)
          }

          {tab === 3 &&
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <SectionCard title="Stock rules">
                <Stack spacing={1}>
                  {[
                ['Minimum stock', formatNumber(row.minimumStock)],
                ['Maximum stock', formatNumber(row.maximumStock)],
                ['Reorder level', formatNumber(row.reorderLevel)],
                ['Expiry tracked', row.expiryDate ? row.expiryDate : 'Not tracked']].
                map(([label, value]) =>
                <Stack key={label} direction="row" justifyContent="space-between">
                      <Typography variant="body2" color="text.secondary">
                        {label}
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {value}
                      </Typography>
                    </Stack>
                )}
                </Stack>
              </SectionCard>
              <SectionCard title="Supplier">
                <Stack spacing={1}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      Supplier SKU
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {row.supplierSku || '—'}
                    </Typography>
                  </Stack>
                  <Button component={RouterLink} to={`/suppliers/${row.supplierId}`} size="small" sx={{ alignSelf: 'flex-start' }}>
                    View supplier
                  </Button>
                </Stack>
              </SectionCard>
            </Box>
          }
        </Box>
      </Paper>
    </Box>);

}