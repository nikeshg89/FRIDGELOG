import { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  ShoppingCart,
  Search,
  Trash2,
  Check,
  Pencil,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { shoppingApi, foodApi, getErrorMessage } from '../services/api';
import { FOOD_CATEGORIES, UNITS } from '../utils/constants';
import { LoadingSpinner } from '../components/common/LoadingState';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';

export function ShoppingListPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    itemName: '',
    quantity: 1,
    unit: 'pcs',
    category: 'Vegetables',
    notes: '',
  });

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await shoppingApi.list({ search, category, status });
      setItems(res.items || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, category, status]);

  useEffect(() => {
    const t = setTimeout(loadList, 150);
    return () => clearTimeout(t);
  }, [loadList]);

  const openAdd = () => {
    setEditing(null);
    setForm({ itemName: '', quantity: 1, unit: 'pcs', category: 'Vegetables', notes: '' });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      itemName: item.itemName,
      quantity: item.quantity,
      unit: item.unit,
      category: item.category,
      notes: item.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.itemName.trim()) {
      toast.error('Please enter an item name.');
      return;
    }
    try {
      const payload = { ...form, quantity: Number(form.quantity) || 1 };
      const res = editing
        ? await shoppingApi.update(editing._id, payload)
        : await shoppingApi.create(payload);
      toast.success(res.message);
      setModalOpen(false);
      loadList();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleToggle = async (item) => {
    try {
      await shoppingApi.togglePurchase(item._id);
      loadList();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (item) => {
    try {
      await shoppingApi.remove(item._id);
      toast.success(`${item.itemName} removed.`);
      loadList();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleImportLowStock = async () => {
    try {
      const res = await foodApi.list({ status: 'Active' });
      const lowItems = (res.items || []).filter((i) => i.isLowStock);
      if (lowItems.length === 0) {
        toast('No low-stock pantry items found.', { icon: 'ℹ️' });
        return;
      }
      const existingNames = new Set(items.map((i) => i.itemName.toLowerCase()));
      const toAdd = lowItems.filter((l) => !existingNames.has(l.productName.toLowerCase()));
      if (toAdd.length === 0) {
        toast('All low-stock items are already on your shopping list.', { icon: 'ℹ️' });
        return;
      }
      await Promise.all(
        toAdd.map((item) =>
          shoppingApi.create({
            itemName: item.productName,
            quantity: 1,
            unit: item.unit,
            category: item.category,
            source: 'low_stock',
          })
        )
      );
      toast.success(`Added ${toAdd.length} low-stock item(s).`);
      loadList();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const pendingCount = items.filter((i) => !i.isPurchased).length;
  const purchasedCount = items.filter((i) => i.isPurchased).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Shopping List
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {pendingCount} pending · {purchasedCount} purchased
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleImportLowStock} className="btn-secondary">
            <Sparkles className="h-4 w-4 text-forest-700 dark:text-forest-400" />
            Add Low-Stock Items
          </button>
          <button type="button" onClick={openAdd} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Item
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shopping list..."
            className="input pl-10"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input">
          <option value="All">All Categories</option>
          {FOOD_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input">
          <option value="All">All Statuses</option>
          <option value="Pending">Pending Only</option>
          <option value="Purchased">Purchased Only</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading shopping list..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadList} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="Your shopping list is empty"
          description="Add groceries manually, import low-stock items, or send missing recipe ingredients here."
          action={
            <button type="button" onClick={openAdd} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add First Item
            </button>
          }
        />
      ) : (
        <div className="card divide-y divide-[#F0F3F1] overflow-hidden dark:divide-slate-800/80">
          {items.map((item) => (
            <div
              key={item._id}
              className={`flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-900/40 ${
                item.isPurchased ? 'opacity-65' : ''
              }`}
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => handleToggle(item)}
                  aria-label={item.isPurchased ? 'Mark unpurchased' : 'Mark purchased'}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    item.isPurchased
                      ? 'border-forest-700 bg-forest-700 text-white'
                      : 'border-slate-300 bg-white hover:border-forest-600 dark:border-slate-600 dark:bg-slate-900'
                  }`}
                >
                  {item.isPurchased && <Check className="h-3.5 w-3.5" />}
                </button>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-medium text-slate-900 dark:text-white ${
                        item.isPurchased ? 'line-through text-slate-500' : ''
                      }`}
                    >
                      {item.itemName}
                    </span>
                    {item.source === 'recipe' && (
                      <span className="rounded-full bg-forest-50 px-2 py-0.5 text-[10px] font-semibold text-forest-700 dark:bg-forest-950/60 dark:text-forest-300">
                        Recipe
                      </span>
                    )}
                    {item.source === 'low_stock' && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        Low stock
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {item.quantity} {item.unit} · {item.category}
                    {item.notes ? ` · ${item.notes}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Shopping Item' : 'Add Shopping Item'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Item Name *</label>
            <input
              value={form.itemName}
              onChange={(e) => setForm((f) => ({ ...f, itemName: e.target.value }))}
              placeholder="e.g. Coriander Leaves"
              className="input"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Quantity</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={form.quantity}
                onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
                className="input tabular-nums"
              />
            </div>
            <div>
              <label className="label">Unit</label>
              <select
                value={form.unit}
                onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                className="input"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="input"
            >
              {FOOD_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Notes (Optional)</label>
            <input
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="e.g. Prefer organic or specific brand"
              className="input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editing ? 'Save Changes' : 'Add to List'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
