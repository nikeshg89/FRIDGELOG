export const FOOD_CATEGORIES = [
  'Fruits',
  'Vegetables',
  'Dairy',
  'Grains',
  'Meat',
  'Bakery',
  'Beverages',
  'Packaged Foods',
  'Spices',
  'Others',
];

export const STORAGE_LOCATIONS = [
  'Refrigerator',
  'Freezer',
  'Pantry',
  'Countertop',
  'Spice Rack',
  'Other',
];

export const UNITS = [
  'pcs',
  'g',
  'kg',
  'ml',
  'litre',
  'pack',
  'box',
  'bunch',
  'dozen',
  'bottle',
  'jar',
  'can',
];

export const CUISINES = [
  'Indian',
  'North Indian',
  'South Indian',
  'Chinese',
  'Italian',
  'Continental',
];

export const STATUS_STYLES = {
  Fresh: {
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/60',
    dot: 'bg-emerald-500',
  },
  Upcoming: {
    badge: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200/80 dark:bg-teal-950/50 dark:text-teal-300 dark:ring-teal-800/60',
    dot: 'bg-teal-500',
  },
  'Expiring Soon': {
    badge: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800/60',
    dot: 'bg-amber-500',
  },
  'Expiring Today': {
    badge: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200/80 dark:bg-orange-950/50 dark:text-orange-300 dark:ring-orange-800/60',
    dot: 'bg-orange-500',
  },
  Expired: {
    badge: 'bg-red-50 text-red-700 ring-1 ring-red-200/80 dark:bg-red-950/50 dark:text-red-300 dark:ring-red-800/60',
    dot: 'bg-red-500',
  },
  Consumed: {
    badge: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
    dot: 'bg-slate-400',
  },
};

export const CHART_COLORS = [
  '#14452F',
  '#2E7D57',
  '#569C79',
  '#0F766E',
  '#D97706',
  '#64748B',
  '#B45309',
  '#059669',
];

export function formatCurrency(amount, currency = 'INR') {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '—';
  }
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

export function getTodayInputValue() {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

export function formatShortDate(dateStr) {
  if (!dateStr) return '—';
  const normalized = String(dateStr).slice(0, 10);
  const [y, m, d] = normalized.split('-').map(Number);
  if (!y || !m || !d) return normalized;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDaysLabel(daysRemaining, status) {
  if (status === 'Consumed') return 'Consumed';
  if (daysRemaining === null || daysRemaining === undefined) return '—';
  if (daysRemaining < 0) return `${Math.abs(daysRemaining)}d overdue`;
  if (daysRemaining === 0) return 'Today';
  if (daysRemaining === 1) return 'Tomorrow';
  return `${daysRemaining}d left`;
}
