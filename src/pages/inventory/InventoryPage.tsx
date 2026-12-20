import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import SearchIcon from '@mui/icons-material/Search';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { StatusChip } from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebounce';
import { catalogService, type StockStatusFilter } from '../../services/catalogService';
import { http } from '../../services/real/http';
import { ApiError, toUserMessage } from '../../services/transport';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { formatMoney, formatNumber } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';
import { stockStatus } from '../../data/catalog';
import type {
  AdjustmentReason,
  Product,
  StockMovement,
} from '../../types/domain';

type InventoryTab = 'overview' | 'movements' | 'adjustments';

const ADJUSTMENT_REASONS: { value: AdjustmentReason; label: string }[] = [
  { value: 'damaged', label: 'Damaged' },
  { value: 'lost', label: 'Lost' },
  { value: 'expired', label: 'Expired' },
  { value: 'correction', label: 'Manual correction' },
  { value: 'opening', label: 'Opening stock' },
  { value: 'other', label: 'Other' },
];

const MOVEMENT_TYPES = ['all', 'sale', 'purchase', 'return', 'adjustment', 'opening'];

function unwrapList<T>(res: any): T[] {
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.rows)) return res.rows;
  return [];
}

function effectiveCost(row: Product): number {
  return row.costPrice > 0 ? row.costPrice : row.salePrice;
}

/* -------------------------------------------------------------------------- */
/*                                    Tabs                                    */
/* -------------------------------------------------------------------------- */

interface OverviewTabProps {
  onOpenAdjustments: () => void;
  onOpenMovements: () => void;
}

function OverviewTab({ onOpenAdjustments, onOpenMovements }: OverviewTabProps) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search, 250);
  const [stock, setStock] = useState<StockStatusFilter>('all');

  const inventory = useAsync(
    () => catalogService.listInventory({ search: debounced }),
    [debounced]
  );

  const rows = useMemo(() => {
    const list = inventory.data ?? [];
    if (stock === 'all') return list;
    return list.filter((row) => stockStatus(row) === stock);
  }, [inventory.data, stock]);

  const totals = useMemo(
    () => ({
      cost: rows.reduce((sum, row) => sum + row.stock * effectiveCost(row), 0),
      retail: rows.reduce((sum, row) => sum + row.stock * row.salePrice, 0),
      low: rows.filter((row) => row.stock > 0 && row.stock <= row.reorderLevel).length,
      out: rows.filter((row) => row.stock <= 0).length,
      anyNoCost: rows.some((r) => r.costPrice === 0 && r.stock > 0),
    }),
    [rows]
  );

  const columns: DataTableColumn<Product>[] = [
    {
      id: 'product',
      label: 'Product',
      sortValue: (row) => row.name,
      render: (row) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" fontWeight={600} noWrap>
            {row.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {row.sku} · {row.categoryName}
          </Typography>
        </Box>
      ),
    },
    { id: 'stock', label: 'On hand', align: 'right', sortValue: (row) => row.stock, render: (row) => formatNumber(row.stock) },
    { id: 'reserved', label: 'Reserved', align: 'right', render: (row) => formatNumber(row.reserved) },
    {
      id: 'available',
      label: 'Available',
      align: 'right',
      sortValue: (row) => row.stock - row.reserved,
      render: (row) => (
        <Typography variant="body2" fontWeight={600}>
          {formatNumber(Math.max(row.stock - row.reserved, 0))}
        </Typography>
      ),
    },
    { id: 'minimum', label: 'Minimum', align: 'right', optional: true, render: (row) => formatNumber(row.minimumStock) },
    { id: 'reorder', label: 'Reorder level', align: 'right', render: (row) => formatNumber(row.reorderLevel) },
    {
      id: 'value',
      label: 'Stock value',
      align: 'right',
      sortValue: (row) => row.stock * effectiveCost(row),
      render: (row) => formatMoney(row.stock * effectiveCost(row)),
    },
    { id: 'status', label: 'Status', render: (row) => <StatusChip status={stockStatus(row)} /> },
  ];

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="flex-end" sx={{ mb: 2 }}>
        <Button onClick={onOpenAdjustments} variant="contained">
          Adjust stock
        </Button>
      </Stack>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 1.5, mb: 2 }}>
        {[
          {
            label: 'Stock value at cost',
            value: formatMoney(totals.cost),
            hint: totals.anyNoCost ? 'Some items have no cost price — sale price used' : undefined,
          },
          { label: 'Retail value', value: formatMoney(totals.retail) },
          { label: 'Low stock lines', value: formatNumber(totals.low) },
          { label: 'Out of stock lines', value: formatNumber(totals.out) },
        ].map((metric) => (
          <Box
            key={metric.label}
            sx={{ p: 1.75, borderRadius: 2, border: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
          >
            <Typography variant="caption" color="text.secondary" noWrap>
              {metric.label}
            </Typography>
            <Typography variant="h3" noWrap>
              {metric.value}
            </Typography>
            {metric.hint && (
              <Typography variant="caption" color="warning.main" display="block" sx={{ mt: 0.25 }}>
                {metric.hint}
              </Typography>
            )}
          </Box>
        ))}
      </Box>

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        loading={inventory.loading}
        error={inventory.error}
        onRetry={inventory.reload}
        rowLabel="stock lines"
        onRowClick={(row) => navigate(`/products/${row.id}`)}
        search={{ value: search, onChange: setSearch, placeholder: 'Search product or SKU' }}
        emptyTitle="No stock lines match"
        emptyDescription="Adjust the filters, or add products to start tracking inventory."
        toolbar={
          <>
            <TextField
              select
              label="Stock status"
              value={stock}
              onChange={(event) => setStock(event.target.value as StockStatusFilter)}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="all">All lines</MenuItem>
              <MenuItem value="in_stock">In stock</MenuItem>
              <MenuItem value="low_stock">Low stock</MenuItem>
              <MenuItem value="out_of_stock">Out of stock</MenuItem>
            </TextField>
            <Button onClick={onOpenMovements} size="small" color="inherit">
              Movements
            </Button>
          </>
        }
      />
    </Box>
  );
}

function MovementsTab() {
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search, 250);
  const [type, setType] = useState('all');

  const movements = useAsync(async () => {
    const res = await http.get<any>('/stock-movements', {
      query: { search: debounced || undefined, type: type === 'all' ? undefined : type },
    });
    return unwrapList<StockMovement>(res);
  }, [debounced, type]);

  const columns: DataTableColumn<StockMovement>[] = [
    { id: 'date', label: 'Date & time', sortValue: (r) => r.createdAt, render: (r) => formatDateTime(r.createdAt) },
    {
      id: 'product',
      label: 'Product',
      sortValue: (r) => r.productName,
      render: (r) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" fontWeight={600} noWrap>
            {r.productName}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {r.sku}
          </Typography>
        </Box>
      ),
    },
    {
      id: 'type',
      label: 'Type',
      render: (r) => (
        <StatusChip
          status={r.quantity < 0 ? 'processing' : 'completed'}
          label={r.type.replace(/_/g, ' ')}
        />
      ),
    },
    { id: 'reference', label: 'Reference', render: (r) => r.reference || '—' },
    { id: 'reason', label: 'Reason', optional: true, render: (r) => r.reason?.replace(/_/g, ' ') ?? '—' },
    {
      id: 'quantity',
      label: 'Change',
      align: 'right',
      sortValue: (r) => r.quantity,
      render: (r) => (
        <Typography variant="body2" fontWeight={700} color={r.quantity < 0 ? 'error.main' : 'success.main'}>
          {r.quantity > 0 ? `+${r.quantity}` : r.quantity}
        </Typography>
      ),
    },
    { id: 'balance', label: 'Balance', align: 'right', render: (r) => formatNumber(r.balanceAfter) },
    { id: 'user', label: 'By', render: (r) => r.userName || '—' },
  ];

  return (
    <DataTable
      columns={columns}
      rows={movements.data ?? []}
      getRowId={(r) => r.id}
      loading={movements.loading}
      error={movements.error}
      onRetry={movements.reload}
      rowLabel="movements"
      initialSort={{ columnId: 'date', direction: 'desc' }}
      search={{ value: search, onChange: setSearch, placeholder: 'Search product, SKU or reference' }}
      emptyTitle="No movements recorded"
      emptyDescription="Sales, purchases, returns and adjustments all appear here."
      toolbar={
        <TextField
          select
          label="Type"
          value={type}
          onChange={(event) => setType(event.target.value)}
          sx={{ minWidth: 170 }}
        >
          {MOVEMENT_TYPES.map((option) => (
            <MenuItem key={option} value={option} sx={{ textTransform: 'capitalize' }}>
              {option === 'all' ? 'All types' : option.replace(/_/g, ' ')}
            </MenuItem>
          ))}
        </TextField>
      }
    />
  );
}

function AdjustmentsTab() {
  const toast = useToast();
  const [productId, setProductId] = useState('');
  const [variantSku, setVariantSku] = useState('');
  const [direction, setDirection] = useState<'increase' | 'decrease'>('decrease');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState<AdjustmentReason>('damaged');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [historySearch, setHistorySearch] = useState('');
  const debouncedHistorySearch = useDebouncedValue(historySearch, 250);

  const products = useAsync(() => catalogService.listProducts({ isOngoing: false }), []);
  const history = useAsync(async () => {
    const res = await http.get<any>('/stock-movements', {
      query: {
        type: 'adjustment',
        search: debouncedHistorySearch || undefined,
      },
    });
    return unwrapList<StockMovement>(res);
  }, [debouncedHistorySearch]);

  const selected = (products.data ?? []).find((p) => p.id === productId);
  const hasVariants = Boolean(selected?.hasVariants && (selected.variants?.length ?? 0) > 0);
  const selectedVariant = hasVariants
    ? (selected?.variants ?? []).find((v) => v.sku === variantSku)
    : undefined;
  const historyRows = history.data ?? [];

  const handleProductChange = (nextId: string) => {
    setProductId(nextId);
    setVariantSku(''); // reset variant when product changes
  };

  const submit = async () => {
    if (hasVariants && !variantSku) {
      setError('This product has variants. Select a variant to adjust.');
      return;
    }
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      await http.post('/inventory/adjustments', {
        productId,
        variantSku: hasVariants ? variantSku : undefined,
        direction,
        quantity: Number(quantity) || 0,
        reason,
        note,
      });
      toast.success('Stock adjusted', 'The movement has been recorded and stock updated.');
      setQuantity('');
      setNote('');
      setVariantSku('');
      history.reload();
      products.reload();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(
          Object.fromEntries(
            Object.entries(err.fieldErrors ?? {}).map(([key, value]) => [
              key,
              Array.isArray(value) ? value.join(' ') : value,
            ])
          )
        );
      } else {
        setError(toUserMessage(err));
      }
    } finally {
      setSaving(false);
    }
  };

  const panelHeight = { xs: 'auto', lg: 560 };

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', lg: '420px minmax(0, 1fr)' },
        gap: 2,
        alignItems: 'stretch',
      }}
    >
      {/* Left: New adjustment form */}
      <Paper
        variant="outlined"
        sx={{
          p: 2.5,
          borderRadius: 2,
          height: panelHeight,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Stack spacing={2.25}>
          <Box>
            <Typography variant="subtitle1" fontWeight={700}>
              New adjustment
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
              Correct stock with a reason and note so the audit trail stays clean.
            </Typography>
          </Box>

          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            select
            size="small"
            label="Product"
            value={productId}
            onChange={(event) => handleProductChange(event.target.value)}
            error={Boolean(fieldErrors.productId)}
            helperText={
              selected
                ? hasVariants
                  ? `This product has ${selected.variants?.length ?? 0} variants — select one below`
                  : `Current stock: ${selected.stock} pcs`
                : 'Choose the product to adjust'
            }
            required
            fullWidth
          >
            {(products.data ?? []).map((product) => (
              <MenuItem key={product.id} value={product.id}>
                {product.name} — {product.sku}
              </MenuItem>
            ))}
          </TextField>

          {hasVariants && (
            <TextField
              select
              size="small"
              label="Variant"
              value={variantSku}
              onChange={(event) => setVariantSku(event.target.value)}
              error={Boolean(fieldErrors.variantSku)}
              helperText={
                selectedVariant
                  ? `Variant stock: ${selectedVariant.stock ?? 0} pcs (product total: ${selected?.stock ?? 0} pcs)`
                  : 'Pick the variant you want to adjust'
              }
              required
              fullWidth
            >
              {(selected?.variants ?? []).map((variant) => (
                <MenuItem key={variant.sku} value={variant.sku}>
                  {variant.label} — {variant.stock ?? 0} pcs ({variant.sku})
                </MenuItem>
              ))}
            </TextField>
          )}

          <Box>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
              Direction
            </Typography>
            <ToggleButtonGroup
              exclusive
              fullWidth
              value={direction}
              onChange={(_, value) => value && setDirection(value)}
              size="small"
            >
              <ToggleButton value="increase" color="success">
                <AddCircleOutlineIcon fontSize="small" sx={{ mr: 1 }} />
                Increase
              </ToggleButton>
              <ToggleButton value="decrease" color="error">
                <RemoveCircleOutlineIcon fontSize="small" sx={{ mr: 1 }} />
                Decrease
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Stack direction="row" spacing={1.5}>
            <TextField
              size="small"
              label="Quantity"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value.replace(/[^0-9]/g, ''))}
              error={Boolean(fieldErrors.quantity)}
              helperText={fieldErrors.quantity || ' '}
              required
              fullWidth
            />
            <TextField
              select
              size="small"
              label="Reason"
              value={reason}
              onChange={(event) => setReason(event.target.value as AdjustmentReason)}
              fullWidth
            >
              {ADJUSTMENT_REASONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          <TextField
            size="small"
            label="Note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            helperText="Appears in the audit log"
            multiline
            minRows={2}
            fullWidth
          />

          <Button
            variant="contained"
            size="large"
            fullWidth
            onClick={submit}
            disabled={saving || !productId || !quantity || (hasVariants && !variantSku)}
          >
            {saving ? 'Recording…' : 'Record adjustment'}
          </Button>
        </Stack>
      </Paper>

      {/* Right: Adjustment history with internal scrollbar */}
      <Paper
        variant="outlined"
        sx={{
          borderRadius: 2,
          height: panelHeight,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          minWidth: 0,
        }}
      >
        <Box sx={{ p: 1.5 }}>
          <TextField
            size="small"
            fullWidth
            placeholder="Search product, SKU or reference"
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
        </Box>

        <Divider />

        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
          {history.loading ? (
            <Box sx={{ display: 'grid', placeItems: 'center', height: '100%', minHeight: 180 }}>
              <CircularProgress size={26} />
            </Box>
          ) : history.error ? (
            <Box sx={{ p: 2 }}>
              <Alert
                severity="error"
                action={
                  <Button color="inherit" size="small" onClick={() => history.reload()}>
                    Retry
                  </Button>
                }
              >
                {history.error}
              </Alert>
            </Box>
          ) : historyRows.length === 0 ? (
            <Box sx={{ display: 'grid', placeItems: 'center', height: '100%', minHeight: 180, p: 2 }}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="subtitle2" fontWeight={600}>
                  No adjustments recorded
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Recorded corrections will be listed here with their reason.
                </Typography>
              </Box>
            </Box>
          ) : (
            <TableContainer>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Product</TableCell>
                    <TableCell>Reference</TableCell>
                    <TableCell>Reason</TableCell>
                    <TableCell align="right">Change</TableCell>
                    <TableCell align="right">Balance</TableCell>
                    <TableCell>By</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {historyRows.map((r) => (
                    <TableRow key={r.id} hover>
                      <TableCell>{formatDateTime(r.createdAt)}</TableCell>
                      <TableCell>{r.productName}</TableCell>
                      <TableCell>{r.reference || '—'}</TableCell>
                      <TableCell>{r.reason?.replace(/_/g, ' ') ?? '—'}</TableCell>
                      <TableCell align="right">
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          color={r.quantity < 0 ? 'error.main' : 'success.main'}
                        >
                          {r.quantity > 0 ? `+${r.quantity}` : r.quantity}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">{formatNumber(r.balanceAfter)}</TableCell>
                      <TableCell>{r.userName || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>

        <Divider />
        <Box sx={{ px: 1.75, py: 1.25, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="caption" color="text.secondary">
            Showing {historyRows.length} adjustment{historyRows.length === 1 ? '' : 's'}
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Main page                                   */
/* -------------------------------------------------------------------------- */

export function InventoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { can } = useAuth();
  const canAdjust = can('inventory', 'edit');

  const rawTab = searchParams.get('tab') as InventoryTab | null;
  let activeTab: InventoryTab = 'overview';
  if (rawTab === 'movements') {
    activeTab = 'movements';
  } else if (rawTab === 'adjustments' && canAdjust) {
    activeTab = 'adjustments';
  }

  const setTab = (tab: InventoryTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'overview') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  return (
    <Box>
      <PageHeader
        title="Inventory & Stock Management"
        description="Live stock, movements and adjustments in one place."
        crumbs={[{ label: 'Live POS' }, { label: 'Inventory & Stock' }]}
      />

      <Paper variant="outlined" sx={{ mb: 2 }}>
        <Tabs
          value={activeTab}
          onChange={(_, value) => setTab(value as InventoryTab)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 1 }}
        >
          <Tab value="overview" label="Overview" />
          <Tab value="movements" label="Stock Movements" />
          {canAdjust && <Tab value="adjustments" label="Adjustments" />}
        </Tabs>
      </Paper>

      {activeTab === 'overview' && (
        <OverviewTab
          onOpenAdjustments={() => setTab('adjustments')}
          onOpenMovements={() => setTab('movements')}
        />
      )}
      {activeTab === 'movements' && <MovementsTab />}
      {activeTab === 'adjustments' && canAdjust && <AdjustmentsTab />}
    </Box>
  );
}