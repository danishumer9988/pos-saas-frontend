import Chip from '@mui/material/Chip';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_MAP: Record<string, {tone: StatusTone;label: string;}> = {
  paid: { tone: 'success', label: 'Paid' },
  completed: { tone: 'success', label: 'Completed' },
  received: { tone: 'success', label: 'Received' },
  active: { tone: 'success', label: 'Active' },
  closed: { tone: 'neutral', label: 'Closed' },
  open: { tone: 'success', label: 'Open' },
  in_stock: { tone: 'success', label: 'In stock' },
  submitted: { tone: 'success', label: 'Submitted' },
  pending: { tone: 'warning', label: 'Pending' },
  partial: { tone: 'warning', label: 'Partial' },
  ordered: { tone: 'info', label: 'Ordered' },
  in_transit: { tone: 'info', label: 'In transit' },
  in_progress: { tone: 'info', label: 'In progress' },
  processing: { tone: 'info', label: 'Processing' },
  low_stock: { tone: 'warning', label: 'Low stock' },
  out_of_stock: { tone: 'danger', label: 'Out of stock' },
  cancelled: { tone: 'danger', label: 'Cancelled' },
  failed: { tone: 'danger', label: 'Failed' },
  refunded: { tone: 'danger', label: 'Refunded' },
  inactive: { tone: 'neutral', label: 'Inactive' },
  draft: { tone: 'neutral', label: 'Draft' },
  not_applicable: { tone: 'neutral', label: 'Not applicable' }
};

const COLOR: Record<StatusTone, 'success' | 'warning' | 'error' | 'info' | 'default'> = {
  success: 'success',
  warning: 'warning',
  danger: 'error',
  info: 'info',
  neutral: 'default'
};

interface StatusChipProps {
  status: string;
  label?: string;
  size?: 'small' | 'medium';
}

export function StatusChip({ status, label, size = 'small' }: StatusChipProps) {
  const config = TONE_MAP[status] ?? { tone: 'neutral' as StatusTone, label: status.replace(/_/g, ' ') };
  return (
    <Chip
      size={size}
      variant="outlined"
      color={COLOR[config.tone]}
      label={label ?? config.label}
      sx={{ textTransform: 'capitalize' }} />);


}