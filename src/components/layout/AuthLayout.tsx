import React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { defaultSettings } from '../../data/settings';

interface AuthLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const HIGHLIGHTS = [
'Keyboard-driven checkout built for busy counters',
'Live stock, credit limits and register reconciliation',
'Manage your shop and POS counters'];


export function AuthLayout({ title, description, children, footer }: AuthLayoutProps) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', bgcolor: 'background.default' }}>
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: 420,
          p: 5,
          bgcolor: 'primary.main',
          color: 'primary.contrastText'
        }}>
        
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: 1.5,
              bgcolor: 'primary.contrastText',
              color: 'primary.main',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 800,
              fontSize: '0.875rem'
            }}
            aria-hidden>
            
            {defaultSettings.business.logoText}
          </Box>
          <Typography variant="h4" sx={{ color: 'inherit' }}>
            {defaultSettings.business.name}
          </Typography>
        </Stack>

        <Box>
          <Typography variant="h1" sx={{ color: 'inherit', mb: 2 }}>
            Retail operations, under control.
          </Typography>
          <Stack spacing={1.25}>
            {HIGHLIGHTS.map((item) =>
            <Stack key={item} direction="row" spacing={1} alignItems="flex-start">
                <CheckCircleOutlineIcon sx={{ fontSize: 18, mt: 0.25, opacity: 0.9 }} />
                <Typography variant="body2" sx={{ color: 'inherit', opacity: 0.92 }}>
                  {item}
                </Typography>
              </Stack>
            )}
          </Stack>
        </Box>

        <Typography variant="caption" sx={{ color: 'inherit', opacity: 0.75 }}>
          {defaultSettings.business.address}
        </Typography>
      </Box>

      <Box sx={{ flex: 1, display: 'grid', placeItems: 'center', p: { xs: 2, sm: 4 } }}>
        <Card sx={{ width: '100%', maxWidth: 420 }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Typography variant="h2" component="h1" gutterBottom>
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {description}
            </Typography>
            {children}
            {footer && <Box sx={{ mt: 3 }}>{footer}</Box>}
          </CardContent>
        </Card>
      </Box>
    </Box>);

}