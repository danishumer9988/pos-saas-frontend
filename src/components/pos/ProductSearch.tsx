import { forwardRef } from 'react';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import ClearIcon from '@mui/icons-material/Clear';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';

interface ProductSearchProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  shortcutLabel: string;
}

export const ProductSearch = forwardRef<HTMLInputElement, ProductSearchProps>(function ProductSearch(
{ value, onChange, onSubmit, shortcutLabel },
ref)
{
  return (
    <TextField
      inputRef={ref}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          onSubmit(value);
        }
      }}
      placeholder="Scan a barcode or search by name, SKU or product code"
      fullWidth
      autoComplete="off"
      inputProps={{ 'aria-label': 'Search products or scan a barcode' }}
      InputProps={{
        sx: { bgcolor: 'background.paper', fontSize: '0.9375rem' },
        startAdornment:
        <InputAdornment position="start">
            <QrCodeScannerIcon fontSize="small" />
          </InputAdornment>,

        endAdornment:
        <InputAdornment position="end">
            {value ?
          <IconButton size="small" onClick={() => onChange('')} aria-label="Clear search">
                <ClearIcon fontSize="small" />
              </IconButton> :

          <Chip size="small" label={shortcutLabel} variant="outlined" />
          }
          </InputAdornment>

      }} />);


});