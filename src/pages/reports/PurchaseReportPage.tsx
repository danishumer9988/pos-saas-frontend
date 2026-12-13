import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { PageHeader } from '../../components/common/PageHeader';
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
  orders: number;
  total: number;
  paid: number;
  due: number;
}

export function PurchaseReportPage() {
  const toast = useToast();
  const [from, setFrom] = useState(daysAgoInput(89));
  const [to, setTo] = useState(todayInput());
  const [exportOpen, setExportOpen] = useState(false);

  const { data, loading, error, reload } = useAsync(
    () => reportsService.purchaseReport({ from, to }) as Promise<Row[]>,
    [from, to]
  );
  const rows = data ?? [];

  const totals = useMemo(
    () => ({
      total: rows.reduce((s, r) => s + r.total, 0),
      paid: rows.reduce((s, r) => s + r.paid, 0),
      due: rows.reduce((s, r) => s + r.due, 0),
      orders: rows.reduce((s, r) => s + r.orders, 0)
    }),
    [rows]
  );

  const columns: DataTableColumn<Row>[] = [
  { id: 'label', label: 'Supplier', sortValue: (r) => r.label, render: (r) => r.label },
  { id: 'orders', label: 'Orders', align: 'right', sortValue: (r) => r.orders, render: (r) => formatNumber(r.orders) },
  {
    id: 'total',
    label: 'Total purchased',
    align: 'right',
    sortValue: (r) => r.total,
    render: (r) =>
    <Typography variant="body2" fontWeight={700}>
          {formatMoney(r.total)}
        </Typography>

  },
  { id: 'paid', label: 'Paid', align: 'right', sortValue: (r) => r.paid, render: (r) => formatMoney(r.paid) },
  {
    id: 'due',
    label: 'Outstanding',
    align: 'right',
    sortValue: (r) => r.due,
    render: (r) =>
    <Typography variant="body2" fontWeight={700} color={r.due > 0 ? 'warning.main' : 'text.secondary'}>
          {formatMoney(r.due)}
        </Typography>

  }];


  return (
    <>
      <PageHeader
        title="Purchase report"
        description="Spend by supplier for the selected range, with amounts still owed."
        crumbs={[{ label: 'Reports', to: '/reports' }, { label: 'Purchases' }]}
        actions={
        <Button startIcon={<FileDownloadOutlinedIcon fontSize="small" />} variant="contained" onClick={() => setExportOpen(true)}>
            Export
          </Button>
        } />
      

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, mb: 2 }}>
        {[
        { label: 'Orders', value: formatNumber(totals.orders) },
        { label: 'Total purchased', value: formatMoney(totals.total) },
        { label: 'Paid', value: formatMoney(totals.paid) },
        { label: 'Outstanding', value: formatMoney(totals.due) }].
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

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.label}
        loading={loading}
        error={error}
        onRetry={reload}
        rowLabel="suppliers"
        initialSort={{ columnId: 'total', direction: 'desc' }}
        emptyTitle="No purchases in this range"
        emptyDescription="Widen the date range to see supplier activity."
        toolbar={
        <>
            <TextField type="date" label="From" value={from} onChange={(e) => setFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
            <TextField type="date" label="To" value={to} onChange={(e) => setTo(e.target.value)} InputLabelProps={{ shrink: true }} />
          </>
        } />
      

      <ExportDialog
        open={exportOpen}
        title="Export purchase report"
        rowCount={rows.length}
        withDateRange
        defaultFrom={from}
        defaultTo={to}
        onClose={() => setExportOpen(false)}
        onExport={({ format }) => {
          exportRows(
            'purchase-report',
            rows,
            [
            { header: 'Supplier', value: (r) => r.label },
            { header: 'Orders', value: (r) => r.orders },
            { header: 'Total', value: (r) => r.total },
            { header: 'Paid', value: (r) => r.paid },
            { header: 'Outstanding', value: (r) => r.due }],

            format
          );
          toast.success('Export ready', 'Your purchase report has been downloaded.');
        }} />
      
    </>);

}