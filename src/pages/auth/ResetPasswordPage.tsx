import React, { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { authService, passwordRules } from '../../services/authService';
import { ApiError } from '../../services/transport';

export function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const navigate = useNavigate();

  const rules = passwordRules(password);
  const allPassed = rules.every((rule) => rule.passed);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      await authService.resetPassword({ password, confirm });
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(Object.fromEntries(Object.entries(err.fieldErrors ?? {}).map(([key, value]) => [key, Array.isArray(value) ? value.join(" ") : value])));
      } else {
        setError('We could not update your password. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      description="Your new password must meet all of the requirements below."
      footer={
      <Link component={RouterLink} to="/login" variant="body2" underline="hover">
          Back to sign in
        </Link>
      }>
      
      {done ?
      <Stack spacing={2}>
          <Alert severity="success">Your password has been updated. You can now sign in.</Alert>
          <Button variant="contained" fullWidth onClick={() => navigate('/login')}>
            Continue to sign in
          </Button>
        </Stack> :

      <Stack component="form" spacing={2} onSubmit={submit} noValidate>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
          label="New password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          fullWidth
          required />
        
          <TextField
          label="Confirm new password"
          type="password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          error={Boolean(fieldErrors.confirm)}
          helperText={fieldErrors.confirm || ' '}
          autoComplete="new-password"
          fullWidth
          required />
        

          <Box sx={{ p: 1.5, borderRadius: 1.5, bgcolor: 'action.hover' }}>
            <Typography variant="caption" fontWeight={700} display="block" sx={{ mb: 0.75 }}>
              Password requirements
            </Typography>
            <Stack spacing={0.5}>
              {rules.map((rule) =>
            <Stack key={rule.label} direction="row" spacing={0.75} alignItems="center">
                  {rule.passed ?
              <CheckCircleIcon sx={{ fontSize: 15, color: 'success.main' }} /> :

              <RadioButtonUncheckedIcon sx={{ fontSize: 15, color: 'text.disabled' }} />
              }
                  <Typography variant="caption" color={rule.passed ? 'text.primary' : 'text.secondary'}>
                    {rule.label}
                  </Typography>
                </Stack>
            )}
            </Stack>
          </Box>

          <Button type="submit" variant="contained" size="large" disabled={submitting || !allPassed} fullWidth>
            {submitting ? 'Updating…' : 'Update password'}
          </Button>
        </Stack>
      }
    </AuthLayout>);

}