import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { formatMoney } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';
import type { AppSettings, Sale } from '../../types/domain';

interface ReceiptPreviewProps {
  sale: Sale;
  settings: AppSettings;
}

const WIDTHS: Record<AppSettings['receipt']['paperSize'], number> = { '58mm': 220, '80mm': 300, A4: 520 };

export function ReceiptPreview({ sale, settings }: ReceiptPreviewProps) {
  const { receipt, business } = settings;

  return (
    <Box
      className="print-only-area"
      sx={{
        width: WIDTHS[receipt.paperSize],
        maxWidth: '100%',
        mx: 'auto',
        p: 2,
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: 'background.paper',
        fontFamily: '"Roboto Mono", monospace',
        fontSize: '0.6875rem'
      }}>
      
      <Stack spacing={0.25} alignItems="center" sx={{ textAlign: 'center' }}>
        {receipt.showLogo &&
        <Typography sx={{ fontFamily: 'inherit', fontWeight: 700, fontSize: '0.875rem' }}>
            {business.logoText}
          </Typography>
        }
        <Typography sx={{ fontFamily: 'inherit', fontWeight: 700 }}>{receipt.header}</Typography>
        <Typography sx={{ fontFamily: 'inherit' }}>{business.address}</Typography>
        <Typography sx={{ fontFamily: 'inherit' }}>{business.phone}</Typography>
      </Stack>

      <Divider sx={{ my: 1, borderStyle: 'dashed' }} />

      <Stack spacing={0.25}>
        <Typography sx={{ fontFamily: 'inherit' }}>Invoice: {sale.invoiceNo}</Typography>
        <Typography sx={{ fontFamily: 'inherit' }}>{formatDateTime(sale.createdAt)}</Typography>
        <Typography sx={{ fontFamily: 'inherit' }}>Cashier: {sale.cashierName}</Typography>
        {receipt.showCustomer &&
        <Typography sx={{ fontFamily: 'inherit' }}>Customer: {sale.customerName}</Typography>
        }
      </Stack>

      <Divider sx={{ my: 1, borderStyle: 'dashed' }} />

      <Stack spacing={0.5}>
        {sale.lines.map((line, index) =>
        <Box key={`${line.sku}-${index}`}>
            <Typography sx={{ fontFamily: 'inherit' }}>{line.name}</Typography>
            <Stack direction="row" justifyContent="space-between">
              <Typography sx={{ fontFamily: 'inherit' }}>
                {line.quantity} × {formatMoney(line.unitPrice, { withSymbol: false })}
              </Typography>
              <Typography sx={{ fontFamily: 'inherit' }}>
                {formatMoney(line.total, { withSymbol: false })}
              </Typography>
            </Stack>
          </Box>
        )}
      </Stack>

      <Divider sx={{ my: 1, borderStyle: 'dashed' }} />

      <Stack spacing={0.25}>
        {([
          ['Subtotal', sale.subtotal],
          ['Discount', -sale.discount],
          ...(receipt.showTaxInfo ? [['Tax', sale.tax] as [string, number]] : [])
        ] as Array<[string, number]>).map(([label, value]) => (
          <Stack key={label} direction="row" justifyContent="space-between">
            <Typography sx={{ fontFamily: 'inherit' }}>{label}</Typography>
            <Typography sx={{ fontFamily: 'inherit' }}>{formatMoney(value)}</Typography>
          </Stack>
        ))}
        <Stack direction="row" justifyContent="space-between">
          <Typography sx={{ fontFamily: 'inherit', fontWeight: 700 }}>TOTAL</Typography>
          <Typography sx={{ fontFamily: 'inherit', fontWeight: 700 }}>{formatMoney(sale.total)}</Typography>
        </Stack>
        {sale.payments.map((payment, index) =>
        <Stack key={index} direction="row" justifyContent="space-between">
            <Typography sx={{ fontFamily: 'inherit' }}>{payment.method.toUpperCase()}</Typography>
            <Typography sx={{ fontFamily: 'inherit' }}>{formatMoney(payment.amount)}</Typography>
          </Stack>
        )}
        {sale.change > 0 &&
        <Stack direction="row" justifyContent="space-between">
            <Typography sx={{ fontFamily: 'inherit' }}>CHANGE</Typography>
            <Typography sx={{ fontFamily: 'inherit' }}>{formatMoney(sale.change)}</Typography>
          </Stack>
        }
      </Stack>

      <Divider sx={{ my: 1, borderStyle: 'dashed' }} />
      <Typography sx={{ fontFamily: 'inherit', textAlign: 'center' }}>{receipt.footer}</Typography>
      <Typography sx={{ fontFamily: 'inherit', textAlign: 'center', mt: 0.5, opacity: 0.8 }}>
        {receipt.terms}
      </Typography>
    </Box>);

}