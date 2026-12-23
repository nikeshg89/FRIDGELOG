import { FoodItem } from '../models/FoodItem.js';
import { WasteLog } from '../models/WasteLog.js';
import { asyncHandler } from '../utils/ApiError.js';
import { syncExpiredWasteLogs } from '../services/wasteLogService.js';
import { getMonthKey } from '../utils/dateUtils.js';
import { FOOD_CATEGORIES } from '../utils/constants.js';

function getDateRangeFilter(range = '6m', startDate, endDate) {
  const now = new Date();
  if (startDate || endDate) {
    const filter = {};
    if (startDate) filter.$gte = new Date(`${startDate}T00:00:00.000Z`);
    if (endDate) filter.$lte = new Date(`${endDate}T23:59:59.999Z`);
    return filter;
  }

  const start = new Date(now);
  switch (range) {
    case '30d':
      start.setUTCDate(start.getUTCDate() - 30);
      return { $gte: start };
    case '3m':
      start.setUTCMonth(start.getUTCMonth() - 3);
      return { $gte: start };
    case '1y':
      start.setUTCFullYear(start.getUTCFullYear() - 1);
      return { $gte: start };
    case 'all':
      return null;
    case '6m':
    default:
      start.setUTCMonth(start.getUTCMonth() - 6);
      return { $gte: start };
  }
}

export const getAnalyticsSummary = asyncHandler(async (req, res) => {
  await syncExpiredWasteLogs(req.user._id);

  const { range = '6m', startDate, endDate } = req.query;
  const dateFilter = getDateRangeFilter(range, startDate, endDate);
  const query = { userId: req.user._id };
  if (dateFilter) query.eventDate = dateFilter;

  const logs = await WasteLog.find(query).lean();

  let totalConsumedQuantity = 0;
  let totalExpiredQuantity = 0;
  let totalConsumedEvents = 0;
  let totalExpiredEvents = 0;
  let estimatedExpenditureWasted = 0;
  let estimatedSavings = 0;
  let hasWastePriceData = false;
  let hasSavingsPriceData = false;

  for (const log of logs) {
    if (log.eventType === 'consumed') {
      totalConsumedQuantity += Number(log.quantity) || 0;
      totalConsumedEvents += 1;
      if (typeof log.estimatedValue === 'number') {
        estimatedSavings += log.estimatedValue;
        hasSavingsPriceData = true;
      }
    } else if (log.eventType === 'expired') {
      totalExpiredQuantity += Number(log.quantity) || 0;
      totalExpiredEvents += 1;
      if (typeof log.estimatedValue === 'number') {
        estimatedExpenditureWasted += log.estimatedValue;
        hasWastePriceData = true;
      }
    }
  }

  const totalEvents = totalConsumedEvents + totalExpiredEvents;
  const wastePercentage =
    totalEvents > 0 ? Math.round((totalExpiredEvents / totalEvents) * 100) : null;

  res.status(200).json({
    success: true,
    hasData: logs.length > 0,
    summary: {
      totalConsumedQuantity: Number(totalConsumedQuantity.toFixed(2)),
      totalExpiredQuantity: Number(totalExpiredQuantity.toFixed(2)),
      totalConsumedEvents,
      totalExpiredEvents,
      wastePercentage,
      estimatedExpenditureWasted: hasWastePriceData
        ? Number(estimatedExpenditureWasted.toFixed(2))
        : null,
      estimatedSavings: hasSavingsPriceData ? Number(estimatedSavings.toFixed(2)) : null,
      hasPriceData: hasWastePriceData || hasSavingsPriceData,
    },
  });
});

export const getMonthlyAnalytics = asyncHandler(async (req, res) => {
  await syncExpiredWasteLogs(req.user._id);

  const { range = '6m', startDate, endDate } = req.query;
  const monthsCount = range === '30d' ? 2 : range === '3m' ? 3 : range === '1y' ? 12 : 6;
  const dateFilter = getDateRangeFilter(range, startDate, endDate);
  const query = { userId: req.user._id };
  if (dateFilter) query.eventDate = dateFilter;

  const logs = await WasteLog.find(query).lean();

  const bucketMap = new Map();
  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const d = new Date();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - i);
    const key = getMonthKey(d);
    bucketMap.set(key, {
      month: key,
      label: d.toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' }),
      consumedCount: 0,
      expiredCount: 0,
      consumedQty: 0,
      expiredQty: 0,
      wasteRate: 0,
    });
  }

  for (const log of logs) {
    const key = getMonthKey(log.eventDate);
    if (!bucketMap.has(key)) {
      const [yr, mo] = key.split('-').map(Number);
      const d = new Date(Date.UTC(yr, mo - 1, 1));
      bucketMap.set(key, {
        month: key,
        label: d.toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' }),
        consumedCount: 0,
        expiredCount: 0,
        consumedQty: 0,
        expiredQty: 0,
        wasteRate: 0,
      });
    }
    const entry = bucketMap.get(key);
    if (log.eventType === 'consumed') {
      entry.consumedCount += 1;
      entry.consumedQty = Number((entry.consumedQty + (Number(log.quantity) || 0)).toFixed(2));
    } else if (log.eventType === 'expired') {
      entry.expiredCount += 1;
      entry.expiredQty = Number((entry.expiredQty + (Number(log.quantity) || 0)).toFixed(2));
    }
  }

  const monthly = Array.from(bucketMap.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((entry) => {
      const total = entry.consumedCount + entry.expiredCount;
      return {
        ...entry,
        wasteRate: total > 0 ? Math.round((entry.expiredCount / total) * 100) : 0,
      };
    });

  res.status(200).json({
    success: true,
    hasData: logs.length > 0,
    monthly,
  });
});

export const getCategoryAnalytics = asyncHandler(async (req, res) => {
  await syncExpiredWasteLogs(req.user._id);

  const { range = '6m', startDate, endDate } = req.query;
  const dateFilter = getDateRangeFilter(range, startDate, endDate);
  const logQuery = { userId: req.user._id };
  if (dateFilter) logQuery.eventDate = dateFilter;

  const [activeItems, logs] = await Promise.all([
    FoodItem.find({ userId: req.user._id, status: 'active' }).lean(),
    WasteLog.find(logQuery).lean(),
  ]);

  const pantryMap = new Map();
  const wasteMap = new Map();

  for (const cat of FOOD_CATEGORIES) {
    pantryMap.set(cat, 0);
    wasteMap.set(cat, { category: cat, expiredCount: 0, consumedCount: 0, wastedValue: 0 });
  }

  for (const item of activeItems) {
    pantryMap.set(item.category, (pantryMap.get(item.category) || 0) + 1);
  }

  for (const log of logs) {
    const entry = wasteMap.get(log.category) || {
      category: log.category,
      expiredCount: 0,
      consumedCount: 0,
      wastedValue: 0,
    };
    if (log.eventType === 'expired') {
      entry.expiredCount += 1;
      if (typeof log.estimatedValue === 'number') {
        entry.wastedValue = Number((entry.wastedValue + log.estimatedValue).toFixed(2));
      }
    } else if (log.eventType === 'consumed') {
      entry.consumedCount += 1;
    }
    wasteMap.set(log.category, entry);
  }

  const pantryDistribution = Array.from(pantryMap.entries())
    .filter(([, count]) => count > 0)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  const wasteByCategory = Array.from(wasteMap.values())
    .filter((row) => row.expiredCount > 0 || row.consumedCount > 0)
    .sort((a, b) => b.expiredCount - a.expiredCount);

  res.status(200).json({
    success: true,
    hasPantryData: pantryDistribution.length > 0,
    hasWasteData: wasteByCategory.length > 0,
    pantryDistribution,
    wasteByCategory,
  });
});
