import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { FoodItem } from '../models/FoodItem.js';
import { Recipe } from '../models/Recipe.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { classifyFoodItem } from '../services/expiryEngine.js';
import { matchRecipesToPantry } from '../services/recipeMatchingEngine.js';
import { generateRecipeWithGemini, isGeminiConfigured } from '../services/geminiService.js';
import { RECIPE_SAFETY_DISCLAIMER, escapeRegex } from '../utils/constants.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SEED_RECIPES_PATH = path.resolve(__dirname, '../../../seed/indianRecipes.json');

let cachedSeedRecipes = null;
function loadSeedRecipesFallback() {
  if (cachedSeedRecipes) return cachedSeedRecipes;
  try {
    const raw = fs.readFileSync(SEED_RECIPES_PATH, 'utf8');
    cachedSeedRecipes = JSON.parse(raw);
    return cachedSeedRecipes;
  } catch {
    return [];
  }
}

async function getCatalogRecipesWithFallback() {
  const dbRecipes = await Recipe.find({ isCatalog: true }).lean();
  if (dbRecipes.length > 0) return dbRecipes;
  return loadSeedRecipesFallback();
}

export const listRecipes = asyncHandler(async (req, res) => {
  const { search = '', cuisine = 'All', dietType = 'All', mealType = 'All', limit = 40 } = req.query;

  const query = { isCatalog: true };
  if (cuisine && cuisine !== 'All') {
    query.cuisine = { $regex: `^${escapeRegex(String(cuisine))}$`, $options: 'i' };
  }
  if (dietType && dietType !== 'All') {
    query.dietType = dietType;
  }
  if (mealType && mealType !== 'All') {
    query.mealType = mealType;
  }
  if (search && String(search).trim()) {
    const safe = escapeRegex(String(search).trim());
    query.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { ingredients: { $elemMatch: { $regex: safe, $options: 'i' } } },
    ];
  }

  const [recipes, rawPantry] = await Promise.all([
    Recipe.find(query)
      .sort({ name: 1 })
      .limit(Math.min(100, Number(limit) || 40))
      .lean(),
    FoodItem.find({ userId: req.user._id, status: 'active' }).lean(),
  ]);

  const classifiedPantry = rawPantry
    .map((item) => classifyFoodItem(item))
    .filter((i) => i.expiryStatus !== 'Expired');

  const priorityIngredients = classifiedPantry
    .filter(
      (i) =>
        i.expiryStatus === 'Expiring Today' ||
        i.expiryStatus === 'Expiring Soon' ||
        i.expiryStatus === 'Upcoming'
    )
    .sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999))
    .slice(0, 10)
    .map((i) => ({
      id: i._id,
      name: i.productName,
      quantity: i.quantity,
      unit: i.unit,
      expiryStatus: i.expiryStatus,
      daysRemaining: i.daysRemaining,
    }));

  res.status(200).json({
    success: true,
    count: recipes.length,
    geminiConfigured: isGeminiConfigured(),
    usablePantryCount: classifiedPantry.length,
    priorityIngredients,
    recipes,
    disclaimer: RECIPE_SAFETY_DISCLAIMER,
  });
});

export const matchRecipes = asyncHandler(async (req, res) => {
  const { dietType, cuisine, maxTime, difficulty, limit } = req.validatedBody;

  const [rawPantry, catalogRecipes] = await Promise.all([
    FoodItem.find({ userId: req.user._id, status: 'active' }).lean(),
    getCatalogRecipesWithFallback(),
  ]);

  const classifiedPantry = rawPantry.map((item) => classifyFoodItem(item));
  const matches = matchRecipesToPantry({
    recipes: catalogRecipes,
    pantryItems: classifiedPantry,
    dietType,
    cuisine,
    maxTime,
    difficulty,
    limit,
  });

  res.status(200).json({
    success: true,
    count: matches.length,
    usablePantryCount: classifiedPantry.filter((i) => i.expiryStatus !== 'Expired').length,
    matches,
    disclaimer: RECIPE_SAFETY_DISCLAIMER,
  });
});

export const aiGenerateRecipe = asyncHandler(async (req, res) => {
  const { dietType, cuisine, maxTime, difficulty, excludeNames } = req.validatedBody;

  const rawPantry = await FoodItem.find({ userId: req.user._id, status: 'active' }).lean();
  const classifiedPantry = rawPantry.map((item) => classifyFoodItem(item));
  const usable = classifiedPantry.filter((i) => i.expiryStatus !== 'Expired');

  if (usable.length === 0) {
    throw new ApiError(
      400,
      'Add at least one active (non-expired) ingredient to your pantry before generating a recipe.'
    );
  }

  try {
    const aiRecipe = await generateRecipeWithGemini({
      pantryItems: usable,
      dietType,
      cuisine,
      maxTime,
      difficulty,
      excludeNames,
    });

    return res.status(200).json({
      success: true,
      mode: 'gemini',
      fallbackUsed: false,
      recipe: aiRecipe,
      disclaimer: RECIPE_SAFETY_DISCLAIMER,
    });
  } catch (err) {
    // Graceful fallback to local deterministic Indian recipe dataset (MongoDB or seed JSON)
    const catalogRecipes = await getCatalogRecipesWithFallback();
    const excludeSet = new Set(excludeNames.map((n) => n.toLowerCase()));
    const eligibleCatalog = catalogRecipes.filter((r) => !excludeSet.has(r.name.toLowerCase()));

    const matches = matchRecipesToPantry({
      recipes: eligibleCatalog.length > 0 ? eligibleCatalog : catalogRecipes,
      pantryItems: usable,
      dietType,
      cuisine,
      maxTime,
      difficulty,
      limit: 5,
    });

    // Broaden cuisine/time/difficulty if strict filters return empty, preserving diet preference
    const fallbackMatches =
      matches.length > 0
        ? matches
        : matchRecipesToPantry({
            recipes: eligibleCatalog.length > 0 ? eligibleCatalog : catalogRecipes,
            pantryItems: usable,
            dietType,
            cuisine: 'All',
            maxTime: null,
            difficulty: 'All',
            limit: 5,
          });

    if (fallbackMatches.length === 0) {
      throw new ApiError(
        503,
        'AI recipe service is currently unavailable and no local catalog recipes matched.'
      );
    }

    let notice =
      'Gemini AI is temporarily unavailable. Showing the best match from the local Indian recipe dataset.';
    if (err.code === 'GEMINI_NOT_CONFIGURED' || err.message === 'GEMINI_NOT_CONFIGURED') {
      notice =
        'GEMINI_API_KEY is not configured in server/.env. Showing the best match from the local Indian recipe dataset.';
    } else if (err.code === 'GEMINI_TIMEOUT') {
      notice =
        'Gemini AI took too long to respond. Showing the best match from the local Indian recipe dataset.';
    } else if (err.code === 'GEMINI_INVALID_OUTPUT') {
      notice =
        'Gemini returned an unexpected format that failed validation. Showing the best match from the local Indian recipe dataset.';
    }

    return res.status(200).json({
      success: true,
      mode: 'local-fallback',
      fallbackUsed: true,
      notice,
      recipe: {
        ...fallbackMatches[0],
        source: 'catalog',
      },
      disclaimer: RECIPE_SAFETY_DISCLAIMER,
    });
  }
});

export const saveFavoriteRecipe = asyncHandler(async (req, res) => {
  const data = req.validatedBody;

  const existing = await Recipe.findOne({
    userId: req.user._id,
    isFavorite: true,
    name: data.name,
  });

  if (existing) {
    return res.status(200).json({
      success: true,
      message: `${existing.name} is already saved in your favorites.`,
      recipe: existing,
    });
  }

  const saved = await Recipe.create({
    ...data,
    userId: req.user._id,
    isCatalog: false,
    isFavorite: true,
  });

  res.status(201).json({
    success: true,
    message: `${saved.name} saved to favorites.`,
    recipe: saved,
  });
});

export const listFavoriteRecipes = asyncHandler(async (req, res) => {
  const favorites = await Recipe.find({ userId: req.user._id, isFavorite: true })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: favorites.length,
    recipes: favorites,
  });
});

export const deleteFavoriteRecipe = asyncHandler(async (req, res) => {
  const deleted = await Recipe.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
    isFavorite: true,
  });
  if (!deleted) {
    throw new ApiError(404, 'Favorite recipe not found.');
  }
  res.status(200).json({
    success: true,
    message: `${deleted.name} removed from favorites.`,
  });
});
