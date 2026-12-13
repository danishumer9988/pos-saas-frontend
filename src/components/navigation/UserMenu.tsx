import { useState } from 'react';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import LogoutIcon from '@mui/icons-material/Logout';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import LockClockOutlinedIcon from '@mui/icons-material/LockClockOutlined';
import CheckIcon from '@mui/icons-material/Check';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { ROLE_NAMES } from '../../types/permissions';
import { isFeatureEnabled } from '../../config/features';

function initials(name: string): string {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('');
}

export function UserMenu() {
  const { user, role, previewRole, logout, expireSession } = useAuth();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const navigate = useNavigate();
  const toast = useToast();
  const devTools = isFeatureEnabled('devTools');

  if (!user) return null;

  const signOut = async () => {
    setAnchor(null);
    try {
      await logout();
      navigate('/login');
    } catch {
      toast.error('Could not sign out', 'Please check your connection and try again.');
    }
  };

  return (
    <>
      <Tooltip title={`${user.name} · ${role}`}>
        <IconButton onClick={(e) => setAnchor(e.currentTarget)} size="small" aria-label="Account menu">
          <Avatar sx={{ width: 30, height: 30, bgcolor: 'primary.main', fontSize: '0.8125rem', fontWeight: 700 }}>
            {initials(user.name)}
          </Avatar>
        </IconButton>
      </Tooltip>

      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        PaperProps={{ sx: { minWidth: 268 } }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2">{user.name}</Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            {user.email}
          </Typography>
        </Box>
        <Divider />

        {devTools && (
          <>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ px: 2, pt: 1, pb: 0.5, display: 'block' }}
            >
              Preview as role
            </Typography>
            {ROLE_NAMES.map((option) => (
              <MenuItem
                key={option}
                selected={option === role}
                onClick={() => {
                  previewRole(option);
                  setAnchor(null);
                  toast.info(`Now previewing as ${option}`, 'Navigation and actions reflect this role.');
                }}
              >
                <ListItemIcon>
                  <BadgeOutlinedIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary={option} primaryTypographyProps={{ fontSize: '0.875rem' }} />
                {option === role && <CheckIcon fontSize="small" color="primary" />}
              </MenuItem>
            ))}
            <MenuItem
              onClick={() => {
                setAnchor(null);
                expireSession();
              }}
            >
              <ListItemIcon>
                <LockClockOutlinedIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText
                primary="Simulate session expiry"
                primaryTypographyProps={{ fontSize: '0.875rem' }}
              />
            </MenuItem>
            <Divider />
          </>
        )}

        <MenuItem onClick={signOut}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Sign out" primaryTypographyProps={{ fontSize: '0.875rem' }} />
        </MenuItem>
      </Menu>
    </>
  );
}