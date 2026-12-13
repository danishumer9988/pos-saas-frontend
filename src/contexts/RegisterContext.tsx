import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { opsService } from '../services/opsService';
import { toUserMessage } from '../services/transport';
import type { RegisterSession } from '../types/domain';

interface RegisterContextValue {
  session: RegisterSession | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
  setSession: (session: RegisterSession | null) => void;
}

const RegisterContext = createContext<RegisterContextValue | null>(null);

export function RegisterProvider({ children }: {children: React.ReactNode;}) {
  const [session, setSession] = useState<RegisterSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    opsService.
    getOpenRegister().
    then((result) => {
      if (active) setSession(result);
    }).
    catch((err) => {
      if (active) setError(toUserMessage(err));
    }).
    finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  const value = useMemo(() => ({ session, loading, error, reload, setSession }), [session, loading, error, reload]);

  return <RegisterContext.Provider value={value}>{children}</RegisterContext.Provider>;
}

export function useRegister(): RegisterContextValue {
  const context = useContext(RegisterContext);
  if (!context) throw new Error('useRegister must be used inside RegisterProvider');
  return context;
}