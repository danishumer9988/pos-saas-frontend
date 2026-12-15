export type PersistedSectionAccess = {
  'live-pos': boolean;
  admin: boolean;
};

const STORAGE_KEY = 'pos.section-access.v1';

const EMPTY: PersistedSectionAccess = { 'live-pos': false, admin: false };

export function readSectionAccess(): PersistedSectionAccess {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw) as Partial<PersistedSectionAccess>;
    return {
      'live-pos': parsed['live-pos'] === true,
      admin: parsed.admin === true,
    };
  } catch {
    return { ...EMPTY };
  }
}

export function writeSectionAccess(state: PersistedSectionAccess): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota / disabled storage
  }
}

export function clearSectionAccess(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}