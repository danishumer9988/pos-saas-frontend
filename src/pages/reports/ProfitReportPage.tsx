import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis } from
'recharts';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { ExportDialog } from '../../components/modals/ExportDialog';
import { useAsync } from '../../hooks/useAsync';
import { reportsService } from '../../services/reportsService';
import { useToast } from '../../contexts/ToastContext';
import { formatMoney, formatNumber } from '../../utils/currency';
import { daysAgoInput, todayInput } from '../../utils/datetime';
import { exportRows } from '../../utils/dataExport';

interface Row {
  label: string;
  revenue: number;
  cost: number;
  expenses: number;
  grossProfit: number;
  netProfit: number;
}

export function ProfitReportPage() {
  const toast = useToast();
  const [from, setFrom] = useState(daysAgoInput(29));
  const [to, setTo] = useState(todayInput());
  const [exportOpen, setExportOpen] = useState(false);

  const { data, loading, error, reload } = useAsync(
    () => reportsService.profitReport({ from, to }) as Promise<Row[]>,
    [from, to]
  );
  const rows = data ?? [];

  const totals = useMemo(
    () => ({
      revenue: rows.reduce((s, r) => s + r.revenue, 0),
      cost: rows.reduce((s, r) => s + r.cost, 0),
      expenses: rows.reduce((s, r) => s + r.expenses, 0),
      gross: rows.reduce((s, r) => s + r.grossProfit, 0),
      net: rows.reduce((s, r) => s + r.netProfit, 0)
    }),
    [rows]
  );

  const chartData = useMemo(() => [...rows].sort((a, b) => a.label < b.label ? -1 : 1), [rows]);

  const columns: DataTableColumn<Row>[] = [
  { id: 'label', label: 'Date', sortValue: (r) => r.label, render: (r) => r.label },
  { id: 'revenue', label: 'Revenue', align: 'right', sortValue: (r) => r.revenue, render: (r) => formatMoney(r.revenue) },
  { id: 'cost', label: 'Cost of goods', align: 'right', sortValue: (r) => r.cost, render: (r) => formatMoney(r.cost) },
  {
    id: 'gross',
    label: 'Gross profit',
    align: 'right',
    sortValue: (r) => r.grossProfit,
    render: (r) => formatMoney(r.grossProfit)
  },
  { id: 'expenses', label: 'Expenses', align: 'right', sortValue: (r) => r.expenses, render: (r) => formatMoney(r.expenses) },
  {
    id: 'net',
    label: 'Net profit',
    align: 'right',
    sortValue: (r) => r.netProfit,
    render: (r) =>
    <Typography variant="body2" fontWeight={700} color={r.netProfit >= 0 ? 'success.main' : 'error.main'}>
          {formatMoney(r.netProfit)}
        </Typography>

  },
  {
    id: 'margin',
    label: 'Net margin',
    align: 'right',
    optional: true,
    render: (r) => `${r.revenue ? (r.netProfit / r.revenue * 100).toFixed(1) : '0.0'}%`
  }];


  return (
    <>
      <PageHeader
        title="Profit & loss"
        description="Revenue against cost of goods and expenses for the selected range."
        crumbs={[{ label: 'Reports', to: '/reports' }, { label: 'Profit & loss' }]}
        actions={
        <Button startIcon={<FileDownloadOutlinedIcon fontSize="small" />} variant="contained" onClick={() => setExportOpen(true)}>
            Export
          </Button>
        } />
      

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(5, 1fr)' }, gap: 2, mb: 2 }}>
        {[
        { label: 'Revenue', value: formatMoney(totals.revenue) },
        { label: 'Cost of goods', value: formatMoney(totals.cost) },
        { label: 'Gross profit', value: formatMoney(totals.gross) },
        { label: 'Expenses', value: formatMoney(totals.expenses) },
        { label: 'Net profit', value: formatMoney(totals.net) }].
        map((card) =>
        <Card key={card.label}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" noWrap>
                {card.label}
              </Typography>
              <Typography variant="h3" noWrap>
                {card.value}
              </Typography>
            </CardContent>
          </Card>
        )}
      </Box>

      <SectionCard title="Trend" subheader="Revenue, gross profit and net profit over the range" sx={{ mb: 2 }}>
        <Box sx={{ height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(value) => formatNumber(Number(value))} width={70} />
              <ChartTooltip formatter={(value: number) => formatMoney(value)} />
              <Legend />
              <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#0f766e" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="grossProfit" name="Gross profit" stroke="#2563eb" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="netProfit" name="Net profit" stroke="#f59e0b" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Box>
      </SectionCard>

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.label}
        loading={loading}
        error={error}
        onRetry={reload}
        rowLabel="days"
        initialSort={{ columnId: 'label', direction: 'desc' }}
        emptyTitle="No activity in this range"
        emptyDescription="Widen the date range to see profit and loss."
        toolbar={
        <>
            <TextField type="date" label="From" value={from} onChange={(e) => setFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
            <TextField type="date" label="To" value={to} onChange={(e) => setTo(e.target.value)} InputLabelProps={{ shrink: true }} />
          </>
        } />
      

      <ExportDialog
        open={exportOpen}
        title="Export profit & loss"
        rowCount={rows.length}
        withDateRange
        defaultFrom={from}
        defaultTo={to}
        onClose={() => setExportOpen(false)}
        onExport={({ format }) => {
          exportRows(
            'profit-report',
            rows,
            [
            { header: 'Date', value: (r) => r.label },
            { header: 'Revenue', value: (r) => r.revenue },
            { header: 'Cost of goods', value: (r) => r.cost },
            { header: 'Gross profit', value: (r) => r.grossProfit },
            { header: 'Expenses', value: (r) => r.expenses },
            { header: 'Net profit', value: (r) => r.netProfit }],

            format
          );
          toast.success('Export ready', 'Your profit report has been downloaded.');
        }} />
      
    </>);

}