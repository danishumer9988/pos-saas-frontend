import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { useSettings } from '../../contexts/SettingsContext';
import { useToast } from '../../contexts/ToastContext';
import { toUserMessage } from '../../services/transport';

export function PrinterSettingsPage({ inTab = false }: { inTab?: boolean }) {
  const { settings, saving, updateSettings } = useSettings();
  const toast = useToast();
  const [printer, setPrinter] = useState(settings.printer);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    try {
      await updateSettings('printer', printer);
      toast.success('Printer settings saved', 'Receipts and labels will use these devices.');
    } catch (err) {
      setError(toUserMessage(err));
    }
  };

  return (
    <>
      {!inTab && (
        <PageHeader
          title="Printers"
          description="Which device handles receipts, reports and barcode labels."
          crumbs={[{ label: 'Settings', to: '/settings' }, { label: 'Printers' }]}
          actions={
            <>
              <Button startIcon={<PrintOutlinedIcon fontSize="small" />} variant="outlined" color="inherit" onClick={() => window.print()}>
                Test print
              </Button>
              <Button variant="contained" onClick={save} disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
            </>
          }
        />
      )}
      {inTab && (
        <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mb: 2 }}>
          <Button startIcon={<PrintOutlinedIcon fontSize="small" />} variant="outlined" color="inherit" onClick={() => window.print()}>
            Test print
          </Button>
          <Button variant="contained" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </Stack>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <SectionCard title="Devices" sx={{ maxWidth: 640 }}>
        <Stack spacing={2}>
          <TextField
            label="Receipt printer"
            value={printer.receiptPrinter}
            onChange={(event) => setPrinter({ ...printer, receiptPrinter: event.target.value })}
            helperText="Thermal printer used at the till"
            fullWidth
          />
          <TextField
            label="Report printer"
            value={printer.reportPrinter}
            onChange={(event) => setPrinter({ ...printer, reportPrinter: event.target.value })}
            helperText="A4 printer used for invoices and reports"
            fullWidth
          />
          <TextField
            label="Barcode printer"
            value={printer.barcodePrinter}
            onChange={(event) => setPrinter({ ...printer, barcodePrinter: event.target.value })}
            helperText="Label printer used for product barcodes"
            fullWidth
          />
          <TextField
            label="Copies per receipt"
            value={String(printer.copies)}
            onChange={(event) => setPrinter({ ...printer, copies: Number(event.target.value.replace(/[^0-9]/g, '')) || 1 })}
            sx={{ maxWidth: 200 }}
          />
          <FormControlLabel
            control={
              <Switch
                checked={printer.autoPrint}
                onChange={(event) => setPrinter({ ...printer, autoPrint: event.target.checked })}
              />
            }
            label="Send receipts to the printer automatically"
          />
          <Alert severity="info">
            Printing uses the browser print dialog. Device names are recorded here so the backend can route jobs to the right printer when a print server is connected.
          </Alert>
        </Stack>
      </SectionCard>
    </>
  );
}