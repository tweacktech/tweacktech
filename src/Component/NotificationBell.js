import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  CalendarDays,
  CheckCheck,
  ClipboardList,
  CreditCard,
  MessageCircle,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import { getErrorMessage } from '../lib/apiError';

const unwrap = (res) =>
  res?.data && res.data.data !== undefined ? res.data.data : res?.data;

const TYPE_STYLE = {
  SYSTEM: { icon: Bell, tone: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  PAYMENT: { icon: CreditCard, tone: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' },
  CERTIFICATE: { icon: Award, tone: 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400' },
  ASSIGNMENT: { icon: ClipboardList, tone: 'bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400' },
  SESSION: { icon: CalendarDays, tone: 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400' },
  CHAT: { icon: MessageCircle, tone: 'bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400' },
  ACCOUNT: { icon: Settings, tone: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
};

const timeAgo = (value) => {
  if (!value) return '';
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Date(value).toLocaleDateString();
};

/** In-app notification inbox with a live unread badge. */
const NotificationBell = () => {
  const { api, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const rootRef = useRef(null);

  const load = useCallback(
    async (silent = false) => {
      if (!isAuthenticated) return;
      if (!silent) setLoading(true);
      try {
        const [listRes, countRes] = await Promise.all([
          api.get('/notifications?limit=8').catch(() => null),
          api.get('/notifications/unread-count').catch(() => null),
        ]);
        const list = unwrap(listRes);
        const count = unwrap(countRes);
        if (Array.isArray(list?.notifications)) setItems(list.notifications);
        if (typeof list?.unread === 'number') setUnread(list.unread);
        else if (typeof count?.count === 'number') setUnread(count.count);
        setError('');
      } catch (err) {
        setError(getErrorMessage(err, 'Could not load notifications.'));
      } finally {
        setLoading(false);
      }
    },
    [api, isAuthenticated],
  );

  useEffect(() => {
    load();
    const timer = setInterval(() => load(true), 30_000);
    const onEvent = () => load(true);
    window.addEventListener('tweack:notification', onEvent);
    return () => {
      clearInterval(timer);
      window.removeEventListener('tweack:notification', onEvent);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const markRead = async (item, event) => {
    event?.stopPropagation();
    if (!item?.id || item.readAt) {
      if (item?.link) navigate(item.link);
      setOpen(false);
      return;
    }
    try {
      await api.patch(`/notifications/${item.id}/read`);
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, readAt: new Date().toISOString() } : row)),
      );
      setUnread((value) => Math.max(0, value - 1));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not mark this as read.'));
    }
    if (item.link) {
      navigate(item.link);
      setOpen(false);
    }
  };

  const markAll = async () => {
    try {
      await api.patch('/notifications/read-all');
      setItems((prev) =>
        prev.map((row) => ({ ...row, readAt: row.readAt || new Date().toISOString() })),
      );
      setUnread(0);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update notifications.'));
    }
  };

  const deleteOne = async (item, event) => {
    event?.stopPropagation();
    try {
      await api.delete(`/notifications/${item.id}`);
      setItems((prev) => prev.filter((row) => row.id !== item.id));
      if (!item.readAt) setUnread((value) => Math.max(0, value - 1));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete that notification.'));
    }
  };

  const clearAll = async () => {
    if (!window.confirm('Delete all of your notifications? This cannot be undone.')) return;
    try {
      await api.delete('/notifications');
      setItems([]);
      setUnread(0);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not clear notifications.'));
    }
  };

  if (!isAuthenticated) return null;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-red-800"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 grid min-w-[16px] place-items-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="scale-in absolute right-0 z-[60] mt-2 w-[calc(100vw-1.5rem)] max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:w-96"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Notifications</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {unread > 0 ? `${unread} unread` : 'You are all caught up'}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {unread > 0 && (
                <button
                  type="button"
                  onClick={markAll}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Mark all
                </button>
              )}
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  title="Delete all notifications"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Clear all</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close notifications"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {error && (
            <p className="border-b border-red-100 bg-red-50 px-4 py-2 text-[11px] text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="max-h-[60vh] overflow-y-auto">
            {loading && items.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-slate-400">Loading…</p>
            ) : items.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Bell className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  No notifications yet
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Updates about payments, lessons and live classes will appear here.
                </p>
              </div>
            ) : (
              items.map((item) => {
                const meta = TYPE_STYLE[item.type] || TYPE_STYLE.SYSTEM;
                const Icon = meta.icon;
                const isUnread = !item.readAt;
                return (
                  <div
                    key={item.id}
                    className={`group flex items-start gap-1 border-b border-slate-100 px-4 py-3 transition last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60 ${
                      isUnread ? 'bg-red-50/60 dark:bg-red-950/20' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(event) => markRead(item, event)}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${meta.tone}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            {item.title}
                          </span>
                          {isUnread && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-600" />}
                        </span>
                        {item.body && (
                          <span className="mt-0.5 line-clamp-2 block text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                            {item.body}
                          </span>
                        )}
                        <span className="mt-1 block text-[10px] text-slate-400">
                          {timeAgo(item.createdAt)}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(event) => deleteOne(item, event)}
                      className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      aria-label={`Delete ${item.title}`}
                      title="Delete notification"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-slate-100 px-4 py-2.5 text-center text-[11px] font-bold text-red-600 hover:bg-slate-50 dark:border-slate-800 dark:text-red-400 dark:hover:bg-slate-800/60"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
