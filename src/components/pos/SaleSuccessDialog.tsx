import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Collapse from '@mui/material/Collapse';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import { Link as RouterLink } from 'react-router-dom';
import { ReceiptPreview } from './ReceiptPreview';
import { formatMoney } from '../../utils/currency';
import { useSettings } from '../../contexts/SettingsContext';
import { printCounterReceipt } from '../../utils/printService';
import type { Sale } from '../../types/domain';

interface SaleSuccessDialogProps {
  sale: Sale | null;
  onNewSale: () => void;
}

export function SaleSuccessDialog({ sale, onNewSale }: SaleSuccessDialogProps) {
  const { settings } = useSettings();
  const [showReceipt, setShowReceipt] = useState(false);

  if (!sale) return null;

  return (
    <Dialog open onClose={onNewSale} maxWidth="sm" fullWidth aria-labelledby="sale-success-title">
      <DialogContent>
        <Stack alignItems="center" spacing={1} sx={{ textAlign: 'center', pt: 1 }}>
          <CheckCircleIcon sx={{ fontSize: 44, color: 'success.main' }} />
          <Typography variant="h2" id="sale-success-title">Order Completed</Typography>
          <Typography variant="body2" color="text.secondary">
            Invoice {sale.invoiceNo} · {sale.customerName}
          </Typography>
          <Typography variant="h1" sx={{ mt: 0.5 }}>{formatMoney(sale.total)}</Typography>
        </Stack>

        <Stack direction="row" spacing={1} justifyContent="center" sx={{ mt: 3, flexWrap: 'wrap' }} useFlexGap>
          <Button
            startIcon={<PrintOutlinedIcon fontSize="small" />}
            variant="contained"
            color="primary"
            onClick={() => printCounterReceipt(sale)}
          >
            Print Counter Receipt
          </Button>
          <Button
            variant="outlined"
            color="inherit"
            onClick={onNewSale}
          >
            Only Checkout (No Print)
          </Button>
        </Stack>

        <Stack alignItems="center" sx={{ mt: 2 }}>
          <Button size="small" onClick={() => setShowReceipt((v) => !v)}>
            {showReceipt ? 'Hide receipt preview' : 'Show receipt preview'}
          </Button>
        </Stack>
        <Collapse in={showReceipt}>
          <Box sx={{ mt: 2 }}><ReceiptPreview sale={sale} settings={settings} /></Box>
        </Collapse>
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <Button component={RouterLink} to={`/sales/${sale.id}`} color="inherit">View invoice</Button>
        <Button onClick={onNewSale} variant="outlined" size="large" autoFocus>New Sale</Button>
      </DialogActions>
    </Dialog>
  );
}