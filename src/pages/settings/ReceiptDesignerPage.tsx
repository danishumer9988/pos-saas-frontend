import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { useSettings } from '../../contexts/SettingsContext';
import { useToast } from '../../contexts/ToastContext';
import { toUserMessage } from '../../services/transport';
import { formatMoney } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';

export function ReceiptDesignerPage({ inTab = false }: { inTab?: boolean }) {
  const { settings, saving, updateSettings } = useSettings();
  const toast = useToast();
  const [receipt, setReceipt] = useState(settings.receipt);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    try {
      await updateSettings('receipt', receipt);
      toast.success('Receipt layout saved', 'New sales will print with this layout.');
    } catch (err) {
      setError(toUserMessage(err));
    }
  };

  const width = receipt.paperSize === 'A4' ? 420 : receipt.paperSize === '80mm' ? 300 : 230;

  return (
    <>
      {!inTab && (
        <PageHeader
          title="Receipt designer"
          description="Control what customers see on the printed slip."
          crumbs={[{ label: 'Settings', to: '/settings' }, { label: 'Receipt' }]}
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

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 }}>
        <SectionCard title="Layout">
          <Stack spacing={2}>
            <TextField
              select
              label="Paper size"
              value={receipt.paperSize}
              onChange={(event) => setReceipt({ ...receipt, paperSize: event.target.value as typeof receipt.paperSize })}
              fullWidth
            >
              <MenuItem value="58mm">58 mm thermal</MenuItem>
              <MenuItem value="80mm">80 mm thermal</MenuItem>
              <MenuItem value="A4">A4 invoice</MenuItem>
            </TextField>
            <TextField
              label="Header text"
              value={receipt.header}
              onChange={(event) => setReceipt({ ...receipt, header: event.target.value })}
              fullWidth
            />
            <TextField
              label="Footer text"
              value={receipt.footer}
              onChange={(event) => setReceipt({ ...receipt, footer: event.target.value })}
              multiline
              minRows={2}
              fullWidth
            />
            <TextField
              label="Terms & conditions"
              value={receipt.terms}
              onChange={(event) => setReceipt({ ...receipt, terms: event.target.value })}
              multiline
              minRows={2}
              fullWidth
            />
            <Stack>
              <FormControlLabel
                control={<Switch checked={receipt.showLogo} onChange={(e) => setReceipt({ ...receipt, showLogo: e.target.checked })} />}
                label="Show business logo"
              />
              <FormControlLabel
                control={<Switch checked={receipt.showCustomer} onChange={(e) => setReceipt({ ...receipt, showCustomer: e.target.checked })} />}
                label="Show customer details"
              />
              <FormControlLabel
                control={<Switch checked={receipt.showTaxInfo} onChange={(e) => setReceipt({ ...receipt, showTaxInfo: e.target.checked })} />}
                label="Show tax breakdown"
              />
            </Stack>
          </Stack>
        </SectionCard>

        <SectionCard title="Preview" subheader={`${receipt.paperSize} · live preview`}>
          <Box sx={{ display: 'grid', placeItems: 'center' }}>
            <Paper
              variant="outlined"
              sx={{
                width,
                p: 2,
                fontFamily: 'monospace',
                fontSize: 12,
                bgcolor: 'background.default',
              }}
            >
              <Stack spacing={0.5} alignItems="center" sx={{ textAlign: 'center' }}>
                {receipt.showLogo && (
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      borderRadius: 1,
                      bgcolor: 'primary.main',
                      color: 'primary.contrastText',
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 700,
                    }}
                  >
                    {settings.business.logoText}
                  </Box>
                )}
                <Typography variant="inherit" fontWeight={700}>
                  {receipt.header || settings.business.name}
                </Typography>
                <Typography variant="inherit">{settings.business.address}</Typography>
                <Typography variant="inherit">{settings.business.phone}</Typography>
              </Stack>

              <Box sx={{ borderTop: '1px dashed', borderColor: 'divider', my: 1 }} />

              <Stack spacing={0.25}>
                <Typography variant="inherit">Invoice: {settings.pos.invoicePrefix}{settings.pos.nextInvoiceNumber}</Typography>
                <Typography variant="inherit">{formatDateTime(new Date().toISOString())}</Typography>
                {receipt.showCustomer && <Typography variant="inherit">Customer: Ahmed Khan</Typography>}
                <Typography variant="inherit">Cashier: Hamza Tariq</Typography>
              </Stack>

              <Box sx={{ borderTop: '1px dashed', borderColor: 'divider', my: 1 }} />

              {[
                { name: 'Urea 50kg', qty: 2, amount: 9800 },
                { name: 'DAP 50kg', qty: 1, amount: 11500 },
              ].map((line) => (
                <Stack key={line.name} direction="row" justifyContent="space-between">
                  <Typography variant="inherit">{line.qty} × {line.name}</Typography>
                  <Typography variant="inherit">{formatMoney(line.amount)}</Typography>
                </Stack>
              ))}

              <Box sx={{ borderTop: '1px dashed', borderColor: 'divider', my: 1 }} />

              <Stack spacing={0.25}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="inherit">Subtotal</Typography>
                  <Typography variant="inherit">{formatMoney(21300)}</Typography>
                </Stack>
                {receipt.showTaxInfo && (
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="inherit">GST 5%</Typography>
                    <Typography variant="inherit">{formatMoney(1065)}</Typography>
                  </Stack>
                )}
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="inherit" fontWeight={700}>Total</Typography>
                  <Typography variant="inherit" fontWeight={700}>{formatMoney(22365)}</Typography>
                </Stack>
              </Stack>

              <Box sx={{ borderTop: '1px dashed', borderColor: 'divider', my: 1 }} />
              <Typography variant="inherit" align="center">{receipt.footer}</Typography>
              <Typography variant="caption" align="center" display="block">{receipt.terms}</Typography>
            </Paper>
          </Box>
        </SectionCard>
      </Box>
    </>
  );
}