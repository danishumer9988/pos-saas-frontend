import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { useNotifications } from '../contexts/NotificationsContext';
import { formatRelative } from '../utils/datetime';
import type { NotificationType } from '../types/domain';

type Filter = 'all' | 'unread' | NotificationType;

const FILTERS: {value: Filter;label: string;}[] = [
{ value: 'all', label: 'All' },
{ value: 'unread', label: 'Unread' },
{ value: 'low_stock', label: 'Low stock' },
{ value: 'sale', label: 'Sales' },
{ value: 'purchase', label: 'Purchases' },
{ value: 'payment', label: 'Payments' },
{ value: 'register', label: 'Register' },
{ value: 'system', label: 'System' }];


const TONE: Partial<Record<NotificationType, 'error' | 'warning' | 'success' | 'info' | 'default'>> = {
  out_of_stock: 'error',
  low_stock: 'warning',
  sale: 'success',
  payment: 'success',
  purchase: 'info',
  return: 'warning',
  register: 'info',
  system: 'default'
};

export function NotificationsPage() {
  const { items, loading, error, reload, unreadCount, markRead, markAllRead } = useNotifications();
  const [filter, setFilter] = useState<Filter>('all');

  const rows = items.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !item.read;
    return item.type === filter;
  });

  return (
    <>
      <PageHeader
        title="Notifications"
        description={unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up.'}
        crumbs={[{ label: 'Notifications' }]}
        actions={
        <Button
          startIcon={<DoneAllIcon fontSize="small" />}
          variant="outlined"
          color="inherit"
          onClick={markAllRead}
          disabled={unreadCount === 0}>
          
            Mark all read
          </Button>
        } />
      

      <Tabs
        value={filter}
        onChange={(_, value: Filter) => setFilter(value)}
        variant="scrollable"
        allowScrollButtonsMobile
        sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        
        {FILTERS.map((option) =>
        <Tab key={option.value} value={option.value} label={option.label} />
        )}
      </Tabs>

      {error ?
      <ErrorState message={error} onRetry={reload} /> :
      loading ?
      <Stack spacing={1}>
          {[0, 1, 2, 3, 4].map((index) =>
        <Skeleton key={index} variant="rounded" height={72} />
        )}
        </Stack> :
      rows.length === 0 ?
      <EmptyState
        title="Nothing here"
        description={
        filter === 'unread' ?
        'Every notification has been read.' :
        'Notifications for this category will appear here as they happen.'
        } /> :


      <Paper variant="outlined">
          <List disablePadding>
            {rows.map((item, index) =>
          <ListItem
            key={item.id}
            divider={index < rows.length - 1}
            sx={{ bgcolor: item.read ? 'transparent' : 'action.hover', alignItems: 'flex-start', py: 1.5 }}
            secondaryAction={
            !item.read &&
            <IconButton
              size="small"
              onClick={() => markRead(item.id)}
              aria-label={`Mark "${item.title}" as read`}>
              
                      <MarkEmailReadOutlinedIcon fontSize="small" />
                    </IconButton>

            }>
            
                <ListItemText
              disableTypography
              primary={
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                      <Typography variant="body2" fontWeight={item.read ? 500 : 700}>
                        {item.title}
                      </Typography>
                      <Chip
                  label={item.type.replace(/_/g, ' ')}
                  size="small"
                  color={TONE[item.type] ?? 'default'}
                  variant="outlined"
                  sx={{ textTransform: 'capitalize' }} />
                
                    </Stack>
              }
              secondary={
              <Box sx={{ mt: 0.25 }}>
                      <Typography variant="body2" color="text.secondary">
                        {item.body}
                      </Typography>
                      <Typography variant="caption" color="text.disabled">
                        {formatRelative(item.createdAt)}
                      </Typography>
                    </Box>
              } />
            
              </ListItem>
          )}
          </List>
        </Paper>
      }
    </>);

}