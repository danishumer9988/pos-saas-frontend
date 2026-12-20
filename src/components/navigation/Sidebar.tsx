import { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Collapse from '@mui/material/Collapse';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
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
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import LockOpenOutlinedIcon from '@mui/icons-material/LockOpenOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import {
  NAV_SECTIONS,
  itemMatchesPath,
  itemsForPath,
  sectionForPath,
  type SectionId,
} from './navConfig';
import { useAuth } from '../../contexts/AuthContext';
import { useSectionAccess } from '../../contexts/SectionAccessContext';
import { setAccessToken } from '../../services/real/http';

interface SidebarProps {
  collapsed: boolean;
  onNavigate?: () => void;
}

const focusRing = {
  '&.Mui-focusVisible': {
    outline: '2px solid',
    outlineColor: 'primary.main',
    outlineOffset: -2,
  },
} as const;

export function Sidebar({ collapsed, onNavigate }: SidebarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const auth = useAuth();
  const { can, role } = auth;
  const { isUnlocked, requestUnlock, lockSection, lockAll } = useSectionAccess();

  // Multiple sections can be open at once — e.g. Live POS and Admin side by side.
  const [openSections, setOpenSections] = useState<SectionId[]>([]);
  const [openItems, setOpenItems] = useState<string[]>(() => itemsForPath(pathname));

  useEffect(() => {
    setOpenItems(itemsForPath(pathname));
    const section = sectionForPath(pathname);
    if (section && isUnlocked(section)) {
      // Auto-open the section that contains the current route, without
      // closing any other section the user already has open.
      setOpenSections((cur) => (cur.includes(section) ? cur : [...cur, section]));
    }
  }, [pathname, isUnlocked]);

  const toggleItem = (label: string) =>
    setOpenItems((cur) =>
      cur.includes(label) ? cur.filter((l) => l !== label) : [...cur, label]
    );

  const handleSectionClick = (sectionId: SectionId) => {
    if (!isUnlocked(sectionId)) {
      requestUnlock(sectionId);
      return;
    }
    setOpenSections((cur) =>
      cur.includes(sectionId) ? cur.filter((s) => s !== sectionId) : [...cur, sectionId]
    );
  };

  const handleLockSection = (sectionId: SectionId) => {
    lockSection(sectionId);
    setOpenSections((cur) => cur.filter((s) => s !== sectionId));
  };

  const handleLogout = async () => {
    if (!window.confirm('Log out from this account?')) return;
    lockAll();
    setAccessToken(null);
    try {
      const logoutFn = (auth as unknown as { logout?: () => Promise<void> }).logout;
      if (typeof logoutFn === 'function') {
        await logoutFn();
      }
    } catch {
      // Even if the endpoint call fails, clear local state and redirect.
    }
    navigate('/login');
  };

  const isActive = (to: string) => {
    if (!to) return false;
    if (pathname === to) return true;
    return to !== '/dashboard' && pathname.startsWith(`${to}/`);
  };

  return (
    <Box
      component="nav"
      aria-label="Main navigation"
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        pt: 0.5,
        pb: 2,
      }}
    >
      {NAV_SECTIONS.map((section) => {
        const items = section.items.filter((item) => can(item.module, item.action ?? 'view'));
        if (!items.length) return null;

        const SectionIcon = section.icon;
        const unlocked = isUnlocked(section.id);
        const isOpen = unlocked && openSections.includes(section.id);
        const hasActiveChild = items.some((item) => itemMatchesPath(item, pathname));

        // ---- Collapsed (icon rail) mode: section items open inline as icons ----
        if (collapsed) {
          const tooltip = unlocked
            ? section.label
            : `${section.label} — locked (click to unlock)`;

          return (
            <Box key={section.id} sx={{ px: 1, py: 0.5 }}>
              <Tooltip title={tooltip} placement="right">
                <ListItemButton
                  onClick={() => handleSectionClick(section.id)}
                  selected={hasActiveChild || isOpen}
                  aria-label={section.label}
                  aria-expanded={isOpen}
                  sx={{
                    minHeight: 48,
                    justifyContent: 'center',
                    borderRadius: 1.5,
                    position: 'relative',
                    ...focusRing,
                    '&.Mui-selected': {
                      bgcolor: 'action.selected',
                      '& .MuiListItemIcon-root': { color: 'primary.main' },
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: 0,
                      color: hasActiveChild || isOpen ? 'primary.main' : 'text.secondary',
                    }}
                  >
                    <SectionIcon />
                  </ListItemIcon>
                  {!unlocked && (
                    <LockOutlinedIcon
                      sx={{
                        position: 'absolute',
                        bottom: 6,
                        right: 6,
                        fontSize: 12,
                        color: 'text.secondary',
                      }}
                    />
                  )}
                  {unlocked && (
                    <ExpandLessIcon
                      sx={{
                        position: 'absolute',
                        bottom: 4,
                        right: 4,
                        fontSize: 12,
                        color: 'text.secondary',
                        transform: isOpen ? 'rotate(0deg)' : 'rotate(180deg)',
                        transition: 'transform 150ms ease',
                      }}
                    />
                  )}
                </ListItemButton>
              </Tooltip>

              {unlocked && (
                <Collapse in={isOpen} unmountOnExit timeout={180}>
                  <List disablePadding sx={{ pt: 0.25 }}>
                    {items.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(item.to);
                      const soon = item.comingSoon;

                      if (soon) {
                        return (
                          <Tooltip
                            key={item.label}
                            title={`${item.label} (coming soon)`}
                            placement="right"
                          >
                            <Box component="span" sx={{ display: 'block' }}>
                              <ListItemButton
                                disabled
                                sx={{
                                  minHeight: 38,
                                  justifyContent: 'center',
                                  borderRadius: 1,
                                  mb: 0.25,
                                  opacity: 0.5,
                                }}
                              >
                                <ListItemIcon sx={{ minWidth: 0 }}>
                                  <Icon fontSize="small" />
                                </ListItemIcon>
                              </ListItemButton>
                            </Box>
                          </Tooltip>
                        );
                      }

                      return (
                        <Tooltip key={item.label} title={item.label} placement="right">
                          <Box component="span" sx={{ display: 'block' }}>
                            <ListItemButton
                              component={RouterLink}
                              to={item.to}
                              onClick={onNavigate}
                              selected={active}
                              aria-label={item.label}
                              sx={{
                                minHeight: 38,
                                justifyContent: 'center',
                                borderRadius: 1,
                                mb: 0.25,
                                ...focusRing,
                                '&.Mui-selected': {
                                  bgcolor: 'action.selected',
                                  '& .MuiListItemIcon-root': { color: 'primary.main' },
                                },
                              }}
                            >
                              <ListItemIcon
                                sx={{
                                  minWidth: 0,
                                  color: active ? 'primary.main' : 'text.secondary',
                                }}
                              >
                                <Icon fontSize="small" />
                              </ListItemIcon>
                            </ListItemButton>
                          </Box>
                        </Tooltip>
                      );
                    })}
                  </List>
                </Collapse>
              )}
            </Box>
          );
        }

        // ---- Expanded mode ----
        return (
          <Box key={section.id} sx={{ px: 1, pt: 1 }}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                mb: isOpen ? 1 : 0.25,
              }}
            >
              <ListItemButton
                onClick={() => handleSectionClick(section.id)}
                aria-expanded={isOpen}
                aria-label={unlocked ? section.label : `${section.label} (locked)`}
                sx={{
                  flex: 1,
                  minHeight: 50,
                  borderRadius: 1.5,
                  px: 1.75,
                  py: 1,
                  bgcolor: isOpen ? 'action.selected' : 'transparent',
                  '&:hover': { bgcolor: 'action.hover' },
                  ...focusRing,
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 38,
                    color:
                      isOpen || hasActiveChild || unlocked
                        ? 'primary.main'
                        : 'text.secondary',
                  }}
                >
                  <SectionIcon />
                </ListItemIcon>
                <ListItemText
                  primary={section.label}
                  primaryTypographyProps={{
                    fontSize: '0.9375rem',
                    fontWeight: 700,
                    color: isOpen || hasActiveChild ? 'primary.main' : 'text.primary',
                  }}
                />
                {!unlocked ? (
                  <LockOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                ) : isOpen ? (
                  <ExpandLessIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                ) : (
                  <ExpandMoreIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                )}
              </ListItemButton>

              {unlocked && (
                <Tooltip title={`Lock ${section.label}`} placement="top">
                  <IconButton
                    size="small"
                    onClick={() => handleLockSection(section.id)}
                    aria-label={`Lock ${section.label}`}
                    sx={{ mr: 0.25 }}
                  >
                    <LockOpenOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Box>

            {unlocked && (
              <Collapse in={isOpen} unmountOnExit timeout={200}>
                <List disablePadding sx={{ pl: 1.5, pr: 0.5, pb: 1 }}>
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.to);
                    const itemOpen = openItems.includes(item.label);
                    const soon = item.comingSoon;
                    const hasChildren = !!item.children?.length;

                    const commonSx = {
                      minHeight: 42,
                      px: 1.5,
                      py: 0.75,
                      borderRadius: 1,
                      mb: 0.5,
                      ...focusRing,
                      '&.Mui-selected': {
                        bgcolor: 'action.selected',
                        '& .MuiListItemIcon-root': { color: 'primary.main' },
                        '& .MuiListItemText-primary': {
                          color: 'primary.main',
                          fontWeight: 700,
                        },
                      },
                    } as const;

                    const content = (
                      <>
                        <ListItemIcon
                          sx={{
                            minWidth: 34,
                            color: active ? 'primary.main' : 'text.secondary',
                          }}
                        >
                          <Icon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText
                          primary={item.label}
                          primaryTypographyProps={{
                            fontSize: '0.8125rem',
                            fontWeight: active ? 700 : 500,
                            color: active ? 'primary.main' : 'text.primary',
                          }}
                        />
                        {soon && (
                          <Chip
                            label="Soon"
                            size="small"
                            sx={{ height: 18, fontSize: '0.625rem', fontWeight: 600, ml: 1 }}
                          />
                        )}
                        {hasChildren &&
                          !soon &&
                          (itemOpen ? (
                            <ExpandLessIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                          ) : (
                            <ExpandMoreIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                          ))}
                      </>
                    );

                    return (
                      <Box key={item.label}>
                        {soon ? (
                          <ListItemButton disabled sx={{ ...commonSx, opacity: 0.55 }}>
                            {content}
                          </ListItemButton>
                        ) : hasChildren ? (
                          <ListItemButton
                            onClick={() => toggleItem(item.label)}
                            selected={active}
                            sx={commonSx}
                          >
                            {content}
                          </ListItemButton>
                        ) : (
                          <ListItemButton
                            component={RouterLink}
                            to={item.to}
                            onClick={onNavigate}
                            selected={active}
                            sx={commonSx}
                          >
                            {content}
                          </ListItemButton>
                        )}

                        {hasChildren && !soon && (
                          <Collapse in={itemOpen} unmountOnExit timeout={180}>
                            <List disablePadding sx={{ pl: 3, mt: 0.25, mb: 0.5 }}>
                              {item.children!.map((child) => {
                                const childActive = isActive(child.to);
                                return (
                                  <ListItemButton
                                    key={child.to}
                                    component={RouterLink}
                                    to={child.to}
                                    onClick={onNavigate}
                                    selected={childActive}
                                    sx={{
                                      minHeight: 34,
                                      px: 1.25,
                                      py: 0.5,
                                      borderRadius: 1,
                                      mb: 0.25,
                                      ...focusRing,
                                      '&.Mui-selected': {
                                        bgcolor: 'action.selected',
                                        '& .MuiListItemText-primary': {
                                          color: 'primary.main',
                                          fontWeight: 700,
                                        },
                                      },
                                    }}
                                  >
                                    <ListItemText
                                      primary={child.label}
                                      primaryTypographyProps={{
                                        fontSize: '0.75rem',
                                        color: childActive ? 'primary.main' : 'text.secondary',
                                        fontWeight: childActive ? 700 : 500,
                                      }}
                                    />
                                  </ListItemButton>
                                );
                              })}
                            </List>
                          </Collapse>
                        )}
                      </Box>
                    );
                  })}
                </List>
              </Collapse>
            )}
          </Box>
        );
      })}

      <Box sx={{ mt: 'auto', pt: 2 }}>
        <Divider sx={{ mb: 1, mx: 1.5 }} />
        {collapsed ? (
          <Tooltip title={`Signed in as ${role}`} placement="right">
            <Stack alignItems="center" sx={{ py: 0.5 }}>
              <HelpOutlineIcon fontSize="small" color="disabled" />
            </Stack>
          </Tooltip>
        ) : (
          <Box sx={{ px: 2 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              Signed in as
            </Typography>
            <Typography variant="caption" fontWeight={700}>
              {role}
            </Typography>
            <Button
              fullWidth
              variant="text"
              color="error"
              startIcon={<LogoutIcon />}
              onClick={handleLogout}
              sx={{
                mt: 1,
                justifyContent: 'flex-start',
                px: 1,
                textTransform: 'none',
                fontWeight: 600,
              }}
            >
              Logout
            </Button>
          </Box>
        )}
      </Box>
    </Box>
  );
}