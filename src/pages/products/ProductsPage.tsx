import { useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebounce';
import { catalogService } from '../../services/catalogService';
import { toUserMessage } from '../../services/errors';
import { useToast } from '../../contexts/ToastContext';
import { formatMoney } from '../../utils/currency';
import type { Product } from '../../types/domain';
import { CategoriesPage } from './CategoriesPage';
import { DealsPage } from './DealsPage';

type ProductsTab = 'all' | 'categories' | 'deals';

function AllProductsTab({ onNewProduct }: { onNewProduct: () => void }) {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search, 250);

  const { data, loading, error, reload } = useAsync(
    () => catalogService.listProducts({ search: debounced }),
    [debounced]
  );

  const rows = data ?? [];

  const totals = useMemo(() => ({
    total: rows.length,
    lowStock: rows.filter((r) => !r.isOngoing && Number(r.stock) > 0 && Number(r.stock) <= r.reorderLevel).length,
    outOfStock: rows.filter((r) => !r.isOngoing && Number(r.stock) <= 0).length,
    stockValue: rows.reduce((s, r) => s + Number(r.stock) * r.costPrice, 0),
  }), [rows]);

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await catalogService.deleteProduct(id);
      toast.success('Product deleted', name);
      reload();
    } catch (err) {
      toast.error('Could not delete product', toUserMessage(err));
    }
  };

  const stockCell = (r: Product) => {
    if (r.isOngoing) {
      return <Chip size="small" label="Ongoing" color="primary" variant="outlined" />;
    }
    const value = Number(r.stock) || 0;
    const unit = r.unit || 'pcs';
    const out = value <= 0;
    const low = !out && value <= r.reorderLevel;
    return (
      <Stack spacing={0.25} alignItems="flex-end">
        <Typography
          variant="body2"
          fontWeight={700}
          color={out ? 'error.main' : low ? 'warning.main' : 'text.primary'}
        >
          {value} {unit}
        </Typography>
        {out && <Typography variant="caption" color="error.main">Out of stock</Typography>}
        {low && <Typography variant="caption" color="warning.main">Reorder at {r.reorderLevel}</Typography>}
      </Stack>
    );
  };

  const columns: DataTableColumn<Product>[] = [
    {
      id: 'name',
      label: 'Product',
      sortValue: (r) => r.name,
      render: (r) => (
        <Box>
          <Typography variant="body2" fontWeight={600}>{r.name}</Typography>
          <Typography variant="caption" color="text.secondary">{r.sku}</Typography>
        </Box>
      ),
    },
    {
      id: 'category',
      label: 'Category',
      sortValue: (r) => r.categoryName || '',
      render: (r) => r.categoryName || '-',
    },
    {
      id: 'stock',
      label: 'Stock',
      align: 'right',
      sortValue: (r) => (r.isOngoing ? -1 : Number(r.stock)),
      render: stockCell,
    },
    {
      id: 'price',
      label: 'Sale Price',
      align: 'right',
      sortValue: (r) => r.salePrice,
      render: (r) => <Typography fontWeight={600}>{formatMoney(r.salePrice)}</Typography>,
    },
    {
      id: 'actions',
      label: '',
      align: 'right',
      render: (r) => (
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <Button size="small" component={RouterLink} to={`/products/${r.id}/edit`}>Edit</Button>
          <Button size="small" color="error" onClick={() => handleDelete(r.id, r.name)}>Delete</Button>
        </Stack>
      ),
    },
  ];

  return (
    <Box>
      <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mb: 2 }}>
        <Button
          startIcon={<RefreshIcon />}
          variant="outlined"
          color="inherit"
          onClick={reload}
          disabled={loading}
        >
          Refresh
        </Button>
        <Button startIcon={<AddIcon />} variant="contained" onClick={onNewProduct}>
          Add product
        </Button>
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 1.5,
          mb: 2,
        }}
      >
        {[
          { label: 'Total products', value: String(totals.total) },
          { label: 'Low stock', value: String(totals.lowStock) },
          { label: 'Out of stock', value: String(totals.outOfStock) },
          { label: 'Stock value (cost)', value: formatMoney(totals.stockValue) },
        ].map((card) => (
          <Box key={card.label} sx={{ p: 1.75, borderRadius: 2, border: 1, borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary" noWrap>{card.label}</Typography>
            <Typography variant="h3" noWrap>{card.value}</Typography>
          </Box>
        ))}
      </Box>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={<Button onClick={reload} size="small" color="inherit">Retry</Button>}
        >
          {error}
        </Alert>
      )}

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        loading={loading}
        rowLabel="products"
        search={{ value: search, onChange: setSearch, placeholder: 'Search by name, SKU or barcode' }}
        emptyTitle="No products yet"
        emptyDescription="Add your first product to start selling."
        emptyAction={
          <Button variant="contained" onClick={onNewProduct}>
            Add product
          </Button>
        }
        initialSort={{ columnId: 'name', direction: 'asc' }}
      />
    </Box>
  );
}

export function ProductsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: ProductsTab =
    rawTab === 'categories' || rawTab === 'deals' ? rawTab : 'all';

  const setTab = (tab: ProductsTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'all') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  return (
    <Box>
      <PageHeader
        title="Products"
        description="Manage products, categories and deals."
        crumbs={[{ label: 'Admin' }, { label: 'Products' }]}
      />

      <Paper variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
        <Tabs
          value={activeTab}
          onChange={(_, value) => setTab(value as ProductsTab)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 1 }}
        >
          <Tab value="all" label="All products" />
          <Tab value="categories" label="Categories" />
          <Tab value="deals" label="Deals" />
        </Tabs>
      </Paper>

      {activeTab === 'all' && (
        <AllProductsTab onNewProduct={() => navigate('/products/new')} />
      )}
      {activeTab === 'categories' && <CategoriesPage inTab />}
      {activeTab === 'deals' && <DealsPage inTab />}
    </Box>
  );
}