import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate } from 'react-router-dom';
import { useDebouncedValue } from '../../hooks/useDebounce';
import { store } from '../../services/store';
import { formatMoney } from '../../utils/currency';
import { EmptyState } from '../common/EmptyState';

interface GlobalSearchProps {
  open: boolean;
  onClose: () => void;
}

interface ResultGroup {
  heading: string;
  rows: {id: string;primary: string;secondary: string;to: string;}[];
}

export function GlobalSearch({ open, onClose }: GlobalSearchProps) {
  const [term, setTerm] = useState('');
  const debounced = useDebouncedValue(term, 180);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setTerm('');
  }, [open]);

  const groups = useMemo<ResultGroup[]>(() => {
    const query = debounced.trim().toLowerCase();
    if (query.length < 2) return [];
    const limit = 5;

    return [
    {
      heading: 'Products',
      rows: store.products.
      filter((p) => `${p.name} ${p.sku} ${p.barcode}`.toLowerCase().includes(query)).
      slice(0, limit).
      map((p) => ({
        id: p.id,
        primary: p.name,
        secondary: `${p.sku} · ${formatMoney(p.salePrice)} · ${p.stock} in stock`,
        to: `/products/${p.id}`
      }))
    },
    {
      heading: 'Customers',
      rows: store.customers.
      filter((c) => `${c.name} ${c.phone} ${c.code}`.toLowerCase().includes(query)).
      slice(0, limit).
      map((c) => ({
        id: c.id,
        primary: c.name,
        secondary: `${c.phone || 'No phone'} · Outstanding ${formatMoney(c.outstanding)}`,
        to: `/customers/${c.id}`
      }))
    },
    {
      heading: 'Invoices',
      rows: store.sales.
      filter((s) => `${s.invoiceNo} ${s.customerName}`.toLowerCase().includes(query)).
      slice(0, limit).
      map((s) => ({
        id: s.id,
        primary: s.invoiceNo,
        secondary: `${s.customerName} · ${formatMoney(s.total)}`,
        to: `/sales/${s.id}`
      }))
    },
    {
      heading: 'Suppliers',
      rows: store.suppliers.
      filter((s) => `${s.name} ${s.company}`.toLowerCase().includes(query)).
      slice(0, limit).
      map((s) => ({
        id: s.id,
        primary: s.company,
        secondary: `${s.name} · ${s.phone}`,
        to: `/suppliers/${s.id}`
      }))
    },
    {
      heading: 'Purchases',
      rows: store.purchases.
      filter((p) => `${p.purchaseNo} ${p.supplierName}`.toLowerCase().includes(query)).
      slice(0, limit).
      map((p) => ({
        id: p.id,
        primary: p.purchaseNo,
        secondary: `${p.supplierName} · ${formatMoney(p.total)}`,
        to: `/purchases/${p.id}`
      }))
    },
    {
      heading: 'Employees',
      rows: store.employees.
      filter((e) => `${e.name} ${e.username} ${e.role}`.toLowerCase().includes(query)).
      slice(0, limit).
      map((e) => ({
        id: e.id,
        primary: e.name,
        secondary: `${e.role} · ${e.username}`,
        to: `/employees/${e.id}`
      }))
    }].
    filter((group) => group.rows.length > 0);
  }, [debounced]);

  const go = (to: string) => {
    onClose();
    navigate(to);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-label="Global search"
      PaperProps={{ sx: { position: 'fixed', top: 72, m: 0 } }}>
      
      <Box sx={{ p: 1.5 }}>
        <TextField
          autoFocus
          fullWidth
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Search products, customers, invoices, suppliers, employees…"
          inputProps={{ 'aria-label': 'Search everything' }}
          InputProps={{
            startAdornment:
            <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>,

            endAdornment: <Chip size="small" label="Ctrl + K" variant="outlined" />
          }} />
        
      </Box>
      <Divider />
      <Box sx={{ maxHeight: 420, overflowY: 'auto' }}>
        {term.trim().length < 2 ?
        <EmptyState
          compact
          icon={<SearchIcon fontSize="small" />}
          title="Search across the whole business"
          description="Type at least two characters to find products, customers, invoices, suppliers, purchases and employees." /> :

        groups.length === 0 ?
        <EmptyState compact title="No matches found" description={`Nothing matched “${term.trim()}”.`} /> :

        groups.map((group) =>
        <Box key={group.heading}>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
                <Typography
              variant="caption"
              sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}
              color="text.secondary">
              
                  {group.heading}
                </Typography>
                <Chip size="small" label={group.rows.length} variant="outlined" />
              </Stack>
              <List disablePadding>
                {group.rows.map((row) =>
            <ListItemButton key={`${group.heading}-${row.id}`} onClick={() => go(row.to)} sx={{ px: 2 }}>
                    <ListItemText
                primary={row.primary}
                secondary={row.secondary}
                primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 600 }}
                secondaryTypographyProps={{ fontSize: '0.75rem' }} />
              
                  </ListItemButton>
            )}
              </List>
            </Box>
        )
        }
      </Box>
    </Dialog>);

}