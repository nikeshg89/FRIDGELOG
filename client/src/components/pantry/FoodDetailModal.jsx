import { Calendar, MapPin, Package, Tag, Barcode, CheckCircle2, Pencil, Trash2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';
import { DisclaimerBanner } from '../common/DisclaimerBanner';
import { formatCurrency, formatDaysLabel, formatShortDate } from '../../utils/constants';

export function FoodDetailModal({ item, open, onClose, onEdit, onConsume, onDelete, currency = 'INR' }) {
  if (!item) return null;

  return (
    <Modal open={open} onClose={onClose} title={item.productName} subtitle={item.category}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <StatusBadge status={item.expiryStatus} />
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {formatDaysLabel(item.daysRemaining, item.expiryStatus)}
            </span>
          </div>
          {item.expiryStatus !== 'Consumed' && (
            <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-300">
              Priority Score: {item.priorityScore}/100
            </div>
          )}
        </div>

        {item.image && (
          <div className="flex justify-center rounded-xl border border-[#E4E8E5] bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
            <img
              src={item.image}
              alt={item.productName}
              className="max-h-40 rounded-lg object-contain"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-[#F7F9F8] p-3.5 dark:bg-slate-900/70">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Package className="h-3.5 w-3.5" /> Quantity
            </div>
            <p className="mt-1 font-semibold text-slate-900 tabular-nums dark:text-white">
              {item.quantity} {item.unit}
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F9F8] p-3.5 dark:bg-slate-900/70">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5" /> Storage
            </div>
            <p className="mt-1 font-semibold text-slate-900 dark:text-white">
              {item.storageLocation}
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F9F8] p-3.5 dark:bg-slate-900/70">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5" /> Purchased
            </div>
            <p className="mt-1 font-semibold text-slate-900 tabular-nums dark:text-white">
              {formatShortDate(item.purchaseDateString || item.purchaseDate)}
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F9F8] p-3.5 dark:bg-slate-900/70">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5" /> Recorded Expiry
            </div>
            <p className="mt-1 font-semibold text-slate-900 tabular-nums dark:text-white">
              {formatShortDate(item.expiryDateString || item.expiryDate)}
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F9F8] p-3.5 dark:bg-slate-900/70">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Tag className="h-3.5 w-3.5" /> Purchase Price
            </div>
            <p className="mt-1 font-semibold text-slate-900 tabular-nums dark:text-white">
              {item.purchasePrice !== null && item.purchasePrice !== undefined
                ? formatCurrency(item.purchasePrice, currency)
                : 'Not recorded'}
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F9F8] p-3.5 dark:bg-slate-900/70">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Barcode className="h-3.5 w-3.5" /> Barcode
            </div>
            <p className="mt-1 font-semibold text-slate-900 tabular-nums dark:text-white">
              {item.barcode || '—'}
            </p>
          </div>
        </div>

        {item.notes && (
          <div className="rounded-xl border border-[#EBF0ED] p-3.5 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-300">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Notes</div>
            <p className="mt-1">{item.notes}</p>
          </div>
        )}

        <DisclaimerBanner compact text={item.disclaimer || 'Inventory reminders are based solely on the expiry date you entered. Always check condition and manufacturer guidance.'} />

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#EBF0ED] pt-4 dark:border-slate-800">
          {item.expiryStatus !== 'Consumed' && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onConsume(item);
              }}
              className="btn-primary"
            >
              <CheckCircle2 className="h-4 w-4" />
              Mark Consumed
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(item);
            }}
            className="btn-secondary"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onDelete(item);
            }}
            className="btn-danger"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>
    </Modal>
  );
}
