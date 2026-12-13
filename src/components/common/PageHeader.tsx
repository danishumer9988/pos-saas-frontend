import React from 'react';
import Box from '@mui/material/Box';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router-dom';

export interface Crumb {
  label: string;
  to?: string;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  crumbs?: Crumb[];
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, crumbs, actions }: PageHeaderProps) {
  return (
    <Box component="header" sx={{ mb: 2.5 }}>
      {crumbs && crumbs.length > 0 &&
      <Breadcrumbs sx={{ mb: 0.75, fontSize: '0.75rem' }} aria-label="Breadcrumb">
          {crumbs.map((crumb) =>
        crumb.to ?
        <Link
          key={crumb.label}
          component={RouterLink}
          to={crumb.to}
          underline="hover"
          color="text.secondary"
          sx={{ fontSize: '0.75rem' }}>
          
                {crumb.label}
              </Link> :

        <Typography key={crumb.label} variant="caption" color="text.primary">
                {crumb.label}
              </Typography>

        )}
        </Breadcrumbs>
      }
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        justifyContent="space-between">
        
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h2" component="h1" noWrap>
            {title}
          </Typography>
          {description &&
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
              {description}
            </Typography>
          }
        </Box>
        {actions &&
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ flexShrink: 0 }}>
            {actions}
          </Stack>
        }
      </Stack>
    </Box>);

}