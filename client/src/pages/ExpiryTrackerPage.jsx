import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Sparkles, Clock, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { foodApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSpinner } from '../components/common/LoadingState';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';
import { DisclaimerBanner } from '../components/common/DisclaimerBanner';
import { formatDaysLabel, formatShortDate } from '../utils/constants';

const GROUPS = [
  { key: 'Expired', title: 'Past Recorded Date', description: 'Review carefully before deciding to discard or handle.' },
  { key: 'Expiring Today', title: 'Expiring Today', description: 'Items whose entered expiry date is today.' },
  { key: 'Expiring Soon', title: 'Expiring Within 3 Days', description: 'Great candidates to cook first.' },
  { key: 'Upcoming', title: 'Upcoming (4–7 Days)', description: 'Plan into meals this week.' },
  { key: 'Fresh', title: 'Fresh (8+ Days)', description: 'No immediate action required.' },
];

export function ExpiryTrackerPage() {
  const navigate = useNavigate();
  const { refreshUnreadCount } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await foodApi.list({ status: 'Active', sortBy: 'priority' });
      setItems(res.items || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleConsume = async (item) => {
    try {
      const res = await foodApi.consume(item._id);
      toast.success(res.message);
      loadData();
      refreshUnreadCount();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Analyzing expiry dates..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Expiry Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Items automatically classified by calendar date proximity and ranked by priority score.
          </p>
        </div>
        <button type="button" onClick={() => navigate('/recipes')} className="btn-primary">
          <Sparkles className="h-4 w-4" />
          Cook Expiring Items
        </button>
      </div>

      <DisclaimerBanner text="FRIDGELOG cannot determine whether food is safe to eat based only on its expiry date. Dates and storage conditions vary. Use this page as an inventory reminder and inspect items carefully." />

      {items.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No active pantry items to track"
          description="Add groceries in My Pantry with their expiry dates to see priority classifications here."
          action={
            <button type="button" onClick={() => navigate('/pantry')} className="btn-primary">
              <Plus className="h-4 w-4" />
              Go to My Pantry
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          {GROUPS.map((group) => {
            const groupItems = items.filter((i) => i.expiryStatus === group.key);
            if (groupItems.length === 0) return null;

            return (
              <section key={group.key} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        {group.title}
                      </h2>
                      <StatusBadge status={group.key} showDot={false} />
                      <span className="text-xs font-semibold text-slate-500 tabular-nums">
                        {groupItems.length}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{group.description}</p>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {groupItems.map((item) => (
                    <div key={item._id} className="card card-hover flex flex-col justify-between p-4">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate font-semibold text-slate-900 dark:text-white">
                              {item.productName}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {item.quantity} {item.unit} · {item.storageLocation}
                            </p>
                          </div>
                          <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            P{item.priorityScore}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between text-xs">
                          <span className="text-slate-500">
                            Recorded: <span className="font-medium text-slate-700 tabular-nums dark:text-slate-300">{formatShortDate(item.expiryDateString)}</span>
                          </span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {formatDaysLabel(item.daysRemaining, item.expiryStatus)}
                          </span>
                        </div>

                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full ${
                              group.key === 'Expired'
                                ? 'bg-red-500'
                                : group.key === 'Expiring Today'
                                ? 'bg-orange-500'
                                : group.key === 'Expiring Soon'
                                ? 'bg-amber-500'
                                : group.key === 'Upcoming'
                                ? 'bg-teal-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${item.priorityScore}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#F0F3F1] pt-3 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => handleConsume(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-forest-50 px-3 py-1.5 text-xs font-semibold text-forest-800 transition-colors hover:bg-forest-100 dark:bg-forest-950/60 dark:text-forest-300"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Consumed
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
