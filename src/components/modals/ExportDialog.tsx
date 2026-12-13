import { useEffect, useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import LinearProgress from '@mui/material/LinearProgress';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { ExportFormat } from '../../utils/dataExport';

interface ExportDialogProps {
  open: boolean;
  title: string;
  rowCount: number;
  withDateRange?: boolean;
  defaultFrom?: string;
  defaultTo?: string;
  onClose: () => void;
  onExport: (options: {format: ExportFormat;from: string;to: string;}) => void;
}

export function ExportDialog({
  open,
  title,
  rowCount,
  withDateRange = false,
  defaultFrom = '',
  defaultTo = '',
  onClose,
  onExport
}: ExportDialogProps) {
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    if (!open) setProgress(null);
  }, [open]);

  const run = () => {
    setProgress(0);
    let value = 0;
    const timer = window.setInterval(() => {
      value += 25;
      setProgress(value);
      if (value >= 100) {
        window.clearInterval(timer);
        onExport({ format, from, to });
        onClose();
      }
    }, 160);
  };

  return (
    <Dialog open={open} onClose={progress === null ? onClose : undefined} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {rowCount.toLocaleString()} row(s) will be included using the filters currently applied.
        </Typography>
        <RadioGroup value={format} onChange={(event) => setFormat(event.target.value as ExportFormat)}>
          <FormControlLabel value="excel" control={<Radio size="small" />} label="Excel (.xls)" />
          <FormControlLabel value="csv" control={<Radio size="small" />} label="CSV (.csv)" />
          <FormControlLabel value="pdf" control={<Radio size="small" />} label="PDF (print view)" />
        </RadioGroup>
        {withDateRange &&
        <Stack direction="row" spacing={1.5} sx={{ mt: 2 }}>
            <TextField
            label="From"
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            InputLabelProps={{ shrink: true }}
            fullWidth />
          
            <TextField
            label="To"
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            InputLabelProps={{ shrink: true }}
            fullWidth />
          
          </Stack>
        }
        {progress !== null &&
        <Stack spacing={0.75} sx={{ mt: 2.5 }}>
            <Typography variant="caption" color="text.secondary">
              Preparing your export…
            </Typography>
            <LinearProgress variant="determinate" value={progress} />
          </Stack>
        }
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <Button onClick={onClose} color="inherit" disabled={progress !== null}>
          Cancel
        </Button>
        <Button onClick={run} variant="contained" disabled={progress !== null || rowCount === 0}>
          Export
        </Button>
      </DialogActions>
    </Dialog>);

}