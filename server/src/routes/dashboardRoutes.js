import { Router } from 'express';
import {
  getDashboardSummary,
  getDashboardExpiry,
  getDashboardRecent,
} from '../controllers/dashboardController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/summary', getDashboardSummary);
router.get('/expiry', getDashboardExpiry);
router.get('/recent', getDashboardRecent);

export default router;
