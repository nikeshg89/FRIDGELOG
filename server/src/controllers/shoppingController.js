import { ShoppingList } from '../models/ShoppingList.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/constants.js';

export const listShoppingItems = asyncHandler(async (req, res) => {
  const { search = '', category = 'All', status = 'All' } = req.query;

  const query = { userId: req.user._id };
  if (category && category !== 'All') {
    query.category = category;
  }
  if (status === 'Pending') {
    query.isPurchased = false;
  } else if (status === 'Purchased') {
    query.isPurchased = true;
  }
  if (search && String(search).trim()) {
    const safe = escapeRegex(String(search).trim());
    query.$or = [
      { itemName: { $regex: safe, $options: 'i' } },
      { notes: { $regex: safe, $options: 'i' } },
    ];
  }

  const items = await ShoppingList.find(query)
    .sort({ isPurchased: 1, createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: items.length,
    items,
  });
});

export const createShoppingItem = asyncHandler(async (req, res) => {
  const data = req.validatedBody;
  const item = await ShoppingList.create({
    userId: req.user._id,
    itemName: data.itemName,
    quantity: data.quantity,
    unit: data.unit,
    category: data.category,
    source: data.source || 'manual',
    notes: data.notes || '',
  });

  res.status(201).json({
    success: true,
    message: `${item.itemName} added to shopping list.`,
    item,
  });
});

export const updateShoppingItem = asyncHandler(async (req, res) => {
  const data = req.validatedBody;
  const item = await ShoppingList.findOne({ _id: req.params.id, userId: req.user._id });
  if (!item) {
    throw new ApiError(404, 'Shopping list item not found.');
  }

  if (data.itemName !== undefined) item.itemName = data.itemName;
  if (data.quantity !== undefined) item.quantity = data.quantity;
  if (data.unit !== undefined) item.unit = data.unit;
  if (data.category !== undefined) item.category = data.category;
  if (data.notes !== undefined) item.notes = data.notes;
  if (data.isPurchased !== undefined) {
    item.isPurchased = data.isPurchased;
    item.purchasedAt = data.isPurchased ? new Date() : null;
  }

  await item.save();

  res.status(200).json({
    success: true,
    message: `${item.itemName} updated.`,
    item,
  });
});

export const deleteShoppingItem = asyncHandler(async (req, res) => {
  const deleted = await ShoppingList.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) {
    throw new ApiError(404, 'Shopping list item not found.');
  }

  res.status(200).json({
    success: true,
    message: `${deleted.itemName} removed from shopping list.`,
  });
});

export const togglePurchaseItem = asyncHandler(async (req, res) => {
  const item = await ShoppingList.findOne({ _id: req.params.id, userId: req.user._id });
  if (!item) {
    throw new ApiError(404, 'Shopping list item not found.');
  }

  item.isPurchased = !item.isPurchased;
  item.purchasedAt = item.isPurchased ? new Date() : null;
  await item.save();

  res.status(200).json({
    success: true,
    message: item.isPurchased
      ? `${item.itemName} marked as purchased.`
      : `${item.itemName} moved back to pending.`,
    item,
  });
});
