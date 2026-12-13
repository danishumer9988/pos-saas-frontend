import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger' | 'financial';
  /** Rendered above the actions — used to restate financial amounts. */
  details?: {label: string;value: string;}[];
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  details,
  loading = false,
  onConfirm,
  onClose
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby="confirm-dialog-title">
      
      <DialogTitle id="confirm-dialog-title">{title}</DialogTitle>
      <DialogContent>
        {description && <DialogContentText sx={{ fontSize: '0.875rem' }}>{description}</DialogContentText>}
        {details && details.length > 0 &&
        <Stack spacing={0.75} sx={{ mt: 2, p: 1.5, borderRadius: 1.5, bgcolor: 'action.hover' }}>
            {details.map((detail) =>
          <Stack key={detail.label} direction="row" justifyContent="space-between" spacing={2}>
                <Typography variant="body2" color="text.secondary">
                  {detail.label}
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {detail.value}
                </Typography>
              </Stack>
          )}
          </Stack>
        }
        {tone === 'danger' &&
        <Alert severity="warning" sx={{ mt: 2 }}>
            This action cannot be easily undone.
          </Alert>
        }
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <Button onClick={onClose} disabled={loading} color="inherit">
          {cancelLabel}
        </Button>
        <Button
          onClick={onConfirm}
          variant="contained"
          color={tone === 'danger' ? 'error' : 'primary'}
          disabled={loading}>
          
          {loading ? 'Working…' : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>);

}