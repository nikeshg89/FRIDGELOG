import { z } from 'zod';
import {
  FOOD_CATEGORIES,
  STORAGE_LOCATIONS,
  UNITS,
  DIET_TYPES,
  DIFFICULTY_LEVELS,
} from '../utils/constants.js';

const dateStringRegex = /^\d{4}-\d{2}-\d{2}$/;

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password is too long'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  preferences: z
    .object({
      theme: z.enum(['light', 'dark', 'system']).optional(),
      currency: z.enum(['INR', 'USD']).optional(),
      notifications: z
        .object({
          expiringToday: z.boolean().optional(),
          expiringSoon: z.boolean().optional(),
          expired: z.boolean().optional(),
          lowStock: z.boolean().optional(),
          recipeSuggestions: z.boolean().optional(),
        })
        .optional(),
    })
    .optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(100),
});

export const foodItemSchema = z
  .object({
    productName: z.string().trim().min(1, 'Product name is required').max(120),
    category: z.enum(FOOD_CATEGORIES),
    quantity: z.coerce.number().positive('Quantity must be greater than zero').max(100000),
    unit: z.enum(UNITS).default('pcs'),
    purchaseDate: z.string().regex(dateStringRegex, 'Purchase date must be YYYY-MM-DD'),
    expiryDate: z.string().regex(dateStringRegex, 'Expiry date must be YYYY-MM-DD'),
    storageLocation: z.enum(STORAGE_LOCATIONS).default('Refrigerator'),
    purchasePrice: z.union([z.coerce.number().min(0).max(1000000), z.literal(''), z.null()]).optional(),
    barcode: z.string().trim().max(40).nullable().optional(),
    image: z.string().trim().max(500).nullable().optional(),
    lowStockThreshold: z.coerce.number().min(0).max(10000).optional(),
    notes: z.string().trim().max(500).optional(),
    confirmPastExpiry: z.boolean().optional(),
  })
  .refine(
    (data) => data.expiryDate >= data.purchaseDate || Boolean(data.confirmPastExpiry),
    {
      message: 'Expiry date is earlier than purchase date. Confirm explicitly to save anyway.',
      path: ['expiryDate'],
    }
  );

export const foodItemUpdateSchema = z
  .object({
    productName: z.string().trim().min(1).max(120).optional(),
    category: z.enum(FOOD_CATEGORIES).optional(),
    quantity: z.coerce.number().min(0).max(100000).optional(),
    unit: z.enum(UNITS).optional(),
    purchaseDate: z.string().regex(dateStringRegex, 'Purchase date must be YYYY-MM-DD').optional(),
    expiryDate: z.string().regex(dateStringRegex, 'Expiry date must be YYYY-MM-DD').optional(),
    storageLocation: z.enum(STORAGE_LOCATIONS).optional(),
    purchasePrice: z.union([z.coerce.number().min(0).max(1000000), z.literal(''), z.null()]).optional(),
    barcode: z.string().trim().max(40).nullable().optional(),
    image: z.string().trim().max(500).nullable().optional(),
    lowStockThreshold: z.coerce.number().min(0).max(10000).optional(),
    notes: z.string().trim().max(500).optional(),
    confirmPastExpiry: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.purchaseDate && data.expiryDate && data.expiryDate < data.purchaseDate) {
        return Boolean(data.confirmPastExpiry);
      }
      return true;
    },
    {
      message: 'Expiry date is earlier than purchase date. Confirm explicitly to save anyway.',
      path: ['expiryDate'],
    }
  );

export const consumeFoodSchema = z.object({
  quantity: z.coerce.number().positive('Consumed quantity must be greater than zero').optional(),
});

export const shoppingItemSchema = z.object({
  itemName: z.string().trim().min(1, 'Item name is required').max(120),
  quantity: z.coerce.number().positive('Quantity must be greater than zero').default(1),
  unit: z.enum(UNITS).default('pcs'),
  category: z.enum(FOOD_CATEGORIES).default('Others'),
  source: z.enum(['manual', 'recipe', 'low_stock']).default('manual'),
  notes: z.string().trim().max(300).optional(),
});

export const shoppingItemUpdateSchema = z.object({
  itemName: z.string().trim().min(1).max(120).optional(),
  quantity: z.coerce.number().positive().optional(),
  unit: z.enum(UNITS).optional(),
  category: z.enum(FOOD_CATEGORIES).optional(),
  isPurchased: z.boolean().optional(),
  notes: z.string().trim().max(300).optional(),
});

export const recipeMatchSchema = z.object({
  dietType: z.enum(['All', ...DIET_TYPES]).default('All'),
  cuisine: z.string().trim().default('All'),
  maxTime: z.coerce.number().int().min(5).max(300).nullable().optional(),
  difficulty: z.enum(['All', ...DIFFICULTY_LEVELS]).default('All'),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const aiRecipeSchema = z.object({
  dietType: z.enum(DIET_TYPES).default('Vegetarian'),
  cuisine: z.string().trim().min(2).max(60).default('Indian'),
  maxTime: z.coerce.number().int().min(5).max(240).default(30),
  difficulty: z.enum(DIFFICULTY_LEVELS).default('Easy'),
  excludeNames: z.array(z.string().trim()).max(10).default([]),
});

export const favoriteRecipeSchema = z.object({
  name: z.string().trim().min(2).max(140),
  description: z.string().trim().max(500).optional().default(''),
  cuisine: z.string().trim().max(60).optional().default('Indian'),
  mealType: z.enum(['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Any']).optional().default('Any'),
  dietType: z.enum(DIET_TYPES).optional().default('Vegetarian'),
  ingredients: z.array(z.string().trim().min(1)).min(1),
  availableIngredients: z.array(z.string().trim()).optional().default([]),
  missingIngredients: z.array(z.string().trim()).optional().default([]),
  instructions: z.array(z.string().trim().min(1)).min(1),
  preparationTime: z.coerce.number().int().min(1).max(300),
  difficulty: z.enum(DIFFICULTY_LEVELS).optional().default('Easy'),
  servings: z.coerce.number().int().min(1).max(20).optional().default(2),
  source: z.enum(['catalog', 'ai']).optional().default('catalog'),
});
