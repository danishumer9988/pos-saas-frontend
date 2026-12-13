import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import Paper from '@mui/material/Paper';
import { useLocation, useNavigate } from 'react-router-dom';
import { MOBILE_NAV } from '../navigation/navConfig';
import { useAuth } from '../../contexts/AuthContext';

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { can } = useAuth();

  const items = MOBILE_NAV.filter((item) => can(item.module));
  if (!items.length) return null;

  const active = items.findIndex((item) => pathname.startsWith(item.to));

  return (
    <Paper
      elevation={0}
      square
      sx={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        borderTop: 1,
        borderColor: 'divider',
        display: { xs: 'block', md: 'none' },
        zIndex: (theme) => theme.zIndex.appBar
      }}
      className="no-print">
      
      <BottomNavigation
        value={active === -1 ? false : active}
        onChange={(_, index) => navigate(items[index].to)}
        showLabels
        sx={{ bgcolor: 'background.paper' }}>
        
        {items.map((item) => {
          const Icon = item.icon;
          return <BottomNavigationAction key={item.to} label={item.label} icon={<Icon fontSize="small" />} />;
        })}
      </BottomNavigation>
    </Paper>);

}