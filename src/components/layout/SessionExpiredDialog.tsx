import { useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export function SessionExpiredDialog() {
  const { sessionExpired, restoreSession, logout } = useAuth();
  const [working, setWorking] = useState(false);
  const navigate = useNavigate();

  const signInAgain = async () => {
    setWorking(true);
    try {
      await logout();
      navigate('/login');
    } finally {
      setWorking(false);
    }
  };

  return (
    <Dialog open={sessionExpired} maxWidth="xs" fullWidth aria-labelledby="session-expired-title">
      <DialogTitle id="session-expired-title">Your session has expired</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ fontSize: '0.875rem' }}>
          For security, you have been signed out after a period of inactivity. Sign in again to continue â€” any parked
          sale stays on this register.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <Button color="inherit" onClick={() => { void restoreSession(); }} disabled={working}>
          Stay on this page
        </Button>
        <Button variant="contained" onClick={signInAgain} disabled={working}>
          {working ? 'Signing outâ€¦' : 'Sign in again'}
        </Button>
      </DialogActions>
    </Dialog>);

}

