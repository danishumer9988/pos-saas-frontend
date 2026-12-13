import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';

export type ToastSeverity = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: number;
  severity: ToastSeverity;
  title: string;
  message?: string;
}

interface ToastContextValue {
  notify: (severity: ToastSeverity, title: string, message?: string) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let counter = 0;

export function ToastProvider({ children }: {children: React.ReactNode;}) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (severity: ToastSeverity, title: string, message?: string) => {
      counter += 1;
      const toast: Toast = { id: counter, severity, title, message };
      setToasts((current) => [...current.slice(-2), toast]);
      window.setTimeout(() => dismiss(toast.id), 2000);
    },
    [dismiss]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      notify,
      success: (title, message) => notify('success', title, message),
      error: (title, message) => notify('error', title, message),
      warning: (title, message) => notify('warning', title, message),
      info: (title, message) => notify('info', title, message)
    }),
    [notify]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Snackbar
        open={toasts.length > 0}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={{ top: { xs: 80, sm: 24 } }}>
        
        <Stack spacing={1} sx={{ width: { xs: 'calc(100vw - 32px)', sm: 380 } }}>
          {toasts.map((toast) =>
          <Alert
            key={toast.id}
            severity={toast.severity}
            variant="filled"
            onClose={() => dismiss(toast.id)}
            sx={{ boxShadow: 3 }}>
            
              <AlertTitle sx={{ mb: toast.message ? 0.25 : 0, fontSize: '0.8125rem' }}>{toast.title}</AlertTitle>
              {toast.message}
            </Alert>
          )}
        </Stack>
      </Snackbar>
    </ToastContext.Provider>);

}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}