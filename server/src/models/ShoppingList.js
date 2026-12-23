import mongoose from 'mongoose';
import { FOOD_CATEGORIES, UNITS } from '../utils/constants.js';

const shoppingListSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      maxlength: [120, 'Item name cannot exceed 120 characters'],
    },
    quantity: {
      type: Number,
      required: true,
      min: [0.01, 'Quantity must be greater than zero'],
      default: 1,
    },
    unit: {
      type: String,
      enum: UNITS,
      default: 'pcs',
    },
    category: {
      type: String,
      enum: FOOD_CATEGORIES,
      default: 'Others',
    },
    isPurchased: {
      type: Boolean,
      default: false,
      index: true,
    },
    purchasedAt: {
      type: Date,
      default: null,
    },
    source: {
      type: String,
      enum: ['manual', 'recipe', 'low_stock'],
      default: 'manual',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Notes cannot exceed 300 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

shoppingListSchema.index({ userId: 1, isPurchased: 1, createdAt: -1 });

export const ShoppingList = mongoose.model('ShoppingList', shoppingListSchema);
