import { normalizeIngredientName } from '../utils/constants.js';

/**
 * Simple singularization helper so "tomatoes" matches "tomato" and "peas" matches "pea".
 */
function canonicalToken(token) {
  if (!token) return '';
  if (token.endsWith('ies') && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith('oes') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('es') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('s') && !token.endsWith('ss') && token.length > 3) return token.slice(0, -1);
  return token;
}

function tokenize(name) {
  return normalizeIngredientName(name)
    .split(' ')
    .filter((w) => w.length > 1)
    .map(canonicalToken);
}

function ingredientsMatch(recipeIngredient, pantryIngredient) {
  const recNorm = normalizeIngredientName(recipeIngredient);
  const panNorm = normalizeIngredientName(pantryIngredient);
  if (!recNorm || !panNorm) return false;
  if (recNorm === panNorm) return true;

  const recTokens = tokenize(recNorm);
  const panTokens = tokenize(panNorm);
  if (recTokens.length === 0 || panTokens.length === 0) return false;

  const recJoined = recTokens.join(' ');
  const panJoined = panTokens.join(' ');
  if (recJoined === panJoined) return true;

  // Match if one full phrase is contained inside the other (e.g. "basmati rice" <-> "rice")
  if (recJoined.includes(panJoined) || panJoined.includes(recJoined)) {
    return true;
  }

  // Fallback token overlap for multi-word names (require all tokens of the shorter name)
  const [shorter, longer] =
    recTokens.length <= panTokens.length ? [recTokens, panTokens] : [panTokens, recTokens];
  const longerSet = new Set(longer);
  return shorter.length > 0 && shorter.every((t) => longerSet.has(t));
}

/**
 * Deterministic local recipe matching engine.
 * Prioritizes recipes that match more pantry ingredients and use items nearing expiry.
 */
export function matchRecipesToPantry({
  recipes = [],
  pantryItems = [],
  dietType = 'All',
  cuisine = 'All',
  maxTime = null,
  difficulty = 'All',
  limit = 12,
}) {
  // Exclude consumed and already expired items from active cooking recommendations
  const usablePantry = pantryItems.filter(
    (item) => item.expiryStatus !== 'Consumed' && item.expiryStatus !== 'Expired'
  );

  const filteredRecipes = recipes.filter((recipe) => {
    if (dietType && dietType !== 'All' && recipe.dietType !== dietType) return false;
    if (cuisine && cuisine !== 'All' && cuisine !== 'Indian') {
      if (recipe.cuisine.toLowerCase() !== cuisine.toLowerCase()) return false;
    } else if (cuisine === 'Indian') {
      const indianCuisines = new Set(['indian', 'north indian', 'south indian', 'west indian', 'east indian', 'street food']);
      if (!indianCuisines.has((recipe.cuisine || '').toLowerCase())) return false;
    }
    if (maxTime && Number(recipe.preparationTime) > Number(maxTime)) return false;
    if (difficulty && difficulty !== 'All' && recipe.difficulty !== difficulty) return false;
    return true;
  });

  const scored = filteredRecipes.map((recipe) => {
    const plain = typeof recipe.toObject === 'function' ? recipe.toObject() : { ...recipe };
    const recipeIngredients = Array.isArray(plain.ingredients) ? plain.ingredients : [];

    const availableIngredients = [];
    const missingIngredients = [];
    const expiringIngredientsUsed = new Set();

    for (const ing of recipeIngredients) {
      let bestMatch = null;
      for (const pantryItem of usablePantry) {
        if (ingredientsMatch(ing, pantryItem.productName)) {
          if (
            !bestMatch ||
            (pantryItem.daysRemaining ?? 999) < (bestMatch.daysRemaining ?? 999)
          ) {
            bestMatch = pantryItem;
          }
        }
      }

      if (bestMatch) {
        availableIngredients.push(ing);
        if (
          bestMatch.expiryStatus === 'Expiring Today' ||
          bestMatch.expiryStatus === 'Expiring Soon' ||
          bestMatch.expiryStatus === 'Upcoming'
        ) {
          expiringIngredientsUsed.add(bestMatch.productName);
        }
      } else {
        missingIngredients.push(ing);
      }
    }

    const totalCount = recipeIngredients.length || 1;
    const matchPercentage = Math.round((availableIngredients.length / totalCount) * 100);
    const expiringCount = expiringIngredientsUsed.size;

    // Relevance score gives extra weight to recipes rescuing expiring items
    const relevanceScore = matchPercentage + expiringCount * 15;

    return {
      ...plain,
      id: plain._id ? plain._id.toString() : plain.slug || plain.name,
      availableIngredients,
      missingIngredients,
      expiringIngredientsUsed: Array.from(expiringIngredientsUsed),
      matchedCount: availableIngredients.length,
      totalIngredients: recipeIngredients.length,
      matchPercentage,
      relevanceScore,
    };
  });

  scored.sort((a, b) => {
    if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
    if (b.matchPercentage !== a.matchPercentage) return b.matchPercentage - a.matchPercentage;
    if (b.expiringIngredientsUsed.length !== a.expiringIngredientsUsed.length) {
      return b.expiringIngredientsUsed.length - a.expiringIngredientsUsed.length;
    }
    return (a.preparationTime || 999) - (b.preparationTime || 999);
  });

  return scored.slice(0, limit);
}
