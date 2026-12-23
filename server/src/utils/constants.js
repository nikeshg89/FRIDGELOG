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

export const DIET_TYPES = ['Vegetarian', 'Non-Vegetarian'];

export const DIFFICULTY_LEVELS = ['Easy', 'Medium', 'Hard'];

export const EXPIRY_STATUSES = [
  'Expired',
  'Expiring Today',
  'Expiring Soon',
  'Upcoming',
  'Fresh',
  'Consumed',
];

export const FOOD_SAFETY_DISCLAIMER =
  'Inventory reminders are based solely on the expiry date you entered. Actual food safety depends on product condition, storage temperature, and manufacturer guidance.';

export const RECIPE_SAFETY_DISCLAIMER =
  'AI-generated and catalog recipes are provided for culinary inspiration only and do not guarantee food safety. Always verify ingredient freshness and follow safe cooking practices.';

export function escapeRegex(input = '') {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function normalizeIngredientName(name = '') {
  return String(name)
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(fresh|ripe|chopped|diced|sliced|minced|grated|boiled|cooked|raw|dried|whole|organic|large|small|medium|powdered|crushed|amul|mother|dairy|tata|aashirvaad|mdh|everest|haldiram|britannia|nestle|maggi|fortune|saffola|pack|packet|frozen)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
