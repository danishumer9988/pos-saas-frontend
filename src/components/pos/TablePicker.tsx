import { useEffect, useState } from 'react';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import { alpha, useTheme } from '@mui/material/styles';
import { tablesService, type Table, type Floor } from '../../services/tablesService';
import { EmptyState } from '../common/EmptyState';

interface TablePickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (table: Table) => void;
}

export function TablePicker({ open, onClose, onSelect }: TablePickerProps) {
  const theme = useTheme();
  const [floors, setFloors] = useState<Floor[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open) {
      setLoading(true);
      Promise.all([
        tablesService.listFloors(),
        tablesService.listTables()
      ]).then(([fs, ts]) => {
        setFloors(fs);
        setTables(ts);
        setLoading(false);
      }).catch(() => setLoading(false));
    }
  }, [open]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Select a Table</DialogTitle>
      <DialogContent>
        {loading ? (
          <Typography>Loading floor plan…</Typography>
        ) : tables.length === 0 ? (
          <EmptyState 
            compact 
            title="No tables found" 
            description="Please add tables in the Floor Plan page first." 
          />
        ) : (
          <Box sx={{ mt: 1 }}>
            {floors.map(floor => {
              const floorTables = tables.filter(t => t.floor === floor.id);
              if (floorTables.length === 0) return null;

              return (
                <Box key={floor.id} sx={{ mb: 4 }}>
                  <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1.5, textTransform: 'uppercase', letterSpacing: 1 }}>
                    {floor.name}
                  </Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 1.5 }}>
                    {floorTables.map(t => {
                      const isFree = t.status === 'free';
                      return (
                        <ButtonBase
                          key={t.id}
                          disabled={!isFree}
                          onClick={() => onSelect(t)}
                          sx={{ 
                            p: 1.5, 
                            borderRadius: 2, 
                            border: '2px dashed', 
                            borderColor: isFree ? 'primary.main' : 'divider', 
                            bgcolor: isFree ? 'background.paper' : 'action.disabledBackground',
                            flexDirection: 'column', 
                            gap: 0.5, 
                            transition: 'all 0.2s',
                            '&:hover': isFree ? { 
                              borderColor: 'primary.dark', 
                              bgcolor: alpha(theme.palette.primary.main, 0.08) 
                            } : {},
                            opacity: isFree ? 1 : 0.5
                          }}
                        >
                          <Typography variant="subtitle1" fontWeight={700} color={isFree ? 'text.primary' : 'text.disabled'}>
                            {t.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">{t.capacity} seats</Typography>
                          <Chip 
                            label={isFree ? 'FREE' : 'OCCUPIED'} 
                            size="small" 
                            color={isFree ? 'primary' : 'default'} 
                            variant="outlined" 
                            sx={{ mt: 0.5, height: 18, fontSize: '0.6rem', fontWeight: 700 }}
                          />
                        </ButtonBase>
                      );
                    })}
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <Button onClick={onClose} color="inherit">Cancel</Button>
      </DialogActions>
    </Dialog>
  );
}