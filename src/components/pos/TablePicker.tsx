import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ChairOutlinedIcon from '@mui/icons-material/ChairOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import { http } from '../../services/real/http';
import { ApiError, NetworkError } from '../../services/transport';

export interface TableSelection {
  id: string;
  name: string;
  capacity?: number;
  status?: string;
  floor?: string | null;
  x?: number;
  y?: number;
}

interface TablePickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (table: TableSelection) => void | Promise<void>;
}

function statusMeta(status?: string): { label: string; color: 'success' | 'error' | 'info' | 'warning' | 'secondary' | 'default' } {
  switch ((status || 'free').toLowerCase()) {
    case 'free':
      return { label: 'Free', color: 'success' };
    case 'occupied':
      return { label: 'Occupied', color: 'error' };
    case 'seated':
      return { label: 'Seated', color: 'secondary' };
    case 'reserved':
      return { label: 'Reserved', color: 'info' };
    case 'cleaning':
      return { label: 'Cleaning', color: 'warning' };
    default:
      return { label: status || 'Unknown', color: 'default' };
  }
}

export function TablePicker({ open, onClose, onSelect }: TablePickerProps) {
  const [tables, setTables] = useState<TableSelection[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTables = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await http.get<TableSelection[] | { rows: TableSelection[] }>('/tables');
      const list = Array.isArray(data) ? data : (data.rows ?? []);
      setTables(list);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else if (err instanceof NetworkError) setError('Network unavailable.');
      else setError('Failed to load tables.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      void loadTables();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h6" fontWeight={700}>Select Table</Typography>
          <Typography variant="body2" color="text.secondary">
            Occupied / seated table select karne par us ka active order load ho jayega — naye items add karke Send to Kitchen kar sakte ho.
          </Typography>
        </Box>
        <Button
          size="small"
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={() => void loadTables()}
        >
          Refresh
        </Button>
      </DialogTitle>

      <DialogContent dividers>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {loading ? (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 5 }}>
            <CircularProgress />
          </Box>
        ) : tables.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
            Koi table nahi mila. Pehle Floor Plan se table add karo.
          </Typography>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, minmax(0, 1fr))',
                md: 'repeat(3, minmax(0, 1fr))',
              },
              gap: 1.5,
            }}
          >
            {tables.map((t) => {
              const meta = statusMeta(t.status);
              const busy = (t.status || '').toLowerCase() === 'occupied' || (t.status || '').toLowerCase() === 'seated';
              return (
                <Card key={t.id} variant="outlined">
                  <CardActionArea
                    onClick={() => {
                      void Promise.resolve(onSelect(t)).catch((err) => {
                        console.error(err);
                      });
                    }}
                  >
                    <CardContent>
                      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          <Box
                            sx={{
                              width: 36,
                              height: 36,
                              borderRadius: '50%',
                              display: 'grid',
                              placeItems: 'center',
                              bgcolor: 'action.hover',
                              color: meta.color === 'default' ? 'text.secondary' : `${meta.color}.main`,
                            }}
                          >
                            <ChairOutlinedIcon fontSize="small" />
                          </Box>
                          <Box>
                            <Typography fontWeight={700}>{t.name}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {t.capacity ?? 2} seats
                            </Typography>
                          </Box>
                        </Stack>
                        <Chip size="small" label={meta.label} color={meta.color} />
                      </Stack>

                      {busy && (
                        <Typography variant="caption" color="warning.main" display="block" sx={{ mt: 1.25 }}>
                          Existing order load hoga — items add karne ke liye click karo.
                        </Typography>
                      )}
                    </CardContent>
                  </CardActionArea>
                </Card>
              );
            })}
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
      </DialogActions>
    </Dialog>
  );
}