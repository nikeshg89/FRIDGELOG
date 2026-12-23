import { Router } from 'express';
import {
  listShoppingItems,
  createShoppingItem,
  updateShoppingItem,
  deleteShoppingItem,
  togglePurchaseItem,
} from '../controllers/shoppingController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody, validateObjectId } from '../middleware/errorMiddleware.js';
import { shoppingItemSchema, shoppingItemUpdateSchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);
router.get('/', listShoppingItems);
router.post('/', validateBody(shoppingItemSchema), createShoppingItem);
router.put('/:id', validateObjectId('id'), validateBody(shoppingItemUpdateSchema), updateShoppingItem);
router.delete('/:id', validateObjectId('id'), deleteShoppingItem);
router.patch('/:id/purchase', validateObjectId('id'), togglePurchaseItem);

export default router;
