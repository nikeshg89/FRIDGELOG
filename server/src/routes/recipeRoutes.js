import { Router } from 'express';
import {
  listRecipes,
  matchRecipes,
  aiGenerateRecipe,
  saveFavoriteRecipe,
  listFavoriteRecipes,
  deleteFavoriteRecipe,
} from '../controllers/recipeController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody, validateObjectId } from '../middleware/errorMiddleware.js';
import {
  recipeMatchSchema,
  aiRecipeSchema,
  favoriteRecipeSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);
router.get('/', listRecipes);
router.post('/match', validateBody(recipeMatchSchema), matchRecipes);
router.post('/ai-generate', validateBody(aiRecipeSchema), aiGenerateRecipe);
router.get('/favorites', listFavoriteRecipes);
router.post('/favorites', validateBody(favoriteRecipeSchema), saveFavoriteRecipe);
router.delete('/favorites/:id', validateObjectId('id'), deleteFavoriteRecipe);

export default router;
