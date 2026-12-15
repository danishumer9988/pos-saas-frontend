import { useEffect, useRef, useState } from 'react';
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
  const { unlocked, isUnlocked, requestUnlock, lockSection, lockAll } = useSectionAccess();

  const [openSections, setOpenSections] = useState<SectionId[]>(() => {
    const s = sectionForPath(pathname);
    return s && isUnlocked(s) ? [s] : [];
  });
  const [openItems, setOpenItems] = useState<string[]>(() => itemsForPath(pathname));
  const prevUnlockedRef = useRef(unlocked);

  useEffect(() => {
    setOpenItems(itemsForPath(pathname));
    const s = sectionForPath(pathname);
    if (!s) return;
    if (isUnlocked(s)) {
      setOpenSections((prev) => (prev.includes(s) ? prev : [...prev, s]));
    } else {
      setOpenSections((prev) => prev.filter((id) => id !== s));
    }
  }, [pathname, isUnlocked]);

  useEffect(() => {
    const prev = prevUnlockedRef.current;
    const ids: SectionId[] = ['live-pos', 'admin'];
    const newlyUnlocked = ids.filter((id) => !prev[id] && unlocked[id]);
    const newlyLocked = ids.filter((id) => prev[id] && !unlocked[id]);
    if (newlyUnlocked.length) {
      setOpenSections((prevOpen) => Array.from(new Set([...prevOpen, ...newlyUnlocked])));
    }
    if (newlyLocked.length) {
      setOpenSections((prevOpen) => prevOpen.filter((id) => !newlyLocked.includes(id)));
    }
    prevUnlockedRef.current = unlocked;
  }, [unlocked]);

  const toggleItem = (label: string) =>
    setOpenItems((cur) =>
      cur.includes(label) ? cur.filter((l) => l !== label) : [...cur, label]
    );

  const handleSectionClick = (sectionId: SectionId) => {
    if (!isUnlocked(sectionId)) {
      requestUnlock(sectionId);
      return;
    }
    setOpenSections((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const handleLockSection = (sectionId: SectionId) => {
    lockSection(sectionId);
    setOpenSections((prev) => prev.filter((id) => id !== sectionId));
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
        const unlockedSection = unlocked[section.id];
        const isOpen = unlockedSection && openSections.includes(section.id);
        const hasActiveChild = items.some((item) => itemMatchesPath(item, pathname));

        if (collapsed) {
          const first = items.find((i) => !i.comingSoon && i.to);
          const tooltip = unlockedSection
            ? section.label
            : `${section.label} — locked (click to unlock)`;
          const handleClick = () => {
            if (!unlockedSection) {
              requestUnlock(section.id);
            } else if (first) {
              navigate(first.to);
              onNavigate?.();
            }
          };
          return (
            <Box key={section.id} sx={{ px: 1, py: 0.75 }}>
              <Tooltip title={tooltip} placement="right">
                <ListItemButton
                  onClick={handleClick}
                  selected={hasActiveChild}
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
                      color: hasActiveChild ? 'primary.main' : 'text.secondary',
                    }}
                  >
                    <SectionIcon />
                  </ListItemIcon>
                  {!unlockedSection && (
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
                </ListItemButton>
              </Tooltip>
            </Box>
          );
        }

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
                aria-label={
                  unlockedSection ? section.label : `${section.label} (locked)`
                }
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
                      isOpen || hasActiveChild || unlockedSection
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
                {!unlockedSection ? (
                  <LockOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                ) : isOpen ? (
                  <ExpandLessIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                ) : (
                  <ExpandMoreIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                )}
              </ListItemButton>

              {unlockedSection && (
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

            {unlockedSection && (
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