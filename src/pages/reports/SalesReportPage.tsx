import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import {
  Bar,
  BarChart,
  CartesianGrid,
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

type GroupBy = 'day' | 'cashier' | 'product' | 'category' | 'customer' | 'method';

interface Row {
  label: string;
  transactions: number;
  quantity: number;
  revenue: number;
}

const GROUPS: {value: GroupBy;label: string;}[] = [
{ value: 'day', label: 'By day' },
{ value: 'cashier', label: 'By cashier' },
{ value: 'product', label: 'By product' },
{ value: 'category', label: 'By category' },
{ value: 'customer', label: 'By customer' },
{ value: 'method', label: 'By payment method' }];


export function SalesReportPage() {
  const toast = useToast();
  const [from, setFrom] = useState(daysAgoInput(29));
  const [to, setTo] = useState(todayInput());
  const [groupBy, setGroupBy] = useState<GroupBy>('day');
  const [exportOpen, setExportOpen] = useState(false);

  const { data, loading, error, reload } = useAsync(
    () => reportsService.salesReport({ from, to, groupBy }) as Promise<Row[]>,
    [from, to, groupBy]
  );
  const rows = data ?? [];

  const totals = useMemo(
    () => ({
      revenue: rows.reduce((s, r) => s + r.revenue, 0),
      transactions: rows.reduce((s, r) => s + r.transactions, 0),
      quantity: rows.reduce((s, r) => s + r.quantity, 0)
    }),
    [rows]
  );

  const chartData = useMemo(
    () => groupBy === 'day' ? [...rows].sort((a, b) => a.label < b.label ? -1 : 1) : rows.slice(0, 10),
    [rows, groupBy]
  );

  const columns: DataTableColumn<Row>[] = [
  { id: 'label', label: GROUPS.find((g) => g.value === groupBy)?.label.replace('By ', '') ?? 'Group', sortValue: (r) => r.label, render: (r) => r.label },
  { id: 'transactions', label: 'Transactions', align: 'right', sortValue: (r) => r.transactions, render: (r) => formatNumber(r.transactions) },
  { id: 'quantity', label: 'Units', align: 'right', sortValue: (r) => r.quantity, render: (r) => formatNumber(r.quantity) },
  {
    id: 'revenue',
    label: 'Revenue',
    align: 'right',
    sortValue: (r) => r.revenue,
    render: (r) =>
    <Typography variant="body2" fontWeight={700}>
          {formatMoney(r.revenue)}
        </Typography>

  },
  {
    id: 'share',
    label: 'Share',
    align: 'right',
    render: (r) => `${totals.revenue ? (r.revenue / totals.revenue * 100).toFixed(1) : '0.0'}%`
  }];


  return (
    <>
      <PageHeader
        title="Sales report"
        description="Revenue for the selected range, grouped however you need it."
        crumbs={[{ label: 'Reports', to: '/reports' }, { label: 'Sales' }]}
        actions={
        <>
            <Button startIcon={<PrintOutlinedIcon fontSize="small" />} variant="outlined" color="inherit" onClick={() => window.print()}>
              Print
            </Button>
            <Button startIcon={<FileDownloadOutlinedIcon fontSize="small" />} variant="contained" onClick={() => setExportOpen(true)}>
              Export
            </Button>
          </>
        } />
      

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2, mb: 2 }}>
        {[
        { label: 'Revenue', value: formatMoney(totals.revenue) },
        { label: 'Transactions', value: formatNumber(totals.transactions) },
        { label: 'Units sold', value: formatNumber(totals.quantity) }].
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

      <SectionCard title="Revenue" subheader={groupBy === 'day' ? 'Daily revenue across the range' : 'Top ten by revenue'} sx={{ mb: 2 }}>
        <Box sx={{ height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(value) => formatNumber(Number(value))} width={70} />
              <ChartTooltip formatter={(value: number) => formatMoney(value)} />
              <Bar dataKey="revenue" name="Revenue" fill="#0f766e" radius={[4, 4, 0, 0]} />
            </BarChart>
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
        rowLabel="rows"
        initialSort={{ columnId: 'revenue', direction: 'desc' }}
        emptyTitle="No sales in this range"
        emptyDescription="Widen the date range to see results."
        toolbar={
        <>
            <TextField type="date" label="From" value={from} onChange={(e) => setFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
            <TextField type="date" label="To" value={to} onChange={(e) => setTo(e.target.value)} InputLabelProps={{ shrink: true }} />
            <TextField
            select
            label="Group by"
            value={groupBy}
            onChange={(event) => setGroupBy(event.target.value as GroupBy)}
            sx={{ minWidth: 190 }}>
            
              {GROUPS.map((option) =>
            <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
            )}
            </TextField>
          </>
        } />
      

      <ExportDialog
        open={exportOpen}
        title="Export sales report"
        rowCount={rows.length}
        withDateRange
        defaultFrom={from}
        defaultTo={to}
        onClose={() => setExportOpen(false)}
        onExport={({ format }) => {
          exportRows(
            'sales-report',
            rows,
            [
            { header: 'Group', value: (r) => r.label },
            { header: 'Transactions', value: (r) => r.transactions },
            { header: 'Units', value: (r) => r.quantity },
            { header: 'Revenue', value: (r) => r.revenue }],

            format
          );
          toast.success('Export ready', 'Your sales report has been downloaded.');
        }} />
      
    </>);

}