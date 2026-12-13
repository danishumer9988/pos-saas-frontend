import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { Link as RouterLink } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis } from 'recharts';
import { PageHeader } from '../components/common/PageHeader';
import { SectionCard } from '../components/common/SectionCard';
import { KpiCard } from '../components/cards/KpiCard';
import { StatusChip } from '../components/common/StatusChip';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';
import { useAsync } from '../hooks/useAsync';
import { reportsService, type RangeKey } from '../services/reportsService';
import { formatCompactMoney, formatMoney, formatNumber } from '../utils/currency';
import { formatDateTime } from '../utils/datetime';
import { CHART_COLORS_DARK, CHART_COLORS_LIGHT } from '../theme/theme';

const RANGES: {value: RangeKey;label: string;}[] = [
{ value: 'today', label: 'Today' },
{ value: '7d', label: '7 days' },
{ value: '30d', label: '30 days' },
{ value: '12m', label: '12 months' }];

const INVERSE_KPIS = ['expenses', 'low_stock', 'pending_orders'];

export function DashboardPage() {
  const theme = useTheme();
  const palette = theme.palette.mode === 'dark' ? CHART_COLORS_DARK : CHART_COLORS_LIGHT;
  const [range, setRange] = useState<RangeKey>('7d');

  const { data, loading, error, reload } = useAsync(
    () => reportsService.getDashboard(range),
    [range]
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <PageHeader
        title="Dashboard"
        description={"Your shop performance at a glance."}
        actions={
        <>
            <Button component={RouterLink} to="/pos" variant="contained">
              Open POS
            </Button>
            <Button component={RouterLink} to="/reports" variant="outlined" color="inherit">
              Reports centre
            </Button>
          </>
        } />
      
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <Stack spacing={2.5} sx={{ flex: 1 }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
              gap: 1.5
            }}>
            {(data?.kpis ?? Array.from({ length: 9 })).map((kpi, index) =>
            kpi ?
            <KpiCard
              key={kpi.key}
              label={kpi.label}
              value={kpi.value}
              previous={kpi.previous}
              format={kpi.format}
              trend={kpi.trend}
              hint={kpi.hint}
              inverse={INVERSE_KPIS.includes(kpi.key)} /> :
            <KpiCard
              key={index}
              loading
              label=""
              value={0}
              previous={0}
              format="money"
              trend={[]} />
            )}
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' }, gap: 2 }}>
            <SectionCard
              title="Sales overview"
              subheader="Revenue and transaction volume"
              action={
              <Tabs value={range} onChange={(_, value: RangeKey) => setRange(value)} sx={{ minHeight: 36 }}>
                  {RANGES.map((option) =>
                <Tab
                  key={option.value}
                  value={option.value}
                  label={option.label}
                  sx={{ minHeight: 36, py: 0, fontSize: '0.75rem' }} />
                )}
                </Tabs>
              }>
              
              {loading ?
              <Skeleton variant="rounded" height={260} /> :
              <Box sx={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  {/* Added barCategoryGap to prevent the giant bar issue */}
                  <BarChart data={data?.salesSeries ?? []} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="24">
                    <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: theme.palette.text.secondary }} stroke={theme.palette.divider} />
                    <YAxis tickFormatter={(value) => formatCompactMoney(Number(value))} tick={{ fontSize: 11, fill: theme.palette.text.secondary }} stroke={theme.palette.divider} width={72} />
                    <ChartTooltip
                      formatter={(value: number, name) => name === 'revenue' ? formatMoney(value) : formatNumber(value)}
                      contentStyle={{ background: theme.palette.background.paper, border: `1px solid ${theme.palette.divider}`, borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="revenue" fill={palette[0]} radius={[4, 4, 0, 0]} maxBarSize={50} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
              }
            </SectionCard>

            <SectionCard title="Sales by category" subheader="Share of revenue in range">
              {loading ?
              <Skeleton variant="rounded" height={260} /> :
              (data?.categoryBreakdown ?? []).length === 0 ?
              <EmptyState compact title="No sales in this range" /> :
              <Box sx={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data?.categoryBreakdown ?? []} dataKey="value" nameKey="name" innerRadius={54} outerRadius={88} paddingAngle={2}>
                      {(data?.categoryBreakdown ?? []).map((entry, index) =>
                      <Cell key={entry.name} fill={palette[index % palette.length]} />
                      )}
                    </Pie>
                    <ChartTooltip
                      formatter={(value: number) => formatMoney(value)}
                      contentStyle={{ background: theme.palette.background.paper, border: `1px solid ${theme.palette.divider}`, borderRadius: 8, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
              }
            </SectionCard>
          </Box>

          {/* 4 columns to fill the space with more useful info */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', xl: 'repeat(4, 1fr)' }, gap: 2 }}>
            <SectionCard title="Top products" subheader="By revenue in range" disablePadding>
              <Stack divider={<Divider />}>
                {!loading &&
                (data?.topProducts ?? []).slice(0, 4).map((product, index) =>
                <Stack key={product.sku} direction="row" spacing={1.5} alignItems="center" sx={{ px: 2, py: 1.25 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ width: 16 }}>{index + 1}</Typography>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" fontWeight={600} noWrap>{product.name}</Typography>
                    <Typography variant="caption" color="text.secondary">{formatNumber(product.quantity)} sold</Typography>
                  </Box>
                  <Typography variant="body2" fontWeight={700}>{formatMoney(product.revenue)}</Typography>
                </Stack>
                )}
                {!loading && (data?.topProducts ?? []).length === 0 && <EmptyState compact title="No sales yet" />}
              </Stack>
            </SectionCard>

            <SectionCard title="Top customers" subheader="By spend in range" disablePadding>
              <Stack divider={<Divider />}>
                {!loading &&
                (data?.topCustomers ?? []).slice(0, 4).map((customer, index) =>
                <Stack key={customer.name} direction="row" spacing={1.5} alignItems="center" sx={{ px: 2, py: 1.25 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ width: 16 }}>{index + 1}</Typography>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" fontWeight={600} noWrap>{customer.name}</Typography>
                  </Box>
                  <Typography variant="body2" fontWeight={700}>{formatMoney(customer.total)}</Typography>
                </Stack>
                )}
                {!loading && (data?.topCustomers ?? []).length === 0 && <EmptyState compact title="No customer sales" />}
              </Stack>
            </SectionCard>

            <SectionCard title="Payment methods" subheader="Collected in range" disablePadding>
              <Stack divider={<Divider />}>
                {!loading &&
                (data?.paymentBreakdown ?? []).map((row) =>
                <Stack key={row.name} direction="row" justifyContent="space-between" sx={{ px: 2, py: 1.5 }}>
                  <Typography variant="body2">{row.name}</Typography>
                  <Typography variant="body2" fontWeight={700}>{formatMoney(row.value)}</Typography>
                </Stack>
                )}
                {loading && <Box sx={{ p: 2 }}><Skeleton variant="text" width="80%" /></Box>}
                {!loading && (data?.paymentBreakdown ?? []).length === 0 && <EmptyState compact title="No payments in range" />}
              </Stack>
            </SectionCard>

            <SectionCard title="Low stock" subheader="Needs reordering" disablePadding>
              <Stack divider={<Divider />}>
                {!loading &&
                (data?.lowStock ?? []).slice(0, 4).map((row) =>
                <Stack key={row.id} direction="row" spacing={1.5} alignItems="center" sx={{ px: 2, py: 1.25 }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" fontWeight={600} noWrap>{row.name}</Typography>
                    <Typography variant="caption" color="text.secondary">Reorder at {row.reorderLevel}</Typography>
                  </Box>
                  <StatusChip status={row.stock <= 0 ? 'out_of_stock' : 'low_stock'} label={`${row.stock} left`} />
                </Stack>
                )}
                {!loading && (data?.lowStock ?? []).length === 0 && <EmptyState compact title="Stock healthy" />}
              </Stack>
            </SectionCard>
          </Box>

          <SectionCard
            title="Recent transactions"
            subheader="Latest invoices across the business"
            action={<Button component={RouterLink} to="/sales" size="small">View all sales</Button>}
            disablePadding
            sx={{ flex: 1 }}>
            
            <Box sx={{ 
              display: { xs: 'none', sm: 'grid' }, 
              gridTemplateColumns: '120px 1fr 140px 110px 110px 160px',
              gap: 2,
              px: 2, py: 1.25, bgcolor: 'action.hover', borderBottom: 1, borderColor: 'divider', alignItems: 'center'
            }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary">INVOICE</Typography>
              <Typography variant="caption" fontWeight={700} color="text.secondary">CUSTOMER</Typography>
              <Typography variant="caption" fontWeight={700} color="text.secondary">CASHIER</Typography>
              <Typography variant="caption" fontWeight={700} color="text.secondary">TOTAL</Typography>
              <Typography variant="caption" fontWeight={700} color="text.secondary">STATUS</Typography>
              <Typography variant="caption" fontWeight={700} color="text.secondary">DATE</Typography>
            </Box>

            <Stack divider={<Divider />}>
              {!loading &&
              (data?.recentSales ?? []).map((sale) =>
              <Box
                key={sale.id}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '120px 1fr 140px 110px 110px 160px' },
                  gap: { xs: 1, sm: 2 }, px: 2, py: 1.5, alignItems: 'center'
                }}>
                <Typography component={RouterLink} to={`/sales/${sale.id}`} variant="body2" fontWeight={700} sx={{ color: 'primary.main', textDecoration: 'none' }}>
                  {sale.invoiceNo}
                </Typography>
                <Typography variant="body2" noWrap>{sale.customerName}</Typography>
                <Typography variant="caption" color="text.secondary" noWrap>{sale.cashierName}</Typography>
                <Typography variant="body2" fontWeight={700}>{formatMoney(sale.total)}</Typography>
                <Box><StatusChip status={sale.status} /></Box>
                <Typography variant="caption" color="text.secondary" noWrap>{formatDateTime(sale.createdAt)}</Typography>
              </Box>
              )}
              {loading && <Box sx={{ p: 2 }}><Skeleton variant="text" width="90%" /></Box>}
            </Stack>
          </SectionCard>
        </Stack>
      )}
    </Box>
  );
}