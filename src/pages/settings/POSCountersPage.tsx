
import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import AddIcon from '@mui/icons-material/Add';
import DevicesIcon from '@mui/icons-material/Devices';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import { http } from '../../services/real/http';

type Location = {
  id: string;
  name: string;
};

type Counter = {
  id: string;
  location: string;
  location_name: string;
  name: string;
  code: string;
  status: 'active' | 'inactive';
  default_cashier_id?: string | null;
  default_cashier_name?: string | null;
  devices_count?: number;
};

type Employee = {
  id: string;
  fullName?: string;
  full_name?: string;
  name?: string;
  role?: string;
};

export function POSCountersPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [counters, setCounters] = useState<Counter[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [open, setOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [temporaryOpen, setTemporaryOpen] = useState(false);
  const [deviceOpen, setDeviceOpen] = useState(false);

  const [selected, setSelected] = useState<Counter | null>(null);
  const [deviceSecret, setDeviceSecret] = useState('');

  const [form, setForm] = useState({
    name: '',
    code: '',
    location: '',
    status: 'active',
  });

  const [cashier, setCashier] = useState('');
  const [temporaryMinutes, setTemporaryMinutes] = useState('120');
  const [deviceLabel, setDeviceLabel] = useState('');

  const load = async () => {
    try {
      const [locationData, counterData, employeeData] = await Promise.all([
        http.get<Location[]>('/shop-locations'),
        http.get<Counter[]>('/pos-counters'),
        http.get<Employee[]>('/auth/users'),
      ]);

      setLocations(locationData);
      setCounters(counterData);
      setEmployees(employeeData);

      if (!form.location && locationData[0]) {
        setForm((value) => ({
          ...value,
          location: locationData[0].id,
        }));
      }

      setError('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load POS counters.',
      );
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const create = async () => {
    try {
      await http.post('/pos-counters', { ...form });

      setOpen(false);
      setForm((value) => ({
        ...value,
        name: '',
        code: '',
      }));

      setSuccess('POS counter created.');
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Counter could not be created.',
      );
    }
  };

  const assign = async () => {
    if (!selected || !cashier) return;

    try {
      await http.post('/cashier-assignments', {
        cashier,
        counter: selected.id,
        assignment_type: 'default',
        starts_at: new Date().toISOString(),
      });

      setAssignOpen(false);
      setSuccess('Default cashier assigned.');
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Cashier assignment failed.',
      );
    }
  };

  const assignTemporary = async () => {
    if (!selected || !cashier) return;

    try {
      const starts = new Date();
      const ends = new Date(
        starts.getTime() + Number(temporaryMinutes) * 60000,
      );

      await http.post('/cashier-assignments', {
        cashier,
        counter: selected.id,
        assignment_type: 'temporary',
        starts_at: starts.toISOString(),
        ends_at: ends.toISOString(),
      });

      setTemporaryOpen(false);
      setSuccess('Temporary cashier access assigned.');
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Temporary assignment failed.',
      );
    }
  };

  const register = async () => {
    if (!selected) return;

    try {
      const response = await http.post<{ deviceSecret: string }>(
        `/pos-counters/${selected.id}/register-device`,
        {
          label: deviceLabel || 'POS terminal',
        },
      );

      setDeviceSecret(response.deviceSecret);
      setDeviceOpen(false);
      setSuccess(
        'Device registered. Copy its secret now; it is only displayed once.',
      );

      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Device registration failed.',
      );
    }
  };

  return (
    <Box
      sx={{
        p: { xs: 2, md: 3 },
        width: '100%',
        maxWidth: 'none',
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography variant="h4" fontWeight={750}>
            POS Counter Management
          </Typography>

          <Typography color="text.secondary">
            Manage checkout terminals, cashier assignments and registered
            devices for your shop.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setOpen(true)}
          disabled={!locations.length}
        >
          Add counter
        </Button>
      </Stack>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          onClose={() => setError('')}
        >
          {error}
        </Alert>
      )}

      {success && (
        <Alert
          severity="success"
          sx={{ mb: 2 }}
          onClose={() => setSuccess('')}
        >
          {success}
        </Alert>
      )}

      {deviceSecret && (
        <Alert
          severity="warning"
          sx={{ mb: 2 }}
          action={
            <Button
              onClick={() => {
                void navigator.clipboard.writeText(deviceSecret);
              }}
            >
              Copy secret
            </Button>
          }
          onClose={() => setDeviceSecret('')}
        >
          New device secret (shown once): <strong>{deviceSecret}</strong>
        </Alert>
      )}

      {!locations.length && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Create your shop location first. This account's counters share the
          same company inventory and product database.
        </Alert>
      )}

      {/* Counter summary */}
      <Grid container spacing={2} mb={3}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography color="text.secondary">
              Total counters
            </Typography>
            <Typography variant="h4" fontWeight={700}>
              {counters.length}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography color="text.secondary">
              Active counters
            </Typography>
            <Typography variant="h4" fontWeight={700}>
              {counters.filter((counter) => counter.status === 'active').length}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography color="text.secondary">
              Registered devices
            </Typography>
            <Typography variant="h4" fontWeight={700}>
              {counters.reduce(
                (total, counter) => total + (counter.devices_count || 0),
                0,
              )}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Counter cards */}
      <Grid container spacing={2}>
        {counters.map((counter) => (
          <Grid
            size={{ xs: 12, md: 6, xl: 4 }}
            key={counter.id}
          >
            <Paper
              variant="outlined"
              sx={{
                p: 2.5,
                borderRadius: 3,
                height: '100%',
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={1.5}
              >
                <Box
                  sx={{
                    p: 1.3,
                    bgcolor: 'action.hover',
                    borderRadius: 2,
                  }}
                >
                  <PointOfSaleIcon />
                </Box>

                <Box flex={1}>
                  <Typography fontWeight={700}>
                    {counter.name}
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    {counter.code} · {counter.location_name}
                  </Typography>
                </Box>

                <Chip
                  size="small"
                  label={counter.status}
                  color={
                    counter.status === 'active' ? 'success' : 'default'
                  }
                />
              </Stack>

              <Box mt={2}>
                <Typography variant="body2" color="text.secondary">
                  Default cashier
                </Typography>

                <Typography fontWeight={600}>
                  {counter.default_cashier_name || 'Not assigned'}
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  mt={1}
                >
                  Registered devices: {counter.devices_count || 0}
                </Typography>
              </Box>

              <Stack
                direction="row"
                spacing={1}
                mt={2}
                flexWrap="wrap"
              >
                <Button
                  size="small"
                  onClick={() => {
                    setSelected(counter);
                    setCashier('');
                    setAssignOpen(true);
                  }}
                >
                  Default cashier
                </Button>

                <Button
                  size="small"
                  onClick={() => {
                    setSelected(counter);
                    setCashier('');
                    setTemporaryMinutes('120');
                    setTemporaryOpen(true);
                  }}
                  disabled={counter.status !== 'active'}
                >
                  Temporary access
                </Button>

                <Button
                  size="small"
                  startIcon={<DevicesIcon />}
                  onClick={() => {
                    setSelected(counter);
                    setDeviceLabel(`${counter.name} terminal`);
                    setDeviceOpen(true);
                  }}
                >
                  Register device
                </Button>

                <Button
                  size="small"
                  onClick={async () => {
                    try {
                      await http.patch(`/pos-counters/${counter.id}`, {
                        status:
                          counter.status === 'active'
                            ? 'inactive'
                            : 'active',
                      });

                      await load();
                    } catch (err) {
                      setError(
                        err instanceof Error
                          ? err.message
                          : 'Unable to update counter.',
                      );
                    }
                  }}
                >
                  {counter.status === 'active' ? 'Deactivate' : 'Activate'}
                </Button>
              </Stack>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Add counter dialog */}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Add POS counter</DialogTitle>

        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField
              label="Counter name"
              value={form.name}
              onChange={(event) =>
                setForm((value) => ({
                  ...value,
                  name: event.target.value,
                }))
              }
              required
            />

            <TextField
              label="Counter code"
              value={form.code}
              onChange={(event) =>
                setForm((value) => ({
                  ...value,
                  code: event.target.value.toUpperCase(),
                }))
              }
              required
            />

            <TextField
              select
              label="Shop location"
              value={form.location}
              onChange={(event) =>
                setForm((value) => ({
                  ...value,
                  location: event.target.value,
                }))
              }
            >
              {locations.map((location) => (
                <MenuItem key={location.id} value={location.id}>
                  {location.name}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => void create()}
            disabled={
              !form.name.trim() ||
              !form.code.trim() ||
              !form.location
            }
          >
            Create counter
          </Button>
        </DialogActions>
      </Dialog>

      {/* Default cashier dialog */}
      <Dialog
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Assign default cashier</DialogTitle>

        <DialogContent>
          <TextField
            select
            fullWidth
            label="Cashier"
            sx={{ mt: 1 }}
            value={cashier}
            onChange={(event) => setCashier(event.target.value)}
          >
            {employees.map((employee) => (
              <MenuItem key={employee.id} value={employee.id}>
                {employee.fullName ||
                  employee.full_name ||
                  employee.name ||
                  employee.id}
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setAssignOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => void assign()}
            disabled={!cashier}
          >
            Assign
          </Button>
        </DialogActions>
      </Dialog>

      {/* Temporary cashier dialog */}
      <Dialog
        open={temporaryOpen}
        onClose={() => setTemporaryOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Temporary cashier access</DialogTitle>

        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField
              select
              fullWidth
              label="Cashier"
              value={cashier}
              onChange={(event) => setCashier(event.target.value)}
            >
              {employees.map((employee) => (
                <MenuItem key={employee.id} value={employee.id}>
                  {employee.fullName ||
                    employee.full_name ||
                    employee.name ||
                    employee.id}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              fullWidth
              label="Access duration"
              value={temporaryMinutes}
              onChange={(event) => setTemporaryMinutes(event.target.value)}
            >
              <MenuItem value="30">30 minutes</MenuItem>
              <MenuItem value="60">1 hour</MenuItem>
              <MenuItem value="120">2 hours</MenuItem>
              <MenuItem value="240">4 hours</MenuItem>
              <MenuItem value="480">8 hours</MenuItem>
            </TextField>

            <Typography variant="caption" color="text.secondary">
              Access expires automatically at the selected time. It does not
              replace the default cashier.
            </Typography>
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setTemporaryOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => void assignTemporary()}
            disabled={!cashier}
          >
            Grant temporary access
          </Button>
        </DialogActions>
      </Dialog>

      {/* Register device dialog */}
      <Dialog
        open={deviceOpen}
        onClose={() => setDeviceOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Register POS device</DialogTitle>

        <DialogContent>
          <TextField
            fullWidth
            label="Device label"
            sx={{ mt: 1 }}
            value={deviceLabel}
            onChange={(event) => setDeviceLabel(event.target.value)}
          />

          <Typography variant="caption" color="text.secondary">
            A one-time device secret will be generated. Store it securely on
            the terminal; a browser fingerprint alone is not considered
            secure authentication.
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setDeviceOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => void register()}
          >
            Register device
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
