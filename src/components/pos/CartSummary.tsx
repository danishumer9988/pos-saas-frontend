import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { formatMoney } from '../../utils/currency';
import type { CartTotals } from '../../utils/cartMath';

interface CartSummaryProps {
  totals: CartTotals;
}

function Row({ label, value, muted }: {label: string;value: string;muted?: boolean;}) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2}>
      <Typography variant="body2" color={muted ? 'text.secondary' : 'text.primary'}>
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={600} sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </Typography>
    </Stack>);

}

export function CartSummary({ totals }: CartSummaryProps) {
  return (
    <Box sx={{ px: 1.5, pt: 1.5 }}>
      <Stack spacing={0.5}>
        <Row label={`Subtotal (${totals.quantity} item${totals.quantity === 1 ? '' : 's'})`} value={formatMoney(totals.subtotal)} muted />
        <Row label="Discount" value={totals.discount > 0 ? `− ${formatMoney(totals.discount)}` : formatMoney(0)} muted />
        <Row label="Tax" value={formatMoney(totals.tax)} muted />
      </Stack>
      <Divider sx={{ my: 1 }} />
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" spacing={2}>
        <Typography variant="subtitle1">Total</Typography>
        <Typography variant="h2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {formatMoney(totals.total)}
        </Typography>
      </Stack>
    </Box>);

}