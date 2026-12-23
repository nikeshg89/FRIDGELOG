import { useEffect, useState, useCallback } from 'react';
import {
  Bell,
  CheckCheck,
  Trash2,
  AlertTriangle,
  Clock,
  Sparkles,
  Package,
  Check,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { notificationApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from '../components/common/LoadingState';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';

const TYPE_META = {
  expired: { label: 'Expired', icon: AlertTriangle, cls: 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400' },
  expiring_today: { label: 'Today', icon: Clock, cls: 'bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400' },
  expiring_soon: { label: 'Soon', icon: Clock, cls: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400' },
  low_stock: { label: 'Low Stock', icon: Package, cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  recipe_suggestion: { label: 'Recipe Idea', icon: Sparkles, cls: 'bg-forest-50 text-forest-700 dark:bg-forest-950/60 dark:text-forest-300' },
};

export function NotificationsPage() {
  const { setUnreadCount } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await notificationApi.list({ type: filter });
      setNotifications(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filter, setUnreadCount]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      const res = await notificationApi.markRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? res.notification : n)));
      setUnreadCount(res.unreadCount);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await notificationApi.remove(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      setUnreadCount(res.unreadCount);
      toast.success('Notification deleted.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Deduplicated expiry alerts, low-stock notices, and daily recipe suggestions.
          </p>
        </div>
        <button type="button" onClick={handleMarkAllRead} className="btn-secondary">
          <CheckCheck className="h-4 w-4" />
          Mark All Read
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'All', label: 'All' },
          { id: 'expired', label: 'Expired' },
          { id: 'expiring_today', label: 'Expiring Today' },
          { id: 'expiring_soon', label: 'Expiring Soon' },
          { id: 'low_stock', label: 'Low Stock' },
          { id: 'recipe_suggestion', label: 'Recipe Suggestions' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              filter === f.id
                ? 'bg-forest-700 text-white'
                : 'bg-white text-slate-600 ring-1 ring-[#E4E8E5] hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading notifications..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadNotifications} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="No notifications match this filter right now."
        />
      ) : (
        <div className="card divide-y divide-[#F0F3F1] overflow-hidden dark:divide-slate-800/80">
          {notifications.map((n) => {
            const meta = TYPE_META[n.type] || TYPE_META.low_stock;
            const Icon = meta.icon;
            return (
              <div
                key={n._id}
                className={`flex items-start gap-4 px-5 py-4 transition-colors ${
                  n.isRead ? 'bg-white dark:bg-[#111A16]' : 'bg-forest-50/40 dark:bg-forest-950/20'
                }`}
              >
                <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.cls}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {n.title}
                    </h3>
                    {!n.isRead && (
                      <span className="h-2 w-2 rounded-full bg-forest-600" title="Unread" />
                    )}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {meta.label}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{n.message}</p>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    {new Date(n.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n._id)}
                      title="Mark read"
                      className="rounded-lg p-1.5 text-forest-700 hover:bg-forest-50 dark:text-forest-400 dark:hover:bg-forest-950/40"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(n._id)}
                    title="Delete"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
