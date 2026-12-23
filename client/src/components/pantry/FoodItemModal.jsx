import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Barcode, Search, Loader2, AlertTriangle, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from '../common/Modal';
import {
  FOOD_CATEGORIES,
  STORAGE_LOCATIONS,
  UNITS,
  getTodayInputValue,
} from '../../utils/constants';
import { foodApi, productApi, getErrorMessage } from '../../services/api';

const formSchema = z.object({
  productName: z.string().trim().min(1, 'Product name is required').max(120),
  category: z.enum(FOOD_CATEGORIES),
  quantity: z.coerce.number().positive('Quantity must be greater than zero'),
  unit: z.enum(UNITS),
  purchaseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid purchase date'),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid expiry date'),
  storageLocation: z.enum(STORAGE_LOCATIONS),
  purchasePrice: z.union([z.coerce.number().min(0), z.literal('')]).optional(),
  barcode: z.string().trim().optional(),
  image: z.string().trim().optional(),
  lowStockThreshold: z.coerce.number().min(0).optional(),
  notes: z.string().max(500).optional(),
  confirmPastExpiry: z.boolean().optional(),
});

export function FoodItemModal({ open, onClose, editingItem = null, onSaved }) {
  const [catalogResults, setCatalogResults] = useState([]);
  const [showCatalog, setShowCatalog] = useState(false);
  const [barcodeLoading, setBarcodeLoading] = useState(false);
  const [barcodeAttribution, setBarcodeAttribution] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = Boolean(editingItem);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      productName: '',
      category: 'Vegetables',
      quantity: 1,
      unit: 'pcs',
      purchaseDate: getTodayInputValue(),
      expiryDate: getTodayInputValue(),
      storageLocation: 'Refrigerator',
      purchasePrice: '',
      barcode: '',
      image: '',
      lowStockThreshold: 1,
      notes: '',
      confirmPastExpiry: false,
    },
  });

  const watchedPurchase = watch('purchaseDate');
  const watchedExpiry = watch('expiryDate');
  const watchedName = watch('productName');
  const watchedBarcode = watch('barcode');
  const watchedConfirmPast = watch('confirmPastExpiry');

  const isExpiryBeforePurchase =
    watchedPurchase && watchedExpiry && watchedExpiry < watchedPurchase;

  useEffect(() => {
    if (!open) return;
    setBarcodeAttribution(null);
    if (editingItem) {
      reset({
        productName: editingItem.productName || '',
        category: editingItem.category || 'Others',
        quantity: editingItem.quantity ?? 1,
        unit: editingItem.unit || 'pcs',
        purchaseDate: editingItem.purchaseDateString || getTodayInputValue(),
        expiryDate: editingItem.expiryDateString || getTodayInputValue(),
        storageLocation: editingItem.storageLocation || 'Refrigerator',
        purchasePrice: editingItem.purchasePrice ?? '',
        barcode: editingItem.barcode || '',
        image: editingItem.image || '',
        lowStockThreshold: editingItem.lowStockThreshold ?? 1,
        notes: editingItem.notes || '',
        confirmPastExpiry: false,
      });
    } else {
      reset({
        productName: '',
        category: 'Vegetables',
        quantity: 1,
        unit: 'pcs',
        purchaseDate: getTodayInputValue(),
        expiryDate: getTodayInputValue(),
        storageLocation: 'Refrigerator',
        purchasePrice: '',
        barcode: '',
        image: '',
        lowStockThreshold: 1,
        notes: '',
        confirmPastExpiry: false,
      });
    }
  }, [open, editingItem, reset]);

  useEffect(() => {
    if (!open || !showCatalog) return;
    const timer = setTimeout(async () => {
      try {
        const res = await productApi.catalog({ search: watchedName || '', limit: 8 });
        setCatalogResults(res.products || []);
      } catch {
        setCatalogResults([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [watchedName, open, showCatalog]);

  const handleBarcodeLookup = async () => {
    const code = (watchedBarcode || '').trim();
    if (!code) {
      toast.error('Enter a numeric barcode first.');
      return;
    }
    setBarcodeLoading(true);
    setBarcodeAttribution(null);
    try {
      const res = await productApi.lookupBarcode(code);
      if (!res.found) {
        toast(res.message || 'Product not found. Enter details manually.', { icon: 'ℹ️' });
        return;
      }
      const p = res.product;
      setValue('productName', p.productName, { shouldValidate: true });
      if (FOOD_CATEGORIES.includes(p.category)) {
        setValue('category', p.category);
      }
      if (p.image) setValue('image', p.image);
      if (p.brand) {
        setValue('notes', `Brand: ${p.brand}${p.quantityText ? ` · Size: ${p.quantityText}` : ''}`);
      }
      setBarcodeAttribution(res.attribution);
      toast.success(`Found "${p.productName}" via Open Food Facts.`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Barcode lookup failed.'));
    } finally {
      setBarcodeLoading(false);
    }
  };

  const onSubmit = async (values) => {
    if (values.expiryDate < values.purchaseDate && !values.confirmPastExpiry) {
      toast.error('Please confirm saving an expiry date earlier than the purchase date.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...values,
        purchasePrice: values.purchasePrice === '' ? null : Number(values.purchasePrice),
        barcode: values.barcode || null,
        image: values.image || null,
      };
      const res = isEdit
        ? await foodApi.update(editingItem._id, payload)
        : await foodApi.create(payload);
      toast.success(res.message || (isEdit ? 'Item updated.' : 'Item added.'));
      onSaved?.(res.item);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Pantry Item' : 'Add Food Item'}
      subtitle="Enter expiry dates from your product label based on your storage conditions."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Barcode Lookup Row */}
        <div className="rounded-xl border border-[#E4E8E5] bg-[#F7F9F8] p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
          <label className="label flex items-center gap-1.5">
            <Barcode className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
            Barcode Lookup (Optional · Open Food Facts)
          </label>
          <div className="flex gap-2">
            <input
              {...register('barcode')}
              placeholder="e.g. 8901262010018"
              className="input flex-1"
            />
            <button
              type="button"
              onClick={handleBarcodeLookup}
              disabled={barcodeLoading}
              className="btn-secondary shrink-0"
            >
              {barcodeLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              Lookup
            </button>
          </div>
          {barcodeAttribution && (
            <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
              <span>{barcodeAttribution.note}</span>
              <a
                href={barcodeAttribution.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 font-medium text-forest-700 hover:underline dark:text-forest-400"
              >
                Source <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          )}
        </div>

        {/* Product Name with Catalog Autocomplete */}
        <div className="relative">
          <label className="label">Product Name *</label>
          <input
            {...register('productName')}
            placeholder="Start typing e.g. Amul Milk, Spinach, Paneer..."
            autoComplete="off"
            onFocus={() => setShowCatalog(true)}
            onBlur={() => setTimeout(() => setShowCatalog(false), 180)}
            className="input"
          />
          {errors.productName && (
            <p className="mt-1 text-xs text-red-600">{errors.productName.message}</p>
          )}
          {showCatalog && catalogResults.length > 0 && (
            <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-[#DCE2DE] bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Quick Select from Catalog
              </div>
              {catalogResults.map((prod) => (
                <button
                  key={prod._id}
                  type="button"
                  onMouseDown={() => {
                    setValue('productName', prod.productName, { shouldValidate: true });
                    setValue('category', prod.category);
                    setValue('unit', prod.defaultUnit);
                    if (prod.barcode) setValue('barcode', prod.barcode);
                    setShowCatalog(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-forest-50 dark:hover:bg-slate-800"
                >
                  <span className="font-medium text-slate-800 dark:text-slate-100">
                    {prod.productName}
                  </span>
                  <span className="text-xs text-slate-500">{prod.category}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Category + Storage */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Category *</label>
            <select {...register('category')} className="input">
              {FOOD_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Storage Location *</label>
            <select {...register('storageLocation')} className="input">
              {STORAGE_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Quantity + Unit + Price */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Quantity *</label>
            <input type="number" step="0.01" min="0.01" {...register('quantity')} className="input tabular-nums" />
            {errors.quantity && (
              <p className="mt-1 text-xs text-red-600">{errors.quantity.message}</p>
            )}
          </div>
          <div>
            <label className="label">Unit *</label>
            <select {...register('unit')} className="input">
              {UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Purchase Price (₹ opt.)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="Optional"
              {...register('purchasePrice')}
              className="input tabular-nums"
            />
          </div>
        </div>

        {/* Dates */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Purchase Date *</label>
            <input type="date" {...register('purchaseDate')} className="input tabular-nums" />
            {errors.purchaseDate && (
              <p className="mt-1 text-xs text-red-600">{errors.purchaseDate.message}</p>
            )}
          </div>
          <div>
            <label className="label">Expiry Date *</label>
            <input type="date" {...register('expiryDate')} className="input tabular-nums" />
            {errors.expiryDate && (
              <p className="mt-1 text-xs text-red-600">{errors.expiryDate.message}</p>
            )}
          </div>
        </div>

        {isExpiryBeforePurchase && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="flex-1">
                <p className="font-semibold">Expiry date is earlier than purchase date</p>
                <label className="mt-2 flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    {...register('confirmPastExpiry')}
                    className="rounded border-amber-400 text-forest-700 focus:ring-forest-600"
                  />
                  <span>I confirm this date is intentional and want to save this item anyway.</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Notes + low stock */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="label">Notes (Optional)</label>
            <input
              {...register('notes')}
              placeholder="e.g. Opened yesterday, store in airtight box"
              className="input"
            />
          </div>
          <div>
            <label className="label">Low Stock Alert At</label>
            <input
              type="number"
              step="0.5"
              min="0"
              {...register('lowStockThreshold')}
              className="input tabular-nums"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#EBF0ED] pt-4 dark:border-slate-800">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || (isExpiryBeforePurchase && !watchedConfirmPast)}
            className="btn-primary"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? 'Save Changes' : 'Add to Pantry'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
