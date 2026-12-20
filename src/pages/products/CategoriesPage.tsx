import { useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import LocalFireDepartmentOutlinedIcon from '@mui/icons-material/LocalFireDepartmentOutlined';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { catalogService } from '../../services/catalogService';
import { toUserMessage } from '../../services/errors';
import { useToast } from '../../contexts/ToastContext';
import { CATEGORY_COLORS } from '../../components/pos/CategoryGrid';
import type { Category } from '../../types/domain';

type Station = 'kitchen' | 'direct';

export function CategoriesPage({ inTab = false }: { inTab?: boolean }) {
  const toast = useToast();
  const customColorInputRef = useRef<HTMLInputElement>(null);

  const [rows, setRows] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    units: '',
    display_order: '0',
    color: '',
    station: 'kitchen' as Station,
  });
  const [overwriteOrder, setOverwriteOrder] = useState(false);

  const isCustomColor = Boolean(form.color) && !CATEGORY_COLORS.includes(form.color);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await catalogService.listCategories());
    } catch (err) {
      setError(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleOpen = (category?: Category) => {
    if (category) {
      setEditingId(category.id);
      setForm({
        name: category.name,
        units: category.unit_options?.join(', ') || '',
        display_order: String(category.display_order || 0),
        color: category.color || '',
        station: ((category as any).station as Station) || 'kitchen',
      });
      setOverwriteOrder(false);
    } else {
      setEditingId(null);
      const nextOrder =
        rows.reduce((max, row) => Math.max(max, Number(row.display_order) || 0), -1) + 1;
      setForm({
        name: '',
        units: '',
        display_order: String(nextOrder),
        color: '',
        station: 'kitchen',
      });
      setOverwriteOrder(false);
    }
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error('Name required', 'Give the category a name.');
      return;
    }
    setSaving(true);
    try {
      const unit_options = form.units
        .split(',')
        .map((u) => u.trim())
        .filter(Boolean);
      const payload = {
        name: form.name,
        unit_options,
        display_order: Number(form.display_order) || 0,
        color: form.color,
        station: form.station,
        overwrite_display_order: overwriteOrder,
      };

      if (editingId) {
        await catalogService.updateCategory(editingId, payload);
        toast.success('Category updated', form.name);
      } else {
        await catalogService.createCategory(payload);
        toast.success('Category added', form.name);
      }

      setOpen(false);
      await load();
    } catch (err) {
      toast.error('Could not save category', toUserMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category: Category) => {
    if (!window.confirm(`Delete category "${category.name}"?`)) return;
    try {
      await catalogService.deleteCategory(category.id);
      toast.success('Category deleted', category.name);
      await load();
    } catch (err) {
      toast.error('Could not delete category', toUserMessage(err));
    }
  };

  const columns: DataTableColumn<Category>[] = [
    {
      id: 'order',
      label: 'Order',
      align: 'center',
      width: 80,
      sortValue: (r) => r.display_order || 0,
      render: (r) => <Typography variant="body2">{r.display_order || 0}</Typography>,
    },
    {
      id: 'name',
      label: 'Category Name',
      sortValue: (r) => r.name,
      render: (r) => (
        <Stack direction="row" spacing={1} alignItems="center">
          <Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: r.color || 'grey.300' }} />
          <Typography variant="body2" fontWeight={600}>{r.name}</Typography>
        </Stack>
      ),
    },
    {
      id: 'station',
      label: 'Station',
      width: 140,
      render: (r) => {
        const station = ((r as any).station as Station) || 'kitchen';
        return station === 'direct' ? (
          <Chip
            size="small"
            color="info"
            variant="outlined"
            icon={<StorefrontOutlinedIcon fontSize="small" />}
            label="Direct / Counter"
          />
        ) : (
          <Chip
            size="small"
            color="warning"
            variant="outlined"
            icon={<LocalFireDepartmentOutlinedIcon fontSize="small" />}
            label="Kitchen"
          />
        );
      },
    },
    {
      id: 'units',
      label: 'Measurement Units',
      render: (r) =>
        r.unit_options && r.unit_options.length > 0 ? (
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
            {r.unit_options.map((u) => (
              <Chip key={u} label={u} size="small" variant="outlined" />
            ))}
          </Stack>
        ) : (
          <Typography variant="caption" color="text.secondary">None (Standard)</Typography>
        ),
    },
    {
      id: 'actions',
      label: '',
      align: 'right',
      render: (r) => (
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <IconButton size="small" onClick={() => handleOpen(r)} aria-label={`Edit ${r.name}`}>
            <EditIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" color="error" onClick={() => handleDelete(r)} aria-label={`Delete ${r.name}`}>
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Stack>
      ),
    },
  ];

  return (
    <Box>
      {!inTab && (
        <PageHeader
          title="Categories"
          description="Organise products, define their station and measurement units."
          crumbs={[{ label: 'Live POS' }, { label: 'Categories' }]}
          actions={
            <Button startIcon={<AddIcon />} variant="contained" onClick={() => handleOpen()}>
              Add category
            </Button>
          }
        />
      )}
      {inTab && (
        <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
          <Button startIcon={<AddIcon />} variant="contained" onClick={() => handleOpen()}>
            Add category
          </Button>
        </Stack>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        loading={loading}
        rowLabel="categories"
        emptyTitle="No categories yet"
        emptyDescription="Add a category to start organising your products."
      />

      <Dialog open={open} onClose={() => !saving && setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? 'Edit category' : 'Add category'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.25} sx={{ pt: 0.5 }}>
            <TextField
              label="Category name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Cold Drinks / Pizza"
              required
              fullWidth
              autoFocus
            />

            <Box>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                Order Station
              </Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                size="small"
                value={form.station}
                onChange={(_, val) => val && setForm({ ...form, station: val as Station })}
              >
                <ToggleButton value="kitchen">
                  <LocalFireDepartmentOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
                  Kitchen
                </ToggleButton>
                <ToggleButton value="direct">
                  <StorefrontOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
                  Direct / Counter
                </ToggleButton>
              </ToggleButtonGroup>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.75 }}>
                Kitchen: goes to Kitchen Display &amp; kitchen ticket. Direct/Counter: no kitchen ticket; served directly and added to table bill.
              </Typography>
            </Box>

            <TextField
              label="Display Order"
              type="number"
              value={form.display_order}
              onChange={(e) => setForm({ ...form, display_order: e.target.value })}
              placeholder="e.g. 1"
              helperText="Lower numbers appear first"
              fullWidth
              inputProps={{ min: 0 }}
            />

            {rows.length > 0 && (
              <FormControlLabel
                control={<Switch checked={overwriteOrder} onChange={(event) => setOverwriteOrder(event.target.checked)} />}
                label="Insert at this position and shift the other categories down"
              />
            )}
            {overwriteOrder && (
              <Alert severity="info">
                The category currently at this position and the following categories will move down one place.
              </Alert>
            )}

            <Box>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                Card Colour (Optional)
              </Typography>
              <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap alignItems="center">
                {CATEGORY_COLORS.map((c) => (
                  <Box
                    key={c}
                    onClick={() => setForm({ ...form, color: form.color === c ? '' : c })}
                    sx={{
                      flex: '0 0 auto', width: 32, height: 32, borderRadius: '50%', bgcolor: c, cursor: 'pointer',
                      border: form.color === c ? '3px solid' : '1px solid',
                      borderColor: form.color === c ? 'text.primary' : 'divider',
                      boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'transform 0.1s',
                      '&:hover': { transform: 'scale(1.1)' },
                    }}
                  />
                ))}
                <Tooltip title="Pick custom colour">
                  <Box
                    role="button"
                    aria-label="Pick custom colour"
                    tabIndex={0}
                    onClick={() => customColorInputRef.current?.click()}
                    onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') customColorInputRef.current?.click(); }}
                    sx={{
                      flex: '0 0 auto', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer',
                      border: isCustomColor ? '3px solid' : '1px dashed',
                      borderColor: isCustomColor ? 'text.primary' : 'text.secondary',
                      bgcolor: isCustomColor ? form.color : 'transparent',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      boxSizing: 'border-box',
                      transition: 'transform 0.1s',
                      '&:hover': { transform: 'scale(1.1)' },
                    }}
                  >
                    <PaletteOutlinedIcon sx={{ fontSize: 18, color: isCustomColor ? 'white' : 'text.secondary' }} />
                  </Box>
                </Tooltip>
              </Stack>
              {form.color && (
                <Button size="small" color="inherit" onClick={() => setForm({ ...form, color: '' })} sx={{ mt: 1, px: 0 }}>
                  Clear color
                </Button>
              )}
              <input
                ref={customColorInputRef}
                type="color"
                value={form.color || '#176b87'}
                onChange={(event) => setForm({ ...form, color: event.target.value })}
                style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: 0, height: 0 }}
                aria-label="Custom colour picker"
              />
            </Box>

            <TextField
              label="Measurement Units (optional)"
              value={form.units}
              onChange={(e) => setForm({ ...form, units: e.target.value })}
              placeholder="e.g. Bottle, Can, Litre, Millilitre, Piece"
              helperText="These units will appear automatically when this category is selected in Add Product. Separate units with commas."
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2 }}>
          <Button onClick={() => setOpen(false)} color="inherit" disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}