import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { createAppTheme, type ThemeMode } from '../theme/theme';
import { useLocalStorage } from '../hooks/useLocalStorage';

interface ThemeModeContextValue {
  mode: ThemeMode;
  resolvedMode: 'light' | 'dark';
  setMode: (mode: ThemeMode) => void;
  cycleMode: () => void;
}

const ThemeModeContext = createContext<ThemeModeContextValue | null>(null);

const ORDER: ThemeMode[] = ['light', 'dark', 'system'];

export function ThemeModeProvider({ children }: {children: React.ReactNode;}) {
  const [mode, setMode] = useLocalStorage<ThemeMode>('pos.theme-mode', 'light');
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  );

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!query) return undefined;
    const listener = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
  }, []);

  const resolvedMode: 'light' | 'dark' = mode === 'system' ? systemDark ? 'dark' : 'light' : mode;
  const theme = useMemo(() => createAppTheme(resolvedMode), [resolvedMode]);

  const cycleMode = useCallback(() => {
    const index = ORDER.indexOf(mode);
    setMode(ORDER[(index + 1) % ORDER.length]);
  }, [mode, setMode]);

  const value = useMemo(
    () => ({ mode, resolvedMode, setMode, cycleMode }),
    [mode, resolvedMode, setMode, cycleMode]
  );

  return (
    <ThemeModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeModeContext.Provider>);

}

export function useThemeMode(): ThemeModeContextValue {
  const context = useContext(ThemeModeContext);
  if (!context) throw new Error('useThemeMode must be used inside ThemeModeProvider');
  return context;
}