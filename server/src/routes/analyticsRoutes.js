import { Router } from 'express';
import {
  getAnalyticsSummary,
  getMonthlyAnalytics,
  getCategoryAnalytics,
} from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/summary', getAnalyticsSummary);
router.get('/monthly', getMonthlyAnalytics);
router.get('/categories', getCategoryAnalytics);

export default router;
