import { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import ChairOutlinedIcon from '@mui/icons-material/ChairOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import { PageHeader } from '../../components/common/PageHeader';
import { useToast } from '../../contexts/ToastContext';
import { http } from '../../services/real/http';
import { formatMoney } from '../../utils/currency';

interface FloorItem {
  id: string;
  name: string;
}

interface DineInTable {
  id: string;
  name: string;
  capacity: number;
  status: string;
  effective_status: string;
  floor_id: string | null;
  floor_name: string;
  x: number;
  y: number;
  active_order?: any;
  active_orders?: any[];
  active_total?: number;
  active_items_count?: number;
}

interface DineInOverview {
  tables: DineInTable[];
}

const STATUS_META: Record<
  string,
  { label: string; color: 'success' | 'error' | 'info' | 'warning' | 'secondary' | 'default' }
> = {
  free: { label: 'Free', color: 'success' },
  occupied: { label: 'Occupied', color: 'error' },
  seated: { label: 'Seated', color: 'secondary' },
  reserved: { label: 'Reserved', color: 'info' },
  cleaning: { label: 'Cleaning', color: 'warning' },
};

function metaFor(status?: string) {
  const key = (status || 'free').toLowerCase();
  return STATUS_META[key] ?? { label: status || 'Unknown', color: 'default' as const };
}

export function TablesPage() {
  const toast = useToast();

  const [floors, setFloors] = useState<FloorItem[]>([]);
  const [tables, setTables] = useState<DineInTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFloorId, setActiveFloorId] = useState<string>('all');

  const [drag, setDrag] = useState<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const [menu, setMenu] = useState<{ el: HTMLElement; table: DineInTable } | null>(null);

  const [tableDialogOpen, setTableDialogOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<DineInTable | null>(null);
  const [tableForm, setTableForm] = useState({ name: '', capacity: 2, floor: '' });
  const [savingTable, setSavingTable] = useState(false);

  const [floorDialogOpen, setFloorDialogOpen] = useState(false);
  const [floorName, setFloorName] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [floorsRes, dineRes] = await Promise.all([
        http.get<FloorItem[] | { rows: FloorItem[] }>('/floors'),
        http.get<DineInOverview>('/dine-in'),
      ]);
      const floorList: FloorItem[] = Array.isArray(floorsRes)
        ? floorsRes
        : (floorsRes?.rows ?? []);
      const tableList = (dineRes?.tables ?? []) as DineInTable[];
      setFloors(floorList);
      setTables(tableList);
      setActiveFloorId((prev) => {
        if (prev && (prev === 'all' || floorList.some((f) => f.id === prev))) return prev;
        return floorList[0]?.id ?? 'all';
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to load floor plan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredTables = useMemo(() => {
    if (activeFloorId === 'all') return tables;
    return tables.filter((t) => (t.floor_id || '') === activeFloorId);
  }, [tables, activeFloorId]);

  const counts = useMemo(() => {
    const c = { total: tables.length, free: 0, occupied: 0, seated: 0, reserved: 0, cleaning: 0 };
    for (const t of tables) {
      const s = (t.effective_status || t.status || 'free').toLowerCase();
      if (s === 'free') c.free += 1;
      else if (s === 'occupied') c.occupied += 1;
      else if (s === 'seated') c.seated += 1;
      else if (s === 'reserved') c.reserved += 1;
      else if (s === 'cleaning') c.cleaning += 1;
    }
    return c;
  }, [tables]);

  const updateStatus = async (tableId: string, status: string) => {
    try {
      await http.post(`/dine-in/tables/${tableId}/status`, { status });
      await loadData();
    } catch (err: any) {
      toast.error('Status update failed', err?.message || '');
    }
  };

  const savePosition = async (tableId: string, x: number, y: number) => {
    try {
      await http.patch(`/tables/${tableId}`, { x, y });
    } catch {
      toast.error('Position save failed', 'Table position could not be saved.');
    }
  };

  const handlePointerDown = (e: React.PointerEvent, t: DineInTable) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({
      id: t.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: Number(t.x ?? 20),
      origY: Number(t.y ?? 20),
      moved: false,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      if (!drag.moved) setDrag({ ...drag, moved: true });
    }
    const nx = Math.max(0, drag.origX + dx);
    const ny = Math.max(0, drag.origY + dy);
    setTables((prev) => prev.map((t) => (t.id === drag.id ? { ...t, x: nx, y: ny } : t)));
  };

  const handlePointerUp = async (e: React.PointerEvent, t: DineInTable) => {
    if (!drag) return;
    const wasDrag = drag.moved;
    const finalX = Math.max(0, drag.origX + (e.clientX - drag.startX));
    const finalY = Math.max(0, drag.origY + (e.clientY - drag.startY));
    setDrag(null);
    if (wasDrag) {
      setTables((prev) => prev.map((x) => (x.id === t.id ? { ...x, x: finalX, y: finalY } : x)));
      await savePosition(t.id, finalX, finalY);
    } else {
      setMenu({ el: e.currentTarget as HTMLElement, table: t });
    }
  };

  const openAddTable = () => {
    setEditingTable(null);
    setTableForm({
      name: '',
      capacity: 2,
      floor: activeFloorId !== 'all' ? activeFloorId : floors[0]?.id ?? '',
    });
    setTableDialogOpen(true);
  };

  const openEditTable = (t: DineInTable) => {
    setEditingTable(t);
    setTableForm({
      name: t.name,
      capacity: t.capacity || 2,
      floor: t.floor_id || '',
    });
    setTableDialogOpen(true);
  };

  const saveTable = async () => {
    if (!tableForm.name.trim()) {
      toast.error('Validation', 'Table name is required.');
      return;
    }
    setSavingTable(true);
    try {
      const payload = {
        name: tableForm.name.trim(),
        capacity: Number(tableForm.capacity) || 1,
        floor: tableForm.floor || null,
      };
      if (editingTable) {
        await http.patch(`/tables/${editingTable.id}`, payload);
      } else {
        const maxX = tables.reduce((m, t) => Math.max(m, Number(t.x || 0)), 20);
        const maxY = tables.reduce((m, t) => Math.max(m, Number(t.y || 0)), 20);
        await http.post('/tables', {
          ...payload,
          status: 'free',
          x: Math.min(maxX + 140, 700),
          y: Math.min(maxY, 360),
        });
      }
      setTableDialogOpen(false);
      await loadData();
    } catch (err: any) {
      toast.error('Save failed', err?.message || '');
    } finally {
      setSavingTable(false);
    }
  };

  const deleteTable = async () => {
    if (!editingTable) return;
    if (editingTable.active_order) {
      toast.error('Cannot delete', 'This table has an active order.');
      return;
    }
    if (!window.confirm(`Delete table ${editingTable.name}?`)) return;
    try {
      await http.delete(`/tables/${editingTable.id}`);
      setTableDialogOpen(false);
      await loadData();
    } catch (err: any) {
      toast.error('Delete failed', err?.message || '');
    }
  };

  const addFloor = async () => {
    if (!floorName.trim()) return;
    try {
      await http.post('/floors', { name: floorName.trim() });
      setFloorName('');
      setFloorDialogOpen(false);
      await loadData();
    } catch (err: any) {
      toast.error('Failed to add floor', err?.message || '');
    }
  };

  const deleteActiveFloor = async () => {
    if (activeFloorId === 'all') return;
    const floor = floors.find((f) => f.id === activeFloorId);
    if (!floor) return;
    if (!window.confirm(`Delete floor "${floor.name}"? Tables on it will become unassigned.`)) return;
    try {
      await http.delete(`/floors/${floor.id}`);
      await loadData();
    } catch (err: any) {
      toast.error('Failed to delete floor', err?.message || '');
    }
  };

  const canvasHeight = Math.max(
    520,
    tables.reduce((m, t) => Math.max(m, Number(t.y || 0) + 140), 520)
  );

  return (
    <Box>
      <PageHeader
        title="Floor Plan"
        description="Manage your tables, drag to position, and click to update status."
        actions={
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" startIcon={<RefreshIcon />} onClick={() => void loadData()}>
              Refresh
            </Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={openAddTable}>
              Add Table
            </Button>
          </Stack>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(6, 1fr)' },
          gap: 1.5,
          mb: 2,
        }}
      >
        {[
          { label: 'Total Tables', value: counts.total, color: 'text.primary' },
          { label: 'Free', value: counts.free, color: 'success.main' },
          { label: 'Occupied', value: counts.occupied, color: 'error.main' },
          { label: 'Seated', value: counts.seated, color: 'secondary.main' },
          { label: 'Reserved', value: counts.reserved, color: 'info.main' },
          { label: 'Cleaning', value: counts.cleaning, color: 'warning.main' },
        ].map((item) => (
          <Card key={item.label} variant="outlined">
            <CardContent sx={{ pb: '12px !important' }}>
              <Typography variant="caption" color="text.secondary">{item.label}</Typography>
              <Typography variant="h5" fontWeight={700} color={item.color}>{item.value}</Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', md: 'center' }} spacing={1.5}>
          <Tabs
            value={activeFloorId}
            onChange={(_, v) => setActiveFloorId(v)}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab value="all" label="All" />
            {floors.map((f) => (
              <Tab key={f.id} value={f.id} label={f.name} />
            ))}
          </Tabs>
          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button size="small" startIcon={<AddIcon />} onClick={() => setFloorDialogOpen(true)}>
              Add Floor
            </Button>
            <Tooltip title="Delete active floor">
              <span>
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => void deleteActiveFloor()}
                  disabled={activeFloorId === 'all'}
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        </Stack>
      </Paper>

      <Paper
        variant="outlined"
        sx={{
          position: 'relative',
          minHeight: canvasHeight,
          overflow: 'auto',
          bgcolor: 'background.paper',
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        {loading ? (
          <Box sx={{ display: 'grid', placeItems: 'center', height: 300 }}>
            <CircularProgress />
          </Box>
        ) : filteredTables.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">
              Is floor par koi table nahi hai. &quot;Add Table&quot; se table add karo.
            </Typography>
          </Box>
        ) : (
          filteredTables.map((t) => {
            const effective = t.effective_status || t.status || 'free';
            const meta = metaFor(effective);
            const activeOrder = t.active_order;
            return (
              <Card
                key={t.id}
                variant="outlined"
                onPointerDown={(e) => handlePointerDown(e, t)}
                onPointerMove={handlePointerMove}
                onPointerUp={(e) => void handlePointerUp(e, t)}
                sx={{
                  position: 'absolute',
                  left: Number(t.x ?? 20),
                  top: Number(t.y ?? 20),
                  width: 130,
                  cursor: drag?.id === t.id ? 'grabbing' : 'grab',
                  userSelect: 'none',
                  touchAction: 'none',
                  borderColor:
                    meta.color === 'default' ? 'divider' : `${meta.color}.main`,
                  borderWidth: 2,
                  bgcolor: 'background.default',
                }}
              >
                <CardContent sx={{ p: 1.25, '&:last-child': { pb: 1.25 } }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <ChairOutlinedIcon fontSize="small" color={meta.color === 'default' ? 'disabled' : (meta.color as any)} />
                      <Typography fontWeight={700} fontSize="0.875rem">{t.name}</Typography>
                    </Stack>
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditTable(t);
                      }}
                    >
                      <EditOutlinedIcon sx={{ fontSize: 15 }} />
                    </IconButton>
                  </Stack>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {t.capacity} seats
                  </Typography>
                  <Chip
                    size="small"
                    label={meta.label}
                    color={meta.color}
                    sx={{ mt: 0.75, height: 20, fontSize: '0.6875rem' }}
                  />
                  {activeOrder && (
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.75, lineHeight: 1.3 }}>
                      {activeOrder.order_no || activeOrder.orderNo}
                      <br />
                      {formatMoney(activeOrder.total || 0)}
                    </Typography>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}

        <Stack
          direction="row"
          spacing={2}
          sx={{
            position: 'sticky',
            bottom: 8,
            left: 8,
            width: 'fit-content',
            ml: 1,
            mb: 1,
            px: 1.5,
            py: 0.75,
            borderRadius: 2,
            bgcolor: 'background.default',
            border: 1,
            borderColor: 'divider',
          }}
        >
          {Object.entries(STATUS_META).map(([key, meta]) => (
            <Stack key={key} direction="row" spacing={0.75} alignItems="center">
              <Box
                sx={{
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  bgcolor: meta.color === 'default' ? 'grey.500' : `${meta.color}.main`,
                }}
              />
              <Typography variant="caption" color="text.secondary">{meta.label}</Typography>
            </Stack>
          ))}
        </Stack>
      </Paper>

      <Menu anchorEl={menu?.el ?? null} open={!!menu} onClose={() => setMenu(null)}>
        {Object.entries(STATUS_META).map(([key, meta]) => (
          <MenuItem
            key={key}
            onClick={() => {
              if (menu) void updateStatus(menu.table.id, key);
              setMenu(null);
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: `${meta.color}.main` }} />
              <Typography>{meta.label}</Typography>
            </Stack>
          </MenuItem>
        ))}
      </Menu>

      <Dialog open={tableDialogOpen} onClose={() => !savingTable && setTableDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editingTable ? `Edit Table ${editingTable.name}` : 'Add Table'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Table Name"
              fullWidth
              value={tableForm.name}
              onChange={(e) => setTableForm((f) => ({ ...f, name: e.target.value }))}
              disabled={savingTable}
            />
            <TextField
              label="Capacity"
              type="number"
              fullWidth
              value={tableForm.capacity}
              onChange={(e) => setTableForm((f) => ({ ...f, capacity: Number(e.target.value) }))}
              InputProps={{ inputProps: { min: 1 } }}
              disabled={savingTable}
            />
            <TextField
              select
              label="Floor"
              fullWidth
              value={tableForm.floor}
              onChange={(e) => setTableForm((f) => ({ ...f, floor: e.target.value }))}
              disabled={savingTable}
            >
              <MenuItem value="">Unassigned</MenuItem>
              {floors.map((f) => (
                <MenuItem key={f.id} value={f.id}>{f.name}</MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'space-between' }}>
          <Box>
            {editingTable && (
              <Button color="error" startIcon={<DeleteOutlineIcon />} onClick={() => void deleteTable()} disabled={savingTable}>
                Delete
              </Button>
            )}
          </Box>
          <Box>
            <Button onClick={() => setTableDialogOpen(false)} disabled={savingTable}>Cancel</Button>
            <Button variant="contained" onClick={() => void saveTable()} disabled={savingTable} sx={{ ml: 1 }}>
              {savingTable ? 'Saving...' : editingTable ? 'Update' : 'Create'}
            </Button>
          </Box>
        </DialogActions>
      </Dialog>

      <Dialog open={floorDialogOpen} onClose={() => setFloorDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Add Floor</DialogTitle>
        <DialogContent dividers>
          <TextField
            autoFocus
            fullWidth
            label="Floor Name"
            value={floorName}
            onChange={(e) => setFloorName(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFloorDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => void addFloor()} disabled={!floorName.trim()}>
            Add
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}