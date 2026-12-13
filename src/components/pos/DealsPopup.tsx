
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import CloseIcon from '@mui/icons-material/Close';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';

import { alpha } from '@mui/material/styles';

import { EmptyState } from '../common/EmptyState';
import { formatMoney } from '../../utils/currency';
import { CATEGORY_COLORS } from './CategoryGrid';

interface DealsPopupProps {
  open: boolean;
  deals: any[];
  onClose: () => void;
  onSelectDeal: (deal: any) => void;
}

export function DealsPopup({
  open,
  deals,
  onClose,
  onSelectDeal,
}: DealsPopupProps) {
  const activeDeals = deals.filter((deal) => deal.status === 'active');

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          height: 'auto',
          maxHeight: '75vh',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
      sx={{
        '& .MuiDialog-container': {
          justifyContent: 'center',
          paddingLeft: { md: '260px' },
          paddingRight: { md: '380px' },
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pb: 1.5,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        Available Deals

        <IconButton onClick={onClose} size="small" aria-label="Close">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      {activeDeals.length === 0 ? (
        <EmptyState
          title="No deals available"
          description="Create deals in the Deals page first."
        />
      ) : (
        <DialogContent
          sx={{
            p: 0,
            flex: 1,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            bgcolor: 'background.default',
          }}
        >
          <Box
            sx={{
              width: '100%',
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              overflowX: 'hidden',
              display: 'grid',
              gridTemplateColumns: {
                xs: 'repeat(auto-fit, minmax(min(100%, 145px), 1fr))',
                sm: 'repeat(auto-fit, minmax(min(100%, 185px), 1fr))',
                md: 'repeat(auto-fit, minmax(min(100%, 205px), 1fr))',
                lg: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
              },
              gap: { xs: 1, sm: 1.5 },
              p: { xs: 1, sm: 1.5 },
              alignContent: 'start',
              gridAutoRows: 'minmax(110px, auto)',
            }}
          >
            {activeDeals.map((deal, index) => {
              const color =
                CATEGORY_COLORS[index % CATEGORY_COLORS.length];

              const components = deal.components ?? [];

              return (
                <ButtonBase
                  key={deal.id}
                  onClick={() => onSelectDeal(deal)}
                  focusRipple
                  sx={{
                    width: '100%',
                    minWidth: 0,
                    height: '100%',
                    minHeight: 110,

                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',

                    textAlign: 'center',

                    borderRadius: 2,
                    border: '2px solid',
                    borderColor: color,

                    bgcolor: alpha(color, 0.08),

                    p: { xs: 1, sm: 1.5 },

                    transition: 'all 0.2s',
                    overflow: 'hidden',

                    '&:hover': {
                      bgcolor: alpha(color, 0.15),
                      transform: 'translateY(-2px)',
                      boxShadow: `0 8px 24px ${alpha(color, 0.25)}`,
                    },
                  }}
                >
                  <Typography
                    variant="body1"
                    fontWeight={800}
                    sx={{
                      color,
                      textAlign: 'center',
                      lineHeight: 1.2,
                      fontSize: {
                        xs: '0.85rem',
                        sm: '0.9rem',
                      },
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {deal.name}
                  </Typography>

                  <Typography
                    variant="body2"
                    fontWeight={700}
                    sx={{
                      color,
                      mt: 0.5,
                      fontSize: '0.8rem',
                    }}
                  >
                    {formatMoney(deal.price)}
                  </Typography>

                  <Chip
                    size="small"
                    icon={<LocalOfferOutlinedIcon />}
                    label={`${components.length} ${
                      components.length === 1 ? 'item' : 'items'
                    }`}
                    sx={{
                      mt: 0.5,
                      height: 18,
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      bgcolor: 'background.paper',
                      color,
                      '& .MuiChip-icon': {
                        color,
                        fontSize: '0.8rem',
                      },
                    }}
                  />

                  <Typography
                    variant="caption"
                    sx={{
                      color: 'text.secondary',
                      mt: 0.5,
                      width: '100%',
                      fontSize: '0.65rem',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {components
                      .map(
                        (component: any) =>
                          `${component.quantity}x ${component.productName}${
                            component.variantLabel
                              ? ` (${component.variantLabel})`
                              : ''
                          }`
                      )
                      .join(', ')}
                  </Typography>
                </ButtonBase>
              );
            })}
          </Box>
        </DialogContent>
      )}

      <DialogActions
        sx={{
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <Button onClick={onClose} color="inherit">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
