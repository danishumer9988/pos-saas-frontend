import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { ProductSearch } from './ProductSearch';

interface POSHeaderProps {
  preparingCount: number;
  dealsCount: number;
  onOpenPreparing: () => void;
  onOpenDeals: () => void;
  onNewSale: () => void;
  onOpenHelp: () => void;
  activeCategoryName?: string;
  onBack?: () => void;
  term: string;
  onTermChange: (val: string) => void;
  onSearchSubmit: (val: string) => void;
  searchRef: React.RefObject<HTMLInputElement>;
  shortcutLabel: string;
}

export function POSHeader({ 
  preparingCount, dealsCount, onOpenPreparing, onOpenDeals, onNewSale, onOpenHelp, 
  activeCategoryName, onBack, term, onTermChange, onSearchSubmit, searchRef, shortcutLabel 
}: POSHeaderProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (activeCategoryName && onBack) {
      onBack();
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
      <Button onClick={handleBack} startIcon={<ArrowBackIcon />} variant="outlined" color="inherit">Back</Button>

      <Box sx={{ flex: 1, minWidth: 200, maxWidth: 600 }}>
        <ProductSearch ref={searchRef} value={term} onChange={onTermChange} onSubmit={onSearchSubmit} shortcutLabel={shortcutLabel} />
      </Box>

      <Box sx={{ flex: 1 }} />

      <Button
        onClick={onOpenDeals}
        startIcon={<LocalOfferIcon fontSize="small" />}
        size="small"
        color="secondary"
        variant="outlined">
        Deals
        {dealsCount > 0 && <Chip size="small" color="secondary" label={dealsCount} sx={{ ml: 0.75, height: 18 }} />}
      </Button>

      <Button
        onClick={onOpenPreparing}
        startIcon={<RestaurantMenuIcon fontSize="small" />}
        size="small"
        color="inherit"
        variant="outlined">
        Preparing
        {preparingCount > 0 && <Chip size="small" color="primary" label={preparingCount} sx={{ ml: 0.75, height: 18 }} />}
      </Button>

      <Button onClick={onNewSale} startIcon={<AddShoppingCartIcon fontSize="small" />} size="small" variant="contained">
        New sale
      </Button>

      <Tooltip title="Keyboard shortcuts (F1)">
        <IconButton size="small" onClick={onOpenHelp} aria-label="Keyboard shortcuts">
          <HelpOutlineIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title="POS settings">
        <IconButton size="small" component={RouterLink} to="/settings/pos" aria-label="POS settings">
          <SettingsOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Stack>);
}