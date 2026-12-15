import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { SectionId } from '../components/navigation/navConfig';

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
  const [unlocked, setUnlocked] = useState<Record<SectionId, boolean>>(INITIAL_STATE);
  const [pendingSection, setPendingSection] = useState<SectionId | null>(null);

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
  const lockAll = useCallback(() => setUnlocked(INITIAL_STATE), []);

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
    [unlocked, pendingSection, isUnlocked, requestUnlock, cancelUnlock, markUnlocked, lockSection, lockAll]
  );

  return <SectionAccessContext.Provider value={value}>{children}</SectionAccessContext.Provider>;
}

export function useSectionAccess(): SectionAccessValue {
  const ctx = useContext(SectionAccessContext);
  if (!ctx) throw new Error('useSectionAccess must be used inside <SectionAccessProvider>');
  return ctx;
}