import { useState } from 'react';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Popover from '@mui/material/Popover';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../contexts/NotificationsContext';
import { formatRelative } from '../../utils/datetime';
import { EmptyState } from '../common/EmptyState';
import { ErrorState } from '../common/ErrorState';

const TYPE_ICONS: Record<string, React.ReactNode> = {
  sale: <CheckCircleOutlineIcon fontSize="small" sx={{ color: 'success.main' }} />,
  purchase: <InfoOutlinedIcon fontSize="small" sx={{ color: 'info.main' }} />,
  low_stock: <WarningAmberIcon fontSize="small" sx={{ color: 'warning.main' }} />,
  out_of_stock: <ErrorOutlineIcon fontSize="small" sx={{ color: 'error.main' }} />,
  return: <WarningAmberIcon fontSize="small" sx={{ color: 'warning.main' }} />,
  register: <InfoOutlinedIcon fontSize="small" sx={{ color: 'info.main' }} />,
  system: <InfoOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />,
};

export function NotificationBell() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const { items, unreadCount, loading, error, reload, markRead, markAllRead } = useNotifications();
  const navigate = useNavigate();

  return (
    <>
      <Tooltip title="Notifications">
        <IconButton
          onClick={(event) => setAnchor(event.currentTarget)}
          aria-label={`Notifications, ${unreadCount} unread`}
          size="small">
          
          <Badge badgeContent={unreadCount} color="error" max={99}>
            <NotificationsOutlinedIcon fontSize="small" />
          </Badge>
        </IconButton>
      </Tooltip>

      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{ sx: { width: 380, maxWidth: '92vw', mt: 1.5, borderRadius: 2 } }}>
        
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1.5 }}>
          <Typography variant="subtitle1" fontWeight={700}>Notifications</Typography>
          <Button size="small" onClick={() => markAllRead()} disabled={unreadCount === 0}>
            Mark all read
          </Button>
        </Stack>
        <Divider />
        <Box sx={{ maxHeight: 380, overflowY: 'auto' }}>
          {loading &&
          <Stack spacing={1} sx={{ p: 2 }}>
              {[0, 1, 2].map((i) =>
            <Box key={i}>
                  <Skeleton variant="text" width="70%" />
                  <Skeleton variant="text" width="90%" />
                </Box>
            )}
            </Stack>
          }
          {!loading && error && <ErrorState compact message={error} onRetry={reload} />}
          {!loading && !error && items.length === 0 &&
          <EmptyState compact title="You're all caught up" description="New alerts will appear here." />
          }
          {!loading && !error &&
          <List disablePadding>
              {items.slice(0, 10).map((item) =>
            <ListItemButton
              key={item.id}
              onClick={() => {
                markRead(item.id);
                setAnchor(null);
                navigate('/notifications');
              }}
              sx={{ alignItems: 'flex-start', px: 2, py: 1.25, bgcolor: item.read ? 'transparent' : 'action.hover' }}>
              
                  <Box sx={{ mt: 0.25, mr: 1.5, display: 'flex' }}>
                    {TYPE_ICONS[item.type] || <InfoOutlinedIcon fontSize="small" />}
                  </Box>
              
                  <ListItemText
                primary={item.title}
                secondary={
                  <>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
                      {item.body}
                    </Typography>
                    <Typography variant="caption" color="text.disabled">
                      {formatRelative(item.createdAt)}
                    </Typography>
                  </>
                }
                primaryTypographyProps={{ fontSize: '0.8125rem', fontWeight: item.read ? 500 : 700 }}
                secondaryTypographyProps={{ component: 'div' }} />
              
                </ListItemButton>
            )}
            </List>
          }
        </Box>
        <Divider />
        <Box sx={{ p: 1 }}>
          <Button
            fullWidth
            size="small"
            onClick={() => {
              setAnchor(null);
              navigate('/notifications');
            }}>
            
            View all notifications
          </Button>
        </Box>
      </Popover>
    </>);
}