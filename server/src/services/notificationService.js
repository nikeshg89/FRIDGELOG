import { Notification } from '../models/Notification.js';
import { FoodItem } from '../models/FoodItem.js';
import { Recipe } from '../models/Recipe.js';
import { classifyFoodItem } from './expiryEngine.js';
import { matchRecipesToPantry } from './recipeMatchingEngine.js';
import { getTodayDateString } from '../utils/dateUtils.js';
import { env } from '../config/env.js';

/**
 * Generates deduplicated notifications for a user based on current pantry state.
 * Uses unique (userId, dedupeKey) upserts so reloading the dashboard never creates duplicates.
 */
export async function syncNotificationsForUser(user, timeZone = env.appTimezone) {
  const userId = user._id || user.id;
  const prefs = user.preferences?.notifications || {
    expiringToday: true,
    expiringSoon: true,
    expired: true,
    lowStock: true,
    recipeSuggestions: true,
  };

  const today = getTodayDateString(timeZone);
  const items = await FoodItem.find({ userId, status: 'active' }).lean();
  const classified = items.map((item) => classifyFoodItem(item, new Date(), timeZone));

  const ops = [];
  const expiringCandidates = [];

  for (const item of classified) {
    const expStr = item.expiryDateString || today;

    if (item.expiryStatus === 'Expired' && prefs.expired !== false) {
      ops.push({
        updateOne: {
          filter: { userId, dedupeKey: `expired:${item._id}:${expStr}` },
          update: {
            $setOnInsert: {
              userId,
              type: 'expired',
              title: `${item.productName} is past its recorded date`,
              message: `Recorded expiry date was ${expStr} (${Math.abs(item.daysRemaining)} day(s) ago). Inspect item carefully before deciding whether to discard.`,
              relatedFoodItemId: item._id,
              dedupeKey: `expired:${item._id}:${expStr}`,
              metadata: { expiryDate: expStr, daysRemaining: item.daysRemaining },
            },
          },
          upsert: true,
        },
      });
    } else if (item.expiryStatus === 'Expiring Today' && prefs.expiringToday !== false) {
      expiringCandidates.push(item);
      ops.push({
        updateOne: {
          filter: { userId, dedupeKey: `expiring_today:${item._id}:${expStr}` },
          update: {
            $setOnInsert: {
              userId,
              type: 'expiring_today',
              title: `${item.productName} reaches its date today`,
              message: `You have ${item.quantity} ${item.unit} in ${item.storageLocation}. Consider using it soon or checking its condition.`,
              relatedFoodItemId: item._id,
              dedupeKey: `expiring_today:${item._id}:${expStr}`,
              metadata: { expiryDate: expStr, daysRemaining: 0 },
            },
          },
          upsert: true,
        },
      });
    } else if (item.expiryStatus === 'Expiring Soon' && prefs.expiringSoon !== false) {
      expiringCandidates.push(item);
      ops.push({
        updateOne: {
          filter: { userId, dedupeKey: `expiring_soon:${item._id}:${expStr}` },
          update: {
            $setOnInsert: {
              userId,
              type: 'expiring_soon',
              title: `${item.productName} expires in ${item.daysRemaining} day(s)`,
              message: `Recorded expiry date is ${expStr}. Plan a meal around it to avoid waste.`,
              relatedFoodItemId: item._id,
              dedupeKey: `expiring_soon:${item._id}:${expStr}`,
              metadata: { expiryDate: expStr, daysRemaining: item.daysRemaining },
            },
          },
          upsert: true,
        },
      });
    }

    if (item.isLowStock && prefs.lowStock !== false) {
      ops.push({
        updateOne: {
          filter: { userId, dedupeKey: `low_stock:${item._id}:${item.quantity}:${today}` },
          update: {
            $setOnInsert: {
              userId,
              type: 'low_stock',
              title: `Low stock: ${item.productName}`,
              message: `Only ${item.quantity} ${item.unit} remaining. You can add it to your shopping list.`,
              relatedFoodItemId: item._id,
              dedupeKey: `low_stock:${item._id}:${item.quantity}:${today}`,
              metadata: { quantity: item.quantity, unit: item.unit },
            },
          },
          upsert: true,
        },
      });
    }
  }

  // Generate at most one daily recipe suggestion notification when expiring items exist
  if (expiringCandidates.length > 0 && prefs.recipeSuggestions !== false) {
    const catalogRecipes = await Recipe.find({ isCatalog: true }).limit(60).lean();
    if (catalogRecipes.length > 0) {
      const matches = matchRecipesToPantry({
        recipes: catalogRecipes,
        pantryItems: classified,
        limit: 1,
      });
      const top = matches[0];
      if (top && top.expiringIngredientsUsed.length > 0) {
        ops.push({
          updateOne: {
            filter: { userId, dedupeKey: `recipe_suggestion:${today}` },
            update: {
              $setOnInsert: {
                userId,
                type: 'recipe_suggestion',
                title: `Try cooking ${top.name}`,
                message: `Uses ${top.expiringIngredientsUsed.join(', ')} (${top.matchPercentage}% pantry match, ${top.preparationTime} min).`,
                dedupeKey: `recipe_suggestion:${today}`,
                metadata: { recipeName: top.name, matchPercentage: top.matchPercentage },
              },
            },
            upsert: true,
          },
        });
      }
    }
  }

  if (ops.length > 0) {
    await Notification.bulkWrite(ops, { ordered: false });
  }

  return Notification.countDocuments({ userId, isRead: false });
}
