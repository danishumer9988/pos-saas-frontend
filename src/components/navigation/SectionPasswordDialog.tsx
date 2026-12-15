import { useEffect, useRef, useState } from 'react';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { http } from '../../services/real/http';
import { ApiError, NetworkError } from '../../services/transport';
import { useSectionAccess } from '../../contexts/SectionAccessContext';

interface VerifyResponse {
  section: string;
  unlocked: boolean;
  role: string;
}

export function SectionPasswordDialog() {
  const { pendingSection, cancelUnlock, markUnlocked, isUnlocked } = useSectionAccess();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  // Bulletproof: never show the dialog if the section is already unlocked.
  const open = pendingSection !== null && !isUnlocked(pendingSection);
  const sectionLabel = pendingSection === 'live-pos' ? 'Live POS' : 'Admin';

  // Reset form when a new unlock request starts.
  useEffect(() => {
    if (pendingSection) {
      setPassword('');
      setError(null);
      setShowPassword(false);
      setLoading(false);
      submittingRef.current = false;
    }
  }, [pendingSection]);

  // If the section becomes unlocked while pending (e.g. race), cancel pending.
  useEffect(() => {
    if (pendingSection && isUnlocked(pendingSection)) {
      cancelUnlock();
    }
  }, [pendingSection, isUnlocked, cancelUnlock]);

  const handleClose = () => {
    if (loading) return;
    cancelUnlock();
  };

  const handleSubmit = async () => {
    if (!pendingSection || submittingRef.current) return;
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    submittingRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const res = await http.post<VerifyResponse>('/auth/verify-section', {
        section: pendingSection,
        password,
      });
      if (res.unlocked) {
        markUnlocked(pendingSection);
        cancelUnlock();
        return;
      }
      setError('Verification failed. Please try again.');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || 'Verification failed.');
      } else if (err instanceof NetworkError) {
        setError('Network unavailable. Please check your connection.');
      } else {
        setError('Unable to verify. Please try again.');
      }
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>Unlock {sectionLabel}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2 }}>
          Enter your account password to unlock the {sectionLabel} section.
        </DialogContentText>
        <TextField
          autoFocus
          fullWidth
          type={showPassword ? 'text' : 'password'}
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={loading}
          error={!!error}
          helperText={error ?? ' '}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !loading) handleSubmit();
          }}
          autoComplete="current-password"
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  edge="end"
                  disabled={loading}
                >
                  {showPassword ? (
                    <VisibilityOffIcon fontSize="small" />
                  ) : (
                    <VisibilityIcon fontSize="small" />
                  )}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading || !password}
          startIcon={loading ? <CircularProgress size={16} /> : undefined}
        >
          {loading ? 'Verifying…' : 'Continue'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}