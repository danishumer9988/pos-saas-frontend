import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { AppNotification } from '../types/domain';

interface NotificationsContextValue {
  items: AppNotification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  reload: () => void;
  refresh: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  addNotification: (type: string, title: string, body: string) => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<AppNotification[]>([]);

  const addNotification = useCallback((type: string, title: string, body: string) => {
    const newNote: AppNotification = {
      id: 'notif-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      type: type as any,
      title,
      body,
      createdAt: new Date().toISOString(),
      read: false,
    };
    setItems((prev) => [newNote, ...prev]);
  }, []);

  const markRead = useCallback(async (id: string) => {
    setItems((current) => current.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllRead = useCallback(async () => {
    setItems((current) => current.map((n) => ({ ...n, read: true })));
  }, []);

  const value = useMemo<NotificationsContextValue>(
    () => ({
      items,
      unreadCount: items.filter((n) => !n.read).length,
      loading: false,
      error: null,
      reload: () => {},
      refresh: async () => {},
      markRead,
      markAllRead,
      addNotification,
    }),
    [items, markRead, markAllRead, addNotification]
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications(): NotificationsContextValue {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error('useNotifications must be used inside NotificationsProvider');
  return context;
}