import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Leaf,
  Clock,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  Wallet,
  Plus,
  Sparkles,
  ShoppingCart,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { dashboardApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { SkeletonCard } from '../components/common/LoadingState';
import { ErrorState } from '../components/common/ErrorState';
import { StatusBadge } from '../components/common/StatusBadge';
import { DisclaimerBanner } from '../components/common/DisclaimerBanner';
import { EmptyState } from '../components/common/EmptyState';
import { FoodItemModal } from '../components/pantry/FoodItemModal';
import { formatCurrency, formatDaysLabel, formatShortDate } from '../utils/constants';

function StatCard({ label, value, hint, icon: Icon, tone = 'forest' }) {
  const toneMap = {
    forest: 'bg-forest-50 text-forest-700 dark:bg-forest-950/60 dark:text-forest-300',
    emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    red: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    teal: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
  };

  return (
    <div className="card card-hover p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {value}
          </p>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneMap[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {hint && (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      )}
    </div>
  );
}

export function DashboardPage() {
  const { user, setUnreadCount } = useAuth();
  const navigate = useNavigate();
  const currency = user?.preferences?.currency || 'INR';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [expiryData, setExpiryData] = useState(null);
  const [recentItems, setRecentItems] = useState([]);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, expRes, recRes] = await Promise.all([
        dashboardApi.summary(),
        dashboardApi.expiry(),
        dashboardApi.recent(),
      ]);
      setSummaryData(sumRes);
      setExpiryData(expRes.expiry);
      setRecentItems(recRes.items || []);
      if (typeof sumRes.summary?.unreadNotifications === 'number') {
        setUnreadCount(sumRes.summary.unreadNotifications);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [setUnreadCount]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadDashboard} />;
  }

  const s = summaryData?.summary || {};
  const monthly = summaryData?.monthlyAnalytics || [];
  const counts = expiryData?.counts || { expired: 0, today: 0, within3Days: 0, within7Days: 0 };
  const timeline = expiryData?.timeline || [];
  const hasMonthlyLogs = monthly.some((m) => m.consumed > 0 || m.expired > 0);
  const hasUpcomingTimeline = timeline.some((t) => t.count > 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Live overview of your pantry inventory, upcoming expiry reminders, and waste trends.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => navigate('/recipes')} className="btn-secondary">
            <Sparkles className="h-4 w-4 text-forest-700 dark:text-forest-400" />
            Generate Recipe
          </button>
          <button type="button" onClick={() => setAddModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Food Item
          </button>
        </div>
      </div>

      {/* A. Live Overview Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Pantry Items"
          value={s.totalItems ?? 0}
          hint="Active tracked items"
          icon={Package}
          tone="forest"
        />
        <StatCard
          label="Fresh Items"
          value={s.freshItems ?? 0}
          hint="More than 7 days remaining"
          icon={Leaf}
          tone="emerald"
        />
        <StatCard
          label="Expiring Soon"
          value={s.expiringSoon ?? 0}
          hint={`${s.expiringToday ?? 0} due today · within 3 days`}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Expired Items"
          value={s.expiredItems ?? 0}
          hint="Past user-entered expiry date"
          icon={AlertTriangle}
          tone="red"
        />
        <StatCard
          label="Consumed Items"
          value={s.consumedItems ?? 0}
          hint="Marked consumed in pantry"
          icon={CheckCircle2}
          tone="teal"
        />
        <StatCard
          label="Estimated Food Waste"
          value={`${s.estimatedFoodWaste ?? 0} units`}
          hint="Sum of logged expired quantities"
          icon={Trash2}
          tone="red"
        />
        <StatCard
          label="Monthly Waste Reduction"
          value={
            s.monthlyWasteReduction !== null && s.monthlyWasteReduction !== undefined
              ? `${s.monthlyWasteReduction > 0 ? '+' : ''}${s.monthlyWasteReduction}%`
              : 'Insufficient data'
          }
          hint={
            s.monthlyWasteReduction !== null
              ? 'Compared to last month'
              : 'Needs prior-month expired logs'
          }
          icon={TrendingDown}
          tone="slate"
        />
        <StatCard
          label="Total Money Saved"
          value={s.totalMoneySaved !== null ? formatCurrency(s.totalMoneySaved, currency) : 'No price data'}
          hint={
            s.totalMoneySaved !== null
              ? 'Based on recorded purchase prices'
              : 'Add optional prices when logging food'
          }
          icon={Wallet}
          tone="emerald"
        />
      </section>

      {/* B. Expiry Overview Buckets */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Expired', count: counts.expired, status: 'Expired', sub: 'Inspect carefully' },
          { label: 'Expiring Today', count: counts.today, status: 'Expiring Today', sub: 'Prioritize today' },
          { label: 'Within 3 Days', count: counts.within3Days, status: 'Expiring Soon', sub: 'Plan meals soon' },
          { label: 'Within 7 Days', count: counts.within7Days, status: 'Upcoming', sub: 'Upcoming week' },
        ].map((bucket) => (
          <button
            key={bucket.label}
            type="button"
            onClick={() => navigate('/expiry')}
            className="card card-hover flex items-center justify-between p-4 text-left"
          >
            <div>
              <StatusBadge status={bucket.status} />
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                {bucket.count}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{bucket.sub}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </button>
        ))}
      </section>

      {/* D & E. Charts */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Expiry Timeline */}
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                14-Day Expiry Timeline
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Distribution of active items by recorded expiry date
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/expiry')}
              className="text-xs font-semibold text-forest-700 hover:underline dark:text-forest-400"
            >
              View Tracker
            </button>
          </div>
          {hasUpcomingTimeline ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={timeline} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E6" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #E4E8E5',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" name="Items Expiring" fill="#14452F" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#DCE2DE] text-sm text-slate-500 dark:border-slate-800">
              No items scheduled to expire in the next 14 days.
            </div>
          )}
        </div>

        {/* Monthly Food Waste Analytics */}
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Monthly Consumption vs Expired
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real logged events over the last 6 months
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/analytics')}
              className="text-xs font-semibold text-forest-700 hover:underline dark:text-forest-400"
            >
              Full Analytics
            </button>
          </div>
          {hasMonthlyLogs ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E6" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #E4E8E5',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="consumed" name="Consumed" fill="#2E7D57" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expired" name="Expired" fill="#DC2626" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#DCE2DE] px-6 text-center text-sm text-slate-500 dark:border-slate-800">
              Mark items as consumed or track expiry dates to populate monthly analytics.
            </div>
          )}
        </div>
      </section>

      {/* C. Recent Pantry Summary + F. Quick Actions */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Recently Added Products
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest entries in your pantry
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/pantry')}
              className="text-xs font-semibold text-forest-700 hover:underline dark:text-forest-400"
            >
              Open Pantry
            </button>
          </div>

          {recentItems.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Your pantry is empty"
              description="Add groceries with their expiry dates to unlock expiry alerts, AI recipes, and waste analytics."
              action={
                <button type="button" onClick={() => setAddModalOpen(true)} className="btn-primary">
                  <Plus className="h-4 w-4" />
                  Add First Item
                </button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#EBF0ED] text-xs font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                    <th className="pb-3 pr-4">Product</th>
                    <th className="pb-3 pr-4">Quantity</th>
                    <th className="pb-3 pr-4">Expiry Date</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F4F2] dark:divide-slate-800/70">
                  {recentItems.map((item) => (
                    <tr
                      key={item._id}
                      onClick={() => navigate('/pantry')}
                      className="cursor-pointer transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                    >
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-900 dark:text-white">
                          {item.productName}
                        </div>
                        <div className="text-xs text-slate-500">{item.category} · {item.storageLocation}</div>
                      </td>
                      <td className="py-3 pr-4 text-slate-700 tabular-nums dark:text-slate-300">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="text-slate-700 tabular-nums dark:text-slate-300">
                          {formatShortDate(item.expiryDateString)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {formatDaysLabel(item.daysRemaining, item.expiryStatus)}
                        </div>
                      </td>
                      <td className="py-3">
                        <StatusBadge status={item.expiryStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="card flex flex-col justify-between p-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Quick Actions
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Jump straight to common workflows
            </p>
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="flex w-full items-center gap-3 rounded-xl border border-[#E4E8E5] p-3.5 text-left transition-all hover:border-forest-300 hover:bg-forest-50/60 dark:border-slate-800 dark:hover:border-forest-800 dark:hover:bg-forest-950/30"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest-700 text-white">
                  <Plus className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">Add food item</div>
                  <div className="text-xs text-slate-500">Manual entry or barcode lookup</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => navigate('/recipes')}
                className="flex w-full items-center gap-3 rounded-xl border border-[#E4E8E5] p-3.5 text-left transition-all hover:border-forest-300 hover:bg-forest-50/60 dark:border-slate-800 dark:hover:border-forest-800 dark:hover:bg-forest-950/30"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">Generate recipe</div>
                  <div className="text-xs text-slate-500">Prioritize expiring ingredients</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => navigate('/expiry')}
                className="flex w-full items-center gap-3 rounded-xl border border-[#E4E8E5] p-3.5 text-left transition-all hover:border-forest-300 hover:bg-forest-50/60 dark:border-slate-800 dark:hover:border-forest-800 dark:hover:bg-forest-950/30"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-600 text-white">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">View expiry tracker</div>
                  <div className="text-xs text-slate-500">Sort by urgency &amp; priority score</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => navigate('/shopping')}
                className="flex w-full items-center gap-3 rounded-xl border border-[#E4E8E5] p-3.5 text-left transition-all hover:border-forest-300 hover:bg-forest-50/60 dark:border-slate-800 dark:hover:border-forest-800 dark:hover:bg-forest-950/30"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-white dark:bg-slate-700">
                  <ShoppingCart className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">Create shopping list</div>
                  <div className="text-xs text-slate-500">Track groceries &amp; missing items</div>
                </div>
              </button>
            </div>
          </div>

          <div className="mt-5">
            <DisclaimerBanner compact text={summaryData?.disclaimer || 'Inventory reminders are based on entered dates and do not determine food safety.'} />
          </div>
        </div>
      </section>

      <FoodItemModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSaved={loadDashboard}
      />
    </div>
  );
}
