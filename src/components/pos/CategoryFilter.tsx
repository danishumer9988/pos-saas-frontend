import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import type { Category } from '../../types/domain';

interface CategoryFilterProps {
  categories: Category[];
  activeId: string | 'all';
  onChange: (id: string | 'all') => void;
}

export function CategoryFilter({ categories, activeId, onChange }: CategoryFilterProps) {
  return (
    <Stack
      direction="row"
      spacing={0.75}
      sx={{ overflowX: 'auto', pb: 0.5, '&::-webkit-scrollbar': { height: 4 } }}
      role="tablist"
      aria-label="Product categories">
      
      <Chip
        label="All products"
        onClick={() => onChange('all')}
        color={activeId === 'all' ? 'primary' : 'default'}
        variant={activeId === 'all' ? 'filled' : 'outlined'}
        size="small"
        role="tab"
        aria-selected={activeId === 'all'} />
      
      {categories.map((category) =>
      <Chip
        key={category.id}
        label={category.name}
        onClick={() => onChange(category.id)}
        color={activeId === category.id ? 'primary' : 'default'}
        variant={activeId === category.id ? 'filled' : 'outlined'}
        size="small"
        role="tab"
        aria-selected={activeId === category.id}
        sx={{ flexShrink: 0 }} />

      )}
    </Stack>);

}