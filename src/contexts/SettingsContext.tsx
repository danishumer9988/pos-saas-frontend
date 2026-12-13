import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { defaultSettings } from '../data/settings';
import { settingsService } from '../services/settingsService';
import { toUserMessage } from '../services/errors';
import { configureCurrency } from '../utils/currency';
import { configureDateTime } from '../utils/datetime';
import { useAuth } from './AuthContext';
import type { AppSettings } from '../types/domain';

interface SettingsContextValue {
  settings: AppSettings;
  loading: boolean;
  saving: boolean;
  error: string | null;
  reload: () => void;
  updateSettings: <K extends keyof AppSettings>(
    section: K,
    value: AppSettings[K]
  ) => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;

    // Signed out → reset to defaults so the next user never sees the
    // previous tenant's business name.
    if (!user) {
      setSettings(defaultSettings);
      setLoading(false);
      setError(null);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError(null);
    settingsService
      .get()
      .then((next) => {
        if (active) setSettings(next);
      })
      .catch((err) => {
        if (active) setError(toUserMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id, nonce]);

  useEffect(() => {
    configureCurrency(settings.locale.currencySymbol, settings.locale.currency);
    configureDateTime(settings.locale.clock, settings.locale.timezone);
  }, [settings.locale]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  const updateSettings = useCallback(
    async <K extends keyof AppSettings,>(section: K, value: AppSettings[K]) => {
      setSaving(true);
      setError(null);
      try {
        const next = await settingsService.update({
          [section]: value,
        } as Partial<AppSettings>);
        setSettings((current) => ({ ...current, ...next }));
      } catch (err) {
        setError(toUserMessage(err));
        throw err;
      } finally {
        setSaving(false);
      }
    },
    []
  );

  const value = useMemo(
    () => ({ settings, loading, saving, error, reload, updateSettings }),
    [settings, loading, saving, error, reload, updateSettings]
  );

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used inside SettingsProvider');
  return context;
}