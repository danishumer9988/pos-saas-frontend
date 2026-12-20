import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { useSettings } from '../../contexts/SettingsContext';
import { useToast } from '../../contexts/ToastContext';
import { http } from '../../services/real/http';
import { toUserMessage } from '../../services/transport';
import { formatMoney } from '../../utils/currency';

interface TaxRate {
  id: string;
  name: string;
  rate: number;
  inclusive: boolean;
}

interface TaxConfig {
  rates: TaxRate[];
  inclusiveByDefault: boolean;
  serviceChargeEnabled: boolean;
  serviceChargeRate: number;
  applyToDineIn: boolean;
  applyToTakeaway: boolean;
  applyToDelivery: boolean;
}

type TabKey = 'tax' | 'service';

const SAMPLE_BASE = 100000; // Rs. 1,000 in paisa

function normalizeTaxSection(raw: any): TaxConfig {
  const tax = raw?.tax ?? {};
  const rates = Array.isArray(tax.rates) ? tax.rates : [];
  const parsedRates: TaxRate[] = rates
    .map((r: any, idx: number) => ({
      id: String(r.id ?? `rate-${idx}-${r.name ?? idx}`),
      name: String(r.name ?? 'Tax'),
      rate: Number(r.rate ?? 0),
      inclusive: Boolean(r.inclusive ?? false),
    }))
    .filter((r: TaxRate) => r.name);

  const service = tax.serviceCharge ?? {};
  return {
    rates: parsedRates,
    inclusiveByDefault: Boolean(tax.inclusiveByDefault ?? tax.inclusive_by_default ?? false),
    serviceChargeEnabled: Boolean(service.enabled ?? false),
    serviceChargeRate: Number(service.rate ?? 0),
    applyToDineIn: service.applyToDineIn !== false,
    applyToTakeaway: service.applyToTakeaway !== false,
    applyToDelivery: service.applyToDelivery !== false,
  };
}

function validateRate(rate: number): string | null {
  if (!Number.isFinite(rate) || rate < 0) return 'Rate must be 0 or greater.';
  if (rate > 100) return 'Rate cannot exceed 100%.';
  return null;
}

export function TaxServicePage() {
  const { settings, reload } = useSettings();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') as TabKey | null;
  const activeTab: TabKey = rawTab === 'service' ? 'service' : 'tax';

  const [config, setConfig] = useState<TaxConfig>(() => normalizeTaxSection(settings));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync when global settings load/change and user hasn't touched anything.
  useEffect(() => {
    if (dirty) return;
    setConfig(normalizeTaxSection(settings));
  }, [settings, dirty]);

  const setTab = (tab: TabKey) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'tax') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const update = (patch: Partial<TaxConfig>) => {
    setConfig((c) => ({ ...c, ...patch }));
    setDirty(true);
  };

  const setRate = (id: string, patch: Partial<TaxRate>) => {
    setConfig((c) => ({
      ...c,
      rates: c.rates.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
    setDirty(true);
  };

  const addRate = () => {
    setConfig((c) => ({
      ...c,
      rates: [
        ...c.rates,
        {
          id: `rate-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: '',
          rate: 0,
          inclusive: c.inclusiveByDefault,
        },
      ],
    }));
    setDirty(true);
  };

  const removeRate = (id: string) => {
    setConfig((c) => ({ ...c, rates: c.rates.filter((r) => r.id !== id) }));
    setDirty(true);
  };

  const errors = useMemo(() => {
    const errs: Record<string, string> = {};
    for (const r of config.rates) {
      if (!r.name.trim()) {
        errs[`${r.id}.name`] = 'Name is required.';
      }
      const rateErr = validateRate(r.rate);
      if (rateErr) errs[`${r.id}.rate`] = rateErr;
    }
    if (config.serviceChargeEnabled) {
      const scErr = validateRate(config.serviceChargeRate);
      if (scErr) errs.serviceChargeRate = scErr;
      if (
        !config.applyToDineIn &&
        !config.applyToTakeaway &&
        !config.applyToDelivery
      ) {
        errs.serviceScope = 'Select at least one order type for service charge.';
      }
    }
    const seen = new Set<string>();
    for (const r of config.rates) {
      const key = r.name.trim().toLowerCase();
      if (!key) continue;
      if (seen.has(key)) errs[`${r.id}.name`] = 'Duplicate tax name.';
      seen.add(key);
    }
    return errs;
  }, [config]);

  const hasErrors = Object.keys(errors).length > 0;

  const save = async () => {
    if (hasErrors) {
      setError('Please fix the highlighted fields before saving.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await http.patch('/settings', {
        tax: {
          rates: config.rates.map((r) => ({
            id: r.id,
            name: r.name.trim(),
            rate: Number(r.rate),
            inclusive: r.inclusive,
          })),
          inclusiveByDefault: config.inclusiveByDefault,
          serviceCharge: {
            enabled: config.serviceChargeEnabled,
            rate: Number(config.serviceChargeRate),
            applyToDineIn: config.applyToDineIn,
            applyToTakeaway: config.applyToTakeaway,
            applyToDelivery: config.applyToDelivery,
          },
        },
      });
      toast.success('Tax & service settings saved', 'Applied to new sales from POS.');
      setDirty(false);
      reload();
    } catch (err) {
      setError(toUserMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setConfig(normalizeTaxSection(settings));
    setDirty(false);
    setError(null);
  };

  // Live preview
  const preview = useMemo(() => {
    const inclusiveRates = config.rates.filter((r) => r.inclusive);
    const exclusiveRates = config.rates.filter((r) => !r.inclusive);

    const exclusiveTax = exclusiveRates.reduce(
      (sum, r) => sum + Math.round((SAMPLE_BASE * Number(r.rate || 0)) / 100),
      0
    );
    const inclusiveTax = inclusiveRates.reduce((sum, r) => {
      const rate = Number(r.rate || 0);
      const tax = Math.round((SAMPLE_BASE * rate) / (100 + rate));
      return sum + tax;
    }, 0);
    const service = config.serviceChargeEnabled
      ? Math.round((SAMPLE_BASE * Number(config.serviceChargeRate || 0)) / 100)
      : 0;
    const total = SAMPLE_BASE + exclusiveTax + service;
    return { exclusiveTax, inclusiveTax, service, total };
  }, [config]);

  return (
    <Box>
      <PageHeader
        title="Tax & Service Charge Management"
        description="Configure tax rates and service charge applied to new POS sales."
        crumbs={[{ label: 'Live POS' }, { label: 'Tax & Service Charge' }]}
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 1.5,
          mb: 2,
        }}
      >
        <Card variant="outlined" sx={{ borderRadius: 2 }}>
          <CardContent sx={{ pb: '12px !important' }}>
            <Typography variant="caption" color="text.secondary">Tax rates</Typography>
            <Typography variant="h5" fontWeight={700}>{config.rates.length}</Typography>
          </CardContent>
        </Card>
        <Card variant="outlined" sx={{ borderRadius: 2 }}>
          <CardContent sx={{ pb: '12px !important' }}>
            <Typography variant="caption" color="text.secondary">Default mode</Typography>
            <Typography variant="h6" fontWeight={700}>
              {config.inclusiveByDefault ? 'Inclusive' : 'Exclusive'}
            </Typography>
          </CardContent>
        </Card>
        <Card variant="outlined" sx={{ borderRadius: 2 }}>
          <CardContent sx={{ pb: '12px !important' }}>
            <Typography variant="caption" color="text.secondary">Service charge</Typography>
            <Typography variant="h5" fontWeight={700} color={config.serviceChargeEnabled ? 'success.main' : 'text.secondary'}>
              {config.serviceChargeEnabled ? `${config.serviceChargeRate}%` : 'Off'}
            </Typography>
          </CardContent>
        </Card>
        <Card variant="outlined" sx={{ borderRadius: 2 }}>
          <CardContent sx={{ pb: '12px !important' }}>
            <Typography variant="caption" color="text.secondary">Example on Rs. 1,000</Typography>
            <Typography variant="h5" fontWeight={700}>{formatMoney(preview.total)}</Typography>
          </CardContent>
        </Card>
      </Box>

      <Paper variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
        <Tabs
          value={activeTab}
          onChange={(_, v) => setTab(v as TabKey)}
          sx={{ px: 1 }}
        >
          <Tab value="tax" label="Tax rates" />
          <Tab value="service" label="Service charge" />
        </Tabs>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {activeTab === 'tax' && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 2fr) minmax(0, 1fr)' },
            gap: 2,
            alignItems: 'start',
          }}
        >
          <SectionCard
            title="Tax rates"
            subheader="Add tax names and rates applied to products at sale time"
            action={
              <Button startIcon={<AddIcon />} variant="contained" size="small" onClick={addRate}>
                Add rate
              </Button>
            }
          >
            {config.rates.length === 0 ? (
              <Box sx={{ py: 4, textAlign: 'center' }}>
                <Typography variant="subtitle2" fontWeight={600}>No tax rates yet</Typography>
                <Typography variant="caption" color="text.secondary">
                  Click “Add rate” to create your first tax (e.g. GST 17%).
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1.5}>
                {config.rates.map((r) => {
                  const nameErr = errors[`${r.id}.name`];
                  const rateErr = errors[`${r.id}.rate`];
                  return (
                    <Paper
                      key={r.id}
                      variant="outlined"
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        borderColor: nameErr || rateErr ? 'error.main' : 'divider',
                      }}
                    >
                      <Stack
                        direction={{ xs: 'column', md: 'row' }}
                        spacing={1.5}
                        alignItems={{ xs: 'stretch', md: 'center' }}
                      >
                        <TextField
                          label="Tax name"
                          value={r.name}
                          onChange={(e) => setRate(r.id, { name: e.target.value })}
                          error={Boolean(nameErr)}
                          helperText={nameErr || ' '}
                          size="small"
                          sx={{ flex: 2, minWidth: 200 }}
                        />
                        <TextField
                          label="Rate (%)"
                          type="number"
                          value={r.rate}
                          onChange={(e) => setRate(r.id, { rate: Number(e.target.value) || 0 })}
                          error={Boolean(rateErr)}
                          helperText={rateErr || ' '}
                          size="small"
                          inputProps={{ min: 0, max: 100, step: 0.01 }}
                          sx={{ width: 150 }}
                        />
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography variant="caption" color="text.secondary">
                            {r.inclusive ? 'Inclusive' : 'Exclusive'}
                          </Typography>
                          <Switch
                            checked={r.inclusive}
                            onChange={(e) => setRate(r.id, { inclusive: e.target.checked })}
                          />
                          <IconButton
                            color="error"
                            size="small"
                            aria-label="Remove tax"
                            onClick={() => removeRate(r.id)}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                      </Stack>
                    </Paper>
                  );
                })}
              </Stack>
            )}

            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2 }}>
              <Switch
                checked={config.inclusiveByDefault}
                onChange={(e) => update({ inclusiveByDefault: e.target.checked })}
              />
              <Box>
                <Typography variant="body2" fontWeight={600}>
                  Inclusive pricing by default
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  New products inherit inclusive tax pricing unless overridden.
                </Typography>
              </Box>
            </Stack>
          </SectionCard>

          <SectionCard title="Live preview" subheader="How a Rs. 1,000 sale is calculated">
            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Base amount</Typography>
                <Typography variant="body2" fontWeight={600}>{formatMoney(SAMPLE_BASE)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Exclusive tax</Typography>
                <Typography variant="body2" fontWeight={600}>{formatMoney(preview.exclusiveTax)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Inclusive tax (already in price)</Typography>
                <Typography variant="body2" fontWeight={600}>{formatMoney(preview.inclusiveTax)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Service charge</Typography>
                <Typography variant="body2" fontWeight={600}>{formatMoney(preview.service)}</Typography>
              </Stack>
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 1.5, mt: 1 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                  <Typography variant="subtitle2">Total due</Typography>
                  <Typography variant="h5" fontWeight={800}>
                    {formatMoney(preview.total)}
                  </Typography>
                </Stack>
              </Paper>
              <Typography variant="caption" color="text.secondary">
                Preview is indicative — actual POS calculation applies the selected tax on each
                product individually.
              </Typography>
            </Stack>
          </SectionCard>
        </Box>
      )}

      {activeTab === 'service' && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 2fr) minmax(0, 1fr)' },
            gap: 2,
            alignItems: 'start',
          }}
        >
          <SectionCard title="Service charge" subheader="Apply a percentage on top of order totals">
            <Stack spacing={2}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Switch
                  checked={config.serviceChargeEnabled}
                  onChange={(e) => update({ serviceChargeEnabled: e.target.checked })}
                />
                <Box>
                  <Typography variant="body2" fontWeight={600}>
                    Enable service charge
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    When enabled, the service charge is added to new sales (unless overridden).
                  </Typography>
                </Box>
              </Stack>

              <TextField
                label="Service charge rate (%)"
                type="number"
                value={config.serviceChargeRate}
                onChange={(e) =>
                  update({ serviceChargeRate: Number(e.target.value) || 0 })
                }
                disabled={!config.serviceChargeEnabled}
                error={Boolean(errors.serviceChargeRate)}
                helperText={errors.serviceChargeRate || 'Typically 5% – 10%'}
                inputProps={{ min: 0, max: 100, step: 0.01 }}
                sx={{ maxWidth: 240 }}
              />

              <Box>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                  Apply to
                </Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                  {[
                    { key: 'applyToDineIn' as const, label: 'Dine-in' },
                    { key: 'applyToTakeaway' as const, label: 'Takeaway' },
                    { key: 'applyToDelivery' as const, label: 'Delivery' },
                  ].map((opt) => (
                    <Chip
                      key={opt.key}
                      label={opt.label}
                      color={config[opt.key] ? 'primary' : 'default'}
                      variant={config[opt.key] ? 'filled' : 'outlined'}
                      onClick={() => update({ [opt.key]: !config[opt.key] } as any)}
                      disabled={!config.serviceChargeEnabled}
                      sx={{ fontWeight: 600 }}
                    />
                  ))}
                </Stack>
                {errors.serviceScope && (
                  <Typography variant="caption" color="error.main" display="block" sx={{ mt: 0.75 }}>
                    {errors.serviceScope}
                  </Typography>
                )}
              </Box>
            </Stack>
          </SectionCard>

          <SectionCard title="Live preview" subheader="Service charge on a Rs. 1,000 order">
            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Order subtotal</Typography>
                <Typography variant="body2" fontWeight={600}>{formatMoney(SAMPLE_BASE)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Service charge{config.serviceChargeEnabled ? ` (${config.serviceChargeRate}%)` : ''}
                </Typography>
                <Typography variant="body2" fontWeight={600}>{formatMoney(preview.service)}</Typography>
              </Stack>
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 1.5, mt: 1 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                  <Typography variant="subtitle2">Total with service</Typography>
                  <Typography variant="h5" fontWeight={800}>
                    {formatMoney(SAMPLE_BASE + preview.service)}
                  </Typography>
                </Stack>
              </Paper>
              <Typography variant="caption" color="text.secondary">
                Tax is calculated separately on the product lines. Service charge appears as a
                distinct line on the receipt.
              </Typography>
            </Stack>
          </SectionCard>
        </Box>
      )}

      <Paper
        variant="outlined"
        sx={{
          p: 1.5,
          mt: 2,
          position: 'sticky',
          bottom: 0,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderRadius: 2,
          bgcolor: 'background.paper',
          zIndex: 2,
        }}
      >
        <Typography variant="body2" color="text.secondary">
          {dirty ? 'Unsaved changes' : 'All changes saved'}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button onClick={reset} disabled={!dirty || saving} color="inherit">
            Reset
          </Button>
          <Button
            variant="contained"
            onClick={save}
            disabled={!dirty || saving || hasErrors}
            startIcon={saving ? <CircularProgress size={14} /> : undefined}
          >
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}