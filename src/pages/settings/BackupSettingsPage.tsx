import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import BackupOutlinedIcon from '@mui/icons-material/BackupOutlined';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { EmptyState } from '../../components/common/EmptyState';
import { systemService } from '../../services/systemService';
import { toUserMessage } from '../../services/transport';
import { useToast } from '../../contexts/ToastContext';
import { formatDateTime } from '../../utils/datetime';

interface BackupRecord {
  reference: string;
  sizeMb: number;
  createdAt: string;
}

export function BackupSettingsPage({ inTab = false }: { inTab?: boolean }) {
  const toast = useToast();
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const record = await systemService.createBackup();
      setBackups((current) => [record, ...current]);
      toast.success('Backup complete', `${record.reference} · ${record.sizeMb ? `${record.sizeMb} MB` : 'Database snapshot'} stored securely.`);
    } catch (err) {
      setError(toUserMessage(err));
    } finally {
      setRunning(false);
    }
  };

  return (
    <>
      {!inTab && (
        <PageHeader
          title="Backup"
          description="Take a snapshot of products, sales, customers and settings."
          crumbs={[{ label: 'Settings', to: '/settings' }, { label: 'Backup' }]}
          actions={
            <Button
              startIcon={<BackupOutlinedIcon fontSize="small" />}
              variant="contained"
              onClick={run}
              disabled={running}
            >
              {running ? 'Backing up…' : 'Back up now'}
            </Button>
          }
        />
      )}
      {inTab && (
        <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
          <Button
            startIcon={<BackupOutlinedIcon fontSize="small" />}
            variant="contained"
            onClick={run}
            disabled={running}
          >
            {running ? 'Backing up…' : 'Back up now'}
          </Button>
        </Stack>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 }}>
        <SectionCard title="Automatic backups">
          <Stack spacing={1.25}>
            {[
              ['Schedule', 'Manual snapshots only'],
              ['Retention', 'Latest 100 snapshots shown'],
              ['Storage', 'Stored in the application database'],
              ['Includes', 'Products, sales, purchases, customers, settings'],
            ].map(([label, value]) => (
              <Stack key={label} direction="row" justifyContent="space-between" spacing={2}>
                <Typography variant="body2" color="text.secondary">{label}</Typography>
                <Typography variant="body2" fontWeight={600} sx={{ textAlign: 'right' }}>{value}</Typography>
              </Stack>
            ))}
            <Alert severity="warning" sx={{ mt: 1 }}>
              These are logical snapshots stored in the same database. They are not encrypted off-site backups and do not include uploaded media. Configure a separate database and media backup for disaster recovery.
            </Alert>
          </Stack>
        </SectionCard>

        <SectionCard title="Backups in this session">
          {backups.length === 0 ? (
            <EmptyState
              title="No backups yet"
              description="Run a backup to create a snapshot now. Scheduled backups continue in the background."
            />
          ) : (
            <Stack divider={<Divider flexItem />} spacing={1.25}>
              {backups.map((record) => (
                <Stack key={record.reference} direction="row" justifyContent="space-between" spacing={2} sx={{ pt: 0.5 }}>
                  <div>
                    <Typography variant="body2" fontWeight={600}>{record.reference}</Typography>
                    <Typography variant="caption" color="text.secondary">{formatDateTime(record.createdAt)}</Typography>
                  </div>
                  <Typography variant="body2">{record.sizeMb ? `${record.sizeMb} MB` : 'Database snapshot'}</Typography>
                </Stack>
              ))}
            </Stack>
          )}
        </SectionCard>
      </Box>
    </>
  );
}