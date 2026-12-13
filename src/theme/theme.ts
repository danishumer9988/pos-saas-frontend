import { createTheme, Theme, alpha } from '@mui/material/styles';

export type ThemeMode = 'light' | 'dark' | 'system';

const brand = {
  teal50: '#f0fdfa',
  teal100: '#ccfbf1',
  teal400: '#2dd4bf',
  teal600: '#0d9488',
  teal700: '#0f766e',
  teal800: '#115e59'
};

export const CHART_COLORS_LIGHT = ['#0f766e', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ef4444', '#10b981', '#64748b'];
export const CHART_COLORS_DARK = ['#2dd4bf', '#38bdf8', '#fbbf24', '#a78bfa', '#f87171', '#34d399', '#94a3b8'];

export function createAppTheme(mode: 'light' | 'dark'): Theme {
  const isLight = mode === 'light';

  const base = createTheme({
    palette: {
      mode,
      primary: {
        main: isLight ? brand.teal700 : brand.teal400,
        dark: brand.teal800,
        light: isLight ? brand.teal600 : brand.teal100,
        contrastText: isLight ? '#ffffff' : '#052e2b'
      },
      secondary: {
        main: isLight ? '#334155' : '#94a3b8'
      },
      success: { main: isLight ? '#15803d' : '#4ade80' },
      warning: { main: isLight ? '#b45309' : '#fbbf24' },
      error: { main: isLight ? '#b91c1c' : '#f87171' },
      info: { main: isLight ? '#0369a1' : '#38bdf8' },
      background: {
        default: isLight ? '#f6f8fa' : '#0b1220',
        paper: isLight ? '#ffffff' : '#111a2b'
      },
      text: {
        primary: isLight ? '#0f172a' : '#e6edf6',
        secondary: isLight ? '#5a6b82' : '#9aabc2'
      },
      divider: isLight ? '#e3e8ef' : '#1e2b41'
    },
    shape: { borderRadius: 8 },
    typography: {
      fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
      h1: { fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.02em' },
      h2: { fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em' },
      h3: { fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.01em' },
      h4: { fontSize: '1.125rem', fontWeight: 600 },
      h5: { fontSize: '1rem', fontWeight: 600 },
      h6: { fontSize: '0.9375rem', fontWeight: 600 },
      subtitle1: { fontSize: '0.9375rem', fontWeight: 600 },
      subtitle2: { fontSize: '0.8125rem', fontWeight: 600 },
      body1: { fontSize: '0.9375rem' },
      body2: { fontSize: '0.8125rem' },
      caption: { fontSize: '0.75rem' },
      button: { textTransform: 'none', fontWeight: 600 }
    }
  });

  return createTheme(base, {
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          '*::-webkit-scrollbar': { width: 10, height: 10 },
          '*::-webkit-scrollbar-thumb': {
            backgroundColor: isLight ? '#cbd5e1' : '#243148',
            borderRadius: 8,
            border: `2px solid ${base.palette.background.default}`
          },
          '@media print': {
            body: { backgroundColor: '#fff' }
          }
        }
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
          outlined: { borderColor: base.palette.divider }
        }
      },
      MuiCard: {
        defaultProps: { variant: 'outlined' },
        styleOverrides: {
          root: { borderRadius: 10 }
        }
      },
      MuiCardHeader: {
        styleOverrides: {
          root: { padding: '14px 16px' },
          title: { fontSize: '0.9375rem', fontWeight: 600 },
          subheader: { fontSize: '0.75rem' }
        }
      },
      MuiCardContent: {
        styleOverrides: { root: { padding: 16, '&:last-child': { paddingBottom: 16 } } }
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 8 },
          sizeSmall: { paddingTop: 4, paddingBottom: 4 }
        }
      },
      MuiTextField: {
        defaultProps: { size: 'small' }
      },
      MuiSelect: { defaultProps: { size: 'small' } },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 600, borderRadius: 6 },
          sizeSmall: { height: 22, fontSize: '0.6875rem' }
        }
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderColor: base.palette.divider,
            fontSize: '0.8125rem',
            padding: '10px 14px'
          },
          head: {
            fontWeight: 600,
            fontSize: '0.75rem',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: base.palette.text.secondary,
            backgroundColor: isLight ? '#f8fafc' : alpha('#ffffff', 0.03),
            whiteSpace: 'nowrap'
          }
        }
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            '&:hover': { backgroundColor: isLight ? '#f8fafc' : alpha('#ffffff', 0.02) }
          }
        }
      },
      MuiTooltip: {
        defaultProps: { arrow: true },
        styleOverrides: { tooltip: { fontSize: '0.75rem' } }
      },
      MuiDialog: {
        styleOverrides: { paper: { borderRadius: 12 } }
      },
      MuiDialogTitle: {
        styleOverrides: { root: { fontSize: '1.0625rem', fontWeight: 700, padding: '18px 20px 8px' } }
      },
      MuiTab: {
        styleOverrides: { root: { textTransform: 'none', fontWeight: 600, minHeight: 44 } }
      },
      MuiListItemButton: {
        styleOverrides: { root: { borderRadius: 8 } }
      },
      MuiAlert: {
        styleOverrides: { root: { borderRadius: 8, fontSize: '0.8125rem' } }
      },
      MuiLinearProgress: { styleOverrides: { root: { borderRadius: 999 } } }
    }
  });
}