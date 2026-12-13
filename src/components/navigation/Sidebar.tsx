import { useState } from 'react';
import Box from '@mui/material/Box';
import Collapse from '@mui/material/Collapse';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { NAV_SECTIONS } from './navConfig';
import { useAuth } from '../../contexts/AuthContext';

interface SidebarProps {
  collapsed: boolean;
  onNavigate?: () => void;
}

export function Sidebar({ collapsed, onNavigate }: SidebarProps) {
  const { pathname } = useLocation();
  const { can, role } = useAuth();
  
  const [openSections, setOpenSections] = useState<string[]>(['Live POS', 'Insight & system']);
  const [expandedItems, setExpandedItems] = useState<string[]>(() => {
    const match = NAV_SECTIONS.flatMap((s) => s.items).find(
      (item) => item.children && pathname.startsWith(item.to)
    );
    return match ? [match.label] : [];
  });

  const toggleSection = (heading: string) =>
    setOpenSections((current) =>
      current.includes(heading) ? current.filter((l) => l !== heading) : [...current, heading]
    );

  const toggleItem = (label: string) =>
    setExpandedItems((current) =>
      current.includes(label) ? current.filter((l) => l !== label) : [...current, label]
    );

  const isActive = (to: string) => pathname === to || to !== '/dashboard' && pathname.startsWith(`${to}/`);

  return (
    <Box
      component="nav"
      aria-label="Main navigation"
      sx={{ height: '100%', display: 'flex', flexDirection: 'column', overflowY: 'auto', pb: 1 }}>
      
      {NAV_SECTIONS.map((section) => {
        const items = section.items.filter((item) => can(item.module, item.action ?? 'view'));
        if (!items.length) return null;
        
        const isSectionOpen = openSections.includes(section.heading);

        return (
          <Box key={section.heading}>
            {!collapsed ? (
              <ListItemButton 
                onClick={() => toggleSection(section.heading)} 
                sx={{ px: 2, pt: 2, pb: 0.5, minHeight: 32 }}
              >
                <ListItemText 
                  primary={section.heading} 
                  primaryTypographyProps={{ 
                    variant: 'caption', 
                    fontWeight: 700, 
                    textTransform: 'uppercase', 
                    letterSpacing: '0.08em', 
                    color: 'text.secondary',
                    fontSize: '0.6875rem'
                  }} 
                />
                {isSectionOpen ? <ExpandLessIcon sx={{ fontSize: 16 }} /> : <ExpandMoreIcon sx={{ fontSize: 16 }} />}
              </ListItemButton>
            ) : (
              <Divider sx={{ my: 1, mx: 1.5 }} />
            )}
            
            <Collapse in={collapsed || isSectionOpen} unmountOnExit>
              <List disablePadding sx={{ px: 1 }}>
                {items.map((item) => {
                  const active = isActive(item.to);
                  const Icon = item.icon;
                  const isItemOpen = expandedItems.includes(item.label);

                  const button =
                  <ListItemButton
                    component={item.children ? 'div' : RouterLink}
                    to={item.children ? undefined : item.to}
                    onClick={() => {
                      if (item.children) toggleItem(item.label);
                      else onNavigate?.();
                    }}
                    selected={active}
                    sx={{
                      minHeight: 40,
                      px: collapsed ? 1.25 : 1.5,
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      mb: 0.25,
                      '&.Mui-selected': {
                        bgcolor: 'action.selected',
                        '& .MuiListItemIcon-root': { color: 'primary.main' },
                        '& .MuiListItemText-primary': { color: 'primary.main', fontWeight: 700 }
                      }
                    }}>
                    
                      <ListItemIcon sx={{ minWidth: collapsed ? 0 : 32, color: 'text.secondary' }}>
                        <Icon fontSize="small" />
                      </ListItemIcon>
                      {!collapsed &&
                    <>
                          <ListItemText
                        primary={item.label}
                        primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }} />
                      
                          {item.children && (
                      isItemOpen ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />)}
                        </>
                    }
                    </ListItemButton>;

                  return (
                    <Box key={item.label}>
                      {collapsed ?
                      <Tooltip title={item.label} placement="right">
                          <Box>
                            {item.children ?
                          <ListItemButton
                            component={RouterLink}
                            to={item.to}
                            onClick={onNavigate}
                            selected={active}
                            sx={{ minHeight: 40, justifyContent: 'center', mb: 0.25 }}>
                            
                                <ListItemIcon sx={{ minWidth: 0, color: active ? 'primary.main' : 'text.secondary' }}>
                                  <Icon fontSize="small" />
                                </ListItemIcon>
                              </ListItemButton> :

                          button
                          }
                          </Box>
                        </Tooltip> :

                      button
                      }

                      {item.children && !collapsed &&
                      <Collapse in={isItemOpen} unmountOnExit>
                          <List disablePadding sx={{ pl: 3.5 }}>
                            {item.children.map((child) =>
                          <ListItemButton
                            key={child.to}
                            component={RouterLink}
                            to={child.to}
                            onClick={onNavigate}
                            selected={pathname === child.to}
                            sx={{ minHeight: 32, mb: 0.125 }}>
                            
                                <ListItemText
                            primary={child.label}
                            primaryTypographyProps={{
                              fontSize: '0.8125rem',
                              color: pathname === child.to ? 'primary.main' : 'text.secondary',
                              fontWeight: pathname === child.to ? 700 : 500
                            }} />
                            
                              </ListItemButton>
                          )}
                          </List>
                        </Collapse>
                      }
                    </Box>);

                })}
              </List>
            </Collapse>
          </Box>);

      })}

      <Box sx={{ mt: 'auto', pt: 2 }}>
        <Divider sx={{ mb: 1, mx: 1.5 }} />
        {collapsed ?
        <Tooltip title={`Signed in as ${role}`} placement="right">
            <Stack alignItems="center" sx={{ py: 0.5 }}>
              <HelpOutlineIcon fontSize="small" color="disabled" />
            </Stack>
          </Tooltip> :

        <Box sx={{ px: 2 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              Signed in as
            </Typography>
            <Typography variant="caption" fontWeight={700}>
              {role}
            </Typography>
          </Box>
        }
      </Box>
    </Box>);

}