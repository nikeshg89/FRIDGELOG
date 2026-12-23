import mongoose from 'mongoose';
import { FOOD_CATEGORIES, STORAGE_LOCATIONS, UNITS } from '../utils/constants.js';

const foodItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [120, 'Product name cannot exceed 120 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: FOOD_CATEGORIES,
      index: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      enum: UNITS,
      default: 'pcs',
    },
    purchaseDate: {
      type: Date,
      required: [true, 'Purchase date is required'],
    },
    expiryDate: {
      type: Date,
      required: [true, 'Expiry date is required'],
      index: true,
    },
    storageLocation: {
      type: String,
      enum: STORAGE_LOCATIONS,
      default: 'Refrigerator',
    },
    purchasePrice: {
      type: Number,
      min: [0, 'Purchase price cannot be negative'],
      default: null,
    },
    barcode: {
      type: String,
      trim: true,
      default: null,
    },
    image: {
      type: String,
      trim: true,
      default: null,
    },
    status: {
      type: String,
      enum: ['active', 'consumed'],
      default: 'active',
      index: true,
    },
    consumedAt: {
      type: Date,
      default: null,
    },
    consumedQuantity: {
      type: Number,
      min: 0,
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      min: 0,
      default: 1,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for frequently used pantry and expiry queries
foodItemSchema.index({ userId: 1, status: 1, expiryDate: 1 });
foodItemSchema.index({ userId: 1, category: 1, status: 1 });
foodItemSchema.index({ userId: 1, createdAt: -1 });

export const FoodItem = mongoose.model('FoodItem', foodItemSchema);
