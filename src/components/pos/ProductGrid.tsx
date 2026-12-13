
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

export function ProductGrid({
  products,
  loading,
  error,
  onRetry,
  onSelect,
  size,
}: ProductGridProps) {
  if (error) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  const sorted = [...products].sort((a, b) => {
    const orderA = a.display_order ?? 0;
    const orderB = b.display_order ?? 0;

    if (orderA !== orderB) return orderA - orderB;

    return a.name.localeCompare(b.name);
  });

  return (
    <Box
      sx={{
        display: 'grid',

        // Responsive automatic columns.
        // Cards expand to fill available horizontal space.
        gridTemplateColumns: {
          xs: 'repeat(auto-fit, minmax(min(100%, 145px), 1fr))',
          sm: 'repeat(auto-fit, minmax(min(100%, 185px), 1fr))',
          md: 'repeat(auto-fit, minmax(min(100%, 205px), 1fr))',
          lg: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
        },

        gap: { xs: 1, sm: 1.5 },

        p: { xs: 1, sm: 1.5 },

        width: '100%',
        flex: 1,
        minWidth: 0,
        minHeight: 0,

        overflowY: 'auto',
        overflowX: 'hidden',

        alignContent: 'start',
        gridAutoRows: 'minmax(110px, auto)',
      }}
    >
      {loading &&
        Array.from({ length: 9 }).map((_, index) => (
          <Skeleton
            key={index}
            variant="rounded"
            height={110}
            sx={{
              width: '100%',
              borderRadius: 2,
            }}
          />
        ))}

      {!loading &&
        sorted.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            onSelect={onSelect}
            size={size}
            index={index}
          />
        ))}

      {!loading && sorted.length === 0 && (
        <Box
          sx={{
            width: '100%',
            minHeight: 200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gridColumn: '1 / -1',
          }}
        >
          <EmptyState
            icon={<SearchOffIcon fontSize="small" />}
            title="No products match this search"
            description="Try a different name or SKU."
          />
        </Box>
      )}
    </Box>
  );
}
