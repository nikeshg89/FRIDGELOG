import { FoodItem } from '../models/FoodItem.js';
import { WasteLog } from '../models/WasteLog.js';
import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../utils/ApiError.js';
import { classifyFoodItem, summarizeExpiryBuckets } from '../services/expiryEngine.js';
import { syncNotificationsForUser } from '../services/notificationService.js';
import { syncExpiredWasteLogs } from '../services/wasteLogService.js';
import { addDaysToDateString, getMonthKey, getTodayDateString } from '../utils/dateUtils.js';
import { FOOD_SAFETY_DISCLAIMER } from '../utils/constants.js';

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  await Promise.all([
    syncExpiredWasteLogs(userId),
    syncNotificationsForUser(req.user),
  ]);

  const [rawItems, wasteLogs, unreadNotifications] = await Promise.all([
    FoodItem.find({ userId }).lean(),
    WasteLog.find({ userId }).lean(),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  const classified = rawItems.map((i) => classifyFoodItem(i));
  const buckets = summarizeExpiryBuckets(classified);

  const currentMonth = getMonthKey(new Date());
  const prevMonthDate = new Date();
  prevMonthDate.setUTCMonth(prevMonthDate.getUTCMonth() - 1);
  const prevMonth = getMonthKey(prevMonthDate);

  let consumedQtyTotal = 0;
  let expiredQtyTotal = 0;
  let moneySavedTotal = 0;
  let moneySavedHasData = false;
  let wasteValueTotal = 0;
  let wasteValueHasData = false;

  let currentMonthExpired = 0;
  let prevMonthExpired = 0;

  const monthlyMap = new Map();
  // Seed last 6 months keys so the chart timeline is clean even if sparse
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - i);
    const key = getMonthKey(d);
    monthlyMap.set(key, {
      month: key,
      label: d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
      consumed: 0,
      expired: 0,
    });
  }

  for (const log of wasteLogs) {
    const mKey = getMonthKey(log.eventDate);
    if (monthlyMap.has(mKey)) {
      const entry = monthlyMap.get(mKey);
      if (log.eventType === 'consumed') entry.consumed += 1;
      if (log.eventType === 'expired') entry.expired += 1;
    }

    if (log.eventType === 'consumed') {
      consumedQtyTotal += Number(log.quantity) || 0;
      if (typeof log.estimatedValue === 'number') {
        moneySavedTotal += log.estimatedValue;
        moneySavedHasData = true;
      }
    } else if (log.eventType === 'expired') {
      expiredQtyTotal += Number(log.quantity) || 0;
      if (typeof log.estimatedValue === 'number') {
        wasteValueTotal += log.estimatedValue;
        wasteValueHasData = true;
      }
      if (mKey === currentMonth) currentMonthExpired += 1;
      if (mKey === prevMonth) prevMonthExpired += 1;
    }
  }

  let monthlyWasteReduction = null;
  if (prevMonthExpired > 0) {
    monthlyWasteReduction = Math.round(
      ((prevMonthExpired - currentMonthExpired) / prevMonthExpired) * 100
    );
  }

  res.status(200).json({
    success: true,
    summary: {
      totalItems: buckets.totalActive,
      freshItems: buckets.fresh,
      upcomingItems: buckets.upcoming,
      expiringSoon: buckets.expiringSoon + buckets.expiringToday,
      expiringToday: buckets.expiringToday,
      expiredItems: buckets.expired,
      consumedItems: buckets.consumed,
      estimatedFoodWaste: Number(expiredQtyTotal.toFixed(2)),
      consumedQuantity: Number(consumedQtyTotal.toFixed(2)),
      monthlyWasteReduction,
      totalMoneySaved: moneySavedHasData ? Number(moneySavedTotal.toFixed(2)) : null,
      totalWasteValue: wasteValueHasData ? Number(wasteValueTotal.toFixed(2)) : null,
      unreadNotifications,
      hasPriceData: moneySavedHasData || wasteValueHasData,
    },
    monthlyAnalytics: Array.from(monthlyMap.values()),
    disclaimer: FOOD_SAFETY_DISCLAIMER,
  });
});

export const getDashboardExpiry = asyncHandler(async (req, res) => {
  const rawItems = await FoodItem.find({ userId: req.user._id, status: 'active' }).lean();
  const classified = rawItems.map((i) => classifyFoodItem(i));

  const expired = classified.filter((i) => i.expiryStatus === 'Expired');
  const today = classified.filter((i) => i.expiryStatus === 'Expiring Today');
  const within3Days = classified.filter((i) => i.expiryStatus === 'Expiring Soon');
  const within7Days = classified.filter((i) => i.expiryStatus === 'Upcoming');

  // Build upcoming 14-day timeline counts from real active items
  const todayStr = getTodayDateString();
  const timeline = [];
  for (let offset = 0; offset < 14; offset += 1) {
    const dateStr = addDaysToDateString(todayStr, offset);
    const count = classified.filter((i) => i.expiryDateString === dateStr).length;
    timeline.push({
      date: dateStr,
      label: offset === 0 ? 'Today' : offset === 1 ? 'Tmrw' : dateStr.slice(5),
      count,
    });
  }

  res.status(200).json({
    success: true,
    expiry: {
      counts: {
        expired: expired.length,
        today: today.length,
        within3Days: within3Days.length,
        within7Days: within7Days.length,
      },
      items: {
        expired: expired.sort((a, b) => a.daysRemaining - b.daysRemaining).slice(0, 6),
        today: today.slice(0, 6),
        within3Days: within3Days.sort((a, b) => a.daysRemaining - b.daysRemaining).slice(0, 6),
        within7Days: within7Days.sort((a, b) => a.daysRemaining - b.daysRemaining).slice(0, 6),
      },
      timeline,
    },
    disclaimer: FOOD_SAFETY_DISCLAIMER,
  });
});

export const getDashboardRecent = asyncHandler(async (req, res) => {
  const items = await FoodItem.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();

  res.status(200).json({
    success: true,
    items: items.map((item) => classifyFoodItem(item)),
  });
});
