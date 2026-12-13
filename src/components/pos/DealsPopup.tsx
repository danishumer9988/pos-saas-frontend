import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import { alpha } from '@mui/material/styles';
import { EmptyState } from '../common/EmptyState';
import { formatMoney } from '../../utils/currency';

interface DealsPopupProps {
  open: boolean;
  deals: any[];
  onClose: () => void;
  onSelectDeal: (deal: any) => void;
}

export function DealsPopup({ open, deals, onClose, onSelectDeal }: DealsPopupProps) {
  const activeDeals = deals.filter(d => d.status === 'active');

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="sm" 
      fullWidth
      PaperProps={{ sx: { height: 'auto', maxHeight: '75vh', display: 'flex', flexDirection: 'column' } }}
      sx={{
        '& .MuiDialog-container': {
          justifyContent: 'center',
          paddingLeft: { md: '260px' },
          paddingRight: { md: '380px' },
        }
      }}
    >
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1.5, borderBottom: 1, borderColor: 'divider' }}>
        Available Deals
        <IconButton onClick={onClose} size="small" aria-label="Close">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      
      {activeDeals.length === 0 ? (
        <EmptyState title="No deals available" description="Create deals in the Deals page first." />
      ) : (
        <DialogContent sx={{ p: 0, flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
          <Box sx={{ maxHeight: 'calc(4 * 150px)', overflowY: 'auto' }}>
            <Box sx={{ 
              display: 'grid', 
              gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)' }, 
              gap: 1.5, 
              p: 1.5,
              alignContent: 'start'
            }}>
              {activeDeals.map(deal => {
                const color = '#0f766e';
                return (
                  <Button
                    key={deal.id}
                    onClick={() => onSelectDeal(deal)}
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: 110,
                      p: 1,
                      borderRadius: 2,
                      border: '2px solid',
                      borderColor: color,
                      bgcolor: alpha(color, 0.08),
                      textAlign: 'center',
                      transition: 'all 0.2s',
                      '&:hover': { 
                        bgcolor: alpha(color, 0.15), 
                        transform: 'scale(1.02)', 
                        boxShadow: `0 8px 24px ${alpha(color, 0.25)}` 
                      }
                    }}
                  >
                    <Typography variant="body1" fontWeight={800} sx={{ color, textAlign: 'center', lineHeight: 1.2, fontSize: '0.9rem' }}>
                      {deal.name}
                    </Typography>

                    <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', mt: 0.5, display: 'block', width: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {deal.components.map((c: any) => `${c.quantity}x ${c.productName}${c.variantLabel ? ` (${c.variantLabel})` : ''}`).join(', ')}
                    </Typography>

                    <Typography variant="body2" fontWeight={700} sx={{ color, mt: 0.5, fontSize: '0.8rem' }}>
                      {formatMoney(deal.price)}
                    </Typography>
                  </Button>
                );
              })}
            </Box>
          </Box>
        </DialogContent>
      )}

      <DialogActions sx={{ borderTop: 1, borderColor: 'divider' }}>
        <Button onClick={onClose} color="inherit">Close</Button>
      </DialogActions>
    </Dialog>
  );
}