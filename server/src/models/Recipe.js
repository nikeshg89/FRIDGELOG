import mongoose from 'mongoose';
import { DIET_TYPES, DIFFICULTY_LEVELS } from '../utils/constants.js';

const recipeSchema = new mongoose.Schema(
  {
    // null for shared catalog recipes, set for user-saved or AI-generated recipes
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    slug: {
      type: String,
      trim: true,
      default: undefined,
    },
    isCatalog: {
      type: Boolean,
      default: false,
      index: true,
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
    source: {
      type: String,
      enum: ['catalog', 'ai'],
      default: 'catalog',
    },
    name: {
      type: String,
      required: [true, 'Recipe name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    cuisine: {
      type: String,
      trim: true,
      default: 'Indian',
      index: true,
    },
    mealType: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Any'],
      default: 'Lunch',
      index: true,
    },
    dietType: {
      type: String,
      enum: DIET_TYPES,
      default: 'Vegetarian',
      index: true,
    },
    ingredients: {
      type: [String],
      required: true,
      validate: [(v) => v.length > 0, 'Recipe must include at least one ingredient'],
    },
    availableIngredients: {
      type: [String],
      default: [],
    },
    missingIngredients: {
      type: [String],
      default: [],
    },
    instructions: {
      type: [String],
      required: true,
      validate: [(v) => v.length > 0, 'Recipe must include preparation steps'],
    },
    preparationTime: {
      type: Number,
      required: true,
      min: 1,
    },
    difficulty: {
      type: String,
      enum: DIFFICULTY_LEVELS,
      default: 'Easy',
    },
    servings: {
      type: Number,
      default: 2,
      min: 1,
    },
  },
  {
    timestamps: true,
  }
);

recipeSchema.index(
  { slug: 1 },
  { unique: true, partialFilterExpression: { slug: { $type: 'string' } } }
);
recipeSchema.index({ userId: 1, isFavorite: 1, createdAt: -1 });
recipeSchema.index({ isCatalog: 1, dietType: 1, cuisine: 1 });

export const Recipe = mongoose.model('Recipe', recipeSchema);
