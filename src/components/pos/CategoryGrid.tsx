import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import { alpha } from '@mui/material/styles';
import type { Category } from '../../types/domain';

export const CATEGORY_COLORS = [
  '#0f766e', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ef4444',
  '#10b981', '#ec4899', '#6366f1', '#14b8a6', '#f43f5e',
  '#84cc16', '#06b6d4', '#d946ef', '#eab308', '#3b82f6',
  '#22c55e', '#a855f7', '#e11d48', '#0284c7', '#f97316'
];

export function getCategoryColor(index: number, customColor?: string) {
  if (customColor) return customColor;
  return CATEGORY_COLORS[index % CATEGORY_COLORS.length];
}

interface CategoryGridProps {
  categories: Category[];
  onSelect: (category: Category, index: number) => void;
}

export function CategoryGrid({ categories, onSelect }: CategoryGridProps) {
  if (categories.length === 0) return null;

  const sorted = [...categories].sort((a, b) => {
    const orderA = a.display_order || 0;
    const orderB = b.display_order || 0;
    if (orderA !== orderB) return orderA - orderB;
    return a.name.localeCompare(b.name);
  });

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'repeat(2, 1fr)',
          sm: 'repeat(3, 1fr)',
          md: 'repeat(4, 1fr)',
          lg: 'repeat(5, 1fr)'
        },
        gap: 1.5,
        p: 1.5,
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        alignContent: 'start'
      }}>
      {sorted.map((category, index) => {
        const color = getCategoryColor(index, category.color);
        return (
          <ButtonBase
            key={category.id}
            onClick={() => onSelect(category, index)}
            sx={{
              minHeight: 130,
              borderRadius: 3,
              border: '2px solid',
              borderColor: color,
              bgcolor: alpha(color, 0.08),
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              p: 2,
              transition: 'all 0.2s',
              '&:hover': {
                bgcolor: alpha(color, 0.15),
                transform: 'scale(1.02)',
                boxShadow: `0 8px 24px ${alpha(color, 0.25)}`
              }
            }}
          >
            <Typography variant="h5" fontWeight={800} sx={{ color, textAlign: 'center', lineHeight: 1.2 }}>
              {category.name}
            </Typography>
            <Typography variant="caption" sx={{ color, opacity: 0.8, mt: 1, fontWeight: 600 }}>
              {category.productCount || 0} items
            </Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}