import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined';
import { Link as RouterLink } from 'react-router-dom';
import { UserMenu } from '../navigation/UserMenu';
import { NotificationBell } from '../notifications/NotificationBell';
import { useThemeMode } from '../../contexts/ThemeModeContext';
import { useSettings } from '../../contexts/SettingsContext';

interface HeaderProps {
  onToggleSidebar: () => void;
  onOpenSearch: () => void;
}

export function Header({ onToggleSidebar, onOpenSearch }: HeaderProps) {
  const { mode, cycleMode } = useThemeMode();
  const { settings } = useSettings();

  const ThemeIcon =
  mode === 'light' ? LightModeOutlinedIcon : mode === 'dark' ? DarkModeOutlinedIcon : SettingsBrightnessOutlinedIcon;

  return (
    <AppBar
      position="fixed"
      elevation={0}
      color="inherit"
      sx={{
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        zIndex: (theme) => theme.zIndex.drawer + 1
      }}>
      
      <Toolbar variant="dense" sx={{ gap: 1, minHeight: 56 }}>
        <IconButton edge="start" onClick={onToggleSidebar} size="small" aria-label="Toggle navigation">
          <MenuIcon fontSize="small" />
        </IconButton>

        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          component={RouterLink}
          to="/dashboard"
          sx={{ textDecoration: 'none', color: 'inherit', minWidth: 0 }}>
          
          <Box
            sx={{
              width: 28,
              height: 28,
              borderRadius: 1.5,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 800,
              fontSize: '0.75rem',
              flexShrink: 0
            }}
            aria-hidden>
            
            {settings.business.logoText}
          </Box>
          <Typography variant="subtitle1" noWrap sx={{ display: { xs: 'none', sm: 'block' } }}>
            {settings.business.name}
          </Typography>
        </Stack>

        <Button
          onClick={onOpenSearch}
          startIcon={<SearchIcon fontSize="small" />}
          color="inherit"
          sx={{
            ml: { xs: 'auto', md: 3 },
            mr: { md: 'auto' },
            justifyContent: 'flex-start',
            border: 1,
            borderColor: 'divider',
            bgcolor: 'action.hover',
            color: 'text.secondary',
            fontWeight: 500,
            width: { xs: 'auto', md: 340 },
            display: { xs: 'none', sm: 'flex' }
          }}
          aria-label="Open global search">
          
          <Box component="span" sx={{ flex: 1, textAlign: 'left' }}>
            Search everything…
          </Box>
          <Chip size="small" label="Ctrl K" variant="outlined" sx={{ ml: 1 }} />
        </Button>

        <Tooltip title="Search">
          <IconButton
            onClick={onOpenSearch}
            size="small"
            sx={{ display: { xs: 'inline-flex', sm: 'none' } }}
            aria-label="Search">
            
            <SearchIcon fontSize="small" />
          </IconButton>
        </Tooltip>

        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ ml: { xs: 0, sm: 'auto', md: 0 } }}>
          <Box sx={{ display: { xs: 'none', md: 'block' } }}>
          </Box>
          <NotificationBell />
          <Tooltip title={`Theme: ${mode}`}>
            <IconButton onClick={cycleMode} size="small" aria-label={`Switch theme, currently ${mode}`}>
              <ThemeIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <UserMenu />
        </Stack>
      </Toolbar>
    </AppBar>);

}