import React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { Link as RouterLink } from 'react-router-dom';
import BlockIcon from '@mui/icons-material/Block';
import { EmptyState } from '../common/EmptyState';
import { useAuth } from '../../contexts/AuthContext';
import type { ActionKey, ModuleKey } from '../../types/permissions';

interface RequirePermissionProps {
  module: ModuleKey;
  action?: ActionKey;
  children: React.ReactNode;
}

/**
 * Presentation-level guard. The backend remains the authority for
 * authorization — this only prevents unusable screens from being reached.
 */
export function RequirePermission({ module, action = 'view', children }: RequirePermissionProps) {
  const { can, role } = useAuth();

  if (can(module, action)) return <>{children}</>;

  return (
    <Box sx={{ display: 'grid', placeItems: 'center', flex: 1 }}>
      <EmptyState
        icon={<BlockIcon fontSize="small" />}
        title="You don't have access to this screen"
        description={`The ${role} role cannot ${action} ${module}. Ask an administrator to update your permissions.`}
        action={
        <Button component={RouterLink} to="/dashboard" variant="contained">
            Back to dashboard
          </Button>
        } />
      
    </Box>);

}