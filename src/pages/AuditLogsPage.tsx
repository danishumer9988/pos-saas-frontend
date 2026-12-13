import { useState } from 'react';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { PageHeader } from '../components/common/PageHeader';
import { DataTable, type DataTableColumn } from '../components/tables/DataTable';
import { ExportDialog } from '../components/modals/ExportDialog';
import { useAsync } from '../hooks/useAsync';
import { useDebouncedValue } from '../hooks/useDebounce';
import { systemService } from '../services/systemService';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { MODULES } from '../types/permissions';
import { formatDateTime } from '../utils/datetime';
import { exportRows } from '../utils/dataExport';
import type { AuditLogEntry } from '../types/domain';

export function AuditLogsPage() {
  const toast = useToast();
  const { can } = useAuth();
  const [search, setSearch] = useState('');
  const [module, setModule] = useState('all');
  const [exportOpen, setExportOpen] = useState(false);
  const debounced = useDebouncedValue(search, 250);

  const { data, loading, error, reload } = useAsync(
    () => systemService.listAuditLogs({ search: debounced, module }),
    [debounced, module]
  );
  const rows = data ?? [];

  const columns: DataTableColumn<AuditLogEntry>[] = [
  {
    id: 'createdAt',
    label: 'When',
    sortValue: (r) => r.createdAt,
    render: (r) => formatDateTime(r.createdAt)
  },
  {
    id: 'user',
    label: 'User',
    sortValue: (r) => r.userName,
    render: (r) =>
    <Stack spacing={0.25}>
          <Typography variant="body2" fontWeight={600}>
            {r.userName}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {r.role}
          </Typography>
        </Stack>

  },
  { id: 'action', label: 'Action', render: (r) => r.action },
  { id: 'module', label: 'Module', render: (r) => <Chip label={r.module} size="small" variant="outlined" /> },
  { id: 'record', label: 'Record', render: (r) => r.record },
  { id: 'ip', label: 'IP address', optional: true, render: (r) => r.ip }];


  return (
    <>
      <PageHeader
        title="Audit logs"
        description="A complete record of who changed what, and when."
        crumbs={[{ label: 'Audit logs' }]}
        actions={
        can('audit', 'export') ?
        <Button startIcon={<FileDownloadOutlinedIcon fontSize="small" />} variant="outlined" color="inherit" onClick={() => setExportOpen(true)}>
              Export
            </Button> :
        undefined
        } />
      

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={reload}
        rowLabel="entries"
        initialSort={{ columnId: 'createdAt', direction: 'desc' }}
        search={{ value: search, onChange: setSearch, placeholder: 'Search user, action, record or IP' }}
        emptyTitle="No audit entries found"
        emptyDescription="Adjust the filters to see more of the trail."
        toolbar={
        <TextField
          select
          label="Module"
          value={module}
          onChange={(event) => setModule(event.target.value)}
          sx={{ minWidth: 170 }}>
          
            <MenuItem value="all">All modules</MenuItem>
            {MODULES.map((item) =>
          <MenuItem key={item.key} value={item.label}>
                {item.label}
              </MenuItem>
          )}
          </TextField>
        } />
      

      <ExportDialog
        open={exportOpen}
        title="Export audit log"
        rowCount={rows.length}
        onClose={() => setExportOpen(false)}
        onExport={({ format }) => {
          exportRows(
            'audit-log',
            rows,
            [
            { header: 'When', value: (r) => r.createdAt },
            { header: 'User', value: (r) => r.userName },
            { header: 'Role', value: (r) => r.role },
            { header: 'Action', value: (r) => r.action },
            { header: 'Module', value: (r) => r.module },
            { header: 'Record', value: (r) => r.record },
            { header: 'IP', value: (r) => r.ip }],

            format
          );
          toast.success('Export ready', 'Your audit log has been downloaded.');
        }} />
      
    </>);

}