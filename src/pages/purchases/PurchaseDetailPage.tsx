import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import { useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { StatusChip } from '../../components/common/StatusChip';
import { ErrorState } from '../../components/common/ErrorState';
import { useAsync } from '../../hooks/useAsync';
import { opsService } from '../../services/opsService';
import { formatMoney } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';

export function PurchaseDetailPage() {
  const { id = '' } = useParams();
  const { data, loading, error, reload } = useAsync(() => opsService.getPurchase(id), [id]);

  if (loading) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', flex: 1, minHeight: 240 }}>
        <CircularProgress size={26} />
      </Box>);

  }
  if (error || !data) return <ErrorState message={error ?? 'This purchase could not be loaded.'} onRetry={reload} />;

  return (
    <>
      <PageHeader
        title={data.purchaseNo}
        description={`${data.supplierName} · supplier invoice ${data.supplierInvoiceNo}`}
        crumbs={[{ label: 'Purchases', to: '/purchases' }, { label: data.purchaseNo }]}
        actions={
        <Button
          onClick={() => window.print()}
          startIcon={<PrintOutlinedIcon fontSize="small" />}
          variant="outlined"
          color="inherit">
          
            Print
          </Button>
        } />
      

      <Stack spacing={2}>
        <SectionCard title="Purchase information">
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2 }}>
            {[
            { label: 'Receive status', value: <StatusChip status={data.status} /> },
            { label: 'Date', value: formatDateTime(data.createdAt) },
            { label: 'Payment method', value: data.paymentMethod.toUpperCase() },
            { label: 'Lines', value: `${data.lines.length} product(s)` }].
            map((item) =>
            <Box key={item.label}>
                <Typography variant="caption" color="text.secondary" display="block">
                  {item.label}
                </Typography>
                <Typography variant="body2" fontWeight={600} component="div">
                  {item.value}
                </Typography>
              </Box>
            )}
          </Box>
        </SectionCard>

        <SectionCard title="Items received" disablePadding>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Product</TableCell>
                <TableCell>SKU</TableCell>
                <TableCell align="right">Quantity</TableCell>
                <TableCell align="right">Unit cost</TableCell>
                <TableCell align="right">Discount</TableCell>
                <TableCell align="right">Tax</TableCell>
                <TableCell align="right">Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.lines.map((line: any) =>
              <TableRow key={line.productId}>
                  <TableCell>{line.name}</TableCell>
                  <TableCell>{line.sku}</TableCell>
                  <TableCell align="right">{line.quantity}</TableCell>
                  <TableCell align="right">{formatMoney(line.cost)}</TableCell>
                  <TableCell align="right">{formatMoney(line.discount)}</TableCell>
                  <TableCell align="right">{line.taxRate}%</TableCell>
                  <TableCell align="right">{formatMoney(line.total)}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </SectionCard>

        <SectionCard title="Payment summary" sx={{ maxWidth: 420 }}>
          <Stack spacing={0.75}>
            {[
            ['Subtotal', data.subtotal],
            ['Discount', -data.discount],
            ['Tax', data.tax]].
            map(([label, value]) =>
            <Stack key={label as string} direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  {label as string}
                </Typography>
                <Typography variant="body2">{formatMoney(value as number)}</Typography>
              </Stack>
            )}
            <Divider sx={{ my: 0.75 }} />
            <Stack direction="row" justifyContent="space-between" alignItems="baseline">
              <Typography variant="subtitle2">Total</Typography>
              <Typography variant="h3">{formatMoney(data.total)}</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">
                Paid
              </Typography>
              <Typography variant="body2">{formatMoney(data.paid)}</Typography>
            </Stack>
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">
                Balance due
              </Typography>
              <Typography variant="body2" fontWeight={700} color={data.due > 0 ? 'warning.main' : 'success.main'}>
                {formatMoney(data.due)}
              </Typography>
            </Stack>
          </Stack>
        </SectionCard>
      </Stack>
    </>);

}