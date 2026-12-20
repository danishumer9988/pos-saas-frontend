import { Suspense, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Drawer from '@mui/material/Drawer';
import Toolbar from '@mui/material/Toolbar';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from '../navigation/Sidebar';
import { MobileBottomNav } from './MobileBottomNav';
import { SessionExpiredDialog } from './SessionExpiredDialog';
import { GlobalSearch } from '../navigation/GlobalSearch';
import { SectionGate } from './SectionGate';
import { SectionPasswordDialog } from '../navigation/SectionPasswordDialog';
import { SectionAccessProvider } from '../../contexts/SectionAccessContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useHotkeys } from '../../hooks/useHotkeys';

const EXPANDED_WIDTH = 248;
const COLLAPSED_WIDTH = 64;

function PageFallback() {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', flex: 1, minHeight: 280 }}>
      <CircularProgress size={28} />
    </Box>
  );
}

export function AppLayout() {
  const theme = useTheme();
  const { pathname } = useLocation();
  const isPos = pathname.startsWith('/pos');
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));
  const isTablet = useMediaQuery(theme.breakpoints.between('md', 'lg'));

  const [preference, setPreference] = useLocalStorage<boolean>('pos.sidebar-collapsed', false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Sidebar collapses only when the user toggles it (or via stored preference).
  // Previously tablet breakpoint forced collapsed, which made the hamburger
  // button appear broken on medium screens.
  const collapsed = preference;
  const width = collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH;

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useHotkeys({
    'Ctrl+K': () => setSearchOpen(true),
  });

  const toggleSidebar = () => {
    if (isDesktop || isTablet) setPreference(!preference);
    else setMobileOpen((open) => !open);
  };

  return (
    <SectionAccessProvider>
      <Box
        sx={{
          display: 'flex',
          height: '100vh',
          overflow: 'hidden',
          bgcolor: 'background.default',
        }}
      >
        <Box className="no-print">
          <Header
            onToggleSidebar={toggleSidebar}
            onOpenSearch={() => setSearchOpen(true)}
          />
        </Box>

        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: 'none', md: 'block' },
            width,
            flexShrink: 0,
            transition: theme.transitions.create('width', { duration: 180 }),
            '& .MuiDrawer-paper': {
              width,
              boxSizing: 'border-box',
              borderRight: 1,
              borderColor: 'divider',
              bgcolor: 'background.paper',
              overflowX: 'hidden',
              transition: theme.transitions.create('width', { duration: 180 }),
            },
          }}
          className="no-print"
        >
          <Toolbar variant="dense" sx={{ minHeight: 56 }} />
          <Sidebar collapsed={collapsed} />
        </Drawer>

        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { width: EXPANDED_WIDTH, boxSizing: 'border-box' },
          }}
          className="no-print"
        >
          <Toolbar variant="dense" sx={{ minHeight: 56 }} />
          <Sidebar collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </Drawer>

        <Box
          component="main"
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            pb: { xs: 8, md: 0 },
          }}
        >
          <Toolbar variant="dense" sx={{ minHeight: 56, flexShrink: 0 }} className="no-print" />

          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              minWidth: 0,
              p: isPos ? { xs: 1, md: 1.5 } : { xs: 2, md: 3 },
              display: 'flex',
              flexDirection: 'column',
              overflow: 'auto',
            }}
          >
            <Suspense fallback={<PageFallback />}>
              <SectionGate>
                <Outlet />
              </SectionGate>
            </Suspense>
          </Box>
        </Box>

        <MobileBottomNav />
        <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
        <SessionExpiredDialog />
        <SectionPasswordDialog />
      </Box>
    </SectionAccessProvider>
  );
}