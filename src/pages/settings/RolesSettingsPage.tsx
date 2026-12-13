import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import CheckIcon from '@mui/icons-material/Check';
import RemoveIcon from '@mui/icons-material/Remove';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { ACTIONS, MODULES, ROLE_NAMES, ROLE_PERMISSIONS, type RoleName } from '../../types/permissions';
import { useAuth } from '../../contexts/AuthContext';

export function RolesSettingsPage() {
  const { role: currentRole } = useAuth();
  const [role, setRole] = useState<RoleName>(ROLE_NAMES[0]);
  const matrix = ROLE_PERMISSIONS[role];
  const granted = MODULES.filter((module) => (matrix[module.key] ?? []).length > 0).length;

  return (
    <>
      <PageHeader
        title="Roles & permissions"
        description="Exactly what each role can see and do across every module."
        crumbs={[{ label: 'Settings', to: '/settings' }, { label: 'Roles' }]}
        actions={<Chip label={`You are previewing as ${currentRole}`} size="small" variant="outlined" />} />
      

      <Alert severity="info" sx={{ mb: 2 }}>
        Role definitions are managed centrally so permissions stay consistent across all POS counters. Switch the preview role in
        the account menu to see the app exactly as that role sees it.
      </Alert>

      <Tabs
        value={role}
        onChange={(_, value: RoleName) => setRole(value)}
        variant="scrollable"
        allowScrollButtonsMobile
        sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        
        {ROLE_NAMES.map((name) =>
        <Tab key={name} value={name} label={name} />
        )}
      </Tabs>

      <SectionCard
        title={role}
        subheader={`Access to ${granted} of ${MODULES.length} modules`}
        disablePadding>
        
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>Module</TableCell>
                {ACTIONS.map((action) =>
                <TableCell key={action.key} align="center">
                    {action.label}
                  </TableCell>
                )}
              </TableRow>
            </TableHead>
            <TableBody>
              {MODULES.map((module) => {
                const allowed = matrix[module.key] ?? [];
                return (
                  <TableRow key={module.key} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600} color={allowed.length ? 'text.primary' : 'text.disabled'}>
                        {module.label}
                      </Typography>
                    </TableCell>
                    {ACTIONS.map((action) =>
                    <TableCell key={action.key} align="center">
                        {allowed.includes(action.key) ?
                      <CheckIcon sx={{ fontSize: 16, color: 'success.main' }} titleAccess="Allowed" /> :

                      <RemoveIcon sx={{ fontSize: 16, color: 'text.disabled' }} titleAccess="Not allowed" />
                      }
                      </TableCell>
                    )}
                  </TableRow>);

              })}
            </TableBody>
          </Table>
        </Box>
      </SectionCard>
    </>);

}