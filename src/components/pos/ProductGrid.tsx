import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import { ProductCard } from './ProductCard';
import { EmptyState } from '../common/EmptyState';
import { ErrorState } from '../common/ErrorState';
import type { Product } from '../../types/domain';

interface ProductGridProps {
  products: Product[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelect: (product: Product, anchorEl: HTMLElement) => void;
  size: 'compact' | 'comfortable' | 'large';
  themeColor?: string;
}

export function ProductGrid({ products, loading, error, onRetry, onSelect, size }: ProductGridProps) {
  if (error) return <ErrorState message={error} onRetry={onRetry} />;

  const sorted = [...products].sort((a, b) => {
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
          sm: 'repeat(3, 1fr)'
        },
        gap: 1.5, // Slightly smaller gap
        p: 1.5,
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        alignContent: 'start'
      }}>
      {loading &&
        Array.from({ length: 9 }).map((_, index) =>
          <Skeleton key={index} variant="rounded" height={110} sx={{ borderRadius: 2 }} />
        )}

      {!loading &&
        sorted.map((product, index) =>
          <ProductCard key={product.id} product={product} onSelect={onSelect} size={size} index={index} />
        )}

      {!loading && sorted.length === 0 &&
        <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gridColumn: '1 / -1' }}>
          <EmptyState
            icon={<SearchOffIcon fontSize="small" />}
            title="No products match this search"
            description="Try a different name or SKU." />
        </Box>
      }
    </Box>
  );
}