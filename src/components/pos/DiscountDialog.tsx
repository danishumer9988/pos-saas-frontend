import { useEffect, useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { formatMoney, round2 } from '../../utils/currency';

interface DiscountDialogProps {
  open: boolean;
  netAmount: number;
  current: number;
  onClose: () => void;
  onApply: (amount: number) => void;
}

export function DiscountDialog({ open, netAmount, current, onClose, onApply }: DiscountDialogProps) {
  const [mode, setMode] = useState<'amount' | 'percent'>('amount');
  const [value, setValue] = useState(String(current || ''));

  useEffect(() => {
    if (open) {
      setValue(current ? String(current) : '');
      setMode('amount');
    }
  }, [open, current]);

  const numeric = Number(value) || 0;
  const resolved = mode === 'percent' ? round2(netAmount * numeric / 100) : round2(numeric);
  const tooLarge = resolved > netAmount;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="discount-title">
      <DialogTitle id="discount-title">Order discount</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            value={mode}
            onChange={(_, next) => next && setMode(next)}>
            
            <ToggleButton value="amount">Amount</ToggleButton>
            <ToggleButton value="percent">Percentage</ToggleButton>
          </ToggleButtonGroup>
          <TextField
            autoFocus
            label={mode === 'percent' ? 'Discount %' : 'Discount amount'}
            value={value}
            onChange={(event) => setValue(event.target.value.replace(/[^0-9.]/g, ''))}
            error={tooLarge}
            helperText={
            tooLarge ?
            'Discount cannot exceed the order value.' :
            `Applies to ${formatMoney(netAmount)} after line discounts`
            }
            fullWidth />
          
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="body2" color="text.secondary">
              Discount applied
            </Typography>
            <Typography variant="subtitle2">{formatMoney(resolved)}</Typography>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <Button color="inherit" onClick={() => onApply(0)}>
          Clear discount
        </Button>
        <Button variant="contained" disabled={tooLarge} onClick={() => onApply(resolved)}>
          Apply
        </Button>
      </DialogActions>
    </Dialog>);

}