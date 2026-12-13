import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { StatusChip } from '../../components/common/StatusChip';
import { ErrorState } from '../../components/common/ErrorState';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { partiesService } from '../../services/partiesService';
import { opsService } from '../../services/opsService';
import { catalogService } from '../../services/catalogService';
import { formatMoney } from '../../utils/currency';
import { formatDate } from '../../utils/datetime';
import type { Purchase } from '../../types/domain';

export function SupplierDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const supplierState = useAsync(() => partiesService.getSupplier(id), [id]);
  const purchaseState = useAsync(() => opsService.listPurchases({ supplierId: id }), [id]);
  const productState = useAsync(() => catalogService.listProducts({ supplierId: id }), [id]);

  const supplier = supplierState.data;

  if (supplierState.error) {
    return <ErrorState message={supplierState.error} onRetry={supplierState.reload} />;
  }

  const columns: DataTableColumn<Purchase>[] = [
  { id: 'no', label: 'Purchase', sortValue: (r) => r.purchaseNo, render: (r) => r.purchaseNo },
  { id: 'invoice', label: 'Supplier invoice', render: (r) => r.supplierInvoiceNo },
  { id: 'date', label: 'Date', sortValue: (r) => r.createdAt, render: (r) => formatDate(r.createdAt) },
  { id: 'total', label: 'Total', align: 'right', sortValue: (r) => r.total, render: (r) => formatMoney(r.total) },
  { id: 'paid', label: 'Paid', align: 'right', render: (r) => formatMoney(r.paid) },
  { id: 'due', label: 'Due', align: 'right', render: (r) => formatMoney(r.due) },
  { id: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> }];


  const facts = supplier ?
  [
  { label: 'Contact', value: supplier.name },
  { label: 'Phone', value: supplier.phone },
  { label: 'Email', value: supplier.email || '—' },
  { label: 'Address', value: supplier.address },
  { label: 'Tax number', value: supplier.taxNumber },
  { label: 'Opening balance', value: formatMoney(supplier.openingBalance) }] :

  [];

  return (
    <>
      <PageHeader
        title={supplier?.company ?? 'Supplier'}
        description={supplier ? `${supplier.name} · ${supplier.phone}` : undefined}
        crumbs={[{ label: 'Suppliers', to: '/suppliers' }, { label: supplier?.company ?? 'Loading' }]} />
      

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '340px 1fr' }, gap: 2 }}>
        <Stack spacing={2}>
          <SectionCard title="Supplier details">
            {supplierState.loading ?
            <Stack spacing={1}>
                {[0, 1, 2, 3].map((i) =>
              <Skeleton key={i} variant="text" />
              )}
              </Stack> :

            <Stack spacing={1}>
                {facts.map((fact) =>
              <Stack key={fact.label} direction="row" justifyContent="space-between" spacing={2}>
                    <Typography variant="body2" color="text.secondary">
                      {fact.label}
                    </Typography>
                    <Typography variant="body2" fontWeight={600} sx={{ textAlign: 'right' }}>
                      {fact.value}
                    </Typography>
                  </Stack>
              )}
              </Stack>
            }
          </SectionCard>

          <Card>
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                Outstanding balance
              </Typography>
              <Typography variant="h2" color={supplier && supplier.outstanding > 0 ? 'warning.main' : 'text.primary'}>
                {formatMoney(supplier?.outstanding ?? 0)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Lifetime purchases {formatMoney(supplier?.totalPurchases ?? 0)}
              </Typography>
            </CardContent>
          </Card>

          <SectionCard title="Products supplied" subheader={`${productState.data?.length ?? 0} item(s)`}>
            <Stack spacing={0.75}>
              {(productState.data ?? []).slice(0, 8).map((product) =>
              <Stack key={product.id} direction="row" justifyContent="space-between" spacing={1}>
                  <Typography variant="body2" noWrap>
                    {product.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {formatMoney(product.costPrice)}
                  </Typography>
                </Stack>
              )}
              {!productState.loading && (productState.data ?? []).length === 0 &&
              <Typography variant="body2" color="text.secondary">
                  No products are linked to this supplier yet.
                </Typography>
              }
            </Stack>
          </SectionCard>
        </Stack>

        <DataTable
          columns={columns}
          rows={purchaseState.data ?? []}
          getRowId={(row) => row.id}
          loading={purchaseState.loading}
          error={purchaseState.error}
          onRetry={purchaseState.reload}
          rowLabel="purchases"
          onRowClick={(row) => navigate(`/purchases/${row.id}`)}
          emptyTitle="No purchases recorded"
          emptyDescription="Purchase orders raised against this supplier will appear here." />
        
      </Box>
    </>);

}