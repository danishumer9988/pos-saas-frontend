import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import { PageHeader } from '../../components/common/PageHeader';
import { EmptyState } from '../../components/common/EmptyState';
import { useAsync } from '../../hooks/useAsync';
import { catalogService } from '../../services/catalogService';
import { useSettings } from '../../contexts/SettingsContext';
import { formatMoney } from '../../utils/currency';

export function BarcodeLabelsPage() {
  const { settings } = useSettings();
  const products = useAsync(() => catalogService.listProducts({}), []);
  const [productId, setProductId] = useState('');
  const [copies, setCopies] = useState('12');

  const product = (products.data ?? []).find((p) => p.id === productId);
  const count = Math.min(Number(copies) || 0, 60);

  return (
    <Box>
      <PageHeader
        title="Barcode labels"
        description="Generate shelf and product labels for the label printer."
        crumbs={[{ label: 'Inventory', to: '/inventory' }, { label: 'Barcode labels' }]}
        actions={
        <Button
          variant="contained"
          startIcon={<PrintOutlinedIcon fontSize="small" />}
          onClick={() => window.print()}
          disabled={!product}>
          
            Print labels
          </Button>
        } />
      

      <Paper variant="outlined" sx={{ p: 2, mb: 2, maxWidth: 720 }} className="no-print">
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            select
            label="Product"
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            fullWidth
            helperText="Labels use the product barcode and current sale price">
            
            {(products.data ?? []).map((option) =>
            <MenuItem key={option.id} value={option.id}>
                {option.name} — {option.sku}
              </MenuItem>
            )}
          </TextField>
          <TextField
            label="Labels"
            value={copies}
            onChange={(event) => setCopies(event.target.value.replace(/[^0-9]/g, ''))}
            helperText={`Printer: ${settings.printer.barcodePrinter}`}
            sx={{ maxWidth: 180 }} />
          
        </Stack>
      </Paper>

      {!product ?
      <EmptyState
        title="Choose a product to preview labels"
        description="Select a product above and the label sheet will render here, ready to print." /> :


      <Paper variant="outlined" sx={{ p: 2 }} className="print-only-area">
          <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
            gap: 1.25
          }}>
          
            {Array.from({ length: count }).map((_, index) =>
          <Box
            key={index}
            sx={{
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
              p: 1,
              textAlign: 'center'
            }}>
            
                <Typography variant="caption" fontWeight={700} noWrap display="block">
                  {product.name}
                </Typography>
                <Box
              sx={{
                my: 0.75,
                height: 34,
                background:
                'repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px 4px, currentColor 4px 5px, transparent 5px 8px)',
                opacity: 0.85
              }}
              aria-hidden />
            
                <Typography variant="caption" sx={{ fontFamily: '"Roboto Mono", monospace' }} display="block">
                  {product.barcode}
                </Typography>
                <Typography variant="caption" fontWeight={700}>
                  {formatMoney(product.salePrice)}
                </Typography>
              </Box>
          )}
          </Box>
        </Paper>
      }
    </Box>);

}