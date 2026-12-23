import { FoodItem } from '../models/FoodItem.js';
import { WasteLog } from '../models/WasteLog.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { classifyFoodItem } from '../services/expiryEngine.js';
import { syncNotificationsForUser } from '../services/notificationService.js';
import { parseCalendarDateToUTC } from '../utils/dateUtils.js';
import { escapeRegex } from '../utils/constants.js';

export const listFoodItems = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    status = '',
    storageLocation = '',
    sortBy = 'priority',
  } = req.query;

  const query = { userId: req.user._id };
  if (category && category !== 'All') {
    query.category = category;
  }
  if (storageLocation && storageLocation !== 'All') {
    query.storageLocation = storageLocation;
  }
  if (search && String(search).trim()) {
    const safeSearch = escapeRegex(String(search).trim());
    query.$or = [
      { productName: { $regex: safeSearch, $options: 'i' } },
      { notes: { $regex: safeSearch, $options: 'i' } },
      { barcode: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const rawItems = await FoodItem.find(query).lean();
  let items = rawItems.map((item) => classifyFoodItem(item));

  if (status && status !== 'All') {
    if (status === 'Active') {
      items = items.filter((i) => i.expiryStatus !== 'Consumed');
    } else if (status === 'Expiring Soon All') {
      items = items.filter(
        (i) => i.expiryStatus === 'Expiring Today' || i.expiryStatus === 'Expiring Soon'
      );
    } else {
      items = items.filter((i) => i.expiryStatus === status);
    }
  }

  switch (sortBy) {
    case 'expiry_asc':
      items.sort((a, b) => {
        if (a.expiryStatus === 'Consumed' && b.expiryStatus !== 'Consumed') return 1;
        if (b.expiryStatus === 'Consumed' && a.expiryStatus !== 'Consumed') return -1;
        return new Date(a.expiryDate) - new Date(b.expiryDate);
      });
      break;
    case 'expiry_desc':
      items.sort((a, b) => new Date(b.expiryDate) - new Date(a.expiryDate));
      break;
    case 'name_asc':
      items.sort((a, b) => a.productName.localeCompare(b.productName));
      break;
    case 'newest':
      items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      break;
    case 'priority':
    default:
      items.sort((a, b) => {
        if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
        return new Date(a.expiryDate) - new Date(b.expiryDate);
      });
      break;
  }

  res.status(200).json({
    success: true,
    count: items.length,
    items,
  });
});

export const getFoodItem = asyncHandler(async (req, res) => {
  const item = await FoodItem.findOne({ _id: req.params.id, userId: req.user._id }).lean();
  if (!item) {
    throw new ApiError(404, 'Food item not found.');
  }

  res.status(200).json({
    success: true,
    item: classifyFoodItem(item),
  });
});

export const createFoodItem = asyncHandler(async (req, res) => {
  const data = req.validatedBody;

  const purchasePrice =
    data.purchasePrice === '' || data.purchasePrice === undefined ? null : data.purchasePrice;

  const item = await FoodItem.create({
    userId: req.user._id,
    productName: data.productName,
    category: data.category,
    quantity: data.quantity,
    unit: data.unit,
    purchaseDate: parseCalendarDateToUTC(data.purchaseDate),
    expiryDate: parseCalendarDateToUTC(data.expiryDate),
    storageLocation: data.storageLocation,
    purchasePrice,
    barcode: data.barcode || null,
    image: data.image || null,
    lowStockThreshold: data.lowStockThreshold ?? 1,
    notes: data.notes || '',
  });

  // Refresh deduplicated notifications in background-safe await
  await syncNotificationsForUser(req.user).catch(() => {});

  res.status(201).json({
    success: true,
    message: `${item.productName} added to your pantry.`,
    item: classifyFoodItem(item),
  });
});

export const updateFoodItem = asyncHandler(async (req, res) => {
  const existing = await FoodItem.findOne({ _id: req.params.id, userId: req.user._id });
  if (!existing) {
    throw new ApiError(404, 'Food item not found.');
  }

  const data = req.validatedBody;
  const nextPurchaseDate = data.purchaseDate
    ? parseCalendarDateToUTC(data.purchaseDate)
    : existing.purchaseDate;
  const nextExpiryDate = data.expiryDate
    ? parseCalendarDateToUTC(data.expiryDate)
    : existing.expiryDate;

  if (nextExpiryDate < nextPurchaseDate && !data.confirmPastExpiry) {
    throw new ApiError(
      400,
      'Expiry date is earlier than purchase date. Confirm explicitly to save anyway.'
    );
  }

  if (data.productName !== undefined) existing.productName = data.productName;
  if (data.category !== undefined) existing.category = data.category;
  if (data.quantity !== undefined) existing.quantity = data.quantity;
  if (data.unit !== undefined) existing.unit = data.unit;
  existing.purchaseDate = nextPurchaseDate;
  existing.expiryDate = nextExpiryDate;
  if (data.storageLocation !== undefined) existing.storageLocation = data.storageLocation;
  if (data.purchasePrice !== undefined) {
    existing.purchasePrice = data.purchasePrice === '' ? null : data.purchasePrice;
  }
  if (data.barcode !== undefined) existing.barcode = data.barcode || null;
  if (data.image !== undefined) existing.image = data.image || null;
  if (data.lowStockThreshold !== undefined) existing.lowStockThreshold = data.lowStockThreshold;
  if (data.notes !== undefined) existing.notes = data.notes;

  await existing.save();
  await syncNotificationsForUser(req.user).catch(() => {});

  res.status(200).json({
    success: true,
    message: `${existing.productName} updated.`,
    item: classifyFoodItem(existing),
  });
});

export const deleteFoodItem = asyncHandler(async (req, res) => {
  const deleted = await FoodItem.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!deleted) {
    throw new ApiError(404, 'Food item not found.');
  }

  res.status(200).json({
    success: true,
    message: `${deleted.productName} removed from pantry.`,
  });
});

export const consumeFoodItem = asyncHandler(async (req, res) => {
  const item = await FoodItem.findOne({ _id: req.params.id, userId: req.user._id });
  if (!item) {
    throw new ApiError(404, 'Food item not found.');
  }

  if (item.status === 'consumed') {
    throw new ApiError(400, 'This item is already marked as consumed.');
  }

  const consumeQty = req.validatedBody?.quantity
    ? Math.min(item.quantity, Number(req.validatedBody.quantity))
    : item.quantity;

  const originalQty = item.quantity;
  const remainingQty = Math.max(0, Number((item.quantity - consumeQty).toFixed(2)));

  let estimatedValue = null;
  if (typeof item.purchasePrice === 'number' && originalQty > 0) {
    estimatedValue = Number(((item.purchasePrice * consumeQty) / originalQty).toFixed(2));
  }

  item.consumedQuantity = Number(((item.consumedQuantity || 0) + consumeQty).toFixed(2));
  item.quantity = remainingQty;
  if (remainingQty === 0) {
    item.status = 'consumed';
    item.consumedAt = new Date();
  }
  await item.save();

  await WasteLog.create({
    userId: req.user._id,
    foodItemId: item._id,
    productName: item.productName,
    category: item.category,
    eventType: 'consumed',
    quantity: consumeQty,
    unit: item.unit,
    estimatedValue,
    eventDate: new Date(),
  });

  res.status(200).json({
    success: true,
    message:
      remainingQty === 0
        ? `${item.productName} marked as consumed.`
        : `Consumed ${consumeQty} ${item.unit} of ${item.productName}.`,
    item: classifyFoodItem(item),
  });
});
