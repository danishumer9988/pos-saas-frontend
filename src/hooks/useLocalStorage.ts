import { useCallback, useEffect, useState } from 'react';

/**
 * Interface preferences only (theme, sidebar state, session filters).
 * Business data is never persisted here — it belongs to the backend.
 */
export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = window.localStorage.getItem(key);
      return stored ? JSON.parse(stored) as T : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {

      /* storage unavailable — preferences simply won't persist */}
  }, [key, value]);

  const update = useCallback((next: T) => setValue(next), []);

  return [value, update];
}