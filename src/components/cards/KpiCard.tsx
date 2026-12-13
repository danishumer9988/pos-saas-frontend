import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import { Sparkline } from '../charts/Sparkline';
import { formatMoney, formatNumber, formatPercent } from '../../utils/currency';

interface KpiCardProps {
  label: string;
  value: number;
  previous: number;
  format: 'money' | 'number';
  trend: number[];
  hint?: string;
  /** Some KPIs are better when they fall (expenses, low stock). */
  inverse?: boolean;
  loading?: boolean;
}

export function KpiCard({
  label,
  value,
  previous,
  format,
  trend,
  hint,
  inverse = false,
  loading = false
}: KpiCardProps) {
  if (loading) {
    return (
      <Card>
        <CardContent>
          <Skeleton variant="text" width="60%" />
          <Skeleton variant="text" width="45%" height={34} />
          <Skeleton variant="rectangular" height={26} sx={{ mt: 1, borderRadius: 1 }} />
        </CardContent>
      </Card>);

  }

  const delta = previous === 0 ? value === 0 ? 0 : 100 : (value - previous) / Math.abs(previous) * 100;
  const rising = delta >= 0;
  const good = inverse ? !rising : rising;
  const display = format === 'money' ? formatMoney(value) : formatNumber(value);

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ pb: '12px !important' }}>
        <Typography variant="caption" color="text.secondary" noWrap title={label}>
          {label}
        </Typography>
        <Typography variant="h3" sx={{ mt: 0.25, fontVariantNumeric: 'tabular-nums' }} noWrap title={display}>
          {display}
        </Typography>
        <Stack direction="row" alignItems="flex-end" justifyContent="space-between" spacing={1} sx={{ mt: 0.75 }}>
          <Stack spacing={0.25} sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={0.25} alignItems="center">
              {rising ?
              <ArrowUpwardIcon sx={{ fontSize: 14, color: good ? 'success.main' : 'error.main' }} /> :

              <ArrowDownwardIcon sx={{ fontSize: 14, color: good ? 'success.main' : 'error.main' }} />
              }
              <Typography variant="caption" fontWeight={700} color={good ? 'success.main' : 'error.main'}>
                {formatPercent(delta)}
              </Typography>
            </Stack>
            {hint &&
            <Typography variant="caption" color="text.secondary" noWrap>
                {hint}
              </Typography>
            }
          </Stack>
          <Sparkline values={trend} positive={good} />
        </Stack>
      </CardContent>
    </Card>);

}