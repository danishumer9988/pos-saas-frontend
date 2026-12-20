import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { catalogService } from '../../services/catalogService';
import { useToast } from '../../contexts/ToastContext';
import { formatMoney, parseAmount, paisaToInput } from '../../utils/currency';
import type { Product } from '../../types/domain';

type DealComponentForm = {
  productId: string;
  variantSku: string;
  quantity: string;
};

type DealComponentData = {
  id?: string;
  productId: string;
  productName: string;
  quantity: number;
  variantSku?: string;
  variantLabel?: string;
};

type DealData = {
  id: string;
  name: string;
  description: string;
  price: number;
  status: string;
  components: DealComponentData[];
};

export function DealsPage({ inTab = false }: { inTab?: boolean }) {
  const toast = useToast();
  const deals = useAsync(() => catalogService.listDeals(), []);
  const products = useAsync(() => catalogService.listProducts(), []);

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    status: 'active',
  });

  const [components, setComponents] = useState<DealComponentForm[]>([]);

  const findProduct = (id: string): Product | undefined =>
    (products.data ?? []).find((product) => product.id === id);

  const handleOpen = (deal?: DealData) => {
    if (deal) {
      setEditingId(deal.id);

      setForm({
        name: deal.name,
        description: deal.description ?? '',
        price: paisaToInput(deal.price),
        status: deal.status,
      });

      setComponents(
        (deal.components ?? []).map((component) => {
          const product = findProduct(component.productId);

          const matchingVariant =
            product?.variants.find(
              (variant) => variant.sku === component.variantSku
            ) ??
            product?.variants.find(
              (variant) => variant.label === component.variantLabel
            );

          return {
            productId: component.productId,
            variantSku:
              matchingVariant?.sku ?? component.variantSku ?? '',
            quantity: String(component.quantity),
          };
        })
      );
    } else {
      setEditingId(null);

      setForm({
        name: '',
        description: '',
        price: '',
        status: 'active',
      });

      setComponents([
        { productId: '', variantSku: '', quantity: '1' },
      ]);
    }

    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.price || components.length === 0) {
      toast.warning(
        'Missing information',
        'Enter a deal name, price and at least one component.'
      );
      return;
    }

    for (const component of components) {
      const product = findProduct(component.productId);

      if (!product) {
        toast.warning(
          'Select a product',
          'Every deal component needs a product.'
        );
        return;
      }

      if (
        product.hasVariants &&
        !product.variants.some(
          (variant) => variant.sku === component.variantSku
        )
      ) {
        toast.warning(
          'Select a measurement',
          `Choose a measurement for ${product.name}.`
        );
        return;
      }

      if (
        !Number.isInteger(Number(component.quantity)) ||
        Number(component.quantity) < 1
      ) {
        toast.warning(
          'Invalid quantity',
          'Component quantities must be whole numbers greater than zero.'
        );
        return;
      }
    }

    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        description: form.description,
        price: parseAmount(form.price),
        status: form.status,

        components_data: components.map((component) => ({
          productId: component.productId,
          variantSku: component.variantSku || '',
          quantity: Number(component.quantity),
        })),
      };

      if (editingId) {
        await catalogService.updateDeal(editingId, payload);
        toast.success('Deal updated');
      } else {
        await catalogService.createDeal(payload);
        toast.success('Deal created');
      }

      setOpen(false);
      deals.reload();
    } catch (err: any) {
      toast.error('Failed to save deal', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this deal?')) return;

    try {
      await catalogService.deleteDeal(id);
      toast.success('Deal deleted');
      deals.reload();
    } catch {
      toast.error('Failed to delete deal');
    }
  };

  const columns: DataTableColumn<DealData>[] = [
    {
      id: 'name',
      label: 'Deal Name',
      sortValue: (row) => row.name,
      render: (row) => (
        <Typography variant="body2" fontWeight={600}>
          {row.name}
        </Typography>
      ),
    },
    {
      id: 'components',
      label: 'Includes',
      render: (row) => (
        <Stack
          direction="row"
          spacing={0.5}
          flexWrap="wrap"
          useFlexGap
        >
          {row.components.map((component) => (
            <Chip
              key={
                component.id ??
                `${component.productId}-${component.variantSku}`
              }
              size="small"
              label={`${component.quantity}x ${component.productName}${
                component.variantLabel
                  ? ` (${component.variantLabel})`
                  : ''
              }`}
              variant="outlined"
            />
          ))}
        </Stack>
      ),
    },
    {
      id: 'price',
      label: 'Deal Price',
      align: 'right',
      render: (row) => (
        <Typography variant="body2" fontWeight={700}>
          {formatMoney(row.price)}
        </Typography>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      render: (row) => (
        <Chip
          size="small"
          label={row.status}
          color={row.status === 'active' ? 'success' : 'default'}
        />
      ),
    },
    {
      id: 'actions',
      label: '',
      align: 'right',
      render: (row) => (
        <Stack
          direction="row"
          spacing={1}
          justifyContent="flex-end"
        >
          <IconButton size="small" onClick={() => handleOpen(row)}>
            <EditIcon fontSize="small" />
          </IconButton>

          <IconButton
            size="small"
            color="error"
            onClick={() => handleDelete(row.id)}
          >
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
          title="Deals"
          description="Create combo deals and special offers."
          crumbs={[
            { label: 'Live POS' },
            { label: 'Deals' },
          ]}
          actions={
            <Button
              startIcon={<AddIcon />}
              variant="contained"
              onClick={() => handleOpen()}
            >
              Create Deal
            </Button>
          }
        />
      )}
      {inTab && (
        <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
          <Button
            startIcon={<AddIcon />}
            variant="contained"
            onClick={() => handleOpen()}
          >
            Create Deal
          </Button>
        </Stack>
      )}

      {deals.error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {deals.error}
        </Alert>
      )}

      <DataTable
        columns={columns}
        rows={deals.data ?? []}
        getRowId={(row) => row.id}
        loading={deals.loading}
        rowLabel="deals"
        emptyTitle="No deals yet"
        emptyDescription="Create your first combo deal to start selling."
      />

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {editingId ? 'Edit Deal' : 'Create Deal'}
        </DialogTitle>

        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField
              label="Deal Name"
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              required
              fullWidth
            />

            <TextField
              label="Description"
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              multiline
              minRows={2}
              fullWidth
            />

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
            >
              <TextField
                label="Deal Price"
                value={form.price}
                onChange={(event) =>
                  setForm({
                    ...form,
                    price: event.target.value.replace(/[^0-9.]/g, ''),
                  })
                }
                required
                fullWidth
              />

              <TextField
                select
                label="Status"
                value={form.status}
                onChange={(event) =>
                  setForm({ ...form, status: event.target.value })
                }
                fullWidth
              >
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </TextField>
            </Stack>

            <Box sx={{ pt: 1 }}>
              <Typography
                variant="subtitle2"
                sx={{ mb: 1.5 }}
              >
                Components (What's Included)
              </Typography>

              <Stack spacing={1.5}>
                {components.map((component, index) => {
                  const product = findProduct(component.productId);

                  const updateComponent = (
                    changes: Partial<DealComponentForm>
                  ) => {
                    setComponents((current) =>
                      current.map((item, i) =>
                        i === index
                          ? { ...item, ...changes }
                          : item
                      )
                    );
                  };

                  return (
                    <Box
                      key={index}
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                          xs: 'minmax(0, 1fr) 76px 40px',
                          sm: 'minmax(0, 1.5fr) minmax(0, 1.2fr) 88px 40px',
                        },
                        columnGap: 1.5,
                        rowGap: 1,
                        alignItems: 'center',
                        width: '100%',
                        minWidth: 0,
                        p: 1.5,
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: 1.5,
                        boxSizing: 'border-box',
                      }}
                    >
                      <TextField
                        select
                        label="Product"
                        value={component.productId}
                        onChange={(event) =>
                          updateComponent({
                            productId: event.target.value,
                            variantSku: '',
                          })
                        }
                        fullWidth
                        size="medium"
                        sx={{
                          minWidth: 0,
                          gridColumn: {
                            xs: '1 / -1',
                            sm: 'auto',
                          },
                          '& .MuiInputBase-root': {
                            height: 56,
                          },
                        }}
                      >
                        {(products.data ?? [])
                          .filter((item) => item.status === 'active')
                          .map((item) => (
                            <MenuItem key={item.id} value={item.id}>
                              {item.name}
                            </MenuItem>
                          ))}
                      </TextField>

                      {product?.hasVariants ? (
                        <TextField
                          select
                          label="Measurement"
                          value={component.variantSku}
                          onChange={(event) =>
                            updateComponent({
                              variantSku: event.target.value,
                            })
                          }
                          fullWidth
                          size="medium"
                          sx={{
                            minWidth: 0,
                            gridColumn: {
                              xs: '1 / 2',
                              sm: 'auto',
                            },
                            '& .MuiInputBase-root': {
                              height: 56,
                            },
                          }}
                        >
                          {product.variants.map((variant) => (
                            <MenuItem
                              key={variant.id}
                              value={variant.sku}
                            >
                              {variant.label} — {formatMoney(variant.price)}
                            </MenuItem>
                          ))}
                        </TextField>
                      ) : (
                        <TextField
                          label="Measurement"
                          value="Not required"
                          disabled
                          fullWidth
                          size="medium"
                          sx={{
                            minWidth: 0,
                            gridColumn: {
                              xs: '1 / 2',
                              sm: 'auto',
                            },
                            '& .MuiInputBase-root': {
                              height: 56,
                            },
                          }}
                        />
                      )}

                      <TextField
                        label="Qty"
                        type="number"
                        value={component.quantity}
                        onChange={(event) =>
                          updateComponent({
                            quantity: event.target.value,
                          })
                        }
                        inputProps={{ min: 1, step: 1 }}
                        fullWidth
                        size="medium"
                        sx={{
                          minWidth: 0,
                          gridColumn: {
                            xs: '2 / 3',
                            sm: 'auto',
                          },
                          '& .MuiInputBase-root': {
                            height: 56,
                          },
                        }}
                      />

                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gridColumn: {
                            xs: '3 / 4',
                            sm: 'auto',
                          },
                        }}
                      >
                        <IconButton
                          color="error"
                          aria-label="Remove component"
                          onClick={() =>
                            setComponents((current) =>
                              current.filter((_, i) => i !== index)
                            )
                          }
                          disabled={components.length === 1}
                          sx={{
                            width: 40,
                            height: 40,
                          }}
                        >
                          <DeleteOutlineIcon />
                        </IconButton>
                      </Box>
                    </Box>
                  );
                })}
              </Stack>

              <Button
                startIcon={<AddIcon />}
                onClick={() =>
                  setComponents((current) => [
                    ...current,
                    {
                      productId: '',
                      variantSku: '',
                      quantity: '1',
                    },
                  ])
                }
                sx={{ mt: 1.5 }}
              >
                Add Component
              </Button>
            </Box>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5, pt: 1 }}>
          <Button
            onClick={() => setOpen(false)}
            color="inherit"
          >
            Cancel
          </Button>

          <Button
            onClick={handleSave}
            variant="contained"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Deal'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}