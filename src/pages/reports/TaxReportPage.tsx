import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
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
  rate: number;
  taxableAmount: number;
  taxCollected: number;
  invoices: number;
}

export function TaxReportPage() {
  const toast = useToast();
  const [from, setFrom] = useState(daysAgoInput(29));
  const [to, setTo] = useState(todayInput());
  const [exportOpen, setExportOpen] = useState(false);

  const { data, loading, error, reload } = useAsync(
    () => reportsService.taxReport({ from, to }) as Promise<Row[]>,
    [from, to]
  );
  const rows = data ?? [];

  const totals = useMemo(
    () => ({
      taxable: rows.reduce((s, r) => s + r.taxableAmount, 0),
      collected: rows.reduce((s, r) => s + r.taxCollected, 0),
      lines: rows.reduce((s, r) => s + r.invoices, 0)
    }),
    [rows]
  );

  const columns: DataTableColumn<Row>[] = [
  { id: 'rate', label: 'Tax rate', sortValue: (r) => r.rate, render: (r) => `${r.rate}%` },
  { id: 'invoices', label: 'Taxed lines', align: 'right', sortValue: (r) => r.invoices, render: (r) => formatNumber(r.invoices) },
  {
    id: 'taxable',
    label: 'Taxable amount',
    align: 'right',
    sortValue: (r) => r.taxableAmount,
    render: (r) => formatMoney(r.taxableAmount)
  },
  {
    id: 'collected',
    label: 'Tax collected',
    align: 'right',
    sortValue: (r) => r.taxCollected,
    render: (r) =>
    <Typography variant="body2" fontWeight={700}>
          {formatMoney(r.taxCollected)}
        </Typography>

  }];


  return (
    <>
      <PageHeader
        title="Tax report"
        description="Taxable amounts and tax collected per rate, ready for filing."
        crumbs={[{ label: 'Reports', to: '/reports' }, { label: 'Tax' }]}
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
        { label: 'Taxable amount', value: formatMoney(totals.taxable) },
        { label: 'Tax collected', value: formatMoney(totals.collected) },
        { label: 'Taxed lines', value: formatNumber(totals.lines) }].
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

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => String(row.rate)}
        loading={loading}
        error={error}
        onRetry={reload}
        rowLabel="rates"
        initialSort={{ columnId: 'collected', direction: 'desc' }}
        emptyTitle="No taxable sales in this range"
        emptyDescription="Widen the date range to see tax collected."
        toolbar={
        <>
            <TextField type="date" label="From" value={from} onChange={(e) => setFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
            <TextField type="date" label="To" value={to} onChange={(e) => setTo(e.target.value)} InputLabelProps={{ shrink: true }} />
          </>
        } />
      

      <ExportDialog
        open={exportOpen}
        title="Export tax report"
        rowCount={rows.length}
        withDateRange
        defaultFrom={from}
        defaultTo={to}
        onClose={() => setExportOpen(false)}
        onExport={({ format }) => {
          exportRows(
            'tax-report',
            rows,
            [
            { header: 'Rate', value: (r) => `${r.rate}%` },
            { header: 'Taxed lines', value: (r) => r.invoices },
            { header: 'Taxable amount', value: (r) => r.taxableAmount },
            { header: 'Tax collected', value: (r) => r.taxCollected }],

            format
          );
          toast.success('Export ready', 'Your tax report has been downloaded.');
        }} />
      
    </>);

}