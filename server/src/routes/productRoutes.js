import { Router } from 'express';
import { lookupBarcode, searchProductCatalog } from '../controllers/productController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/catalog', searchProductCatalog);
router.get('/barcode/:barcode', lookupBarcode);

export default router;
