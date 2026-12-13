import React from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Divider from '@mui/material/Divider';

interface SectionCardProps {
  title: string;
  subheader?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  disablePadding?: boolean;
  sx?: object;
}

export function SectionCard({ title, subheader, action, children, disablePadding, sx }: SectionCardProps) {
  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', ...sx }}>
      <CardHeader title={title} subheader={subheader} action={action} />
      <Divider />
      <CardContent sx={{ flex: 1, p: disablePadding ? '0 !important' : undefined }}>{children}</CardContent>
    </Card>);

}