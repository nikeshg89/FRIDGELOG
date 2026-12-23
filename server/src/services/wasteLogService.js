import { FoodItem } from '../models/FoodItem.js';
import { WasteLog } from '../models/WasteLog.js';
import { classifyFoodItem } from './expiryEngine.js';
import { env } from '../config/env.js';

/**
 * Ensures any active pantry items that have passed their recorded expiry date
 * have a deduplicated 'expired' entry in WasteLog so analytics reflect real user inventory.
 */
export async function syncExpiredWasteLogs(userId, timeZone = env.appTimezone) {
  const activeItems = await FoodItem.find({ userId, status: 'active' }).lean();
  const ops = [];

  for (const item of activeItems) {
    const classified = classifyFoodItem(item, new Date(), timeZone);
    if (classified.expiryStatus !== 'Expired') continue;

    const dedupeKey = `expired:${item._id}:${classified.expiryDateString}`;
    ops.push({
      updateOne: {
        filter: { userId, dedupeKey },
        update: {
          $setOnInsert: {
            userId,
            foodItemId: item._id,
            productName: item.productName,
            category: item.category,
            eventType: 'expired',
            quantity: Number(item.quantity) || 0,
            unit: item.unit,
            estimatedValue:
              typeof item.purchasePrice === 'number' && item.purchasePrice >= 0
                ? item.purchasePrice
                : null,
            eventDate: item.expiryDate,
            dedupeKey,
          },
        },
        upsert: true,
      },
    });
  }

  if (ops.length > 0) {
    await WasteLog.bulkWrite(ops, { ordered: false });
  }
}
