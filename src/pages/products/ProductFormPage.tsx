import { useEffect, useMemo, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState } from '../../components/common/ErrorState';
import { useAsync } from '../../hooks/useAsync';
import { catalogService } from '../../services/catalogService';
import { useToast } from '../../contexts/ToastContext';
import { parseAmount, paisaToInput } from '../../utils/currency';
import { CATEGORY_COLORS } from '../../components/pos/CategoryGrid';
import type { Category, Product } from '../../types/domain';

interface VariantState { id: string; label: string; price: string; stock: string; }
interface FormState {
  name: string; description: string; categoryId: string; unit: string;
  costPrice: string;
  salePrice: string; stock: string; minimumStock: string; active: boolean;
  isOngoing: boolean; variants: VariantState[]; display_order: string; color: string;
}
const DEFAULT_UNIT = 'Piece';
const EMPTY: FormState = {
  name: '', description: '', categoryId: '', unit: DEFAULT_UNIT, costPrice: '0', salePrice: '',
  stock: '0', minimumStock: '0', active: true, isOngoing: false,
  variants: [], display_order: '0', color: ''
};

export function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const customColorInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [overwriteOrder, setOverwriteOrder] = useState(false);
  const [categoryProducts, setCategoryProducts] = useState<Product[]>([]);
  const [loadingOrder, setLoadingOrder] = useState(false);

  const categories = useAsync(() => catalogService.listCategories(), []);
  const existing = useAsync(() => id ? catalogService.getProduct(id) : Promise.resolve(null), [id]);
  const selectedCategory = useMemo(
    () => (categories.data ?? []).find((category) => category.id === form.categoryId),
    [categories.data, form.categoryId]
  );
  const measurementUnits = useMemo(() => {
    const options = selectedCategory?.unit_options?.map((unit) => unit.trim()).filter(Boolean) ?? [];
    const available = options.length ? options : [DEFAULT_UNIT];
    return form.unit && !available.includes(form.unit) ? [...available, form.unit] : available;
  }, [selectedCategory, form.unit]);

  const isCustomColor = Boolean(form.color) && !CATEGORY_COLORS.includes(form.color);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const loadCategoryOrder = async (categoryId: string, currentProductId?: string) => {
    if (!categoryId) { setCategoryProducts([]); return; }
    setLoadingOrder(true);
    try {
      const products = await catalogService.listProducts({ categoryId, status: 'all' });
      setCategoryProducts(products.filter((product) => product.id !== currentProductId));
      if (!isEdit) {
        const nextOrder = products.filter((product) => product.id !== currentProductId)
          .reduce((max, product) => Math.max(max, Number(product.display_order) || 0), -1) + 1;
        setForm((current) => current.categoryId === categoryId
          ? { ...current, display_order: String(nextOrder) }
          : current);
      }
    } catch {
      setCategoryProducts([]);
    } finally {
      setLoadingOrder(false);
    }
  };

  useEffect(() => {
    if (!existing.data) return;
    const product = existing.data;
    setForm({
      name: product.name,
      description: product.description || '',
      categoryId: product.categoryId || '',
      unit: product.unit || DEFAULT_UNIT,
      costPrice: paisaToInput(product.costPrice || 0),
      salePrice: paisaToInput(product.salePrice || 0),
      stock: String(product.stock || 0),
      minimumStock: String(product.reorderLevel || 0),
      active: product.status === 'active',
      isOngoing: product.isOngoing || false,
      variants: product.variants?.map((variant: any) => ({
        id: variant.id, label: variant.label, price: paisaToInput(variant.price), stock: String(variant.stock || 0)
      })) || [],
      display_order: String(product.display_order ?? 0),
      color: product.color || ''
    });
    void loadCategoryOrder(product.categoryId, product.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing.data]);

  useEffect(() => {
    if (!isEdit && categories.data?.length && !form.categoryId) {
      const firstCategory = categories.data[0];
      setForm((current) => ({ ...current, categoryId: firstCategory.id, unit: firstCategory.unit_options?.[0] || DEFAULT_UNIT }));
      void loadCategoryOrder(firstCategory.id);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories.data, isEdit, form.categoryId]);

  const handleCategoryChange = (categoryId: string) => {
    const category = (categories.data ?? []).find((item) => item.id === categoryId);
    setForm((current) => ({
      ...current,
      categoryId,
      unit: category?.unit_options?.[0] || DEFAULT_UNIT,
      display_order: '0'
    }));
    setOverwriteOrder(false);
    void loadCategoryOrder(categoryId);
  };

  const addVariant = () => setForm((current) => ({
    ...current,
    variants: [...current.variants, { id: `v-${Date.now()}-${current.variants.length}`, label: '', price: '', stock: '0' }]
  }));
  const updateVariant = (index: number, patch: Partial<VariantState>) => setForm((current) => {
    const variants = [...current.variants];
    variants[index] = { ...variants[index], ...patch };
    return { ...current, variants };
  });
  const removeVariant = (index: number) => setForm((current) => ({ ...current, variants: current.variants.filter((_, i) => i !== index) }));

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = 'Item name is required';
    if (!form.categoryId) errors.categoryId = 'Category is required';
    if (form.variants.length) {
      if (form.variants.some((variant) => !variant.label.trim() || !variant.price || Number(variant.stock) < 0)) {
        errors.variants = 'Every measurement needs a name, price and valid stock quantity.';
      }
    } else if (!form.salePrice) errors.salePrice = 'Price is required';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const submit = async () => {
    if (!validate()) { setError('Please correct the highlighted fields and try again.'); return; }
    setSaving(true); setError(null);
    const attributeName = /lit|ml|litr|volume/i.test(form.unit) ? 'Volume'
      : /kg|gram|weight/i.test(form.unit) ? 'Weight'
      : /pack|box|carton|case/i.test(form.unit) ? 'Pack' : 'Size';
    const processedVariants = form.variants.map((variant) => ({
      id: variant.id,
      label: variant.label.trim(),
      price: parseAmount(variant.price),
      stock: Number(variant.stock) || 0,
      sku: `${form.name.substring(0, 3).toUpperCase()}-${variant.label.trim().toUpperCase().replace(/\s+/g, '')}`,
      barcode: '',
      attributes: { [attributeName]: variant.label.trim() }
    }));
    const payload = {
      name: form.name.trim(), sku: `SKU-${Date.now()}`, barcode: '',
      description: form.description.trim(), categoryId: form.categoryId,
      unit: form.unit || DEFAULT_UNIT,
      cost_price: parseAmount(form.costPrice || '0'),
      sale_price: form.variants.length ? processedVariants[0].price : parseAmount(form.salePrice),
      stock: form.isOngoing ? 0 : (form.variants.length ? processedVariants.reduce((sum, variant) => sum + variant.stock, 0) : Number(form.stock) || 0),
      reorder_level: form.isOngoing ? 0 : (form.variants.length ? 0 : Number(form.minimumStock) || 0),
      status: form.active ? 'active' : 'inactive', brandId: null,
      is_ongoing: form.isOngoing, has_variants: form.variants.length > 0,
      variants: processedVariants, display_order: Math.max(0, Number(form.display_order) || 0),
      color: form.color, overwrite_display_order: overwriteOrder
    };
    try {
      if (isEdit && id) {
        await catalogService.updateProduct(id, payload);
        toast.success('Item updated', `${payload.name} has been saved.`);
      } else {
        await catalogService.createProduct(payload);
        toast.success('Item created', `${payload.name} is now available on the menu.`);
      }
      navigate('/products');
    } catch (err: any) {
      setError(err.message || 'Failed to save item');
      if (err.fieldErrors) setFieldErrors(Object.fromEntries(Object.entries(err.fieldErrors).map(([key, value]) => [key, Array.isArray(value) ? value.join(' ') : String(value)])));
    } finally { setSaving(false); }
  };

  if (isEdit && existing.error) return <ErrorState message={existing.error} onRetry={existing.reload} />;

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <PageHeader
        title={isEdit ? 'Edit item' : 'Add item'}
        description="Create a product and configure its measurement, pricing and stock."
        crumbs={[{ label: 'Products', to: '/products' }, { label: isEdit ? 'Edit' : 'New' }]}
        actions={<>
          <Button color="inherit" variant="outlined" onClick={() => navigate('/products')}>Cancel</Button>
          <Button variant="contained" onClick={submit} disabled={saving}>{saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create item'}</Button>
        </>}
      />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5, md: 3 }, width: '100%', maxWidth: 1120, boxSizing: 'border-box' }}>
        <Stack spacing={{ xs: 2.5, md: 3 }}>
          <Box>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>ITEM DETAILS</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: { xs: 1.5, md: 2 } }}>
              <TextField label="Item Name" value={form.name} onChange={(event) => set('name', event.target.value)} placeholder="e.g. Chicken Burger, Cappuccino" error={Boolean(fieldErrors.name)} helperText={fieldErrors.name || ' '} required fullWidth />
              <TextField select label="Category" value={form.categoryId} onChange={(event) => handleCategoryChange(event.target.value)} error={Boolean(fieldErrors.categoryId)} helperText={fieldErrors.categoryId || <span>Can't find it? <Link component={RouterLink} to="/products?tab=categories" underline="hover">Create a category</Link></span>} required fullWidth>
                {(categories.data ?? []).map((category: Category) => <MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>)}
              </TextField>
              <TextField select label="Measurement Unit" value={form.unit} onChange={(event) => set('unit', event.target.value)} helperText={selectedCategory?.unit_options?.length ? `Units configured for ${selectedCategory.name}` : 'No units configured for this category. Using the default unit.'} fullWidth>
                {measurementUnits.map((unit) => <MenuItem key={unit} value={unit}>{unit}</MenuItem>)}
              </TextField>
              <TextField label="Display Order" type="number" value={form.display_order} onChange={(event) => set('display_order', event.target.value)} helperText={loadingOrder ? 'Checking existing products…' : `Next available position: ${categoryProducts.length ? Math.max(...categoryProducts.map((product) => Number(product.display_order) || 0)) + 1 : 0}`} fullWidth inputProps={{ min: 0 }} />
              <TextField label="Cost Price" value={form.costPrice} onChange={(event) => set('costPrice', event.target.value.replace(/[^0-9.]/g, ''))} placeholder="e.g. 40" helperText="What you paid per unit — used for stock valuation" fullWidth />
              <Box sx={{ gridColumn: { xs: '1', md: '1 / -1' }, minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>CARD COLOR (OPTIONAL)</Typography>
                <Stack direction="row" spacing={1.25} useFlexGap flexWrap="wrap" alignItems="center" sx={{ width: '100%' }}>
                  {CATEGORY_COLORS.map((color) => <Box key={color} role="button" aria-label={`Select ${color} colour`} aria-pressed={form.color === color} tabIndex={0} onClick={() => set('color', form.color === color ? '' : color)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') set('color', form.color === color ? '' : color); }} sx={{ flex: '0 0 auto', width: 30, height: 30, borderRadius: '50%', bgcolor: color, cursor: 'pointer', border: form.color === color ? '3px solid' : '1px solid', borderColor: form.color === color ? 'text.primary' : 'divider', boxSizing: 'border-box', '&:hover': { transform: 'scale(1.1)' } }} />)}
                  <Tooltip title="Pick custom colour">
                    <Box
                      role="button"
                      aria-label="Pick custom colour"
                      tabIndex={0}
                      onClick={() => customColorInputRef.current?.click()}
                      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') customColorInputRef.current?.click(); }}
                      sx={{
                        flex: '0 0 auto', width: 30, height: 30, borderRadius: '50%', cursor: 'pointer',
                        border: isCustomColor ? '3px solid' : '1px dashed',
                        borderColor: isCustomColor ? 'text.primary' : 'text.secondary',
                        bgcolor: isCustomColor ? form.color : 'transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxSizing: 'border-box',
                        transition: 'transform 0.1s',
                        '&:hover': { transform: 'scale(1.1)' },
                      }}
                    >
                      <PaletteOutlinedIcon sx={{ fontSize: 16, color: isCustomColor ? 'white' : 'text.secondary' }} />
                    </Box>
                  </Tooltip>
                  {form.color && <Button size="small" color="inherit" onClick={() => set('color', '')}>Clear colour</Button>}
                  <input
                    ref={customColorInputRef}
                    type="color"
                    value={form.color || '#176b87'}
                    onChange={(event) => set('color', event.target.value)}
                    style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: 0, height: 0 }}
                    aria-label="Custom colour picker"
                  />
                </Stack>
              </Box>
              <TextField label="Description" value={form.description} onChange={(event) => set('description', event.target.value)} placeholder="Add product details" multiline minRows={2} fullWidth sx={{ gridColumn: { xs: '1', md: '1 / -1' } }} />
            </Box>
            {categoryProducts.length > 0 && <FormControlLabel sx={{ mt: 1 }} control={<Switch checked={overwriteOrder} onChange={(event) => setOverwriteOrder(event.target.checked)} />} label="Insert at this position and shift the other products down" />}
            {overwriteOrder && <Alert severity="info" sx={{ mt: 1 }}>Saving will move the product at this position down one place, and shift the following products as well.</Alert>}
          </Box>

          <Divider />
          <Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} spacing={1} sx={{ mb: 1 }}>
              <Typography variant="subtitle2" color="text.secondary">MEASUREMENTS / VARIATIONS</Typography>
              <Button size="small" startIcon={<AddIcon />} onClick={addVariant} sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}>Add Measurement</Button>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Add a separate row for each size, volume or pack option. Enter its price and stock in that row.</Typography>
            {form.variants.length > 0 ? <Stack spacing={1.5}>
              {form.variants.map((variant, index) => <Box key={variant.id} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1.5fr) minmax(110px, 1fr) minmax(100px, .8fr) auto' }, gap: 1.25, alignItems: 'center', p: 1.5, border: '1px solid', borderColor: 'divider', borderRadius: 2, minWidth: 0 }}>
                <TextField label={`Measurement ${index + 1}`} value={variant.label} onChange={(event) => updateVariant(index, { label: event.target.value })} placeholder={form.unit === 'Piece' ? 'e.g. Single, Pack of 6' : `e.g. 500 ${form.unit}`} size="small" fullWidth required />
                <TextField label="Price" value={variant.price} onChange={(event) => updateVariant(index, { price: event.target.value.replace(/[^0-9.]/g, '') })} size="small" fullWidth required />
                {!form.isOngoing && <TextField label="Stock" value={variant.stock} onChange={(event) => updateVariant(index, { stock: event.target.value.replace(/[^0-9]/g, '') })} size="small" fullWidth required />}
                <IconButton color="error" onClick={() => removeVariant(index)} aria-label="Remove measurement"><DeleteOutlineIcon /></IconButton>
              </Box>)}
              {fieldErrors.variants && <Typography color="error" variant="caption">{fieldErrors.variants}</Typography>}
            </Stack> : <Alert severity="info" variant="outlined">No measurements added. This product will use one price and one stock quantity.</Alert>}
          </Box>

          {form.variants.length === 0 && <>
            <Divider />
            <Box>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1.5 }}>PRICING & INVENTORY</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
                <TextField label="Sale Price" value={form.salePrice} onChange={(event) => set('salePrice', event.target.value.replace(/[^0-9.]/g, ''))} placeholder="e.g. 500" error={Boolean(fieldErrors.salePrice)} helperText={fieldErrors.salePrice || ' '} required fullWidth />
                {!form.isOngoing && <TextField label="Current Stock" value={form.stock} onChange={(event) => set('stock', event.target.value.replace(/[^0-9]/g, ''))} helperText="Available quantity" fullWidth />}
                {!form.isOngoing && <TextField label="Minimum Stock" value={form.minimumStock} onChange={(event) => set('minimumStock', event.target.value.replace(/[^0-9]/g, ''))} helperText="Alert when stock drops to this number" fullWidth />}
              </Box>
            </Box>
          </>}

          <Divider />
          <Box>
            <FormControlLabel control={<Switch checked={form.active} onChange={(event) => set('active', event.target.checked)} />} label="Available on the menu" />
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>If turned off, this item will be hidden from the POS screen.</Typography>
            <FormControlLabel control={<Switch checked={form.isOngoing} onChange={(event) => set('isOngoing', event.target.checked)} />} label={<Typography fontWeight={600} color="primary.main">Ongoing (No stock tracking)</Typography>} />
            <Typography variant="caption" color="text.secondary" display="block">Turn this ON for made-to-order items. Stock fields will be hidden and inventory will not be deducted.</Typography>
          </Box>
        </Stack>
      </Paper>
    </Box>
  );
}