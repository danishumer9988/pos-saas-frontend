import React, { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { authService } from '../../services/authService';
import { ApiError } from '../../services/transport';

type Mode = 'otp' | 'app' | 'recovery';

const COPY: Record<Mode, {label: string;helper: string;placeholder: string;}> = {
  otp: {
    label: 'SMS code',
    helper: 'Enter the 6-digit code sent to the phone number ending 887.',
    placeholder: '123456'
  },
  app: {
    label: 'Authenticator',
    helper: 'Enter the 6-digit code shown in your authenticator app.',
    placeholder: '123456'
  },
  recovery: {
    label: 'Recovery code',
    helper: 'Enter one of the single-use recovery codes issued when 2FA was enabled.',
    placeholder: '6 digits'
  }
};

export function TwoFactorPage() {
  const [mode, setMode] = useState<Mode>('app');
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await authService.verifyTwoFactor(code);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'We could not verify that code. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Two-factor verification"
      description="One more step to protect till access and financial records."
      footer={
      <Link component={RouterLink} to="/login" variant="body2" underline="hover">
          Back to sign in
        </Link>
      }>
      
      <Tabs
        value={mode}
        onChange={(_, value: Mode) => {
          setMode(value);
          setCode('');
          setError(null);
        }}
        variant="fullWidth"
        sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
        
        <Tab value="app" label="App" />
        <Tab value="otp" label="SMS" />
        <Tab value="recovery" label="Recovery" />
      </Tabs>

      <Stack component="form" spacing={2} onSubmit={submit} noValidate>
        {error && <Alert severity="error">{error}</Alert>}
        <Typography variant="body2" color="text.secondary">
          {COPY[mode].helper}
        </Typography>
        <TextField
          label={COPY[mode].label}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
          placeholder={COPY[mode].placeholder}
          inputProps={{ inputMode: 'numeric', style: { letterSpacing: '0.4em', fontSize: '1.1rem' } }}
          fullWidth
          required />
        
        <Button type="submit" variant="contained" size="large" disabled={submitting || code.length < 6} fullWidth>
          {submitting ? 'Verifying…' : 'Verify and continue'}
        </Button>
        <Typography variant="caption" color="text.secondary">
          Any 6-digit code works in this demo except 000000, which shows the invalid-code state.
        </Typography>
      </Stack>
    </AuthLayout>);

}