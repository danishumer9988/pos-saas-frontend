import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { formatMoney, parseAmount } from '../../utils/currency';
import type { CartTotals } from '../../utils/cartMath';
import type { Customer, PaymentMethod, PaymentPart } from '../../types/domain';

interface PaymentDialogProps {
  open: boolean;
  totals: CartTotals;
  customer: Customer | null;
  enabledMethods: Record<PaymentMethod, boolean>;
  submitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onComplete: (payments: PaymentPart[]) => void;
}

const METHOD_META: Record<PaymentMethod, { label: string; icon: React.ElementType }> = {
  cash: { label: 'Cash', icon: PaymentsOutlinedIcon },
  card: { label: 'Card', icon: CreditCardOutlinedIcon },
  bank: { label: 'Bank', icon: AccountBalanceOutlinedIcon },
  jazzcash: { label: 'JazzCash', icon: PaymentsOutlinedIcon },
  easypaisa: { label: 'Easypaisa', icon: PaymentsOutlinedIcon },
  credit: { label: 'Credit', icon: PaymentsOutlinedIcon },
  other: { label: 'Other', icon: PaymentsOutlinedIcon },
};

export function PaymentDialog({
  open,
  totals,
  customer,
  enabledMethods,
  submitting,
  errorMessage,
  onClose,
  onComplete,
}: PaymentDialogProps) {
  const [payments, setPayments] = useState<PaymentPart[]>([]);
  const [currentMethod, setCurrentMethod] = useState<PaymentMethod>('cash');
  const [currentAmount, setCurrentAmount] = useState('');
  const [validationMessage, setValidationMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPayments([]);
      setCurrentMethod('cash');
      setCurrentAmount('');
      setValidationMessage(null);
    }
  }, [open]);

  const methods = (Object.keys(METHOD_META) as PaymentMethod[]).filter((method) => enabledMethods[method]);
  const paidSoFar = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const remaining = Math.max(totals.total - paidSoFar, 0);

  const makePayment = (tendered: number, balance: number): PaymentPart | null => {
    if (tendered <= 0 || balance <= 0) return null;

    if (currentMethod === 'cash') {
      const amount = Math.min(tendered, balance);
      return {
        method: 'cash',
        amount,
        received: tendered,
        change: Math.max(tendered - amount, 0),
      };
    }

    if (tendered > balance) return null;

    if (currentMethod === 'credit') {
      return { method: 'credit', amount: tendered, received: 0, change: 0 };
    }

    return { method: currentMethod, amount: tendered, received: tendered, change: 0 };
  };

  const getTenderedAmount = () => currentAmount.trim() ? parseAmount(currentAmount) : remaining;

  const addPayment = () => {
    const tendered = getTenderedAmount();
    if (tendered <= 0) {
      setValidationMessage('Enter a valid payment amount.');
      return;
    }
    const payment = makePayment(tendered, remaining);
    if (!payment) {
      setValidationMessage(
        currentMethod === 'cash'
          ? 'Enter an amount greater than zero.'
          : 'Payment cannot exceed the remaining balance.',
      );
      return;
    }
    setPayments((current) => [...current, payment]);
    setCurrentAmount('');
    setValidationMessage(null);
  };

  const removePayment = (index: number) => {
    setPayments((current) => current.filter((_, i) => i !== index));
    setValidationMessage(null);
  };

  const complete = () => {
    setValidationMessage(null);

    if (remaining <= 0) {
      if (!payments.length) {
        setValidationMessage('Add at least one payment.');
        return;
      }
      onComplete(payments);
      return;
    }

    const tendered = getTenderedAmount();
    if (tendered <= 0) {
      setValidationMessage('Enter a valid payment amount.');
      return;
    }

    const finalPayment = makePayment(tendered, remaining);
    if (!finalPayment) {
      setValidationMessage('Payment cannot exceed the remaining balance for this payment method.');
      return;
    }

    onComplete([...payments, finalPayment]);
  };

  const expectedChange = currentMethod === 'cash' && currentAmount.trim()
    ? Math.max(parseAmount(currentAmount) - remaining, 0)
    : 0;

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Take payment</DialogTitle>
      <DialogContent>
        <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover', mb: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="baseline">
            <Typography variant="subtitle1">Total due</Typography>
            <Typography variant="h2">{formatMoney(totals.total)}</Typography>
          </Stack>
          {customer && (
            <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}>
              <Typography variant="body2" color="text.secondary">Customer</Typography>
              <Typography variant="body2" fontWeight={600}>{customer.name}</Typography>
            </Stack>
          )}
        </Box>

        {errorMessage && <Alert severity="error" sx={{ mb: 2 }}>{errorMessage}</Alert>}
        {validationMessage && <Alert severity="warning" sx={{ mb: 2 }}>{validationMessage}</Alert>}

        {payments.length > 0 && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Added Payments</Typography>
            <Stack spacing={1}>
              {payments.map((payment, index) => (
                <Stack key={index} direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 1, borderRadius: 1, bgcolor: 'action.selected' }}>
                  <Box>
                    <Typography variant="body2">{payment.method.toUpperCase()}</Typography>
                    {payment.method === 'cash' && payment.received !== undefined && (
                      <Typography variant="caption" color="text.secondary">
                        Received {formatMoney(payment.received)} · Change {formatMoney(payment.change ?? 0)}
                      </Typography>
                    )}
                  </Box>
                  <Typography variant="body2" fontWeight={700}>{formatMoney(payment.amount)}</Typography>
                  <IconButton size="small" color="error" onClick={() => removePayment(index)} disabled={submitting}>
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Stack>
              ))}
            </Stack>
            <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}>
              <Typography variant="body2">Remaining</Typography>
              <Typography variant="body2" fontWeight={700} color={remaining > 0 ? 'error.main' : 'success.main'}>
                {formatMoney(remaining)}
              </Typography>
            </Stack>
          </Box>
        )}

        {remaining > 0 && (
          <>
            <Typography variant="subtitle2" sx={{ mb: 1.5 }}>Add payment</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))', gap: 1.5, mb: 2 }}>
              {methods.map((method) => {
                const Icon = METHOD_META[method].icon;
                const active = currentMethod === method;
                return (
                  <ButtonBase
                    key={method}
                    onClick={() => { setCurrentMethod(method); setValidationMessage(null); }}
                    sx={{
                      flexDirection: 'column', gap: 1, py: 1.5, borderRadius: 2, border: 1,
                      borderColor: active ? 'primary.main' : 'divider',
                      bgcolor: active ? 'action.selected' : 'background.paper',
                      color: active ? 'primary.main' : 'text.primary',
                    }}
                  >
                    <Icon fontSize="small" />
                    <Typography variant="caption" fontWeight={600}>{METHOD_META[method].label}</Typography>
                  </ButtonBase>
                );
              })}
            </Box>
            <Stack direction="row" spacing={1}>
              <TextField
                label={currentMethod === 'cash' ? 'Cash received' : 'Amount'}
                value={currentAmount}
                onChange={(event) => { setCurrentAmount(event.target.value.replace(/[^0-9.]/g, '')); setValidationMessage(null); }}
                placeholder={formatMoney(remaining, { withSymbol: false })}
                fullWidth
              />
              <Button startIcon={<AddIcon />} onClick={addPayment} variant="outlined" disabled={submitting}>Add</Button>
            </Stack>
            {currentMethod === 'cash' && currentAmount.trim() && (
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                Expected change: {formatMoney(expectedChange)}
              </Typography>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <Button onClick={onClose} color="inherit" disabled={submitting}>Cancel</Button>
        <Button onClick={complete} variant="contained" size="large" disabled={submitting || (remaining <= 0 && payments.length === 0)}>
          {submitting ? 'Completing…' : remaining > 0 ? `Pay ${formatMoney(remaining)}` : 'Complete Sale'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
