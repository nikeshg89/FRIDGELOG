import mongoose from 'mongoose';
import { FOOD_CATEGORIES, UNITS } from '../utils/constants.js';

const foodProductSchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: FOOD_CATEGORIES,
      index: true,
    },
    defaultUnit: {
      type: String,
      required: true,
      enum: UNITS,
      default: 'pcs',
    },
    barcode: {
      type: String,
      default: null,
    },
    description: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export const FoodProduct = mongoose.model('FoodProduct', foodProductSchema);
