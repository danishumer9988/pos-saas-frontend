import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { SectionId } from '../components/navigation/navConfig';
import {
  clearSectionAccess,
  readSectionAccess,
  writeSectionAccess,
} from './sectionAccessStorage';

interface SectionAccessValue {
  unlocked: Record<SectionId, boolean>;
  pendingSection: SectionId | null;
  isUnlocked: (section: SectionId) => boolean;
  requestUnlock: (section: SectionId) => void;
  cancelUnlock: () => void;
  markUnlocked: (section: SectionId) => void;
  lockSection: (section: SectionId) => void;
  lockAll: () => void;
}

const SectionAccessContext = createContext<SectionAccessValue | null>(null);

const INITIAL_STATE: Record<SectionId, boolean> = {
  'live-pos': false,
  admin: false,
};

export function SectionAccessProvider({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState<Record<SectionId, boolean>>(() => {
    const persisted = readSectionAccess();
    return {
      'live-pos': persisted['live-pos'],
      admin: persisted.admin,
    };
  });
  const [pendingSection, setPendingSection] = useState<SectionId | null>(null);

  useEffect(() => {
    writeSectionAccess({
      'live-pos': unlocked['live-pos'],
      admin: unlocked.admin,
    });
  }, [unlocked]);

  const isUnlocked = useCallback((section: SectionId) => unlocked[section], [unlocked]);
  const requestUnlock = useCallback((section: SectionId) => setPendingSection(section), []);
  const cancelUnlock = useCallback(() => setPendingSection(null), []);
  const markUnlocked = useCallback(
    (section: SectionId) => setUnlocked((prev) => ({ ...prev, [section]: true })),
    []
  );
  const lockSection = useCallback(
    (section: SectionId) => setUnlocked((prev) => ({ ...prev, [section]: false })),
    []
  );
  const lockAll = useCallback(() => {
    setUnlocked({ ...INITIAL_STATE });
    clearSectionAccess();
  }, []);

  const value = useMemo<SectionAccessValue>(
    () => ({
      unlocked,
      pendingSection,
      isUnlocked,
      requestUnlock,
      cancelUnlock,
      markUnlocked,
      lockSection,
      lockAll,
    }),
    [
      unlocked,
      pendingSection,
      isUnlocked,
      requestUnlock,
      cancelUnlock,
      markUnlocked,
      lockSection,
      lockAll,
    ]
  );

  return <SectionAccessContext.Provider value={value}>{children}</SectionAccessContext.Provider>;
}

export function useSectionAccess(): SectionAccessValue {
  const ctx = useContext(SectionAccessContext);
  if (!ctx) throw new Error('useSectionAccess must be used inside <SectionAccessProvider>');
  return ctx;
}