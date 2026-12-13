import React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusChip } from '../../components/common/StatusChip';
import { ErrorState } from '../../components/common/ErrorState';
import { useAsync } from '../../hooks/useAsync';
import { salesService } from '../../services/salesService';
import { useSettings } from '../../contexts/SettingsContext';
import { useAuth } from '../../contexts/AuthContext';
import { formatMoney } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';

function Field({ label, value }: {label: string;value: React.ReactNode;}) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={600}>
        {value}
      </Typography>
    </Box>);

}

export function InvoiceDetailPage() {
  const { id = '' } = useParams();
  const { settings } = useSettings();
  const { can } = useAuth();
  const sale = useAsync(() => salesService.getSale(id), [id]);

  if (sale.error) return <ErrorState message={sale.error} onRetry={sale.reload} />;
  if (sale.loading || !sale.data) return <Skeleton variant="rounded" height={420} />;

  const row = sale.data;

  return (
    <Box>
      <PageHeader
        title={row.invoiceNo}
        description={`${row.customerName} · ${formatDateTime(row.createdAt)}`}
        crumbs={[{ label: 'Sales', to: '/sales' }, { label: row.invoiceNo }]}
        actions={
        <>
            <Button
            startIcon={<DownloadOutlinedIcon fontSize="small" />}
            variant="outlined"
            color="inherit"
            onClick={() => window.print()}>
            
              Print / Save PDF
            </Button>
            {can('sales', 'refund') &&
          <Button component={RouterLink} to="/sales/returns/new" variant="contained">
                Start return
              </Button>
          }
          </>
        } />
      

      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }} className="print-only-area">
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2}>
          <Box>
            <Typography variant="h3">{settings.business.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {settings.business.address}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {settings.business.phone}
            </Typography>
          </Box>
          <Box sx={{ textAlign: { sm: 'right' } }}>
            <StatusChip status={row.status} size="medium" />
            <Typography variant="h2" sx={{ mt: 1 }}>
              {formatMoney(row.total)}
            </Typography>
          </Box>
        </Stack>

        <Divider sx={{ my: 2.5 }} />

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2 }}>
          <Field label="Invoice number" value={row.invoiceNo} />
          <Field label="Date & time" value={formatDateTime(row.createdAt)} />
          <Field label="Cashier" value={row.cashierName} />
          <Field
            label="Customer"
            value={
            row.customerId ?
            <Box component={RouterLink} to={`/customers/${row.customerId}`} sx={{ color: 'primary.main', textDecoration: 'none' }}>
                  {row.customerName}
                </Box> :

            row.customerName

            } />
          
        </Box>

        <Divider sx={{ my: 2.5 }} />

        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Product</TableCell>
              <TableCell>SKU</TableCell>
              <TableCell align="right">Qty</TableCell>
              <TableCell align="right">Price</TableCell>
              <TableCell align="right">Discount</TableCell>
              <TableCell align="right">Tax</TableCell>
              <TableCell align="right">Total</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {row.lines.map((line, index) =>
            <TableRow key={`${line.sku}-${index}`}>
                <TableCell>{line.name}</TableCell>
                <TableCell>{line.sku}</TableCell>
                <TableCell align="right">{line.quantity}</TableCell>
                <TableCell align="right">{formatMoney(line.unitPrice)}</TableCell>
                <TableCell align="right">{line.discount > 0 ? `− ${formatMoney(line.discount)}` : '—'}</TableCell>
                <TableCell align="right">{formatMoney(line.taxAmount)}</TableCell>
                <TableCell align="right">
                  <Typography variant="body2" fontWeight={700}>
                    {formatMoney(line.total)}
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ mt: 3 }} justifyContent="space-between">
          <Box sx={{ maxWidth: 360 }}>
            <Typography variant="subtitle2" gutterBottom>
              Payment
            </Typography>
            <Stack spacing={0.5}>
              {row.payments.map((payment, index) =>
              <Stack key={index} direction="row" justifyContent="space-between" spacing={4}>
                  <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                    {payment.method.replace('_', ' ')}
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {formatMoney(payment.amount)}
                  </Typography>
                </Stack>
              )}
              <Divider sx={{ my: 0.5 }} />
              <Stack direction="row" justifyContent="space-between" spacing={4}>
                <Typography variant="body2" color="text.secondary">
                  Paid
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {formatMoney(row.paid)}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between" spacing={4}>
                <Typography variant="body2" color="text.secondary">
                  Remaining
                </Typography>
                <Typography variant="body2" fontWeight={600} color={row.due > 0 ? 'warning.main' : 'text.primary'}>
                  {formatMoney(row.due)}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between" spacing={4}>
                <Typography variant="body2" color="text.secondary">
                  Change given
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {formatMoney(row.change)}
                </Typography>
              </Stack>
            </Stack>
          </Box>

          <Box sx={{ minWidth: 260 }}>
            <Stack spacing={0.5}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Subtotal
                </Typography>
                <Typography variant="body2">{formatMoney(row.subtotal)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Discount
                </Typography>
                <Typography variant="body2">− {formatMoney(row.discount)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Tax
                </Typography>
                <Typography variant="body2">{formatMoney(row.tax)}</Typography>
              </Stack>
              <Divider sx={{ my: 0.5 }} />
              <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                <Typography variant="subtitle1">Total</Typography>
                <Typography variant="h3">{formatMoney(row.total)}</Typography>
              </Stack>
            </Stack>
          </Box>
        </Stack>

        <Typography variant="caption" color="text.secondary" sx={{ mt: 3, display: 'block' }}>
          {settings.receipt.terms}
        </Typography>
      </Paper>
    </Box>);

}