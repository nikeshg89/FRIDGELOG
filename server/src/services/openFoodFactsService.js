import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const CATEGORY_MAP = [
  { keywords: ['milk', 'cheese', 'butter', 'yogurt', 'curd', 'paneer', 'dairy', 'cream', 'ghee'], category: 'Dairy' },
  { keywords: ['fruit', 'apple', 'banana', 'mango', 'orange', 'berry', 'grape'], category: 'Fruits' },
  { keywords: ['vegetable', 'tomato', 'potato', 'onion', 'spinach', 'carrot'], category: 'Vegetables' },
  { keywords: ['rice', 'wheat', 'flour', 'atta', 'oat', 'grain', 'cereal', 'pasta', 'noodle', 'dal', 'lentil', 'pulse'], category: 'Grains' },
  { keywords: ['meat', 'chicken', 'fish', 'egg', 'poultry', 'seafood', 'mutton'], category: 'Meat' },
  { keywords: ['bread', 'bakery', 'cake', 'biscuit', 'cookie', 'bun', 'toast', 'rusk'], category: 'Bakery' },
  { keywords: ['beverage', 'drink', 'juice', 'tea', 'coffee', 'soda', 'water'], category: 'Beverages' },
  { keywords: ['spice', 'masala', 'turmeric', 'chilli', 'pepper', 'salt', 'condiment'], category: 'Spices' },
  { keywords: ['snack', 'chip', 'sauce', 'jam', 'spread', 'packaged', 'canned', 'instant'], category: 'Packaged Foods' },
];

function mapCategory(tags = [], text = '') {
  const combined = `${tags.join(' ')} ${text}`.toLowerCase();
  for (const entry of CATEGORY_MAP) {
    if (entry.keywords.some((kw) => combined.includes(kw))) {
      return entry.category;
    }
  }
  return 'Packaged Foods';
}

export async function lookupBarcodeOpenFoodFacts(barcode) {
  const cleaned = String(barcode || '').replace(/[^0-9A-Za-z]/g, '').trim();
  if (!/^[0-9]{6,18}$/.test(cleaned)) {
    throw new ApiError(400, 'Please enter a valid numeric barcode (6 to 18 digits).');
  }

  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(cleaned)}.json?fields=code,product_name,product_name_en,brands,categories_tags,categories,image_front_url,image_url,ingredients_text,ingredients_text_en,quantity`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  let response;
  try {
    response = await fetch(url, {
      headers: {
        'User-Agent': env.openFoodFactsUserAgent,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new ApiError(504, 'Product lookup timed out. You can enter product details manually.');
    }
    throw new ApiError(502, 'Unable to reach Open Food Facts right now. Please enter details manually.');
  } finally {
    clearTimeout(timeout);
  }

  if (response.status === 404) {
    return { found: false, barcode: cleaned, message: 'Product not found in Open Food Facts. Enter details manually.' };
  }

  if (!response.ok) {
    throw new ApiError(502, `Open Food Facts returned status ${response.status}. Please enter details manually.`);
  }

  const payload = await response.json();
  if (!payload || payload.status !== 1 || !payload.product) {
    return { found: false, barcode: cleaned, message: 'Product not found in Open Food Facts. Enter details manually.' };
  }

  const p = payload.product;
  const productName = p.product_name_en || p.product_name || '';

  return {
    found: true,
    barcode: cleaned,
    product: {
      productName: productName.trim() || `Product ${cleaned}`,
      brand: (p.brands || '').trim() || null,
      category: mapCategory(p.categories_tags || [], `${p.categories || ''} ${productName}`),
      rawCategory: (p.categories || '').trim() || null,
      quantityText: (p.quantity || '').trim() || null,
      image: p.image_front_url || p.image_url || null,
      ingredients: (p.ingredients_text_en || p.ingredients_text || '').trim() || null,
    },
    attribution: {
      source: 'Open Food Facts',
      url: `https://world.openfoodfacts.org/product/${encodeURIComponent(cleaned)}`,
      note: 'Externally sourced product metadata is provided by Open Food Facts (ODbL) and does not contain verified expiry information. Please enter the actual expiry date from the product label.',
    },
  };
}
