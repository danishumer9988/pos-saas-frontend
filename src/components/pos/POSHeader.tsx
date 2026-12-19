import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';

interface POSHeaderProps {
  activeCategoryName?: string | null;
  onBack: () => void;
  term: string;
  onTermChange: (value: string) => void;
  onSearchSubmit: (value: string) => void;
  searchRef: React.RefObject<HTMLInputElement | null>;
  shortcutLabel?: string;
  dealsCount?: number;
  onOpenDeals?: () => void;
  onOpenHelp?: () => void;
}

export function POSHeader({
  onBack,
  term,
  onTermChange,
  onSearchSubmit,
  searchRef,
  shortcutLabel,
  dealsCount = 0,
  onOpenDeals,
  onOpenHelp,
}: POSHeaderProps) {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        px: 1.5,
        py: 1.25,
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        flexWrap: 'wrap',
      }}
    >
      <Button
        variant="outlined"
        size="small"
        startIcon={<ArrowBackIcon />}
        onClick={onBack}
        sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
      >
        Back
      </Button>

      <TextField
        size="small"
        fullWidth
        value={term}
        inputRef={searchRef}
        onChange={(e) => onTermChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (term.trim()) onSearchSubmit(term.trim());
          }
        }}
        placeholder="Scan a barcode or search by name, SKU"
        sx={{ flex: 1, minWidth: 220 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <QrCodeScannerIcon fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: shortcutLabel ? (
            <InputAdornment position="end">
              <Chip
                size="small"
                label={shortcutLabel}
                sx={{ height: 22, fontSize: '0.6875rem' }}
              />
            </InputAdornment>
          ) : undefined,
        }}
      />

      <Tooltip title="Deals">
        <span>
          <Button
            variant="outlined"
            size="small"
            startIcon={<LocalOfferOutlinedIcon />}
            onClick={onOpenDeals}
            sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
          >
            Deals{dealsCount > 0 ? ` (${dealsCount})` : ''}
          </Button>
        </span>
      </Tooltip>

      <Tooltip title="Shortcuts help">
        <IconButton size="small" onClick={onOpenHelp} aria-label="Help">
          <HelpOutlineIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <Tooltip title="POS settings">
        <IconButton
          size="small"
          onClick={() => navigate('/settings/pos')}
          aria-label="Settings"
        >
          <SettingsOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );
}