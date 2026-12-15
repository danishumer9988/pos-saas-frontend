import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { useLocation } from 'react-router-dom';
import { sectionForPath } from '../navigation/navConfig';
import { useSectionAccess } from '../../contexts/SectionAccessContext';

interface SectionGateProps {
  children: React.ReactNode;
}

/**
 * Route-level guard that enforces the per-section password lock.
 * Renders children only if the current route belongs to an unlocked section.
 * Otherwise shows a lock screen with an explicit unlock button.
 */
export function SectionGate({ children }: SectionGateProps) {
  const { pathname } = useLocation();
  const { isUnlocked, requestUnlock } = useSectionAccess();
  const section = sectionForPath(pathname);
  const locked = section !== null && !isUnlocked(section);

  if (!locked) return <>{children}</>;

  const label = section === 'live-pos' ? 'Live POS' : 'Admin';
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        flex: 1,
        gap: 2,
        p: 4,
      }}
    >
      <LockOutlinedIcon sx={{ fontSize: 56, color: 'text.secondary' }} />
      <Typography variant="h6" fontWeight={700}>
        {label} is locked
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
        Enter your account password to unlock the {label} section and access its pages.
      </Typography>
      <Button
        variant="contained"
        onClick={() => section && requestUnlock(section)}
        sx={{ mt: 1 }}
      >
        Unlock {label}
      </Button>
    </Box>
  );
}