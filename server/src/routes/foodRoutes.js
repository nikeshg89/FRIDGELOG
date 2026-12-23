import { Router } from 'express';
import {
  listFoodItems,
  getFoodItem,
  createFoodItem,
  updateFoodItem,
  deleteFoodItem,
  consumeFoodItem,
} from '../controllers/foodController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody, validateObjectId } from '../middleware/errorMiddleware.js';
import {
  foodItemSchema,
  foodItemUpdateSchema,
  consumeFoodSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);
router.get('/', listFoodItems);
router.post('/', validateBody(foodItemSchema), createFoodItem);
router.get('/:id', validateObjectId('id'), getFoodItem);
router.put('/:id', validateObjectId('id'), validateBody(foodItemUpdateSchema), updateFoodItem);
router.delete('/:id', validateObjectId('id'), deleteFoodItem);
router.patch('/:id/consume', validateObjectId('id'), validateBody(consumeFoodSchema), consumeFoodItem);

export default router;
