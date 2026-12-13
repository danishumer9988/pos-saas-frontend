import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import Popover from '@mui/material/Popover';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import { formatMoney } from '../../utils/currency';
import type { Product, ProductVariant } from '../../types/domain';

interface VariantPickerProps {
  product: Product | null;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  onSelect: (product: Product, variant: ProductVariant) => void;
}

export function VariantPicker({ product, anchorEl, onClose, onSelect }: VariantPickerProps) {
  if (!product) return null;

  const color = product.color || '#0f766e';

  return (
    <Popover
      open={Boolean(anchorEl)}
      anchorEl={anchorEl}
      onClose={onClose}
      // Yahan position change ki hai (Right side ke liye)
      anchorOrigin={{ vertical: 'center', horizontal: 'right' }}
      transformOrigin={{ vertical: 'center', horizontal: 'left' }}
      marginThreshold={8}
      PaperProps={{
        sx: {
          width: 260,
          maxWidth: '90vw',
          borderRadius: 2,
          ml: 1, // Card aur popup ke beech thoda gap
          boxShadow: 6
        }
      }}
    >
      <Box sx={{ p: 1.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color, flexShrink: 0 }} />
            <Typography variant="subtitle2" fontWeight={700} noWrap>
              {product.name}
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small" aria-label="Close">
            <CloseIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Stack>

        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
          Choose an option
        </Typography>

        <Stack spacing={0.75}>
          {(product.variants || []).map((variant) => (
            <ButtonBase
              key={variant.id}
              onClick={() => onSelect(product, variant)}
              sx={{
                display: 'block',
                textAlign: 'left',
                width: '100%',
                p: 1,
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
                transition: 'all 0.15s',
                '&:hover': { borderColor: color, bgcolor: `${color}10` },
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={700} sx={{ color }}>
                    {variant.label}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">
                    {variant.sku}
                  </Typography>
                </Box>
                <Typography variant="body2" fontWeight={800} color={color} sx={{ flexShrink: 0 }}>
                  {formatMoney(variant.price)}
                </Typography>
              </Stack>
            </ButtonBase>
          ))}
        </Stack>
      </Box>
    </Popover>
  );
}