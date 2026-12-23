import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Refrigerator,
  CheckCircle2,
  Pencil,
  Trash2,
  Eye,
  Minus,
  ShoppingCart,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { foodApi, shoppingApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  FOOD_CATEGORIES,
  STORAGE_LOCATIONS,
  formatCurrency,
  formatDaysLabel,
  formatShortDate,
} from '../utils/constants';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingSpinner } from '../components/common/LoadingState';
import { ErrorState } from '../components/common/ErrorState';
import { DisclaimerBanner } from '../components/common/DisclaimerBanner';
import { FoodItemModal } from '../components/pantry/FoodItemModal';
import { FoodDetailModal } from '../components/pantry/FoodDetailModal';

const STATUS_FILTERS = [
  'All',
  'Active',
  'Expired',
  'Expiring Today',
  'Expiring Soon',
  'Upcoming',
  'Fresh',
  'Consumed',
];

export function PantryPage() {
  const { user, refreshUnreadCount } = useAuth();
  const currency = user?.preferences?.currency || 'INR';
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const [storageLocation, setStorageLocation] = useState('All');
  const [sortBy, setSortBy] = useState('priority');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [detailItem, setDetailItem] = useState(null);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null && q !== search) {
      setSearch(q);
    }
  }, [searchParams]);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await foodApi.list({ search, category, status, storageLocation, sortBy });
      setItems(res.items || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load pantry items.'));
    } finally {
      setLoading(false);
    }
  }, [search, category, status, storageLocation, sortBy]);

  useEffect(() => {
    const timer = setTimeout(loadItems, 180);
    return () => clearTimeout(timer);
  }, [loadItems]);

  const handleDelete = async (item) => {
    if (!window.confirm(`Remove "${item.productName}" from your pantry?`)) return;
    try {
      await foodApi.remove(item._id);
      toast.success(`${item.productName} removed.`);
      loadItems();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleConsume = async (item) => {
    try {
      const res = await foodApi.consume(item._id);
      toast.success(res.message);
      loadItems();
      refreshUnreadCount();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleAdjustQuantity = async (item, delta) => {
    const nextQty = Number((item.quantity + delta).toFixed(2));
    if (nextQty <= 0) {
      return handleConsume(item);
    }
    try {
      await foodApi.update(item._id, { quantity: nextQty });
      loadItems();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleAddToShopping = async (item) => {
    try {
      await shoppingApi.create({
        itemName: item.productName,
        quantity: 1,
        unit: item.unit,
        category: item.category,
        source: item.isLowStock ? 'low_stock' : 'manual',
      });
      toast.success(`${item.productName} added to shopping list.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            My Pantry
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage food inventory, adjust quantities, track prices, and monitor priority scores.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          Add Food Item
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="card space-y-3 p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="relative xl:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (!e.target.value && searchParams.has('search')) {
                  searchParams.delete('search');
                  setSearchParams(searchParams, { replace: true });
                }
              }}
              placeholder="Search products, notes, or barcode..."
              className="input pl-10"
            />
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input">
            <option value="All">All Categories</option>
            {FOOD_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select value={storageLocation} onChange={(e) => setStorageLocation(e.target.value)} className="input">
            <option value="All">All Storage</option>
            {STORAGE_LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>{loc}</option>
            ))}
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input">
            <option value="priority">Sort: Priority Score</option>
            <option value="expiry_asc">Sort: Expiry (Soonest)</option>
            <option value="expiry_desc">Sort: Expiry (Latest)</option>
            <option value="name_asc">Sort: Name (A–Z)</option>
            <option value="newest">Sort: Recently Added</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                status === s
                  ? 'bg-forest-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <DisclaimerBanner
        compact
        text="Expiry classifications are inventory reminders based solely on the dates you entered — always check product condition and storage guidance."
      />

      {loading ? (
        <LoadingSpinner label="Loading your pantry..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadItems} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Refrigerator}
          title="No matching pantry items"
          description="Try clearing filters or add a new food product to start tracking expiry reminders."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setModalOpen(true);
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Add Food Item
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#EBF0ED] bg-[#FAFBF9] text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-4 py-3.5">Quantity</th>
                  <th className="px-4 py-3.5">Expiry Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Priority</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3F1] dark:divide-slate-800/70">
                {items.map((item) => (
                  <tr
                    key={item._id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-900/40"
                  >
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => setDetailItem(item)}
                        className="text-left"
                      >
                        <div className="flex items-center gap-2 font-semibold text-slate-900 hover:text-forest-700 dark:text-white dark:hover:text-forest-400">
                          <span>{item.productName}</span>
                          {item.isLowStock && item.expiryStatus !== 'Consumed' && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                              Low
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          {item.category} · {item.storageLocation}
                        </div>
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      {item.expiryStatus !== 'Consumed' ? (
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1E6E3] bg-white px-1.5 py-1 dark:border-slate-700 dark:bg-slate-900">
                          <button
                            type="button"
                            onClick={() => handleAdjustQuantity(item, -1)}
                            title="Decrease quantity"
                            className="rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[54px] text-center text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                            {item.quantity} {item.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAdjustQuantity(item, 1)}
                            title="Increase quantity"
                            className="rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {item.consumedQuantity || 0} {item.unit} used
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800 tabular-nums dark:text-slate-200">
                        {formatShortDate(item.expiryDateString)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {formatDaysLabel(item.daysRemaining, item.expiryStatus)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={item.expiryStatus} />
                    </td>
                    <td className="px-4 py-3.5">
                      {item.expiryStatus === 'Consumed' ? (
                        <span className="text-xs text-slate-400">—</span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div
                              className={`h-full rounded-full ${
                                item.priorityScore >= 75
                                  ? 'bg-red-500'
                                  : item.priorityScore >= 50
                                  ? 'bg-amber-500'
                                  : 'bg-forest-600'
                              }`}
                              style={{ width: `${item.priorityScore}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                            {item.priorityScore}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-600 tabular-nums dark:text-slate-300">
                      {item.purchasePrice !== null && item.purchasePrice !== undefined
                        ? formatCurrency(item.purchasePrice, currency)
                        : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailItem(item)}
                          title="View details"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {item.expiryStatus !== 'Consumed' && (
                          <button
                            type="button"
                            onClick={() => handleConsume(item)}
                            title="Mark consumed"
                            className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleAddToShopping(item)}
                          title="Add to shopping list"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-forest-700 dark:hover:bg-slate-800"
                        >
                          <ShoppingCart className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(item);
                            setModalOpen(true);
                          }}
                          title="Edit item"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          title="Delete item"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#EBF0ED] bg-[#FAFBF9] px-5 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/40">
            Showing {items.length} item{items.length === 1 ? '' : 's'}
          </div>
        </div>
      )}

      <FoodItemModal
        open={modalOpen}
        editingItem={editingItem}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onSaved={() => {
          loadItems();
          refreshUnreadCount();
        }}
      />

      <FoodDetailModal
        item={detailItem}
        open={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        currency={currency}
        onEdit={(item) => {
          setEditingItem(item);
          setModalOpen(true);
        }}
        onConsume={handleConsume}
        onDelete={handleDelete}
      />
    </div>
  );
}
