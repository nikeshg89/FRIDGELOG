import mongoose from 'mongoose';
import { FOOD_CATEGORIES, UNITS } from '../utils/constants.js';

const wasteLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    foodItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodItem',
      default: null,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: FOOD_CATEGORIES,
    },
    eventType: {
      type: String,
      required: true,
      enum: ['consumed', 'expired'],
      index: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
    unit: {
      type: String,
      enum: UNITS,
      default: 'pcs',
    },
    // Null when user did not record a purchase price (never fabricate cost data)
    estimatedValue: {
      type: Number,
      min: 0,
      default: null,
    },
    eventDate: {
      type: Date,
      required: true,
      index: true,
    },
    dedupeKey: {
      type: String,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

wasteLogSchema.index({ userId: 1, eventDate: -1 });
wasteLogSchema.index({ userId: 1, eventType: 1, category: 1 });
wasteLogSchema.index(
  { userId: 1, dedupeKey: 1 },
  { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } }
);

export const WasteLog = mongoose.model('WasteLog', wasteLogSchema);
