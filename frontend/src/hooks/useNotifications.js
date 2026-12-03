import { useCallback, useEffect, useState } from 'react';
import { notificationsApi } from '../services';

export function useNotifications(enabled = true) {
  const [state, setState] = useState({ items: [], unreadCount: 0 });

  const load = useCallback(async () => {
    try { const d = await notificationsApi.list({ limit: 6 }); setState({ items: d.items, unreadCount: d.unreadCount }); } catch { /* keep previous */ }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    load();
    const t = setInterval(load, 60000); // light polling keeps the badge fresh
    return () => clearInterval(t);
  }, [enabled, load]);

  const markRead = async (n) => {
    if (n.isRead) return;
    setState((s) => ({ items: s.items.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)), unreadCount: Math.max(0, s.unreadCount - 1) }));
    try { await notificationsApi.markRead(n.id); } catch { load(); }
  };
  const markAll = async () => {
    setState((s) => ({ items: s.items.map((x) => ({ ...x, isRead: true })), unreadCount: 0 }));
    try { await notificationsApi.markAllRead(); } catch { load(); }
  };
  return { ...state, markRead, markAll, reload: load };
}
