import React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  compact?: boolean;
}

export function EmptyState({ title, description, icon, action, compact }: EmptyStateProps) {
  return (
    <Stack
      alignItems="center"
      justifyContent="center"
      spacing={1}
      sx={{ py: compact ? 4 : 7, px: 3, textAlign: 'center' }}
      role="status">
      
      <Box
        sx={{
          width: 44,
          height: 44,
          borderRadius: 2,
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'action.hover',
          color: 'text.secondary',
          mb: 0.5
        }}
        aria-hidden>
        
        {icon ?? <Inventory2OutlinedIcon fontSize="small" />}
      </Box>
      <Typography variant="subtitle1">{title}</Typography>
      {description &&
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
          {description}
        </Typography>
      }
      {action && <Box sx={{ pt: 1 }}>{action}</Box>}
    </Stack>);

}