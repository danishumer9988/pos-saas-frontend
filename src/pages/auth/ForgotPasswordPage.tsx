import React, { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { Link as RouterLink } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { authService } from '../../services/authService';
import { ApiError } from '../../services/transport';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldError('');
    try {
      const result = await authService.requestPasswordReset(email);
      setSentTo(result.sentTo);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldError((Array.isArray(err.fieldErrors?.email) ? err.fieldErrors?.email.join(" ") : err.fieldErrors?.email) ?? '');
      } else {
        setError('We could not send the reset link. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      description="Enter the email on your account and we'll send a secure reset link."
      footer={
      <Link component={RouterLink} to="/login" variant="body2" underline="hover">
          Back to sign in
        </Link>
      }>
      
      {sentTo ?
      <Stack spacing={2}>
          <Alert severity="success">
            Check your inbox — we've sent a reset link to <strong>{sentTo}</strong>. The link expires in 30 minutes.
          </Alert>
          <Button component={RouterLink} to="/reset-password" variant="contained" fullWidth>
            I have the link — continue
          </Button>
          <Button onClick={() => setSentTo(null)} color="inherit" fullWidth>
            Use a different email
          </Button>
        </Stack> :

      <Stack component="form" spacing={2} onSubmit={submit} noValidate>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
          label="Email address"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={Boolean(fieldError)}
          helperText={fieldError || 'Try bilal@greenvalleyagri.pk'}
          autoComplete="email"
          fullWidth
          required />
        
          <Button type="submit" variant="contained" size="large" disabled={submitting} fullWidth>
            {submitting ? 'Sending link…' : 'Send reset link'}
          </Button>
        </Stack>
      }
    </AuthLayout>);

}