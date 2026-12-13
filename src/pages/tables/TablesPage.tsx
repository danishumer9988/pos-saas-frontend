import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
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
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import EventSeatOutlinedIcon from '@mui/icons-material/EventSeatOutlined';
import CleaningServicesOutlinedIcon from '@mui/icons-material/CleaningServicesOutlined';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { tablesService, type Table, type Floor } from '../../services/tablesService';
import { toUserMessage } from '../../services/errors';
import { useToast } from '../../contexts/ToastContext';

const STATUS_COLORS: Record<string, { bg: string; border: string; text: string; icon: React.ReactNode }> = {
  free: { bg: 'background.paper', border: 'success.main', text: 'success.main', icon: <CheckCircleOutlineIcon fontSize="small" /> },
  occupied: { bg: alpha('#ed6c02', 0.08), border: 'warning.main', text: 'warning.main', icon: <PeopleAltOutlinedIcon fontSize="small" /> },
  reserved: { bg: alpha('#0288d1', 0.08), border: 'info.main', text: 'info.main', icon: <EventSeatOutlinedIcon fontSize="small" /> },
  cleaning: { bg: alpha('#9e9e9e', 0.15), border: 'text.disabled', text: 'text.secondary', icon: <CleaningServicesOutlinedIcon fontSize="small" /> },
};

type StatusType = 'free' | 'occupied' | 'reserved';

export function TablesPage() {
  const toast = useToast();
  const navigate = useNavigate();
  
  const [floors, setFloors] = useState<Floor[]>([]);
  const [activeFloorId, setActiveFloorId] = useState<string>('');
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);

  const [floorModalOpen, setFloorModalOpen] = useState(false);
  const [newFloorName, setNewFloorName] = useState('');
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<Partial<Table> | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [tableToDelete, setTableToDelete] = useState<Table | null>(null);
  
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);

  useEffect(() => {
    tablesService.listFloors().then((res) => {
      setFloors(res);
      if (res.length > 0) setActiveFloorId(res[0].id);
      else setLoading(false);
    }).catch(err => {
      toast.error('Failed to load floors', toUserMessage(err));
      setLoading(false);
    });
  }, [toast]);

  useEffect(() => {
    if (!activeFloorId) return;
    setLoading(true);
    tablesService.listTables(activeFloorId).then((res) => {
      setTables(res);
      setLoading(false);
    }).catch(err => {
      toast.error('Failed to load tables', toUserMessage(err));
      setLoading(false);
    });
  }, [activeFloorId, toast]);

  const handleMouseDown = (e: React.MouseEvent, table: Table) => {
    if ((e.target as HTMLElement).closest('.action-btn')) return;
    if (e.button !== 0) return;
    e.preventDefault();
    setDraggingId(table.id);
    const rect = (e.target as HTMLElement).closest('.table-box')!.getBoundingClientRect();
    dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingId || !canvasRef.current) return;
    const canvasRect = canvasRef.current.getBoundingClientRect();
    let x = e.clientX - canvasRect.left - dragOffset.current.x;
    let y = e.clientY - canvasRect.top - dragOffset.current.y;
    
    x = Math.max(0, Math.min(x, canvasRect.width - 100));
    y = Math.max(0, Math.min(y, canvasRect.height - 100));

    setTables(current => current.map(t => t.id === draggingId ? { ...t, x, y } : t));
  };

  const handleMouseUp = () => {
    if (!draggingId) return;
    const table = tables.find(t => t.id === draggingId);
    if (table) {
      tablesService.updateTable(table.id, { x: table.x, y: table.y }).catch(() => {
        toast.error('Failed to save position', 'Network error');
      });
    }
    setDraggingId(null);
  };

  const handleTableClick = (e: React.MouseEvent<HTMLElement>, table: Table) => {
    if (draggingId) return;
    setSelectedTable(table);
    setMenuAnchor(e.currentTarget);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
  };

  const changeTableStatus = async (status: string) => {
    if (!selectedTable) return;
    try {
      const updated = await tablesService.updateTable(selectedTable.id, { status: status as StatusType });
      setTables(tables.map(t => t.id === updated.id ? updated : t));
      toast.success('Status updated', `${selectedTable.name} is now ${status}.`);
    } catch (err) {
      toast.error('Failed to update status', toUserMessage(err));
    }
    handleMenuClose();
  };

  const handleAddFloor = async () => {
    if (!newFloorName.trim()) return;
    try {
      const newFloor = await tablesService.createFloor({ name: newFloorName });
      setFloors([...floors, newFloor]);
      setActiveFloorId(newFloor.id);
      setFloorModalOpen(false);
      setNewFloorName('');
      toast.success('Floor added', newFloorName);
    } catch (err) {
      toast.error('Failed to add floor', toUserMessage(err));
    }
  };

  const handleDeleteFloor = async (id: string) => {
    if (floors.length <= 1) return toast.error('Cannot delete', 'You need at least one floor.');
    if (!window.confirm('Delete this floor and all its tables?')) return;
    try {
      await tablesService.deleteFloor(id);
      const remaining = floors.filter(f => f.id !== id);
      setFloors(remaining);
      if (activeFloorId === id) setActiveFloorId(remaining[0].id);
      toast.success('Floor deleted');
    } catch (err) {
      toast.error('Failed to delete floor', toUserMessage(err));
    }
  };

  const openAddTable = () => {
    setEditingTable({ name: '', capacity: 2, floor: activeFloorId, x: 50, y: 50, status: 'free' });
    setTableModalOpen(true);
  };

  const handleSaveTable = async () => {
    if (!editingTable?.name?.trim()) return;
    
    const payload = {
      name: editingTable.name.trim(),
      capacity: Number(editingTable.capacity) || 2,
      status: (editingTable.status || 'free') as StatusType,
      floor: editingTable.floor || null,
      x: editingTable.x ?? 50,
      y: editingTable.y ?? 50,
    };

    try {
      if (editingTable.id) {
        const updated = await tablesService.updateTable(editingTable.id, payload);
        setTables(tables.map(t => t.id === updated.id ? updated : t));
        toast.success('Table updated', editingTable.name);
      } else {
        const created = await tablesService.createTable({ ...payload, floor: activeFloorId });
        setTables([...tables, created]);
        toast.success('Table added', editingTable.name);
      }
      setTableModalOpen(false);
    } catch (err) {
      toast.error('Failed to save table', toUserMessage(err));
    }
  };

  const confirmDeleteTable = async () => {
    if (!tableToDelete) return;
    try {
      await tablesService.deleteTable(tableToDelete.id);
      setTables(tables.filter(t => t.id !== tableToDelete.id));
      toast.success('Table deleted', tableToDelete.name);
      setDeleteConfirmOpen(false);
      setTableToDelete(null);
    } catch (err) {
      toast.error('Failed to delete table', toUserMessage(err));
    }
  };

  const totalTables = tables.length;
  const occupied = tables.filter(t => t.status === 'occupied').length;
  const reserved = tables.filter(t => t.status === 'reserved').length;
  const free = tables.filter(t => t.status === 'free').length;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)' }}>
      <PageHeader
        title="Floor Plan"
        description="Manage your tables, drag to position, and click to update status."
        actions={
          <Button startIcon={<AddIcon />} variant="contained" onClick={openAddTable} disabled={!activeFloorId}>
            Add Table
          </Button>
        }
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' }, gap: 1.5, mb: 2 }}>
        {[
          { label: 'Total Tables', value: totalTables, color: 'text.primary' },
          { label: 'Free', value: free, color: 'success.main' },
          { label: 'Occupied', value: occupied, color: 'warning.main' },
          { label: 'Reserved', value: reserved, color: 'info.main' },
        ].map((stat) => (
          <Card key={stat.label} variant="outlined">
            <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
              <Typography variant="caption" color="text.secondary" noWrap>{stat.label}</Typography>
              <Typography variant="h4" color={stat.color}>{stat.value}</Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', mb: 2 }}>
        <Tabs value={activeFloorId} onChange={(_, v) => setActiveFloorId(v)} variant="scrollable" sx={{ flex: 1 }}>
          {floors.map(f => <Tab key={f.id} value={f.id} label={f.name} />)}
        </Tabs>
        <Button size="small" startIcon={<AddIcon />} onClick={() => setFloorModalOpen(true)} sx={{ ml: 1 }}>Add Floor</Button>
        <IconButton size="small" color="error" onClick={() => handleDeleteFloor(activeFloorId)} sx={{ ml: 1 }} title="Delete Floor">
          <DeleteOutlineIcon />
        </IconButton>
      </Box>

      <Paper
        ref={canvasRef}
        variant="outlined"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        sx={{ 
          flex: 1, position: 'relative', overflow: 'hidden', 
          bgcolor: 'background.default', 
          backgroundImage: 'radial-gradient(circle, #d1d5db 1px, transparent 1px)', 
          backgroundSize: '20px 20px', borderRadius: 2, userSelect: 'none' 
        }}
      >
        {loading ? (
          <Box sx={{ display: 'grid', placeItems: 'center', height: '100%', color: 'text.secondary' }}>
            <Typography>Loading layout...</Typography>
          </Box>
        ) : tables.length === 0 ? (
          <Box sx={{ display: 'grid', placeItems: 'center', height: '100%', color: 'text.secondary' }}>
            <Typography>No tables on this floor. Click "Add Table" to place one.</Typography>
          </Box>
        ) : (
          tables.map(table => {
            const isDragging = draggingId === table.id;
            const style = STATUS_COLORS[table.status] || STATUS_COLORS.free;
            const size = Math.max(80, Math.min(140, 60 + (table.capacity * 10)));

            return (
              <Box
                key={table.id}
                className="table-box"
                onMouseDown={(e) => handleMouseDown(e, table)}
                onClick={(e) => handleTableClick(e, table)}
                sx={{
                  position: 'absolute', left: table.x, top: table.y, 
                  width: size, height: size,
                  bgcolor: style.bg, 
                  borderRadius: 3, 
                  border: `2px ${table.status === 'free' ? 'dashed' : 'solid'} ${style.border}`,
                  cursor: isDragging ? 'grabbing' : 'grab',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  boxShadow: isDragging ? 8 : 2, 
                  zIndex: isDragging ? 50 : 1, 
                  transition: isDragging ? 'none' : 'all 0.2s',
                  '&:hover': { boxShadow: 4, transform: 'scale(1.02)' }
                }}
              >
                <Box className="action-btn" sx={{ position: 'absolute', top: 4, right: 4 }}>
                  <IconButton 
                    size="small" 
                    onClick={(e) => { e.stopPropagation(); setEditingTable(table); setTableModalOpen(true); }}
                    sx={{ opacity: 0.6, '&:hover': { opacity: 1 } }}
                  >
                    <EditOutlinedIcon sx={{ fontSize: 14 }} />
                  </IconButton>
                </Box>
                
                <Box sx={{ color: style.text, mb: 0.5 }}>{style.icon}</Box>
                <Typography variant="subtitle2" fontWeight={700} noWrap sx={{ px: 1, color: style.text }}>
                  {table.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {table.capacity} seats
                </Typography>
              </Box>
            );
          })
        )}

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ position: 'absolute', bottom: 16, left: 16, bgcolor: 'background.paper', p: 1.5, borderRadius: 2, boxShadow: 1 }}>
           <Stack direction="row" spacing={0.5} alignItems="center">
             <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: 'success.main' }} />
             <Typography variant="caption" color="text.secondary">Free</Typography>
           </Stack>
           <Stack direction="row" spacing={0.5} alignItems="center">
             <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: 'warning.main' }} />
             <Typography variant="caption" color="text.secondary">Occupied</Typography>
           </Stack>
           <Stack direction="row" spacing={0.5} alignItems="center">
             <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: 'info.main' }} />
             <Typography variant="caption" color="text.secondary">Reserved</Typography>
           </Stack>
        </Stack>
      </Paper>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
        anchorOrigin={{ vertical: 'center', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        PaperProps={{ sx: { minWidth: 180, borderRadius: 2 } }}
      >
        <Typography variant="caption" sx={{ px: 2, py: 0.5, display: 'block', fontWeight: 700, color: 'text.secondary' }}>
          {selectedTable?.name} - Change Status
        </Typography>
        <MenuItem onClick={() => changeTableStatus('free')} selected={selectedTable?.status === 'free'}>
          <Box sx={{ color: 'success.main', mr: 1.5, display: 'flex' }}><CheckCircleOutlineIcon fontSize="small" /></Box> Free
        </MenuItem>
        <MenuItem onClick={() => changeTableStatus('occupied')} selected={selectedTable?.status === 'occupied'}>
          <Box sx={{ color: 'warning.main', mr: 1.5, display: 'flex' }}><PeopleAltOutlinedIcon fontSize="small" /></Box> Occupied
        </MenuItem>
        <MenuItem onClick={() => changeTableStatus('reserved')} selected={selectedTable?.status === 'reserved'}>
          <Box sx={{ color: 'info.main', mr: 1.5, display: 'flex' }}><EventSeatOutlinedIcon fontSize="small" /></Box> Reserved
        </MenuItem>
        <Box sx={{ borderTop: 1, borderColor: 'divider', my: 0.5 }} />
        <MenuItem onClick={() => { navigate('/pos'); handleMenuClose(); }} sx={{ color: 'primary.main' }}>
          <Box sx={{ mr: 1.5, display: 'flex' }}><PointOfSaleIcon fontSize="small" /></Box> Open POS
        </MenuItem>
        <MenuItem onClick={() => { 
          if (selectedTable) { setTableToDelete(selectedTable); setDeleteConfirmOpen(true); }
          handleMenuClose();
        }} sx={{ color: 'error.main' }}>
          <Box sx={{ mr: 1.5, display: 'flex' }}><DeleteOutlineIcon fontSize="small" /></Box> Delete Table
        </MenuItem>
      </Menu>

      <Dialog open={floorModalOpen} onClose={() => setFloorModalOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Add Floor</DialogTitle>
        <DialogContent>
          <TextField autoFocus label="Floor Name (e.g. Patio)" value={newFloorName} onChange={(e) => setNewFloorName(e.target.value)} fullWidth sx={{ mt: 1 }} />
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2 }}>
          <Button onClick={() => setFloorModalOpen(false)} color="inherit">Cancel</Button>
          <Button variant="contained" onClick={handleAddFloor}>Add Floor</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={tableModalOpen} onClose={() => setTableModalOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editingTable?.id ? 'Edit Table' : 'Add Table'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Table Name (e.g. T-01)" value={editingTable?.name || ''} onChange={(e) => setEditingTable({ ...editingTable, name: e.target.value })} autoFocus fullWidth />
            <TextField label="Capacity (Seats)" type="number" value={editingTable?.capacity || 2} onChange={(e) => setEditingTable({ ...editingTable, capacity: Number(e.target.value) })} fullWidth />
            
            <TextField select label="Status" value={editingTable?.status || 'free'} onChange={(e) => setEditingTable({ ...editingTable, status: e.target.value as StatusType })} fullWidth>
              <MenuItem value="free">Free</MenuItem>
              <MenuItem value="occupied">Occupied</MenuItem>
              <MenuItem value="reserved">Reserved</MenuItem>
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2, justifyContent: 'space-between' }}>
          <Box>
             {editingTable?.id && (
               <Button color="error" onClick={() => { 
                 const t = tables.find(x => x.id === editingTable.id);
                 if(t) { setTableToDelete(t); setDeleteConfirmOpen(true); }
                 setTableModalOpen(false);
               }}>Delete</Button>
             )}
          </Box>
          <Box>
            <Button onClick={() => setTableModalOpen(false)} color="inherit">Cancel</Button>
            <Button variant="contained" onClick={handleSaveTable} sx={{ ml: 1 }}>Save</Button>
          </Box>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete {tableToDelete?.name}?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to permanently delete this table? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2 }}>
          <Button onClick={() => setDeleteConfirmOpen(false)} color="inherit">Cancel</Button>
          <Button variant="contained" color="error" onClick={confirmDeleteTable}>Delete Table</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}