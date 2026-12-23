import { FoodProduct } from '../models/FoodProduct.js';
import { asyncHandler } from '../utils/ApiError.js';
import { lookupBarcodeOpenFoodFacts } from '../services/openFoodFactsService.js';
import { escapeRegex } from '../utils/constants.js';

export const lookupBarcode = asyncHandler(async (req, res) => {
  const result = await lookupBarcodeOpenFoodFacts(req.params.barcode);
  res.status(200).json({
    success: true,
    ...result,
  });
});

export const searchProductCatalog = asyncHandler(async (req, res) => {
  const { search = '', category = 'All', limit = 25 } = req.query;
  const query = {};
  if (category && category !== 'All') {
    query.category = category;
  }
  if (search && String(search).trim()) {
    const safe = escapeRegex(String(search).trim());
    query.productName = { $regex: safe, $options: 'i' };
  }

  const products = await FoodProduct.find(query)
    .sort({ productName: 1 })
    .limit(Math.min(120, Number(limit) || 25))
    .lean();

  res.status(200).json({
    success: true,
    count: products.length,
    products,
    note: 'Catalog items are for quick product selection only. Always enter actual expiry dates from the product label.',
  });
});
