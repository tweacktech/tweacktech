import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  CalendarDays,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  MessageCircle,
  Settings,
  Trash2,
} from 'lucide-react';
import Navbar from '../Component/Navbar';
import Footer from '../Component/Footer';
import Breadcrumbs from '../Component/Breadcrumbs';
import { useAuth } from '../AuthContext';
import { useSeo } from '../Component/useSeo';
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

const formatTime = (value) => {
  if (!value) return '';
  try {
    return new Date(value).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
};

const Notifications = () => {
  const { api } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [unread, setUnread] = useState(0);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useSeo({
    title: 'Notifications | TweackTech',
    description: 'Your TweackTech notifications for courses, payments, assignments and live classes.',
    url: '/notifications',
  });

  const load = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const query = new URLSearchParams({ page: String(page), limit: '20' });
        if (filter === 'unread') query.set('unreadOnly', 'true');
        const res = await api.get(`/notifications?${query.toString()}`);
        const data = unwrap(res) || {};
        setItems(Array.isArray(data.notifications) ? data.notifications : []);
        setUnread(typeof data.unread === 'number' ? data.unread : 0);
        setMeta(data.meta || { page, totalPages: 1, total: 0 });
        setError('');
      } catch (err) {
        setError(getErrorMessage(err, 'Could not load notifications.'));
      } finally {
        setLoading(false);
      }
    },
    [api, filter],
  );

  useEffect(() => {
    load(1);
    const onEvent = () => load(1);
    window.addEventListener('tweack:notification', onEvent);
    return () => window.removeEventListener('tweack:notification', onEvent);
  }, [load]);

  const open = async (item) => {
    if (!item.readAt) {
      try {
        await api.patch(`/notifications/${item.id}/read`);
        setItems((prev) =>
          prev.map((row) =>
            row.id === item.id ? { ...row, readAt: new Date().toISOString() } : row,
          ),
        );
        setUnread((value) => Math.max(0, value - 1));
      } catch (err) {
        setError(getErrorMessage(err, 'Could not mark this as read.'));
      }
    }
    if (item.link) navigate(item.link);
  };

  const markAll = async () => {
    try {
      await api.patch('/notifications/read-all');
      setItems((prev) =>
        prev.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })),
      );
      setUnread(0);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update notifications.'));
    }
  };

  const deleteOne = async (id, wasUnread) => {
    try {
      await api.delete(`/notifications/${id}`);
      setItems((prev) => prev.filter((item) => item.id !== id));
      if (wasUnread) setUnread((value) => Math.max(0, value - 1));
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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <main className="container-page py-6 sm:py-8">
        <Breadcrumbs items={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Notifications' }]} />

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="section-eyebrow">
              <Bell className="h-3.5 w-3.5" /> Inbox
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Notifications
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {unread > 0 ? `${unread} unread update${unread === 1 ? '' : 's'}.` : 'You are all caught up.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 self-start">
            {unread > 0 && (
              <button type="button" onClick={markAll} className="btn-secondary">
                <CheckCheck className="h-4 w-4" /> Mark all as read
              </button>
            )}
            {items.length > 0 && (
              <button type="button" onClick={clearAll} className="btn-secondary !text-red-600">
                <Trash2 className="h-4 w-4" /> Clear all
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 flex gap-2 border-b border-slate-200 dark:border-slate-800">
          {[
            { id: 'all', label: 'All' },
            { id: 'unread', label: `Unread${unread > 0 ? ` (${unread})` : ''}` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                filter === tab.id
                  ? 'border-red-600 text-red-600 dark:border-red-500 dark:text-red-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        )}

        <div className="mt-5 space-y-2">
          {loading ? (
            <div className="card p-10 text-center text-sm text-slate-400">Loading…</div>
          ) : items.length === 0 ? (
            <div className="card flex flex-col items-center gap-3 p-10 text-center">
              <Bell className="h-12 w-12 text-slate-300 dark:text-slate-600" />
              <h2 className="font-semibold text-slate-900 dark:text-white">Nothing here yet</h2>
              <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">
                {filter === 'unread'
                  ? 'You have no unread notifications.'
                  : 'Course, payment and class updates will appear here.'}
              </p>
              <Link to="/courses" className="btn-primary mt-2">
                Browse courses
              </Link>
            </div>
          ) : (
            items.map((item) => {
              const metaStyle = TYPE_STYLE[item.type] || TYPE_STYLE.SYSTEM;
              const Icon = metaStyle.icon;
              return (
                <div
                  key={item.id}
                  className={`card flex items-start gap-2 p-4 transition hover:border-red-300 dark:hover:border-red-800 ${
                    item.readAt ? '' : 'border-red-200 bg-red-50/50 dark:border-red-900/60 dark:bg-red-950/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => open(item)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${metaStyle.tone}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">{item.title}</span>
                        {!item.readAt && <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">New</span>}
                      </span>
                      {item.body && (
                        <span className="mt-1 block text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                          {item.body}
                        </span>
                      )}
                      <span className="mt-2 block text-[11px] text-slate-400">{formatTime(item.createdAt)}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteOne(item.id, !item.readAt)}
                    className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    aria-label={`Delete ${item.title}`}
                    title="Delete notification"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {meta.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={meta.page <= 1}
              onClick={() => load(meta.page - 1)}
              className="btn-secondary disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <span className="text-xs text-slate-500">
              Page {meta.page} of {meta.totalPages}
            </span>
            <button
              type="button"
              disabled={meta.page >= meta.totalPages}
              onClick={() => load(meta.page + 1)}
              className="btn-secondary disabled:opacity-40"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Notifications;
