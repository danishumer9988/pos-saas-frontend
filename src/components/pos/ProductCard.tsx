import ButtonBase from '@mui/material/ButtonBase';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { formatMoney } from '../../utils/currency';
import { CATEGORY_COLORS } from './CategoryGrid';
import type { Product } from '../../types/domain';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product, anchorEl: HTMLElement) => void;
  size: 'compact' | 'comfortable' | 'large';
  index: number;
}

export function ProductCard({ product, onSelect, index }: ProductCardProps) {
  const disabled = product.status === 'inactive';
  const color = product.color || CATEGORY_COLORS[index % CATEGORY_COLORS.length];

  return (
    <ButtonBase
      onClick={(e) => !disabled && onSelect(product, e.currentTarget)}
      disabled={disabled}
      focusRipple
      sx={{
        width: '100%',
        height: 110, // Fixed smaller height instead of aspectRatio
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        borderRadius: 2,
        border: '2px solid',
        borderColor: disabled ? 'divider' : color,
        bgcolor: disabled ? 'action.disabledBackground' : alpha(color, 0.08),
        p: 1, // Reduced padding
        opacity: disabled ? 0.6 : 1,
        transition: 'all 0.2s',
        '&:hover': disabled ? undefined : {
          bgcolor: alpha(color, 0.15),
          transform: 'scale(1.02)',
          boxShadow: `0 8px 24px ${alpha(color, 0.25)}`
        },
      }}>
      
      <Typography variant="body1" fontWeight={800} sx={{ color, textAlign: 'center', lineHeight: 1.2, fontSize: '0.9rem' }}>
        {product.name}
      </Typography>

      <Typography variant="body2" fontWeight={700} sx={{ color, mt: 0.5, fontSize: '0.8rem' }}>
        {formatMoney(product.salePrice)}
      </Typography>

      {product.hasVariants && (
        <Chip
          size="small"
          label={`${product.variants?.length || 0} options`}
          sx={{ mt: 0.5, height: 16, fontSize: '0.6rem', fontWeight: 700, bgcolor: 'background.paper', color }}
        />
      )}
    </ButtonBase>
  );
}