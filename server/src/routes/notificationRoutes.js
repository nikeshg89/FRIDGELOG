import { Router } from 'express';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/errorMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/', listNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', validateObjectId('id'), markNotificationRead);
router.delete('/:id', validateObjectId('id'), deleteNotification);

export default router;
