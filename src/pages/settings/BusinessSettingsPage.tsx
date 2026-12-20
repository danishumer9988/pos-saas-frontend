import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { useToast } from '../../contexts/ToastContext';
import { toUserMessage } from '../../services/errors';

export function BusinessSettingsPage({ inTab = false }: { inTab?: boolean }) {
  const { user, updateProfile } = useAuth();
  const { settings, loading, saving, updateSettings } = useSettings();
  const toast = useToast();

  const [fullName, setFullName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [business, setBusiness] = useState(settings.business);
  const [locale, setLocale] = useState(settings.locale);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  useEffect(() => {
    setBusiness(settings.business);
    setLocale(settings.locale);
  }, [settings]);

  const save = async () => {
    setError(null);
    setWorking(true);
    try {
      if (fullName !== user?.name || email !== user?.email) {
        await updateProfile({ name: fullName, email });
      }
      await updateSettings('business', business);
      await updateSettings('locale', locale);
      toast.success('Profile saved', 'Your details and business profile have been updated.');
    } catch (err) {
      setError(toUserMessage(err));
    } finally {
      setWorking(false);
    }
  };

  const isSaving = saving || working || loading;

  return (
    <>
      {!inTab && (
        <PageHeader
          title="Business profile"
          description="These details appear on receipts, invoices and reports."
          crumbs={[{ label: 'Settings', to: '/settings' }, { label: 'Business' }]}
          actions={
            <Button variant="contained" onClick={save} disabled={isSaving}>
              {isSaving ? 'Saving…' : 'Save changes'}
            </Button>
          }
        />
      )}
      {inTab && (
        <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
          <Button variant="contained" onClick={save} disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Save changes'}
          </Button>
        </Stack>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1.2fr 0.8fr' },
          gap: 3,
          alignItems: 'start',
        }}
      >
        <Stack spacing={3}>
          <SectionCard title="Your Profile">
            <Stack spacing={2}>
              <TextField
                label="Your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                fullWidth
                required
              />
              <TextField
                label="Login email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                helperText="Used to sign in to the system"
                fullWidth
                required
              />
            </Stack>
          </SectionCard>

          <SectionCard title="Business details">
            <Stack spacing={2}>
              <TextField
                label="Business name"
                value={business.name}
                onChange={(e) => setBusiness({ ...business, name: e.target.value })}
                helperText="Shown in the header and on receipts"
                fullWidth
                required
              />
              <TextField
                label="Logo initials"
                value={business.logoText}
                onChange={(e) => setBusiness({ ...business, logoText: e.target.value.slice(0, 3) })}
                helperText="Leave blank to use the app initials"
                fullWidth
              />
              <TextField
                label="Address"
                value={business.address}
                onChange={(e) => setBusiness({ ...business, address: e.target.value })}
                multiline
                minRows={2}
                fullWidth
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Phone"
                  value={business.phone}
                  onChange={(e) => setBusiness({ ...business, phone: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Business email"
                  value={business.email}
                  onChange={(e) => setBusiness({ ...business, email: e.target.value })}
                  helperText="Public contact email"
                  fullWidth
                />
              </Stack>
              <TextField
                label="Website"
                value={business.website}
                onChange={(e) => setBusiness({ ...business, website: e.target.value })}
                fullWidth
              />
            </Stack>
          </SectionCard>
        </Stack>

        <Stack spacing={3}>
          <SectionCard title="Locale">
            <Stack spacing={2}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Currency code"
                  value={locale.currency}
                  onChange={(e) => setLocale({ ...locale, currency: e.target.value.toUpperCase().slice(0, 3) })}
                  fullWidth
                />
                <TextField
                  label="Currency symbol"
                  value={locale.currencySymbol}
                  onChange={(e) => setLocale({ ...locale, currencySymbol: e.target.value })}
                  fullWidth
                />
              </Stack>
              <TextField
                label="Timezone"
                value={locale.timezone}
                onChange={(e) => setLocale({ ...locale, timezone: e.target.value })}
                fullWidth
              />
              <TextField
                select
                label="Time format"
                value={locale.clock}
                onChange={(e) => setLocale({ ...locale, clock: e.target.value as '12h' | '24h' })}
                fullWidth
              >
                <MenuItem value="12h">12-hour (04:30 PM)</MenuItem>
                <MenuItem value="24h">24-hour (16:30)</MenuItem>
              </TextField>
            </Stack>
          </SectionCard>
        </Stack>
      </Box>
    </>
  );
}