import { useEffect, useState, useCallback } from 'react';
import { BarChart3, CheckCircle2, Trash2, Percent, Wallet } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { analyticsApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CHART_COLORS, formatCurrency } from '../utils/constants';
import { LoadingSpinner } from '../components/common/LoadingState';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';

const RANGES = [
  { id: '30d', label: 'Last 30 Days' },
  { id: '3m', label: '3 Months' },
  { id: '6m', label: '6 Months' },
  { id: '1y', label: '1 Year' },
  { id: 'all', label: 'All Time' },
];

export function AnalyticsPage() {
  const { user } = useAuth();
  const currency = user?.preferences?.currency || 'INR';
  const [range, setRange] = useState('6m');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summaryRes, setSummaryRes] = useState(null);
  const [monthlyRes, setMonthlyRes] = useState(null);
  const [catRes, setCatRes] = useState(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, m, c] = await Promise.all([
        analyticsApi.summary({ range }),
        analyticsApi.monthly({ range }),
        analyticsApi.categories({ range }),
      ]);
      setSummaryRes(s);
      setMonthlyRes(m);
      setCatRes(c);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const s = summaryRes?.summary || {};
  const monthly = monthlyRes?.monthly || [];
  const pantryDist = catRes?.pantryDistribution || [];
  const wasteByCat = catRes?.wasteByCategory || [];
  const hasAnyLogs = Boolean(summaryRes?.hasData);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Consumption, waste rates, and category distribution computed strictly from your real data.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl border border-[#DCE2DE] bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                range === r.id
                  ? 'bg-forest-700 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Calculating analytics..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAnalytics} />
      ) : (
        <>
          {/* Summary KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="card p-5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Consumed Qty
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {s.totalConsumedQuantity ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-400">{s.totalConsumedEvents ?? 0} events</p>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                <Trash2 className="h-4 w-4 text-red-600" /> Expired Qty
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {s.totalExpiredQuantity ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-400">{s.totalExpiredEvents ?? 0} events</p>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                <Percent className="h-4 w-4 text-amber-600" /> Waste Rate
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {s.wastePercentage !== null && s.wastePercentage !== undefined
                  ? `${s.wastePercentage}%`
                  : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-400">Expired vs total logged</p>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                <Wallet className="h-4 w-4 text-red-500" /> Value Wasted
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {s.estimatedExpenditureWasted !== null
                  ? formatCurrency(s.estimatedExpenditureWasted, currency)
                  : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-400">Only recorded prices</p>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                <Wallet className="h-4 w-4 text-forest-700 dark:text-forest-400" /> Est. Savings
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {s.estimatedSavings !== null
                  ? formatCurrency(s.estimatedSavings, currency)
                  : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-400">Consumed recorded value</p>
            </div>
          </div>

          {!hasAnyLogs && pantryDist.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="Insufficient data for analytics"
              description="Add pantry items and mark items as consumed to generate accurate charts without placeholder statistics."
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Monthly Consumed vs Expired */}
              <div className="card p-6">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Monthly Consumption vs Waste
                </h2>
                <p className="mb-4 text-xs text-slate-500">Event counts logged per month</p>
                {hasAnyLogs ? (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthly} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E6" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E4E8E5', fontSize: 12 }} />
                        <Legend />
                        <Bar dataKey="consumedCount" name="Consumed" fill="#14452F" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="expiredCount" name="Expired" fill="#DC2626" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-[#DCE2DE] text-sm text-slate-500 dark:border-slate-800">
                    No consumed or expired events logged in this range.
                  </div>
                )}
              </div>

              {/* Food Waste Trend (%) */}
              <div className="card p-6">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Food Waste Rate Trend (%)
                </h2>
                <p className="mb-4 text-xs text-slate-500">Percentage of monthly logged events that expired</p>
                {hasAnyLogs ? (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={monthly} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E6" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E4E8E5', fontSize: 12 }} />
                        <Line type="monotone" dataKey="wasteRate" name="Waste %" stroke="#B45309" strokeWidth={2.5} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-[#DCE2DE] text-sm text-slate-500 dark:border-slate-800">
                    Insufficient trend data for the selected date range.
                  </div>
                )}
              </div>

              {/* Waste by Category */}
              <div className="card p-6">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Expired vs Consumed by Category
                </h2>
                <p className="mb-4 text-xs text-slate-500">Identify categories contributing most to waste</p>
                {wasteByCat.length > 0 ? (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={wasteByCat} layout="vertical" margin={{ top: 8, right: 16, left: 16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E6" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis type="category" dataKey="category" width={95} tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E4E8E5', fontSize: 12 }} />
                        <Legend />
                        <Bar dataKey="consumedCount" name="Consumed" fill="#2E7D57" radius={[0, 4, 4, 0]} />
                        <Bar dataKey="expiredCount" name="Expired" fill="#DC2626" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-[#DCE2DE] text-sm text-slate-500 dark:border-slate-800">
                    No category waste logs yet.
                  </div>
                )}
              </div>

              {/* Pantry Category Distribution */}
              <div className="card p-6">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Pantry Category Distribution
                </h2>
                <p className="mb-4 text-xs text-slate-500">Active items currently stored in your pantry</p>
                {pantryDist.length > 0 ? (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pantryDist}
                          dataKey="count"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={95}
                          paddingAngle={2}
                        >
                          {pantryDist.map((_, idx) => (
                            <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E4E8E5', fontSize: 12 }} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-[#DCE2DE] text-sm text-slate-500 dark:border-slate-800">
                    Add items to your pantry to see category distribution.
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
