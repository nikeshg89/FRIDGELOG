import { diffCalendarDays, toDateString } from '../utils/dateUtils.js';
import { FOOD_SAFETY_DISCLAIMER } from '../utils/constants.js';
import { env } from '../config/env.js';

/**
 * Classifies a food item based on its user-entered expiry date and manual status.
 *
 * Rules (calendar-day comparison in configured APP_TIMEZONE):
 * - Consumed: manually marked consumed
 * - Expired: expiry date is before today (daysRemaining < 0)
 * - Expiring Today: expiry date is today (daysRemaining === 0)
 * - Expiring Soon: expiry date is within the next 3 days (1 <= daysRemaining <= 3)
 * - Upcoming: expiry date is within the next 7 days (4 <= daysRemaining <= 7)
 * - Fresh: expiry date is more than 7 days away (daysRemaining > 7)
 *
 * Priority score (0-100, higher = needs attention sooner):
 * Combines expiry proximity, quantity remaining, and whether already expired.
 */
export function classifyFoodItem(item, referenceDate = new Date(), timeZone = env.appTimezone) {
  const plain = typeof item.toObject === 'function' ? item.toObject() : { ...item };

  if (plain.status === 'consumed') {
    return {
      ...plain,
      expiryDateString: toDateString(plain.expiryDate, timeZone),
      purchaseDateString: toDateString(plain.purchaseDate, timeZone),
      daysRemaining: null,
      expiryStatus: 'Consumed',
      priorityScore: 0,
      isLowStock: false,
      disclaimer: FOOD_SAFETY_DISCLAIMER,
    };
  }

  const daysRemaining = diffCalendarDays(plain.expiryDate, referenceDate, timeZone);

  let expiryStatus = 'Fresh';
  if (daysRemaining === null) {
    expiryStatus = 'Fresh';
  } else if (daysRemaining < 0) {
    expiryStatus = 'Expired';
  } else if (daysRemaining === 0) {
    expiryStatus = 'Expiring Today';
  } else if (daysRemaining <= 3) {
    expiryStatus = 'Expiring Soon';
  } else if (daysRemaining <= 7) {
    expiryStatus = 'Upcoming';
  } else {
    expiryStatus = 'Fresh';
  }

  const priorityScore = calculatePriorityScore({
    daysRemaining,
    quantity: Number(plain.quantity) || 0,
    isExpired: expiryStatus === 'Expired',
  });

  const threshold = Number(plain.lowStockThreshold ?? 1);
  const isLowStock = Number(plain.quantity) <= threshold && Number(plain.quantity) > 0;

  return {
    ...plain,
    expiryDateString: toDateString(plain.expiryDate, timeZone),
    purchaseDateString: toDateString(plain.purchaseDate, timeZone),
    daysRemaining,
    expiryStatus,
    priorityScore,
    isLowStock,
    disclaimer: FOOD_SAFETY_DISCLAIMER,
  };
}

export function calculatePriorityScore({ daysRemaining, quantity = 1, isExpired = false }) {
  if (daysRemaining === null) return 0;

  let proximityScore = 0;
  if (isExpired || daysRemaining < 0) {
    // Already expired items receive highest base urgency (capped at 85 before quantity factor)
    proximityScore = Math.min(85, 78 + Math.min(Math.abs(daysRemaining), 7));
  } else if (daysRemaining === 0) {
    proximityScore = 76;
  } else if (daysRemaining <= 3) {
    proximityScore = 66 - (daysRemaining - 1) * 6; // 66, 60, 54
  } else if (daysRemaining <= 7) {
    proximityScore = 44 - (daysRemaining - 4) * 5; // 44, 39, 34, 29
  } else if (daysRemaining <= 14) {
    proximityScore = Math.max(12, 24 - (daysRemaining - 8) * 2);
  } else {
    proximityScore = Math.max(2, 10 - Math.floor((daysRemaining - 15) / 10));
  }

  // Larger remaining quantities slightly increase priority (0-15 pts)
  const quantityBonus = Math.min(15, Math.round(Math.log1p(Math.max(0, quantity)) * 5));

  return Math.min(100, Math.max(0, proximityScore + quantityBonus));
}

export function summarizeExpiryBuckets(classifiedItems) {
  const buckets = {
    totalActive: 0,
    fresh: 0,
    upcoming: 0,
    expiringSoon: 0,
    expiringToday: 0,
    expired: 0,
    consumed: 0,
  };

  for (const item of classifiedItems) {
    if (item.expiryStatus === 'Consumed') {
      buckets.consumed += 1;
      continue;
    }
    buckets.totalActive += 1;
    switch (item.expiryStatus) {
      case 'Expired':
        buckets.expired += 1;
        break;
      case 'Expiring Today':
        buckets.expiringToday += 1;
        break;
      case 'Expiring Soon':
        buckets.expiringSoon += 1;
        break;
      case 'Upcoming':
        buckets.upcoming += 1;
        break;
      default:
        buckets.fresh += 1;
        break;
    }
  }

  return buckets;
}
