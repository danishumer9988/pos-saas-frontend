import { useCallback, useEffect, useRef, useState } from 'react';
import { toUserMessage } from '../services/transport';

export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
  setData: (value: T) => void;
}

/**
 * Standard loading / error / retry lifecycle for every API-driven surface.
 * Components render skeletons while `loading`, and an error state with retry
 * whenever `error` is set — never a raw exception.
 */
export function useAsync<T>(factory: () => Promise<T>, deps: unknown[]): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const mounted = useRef(true);
  const factoryRef = useRef(factory);
  factoryRef.current = factory;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    factoryRef.
    current().
    then((result) => {
      if (active && mounted.current) setData(result);
    }).
    catch((err) => {
      if (active && mounted.current) setError(toUserMessage(err));
    }).
    finally(() => {
      if (active && mounted.current) setLoading(false);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  return { data, loading, error, reload, setData };
}