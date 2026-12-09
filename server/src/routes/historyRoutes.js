import { Router } from 'express';
import { getStudentAnalytics } from '../controllers/analyticsController.js';
import { getHistory } from '../controllers/examController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/', getHistory);
router.get('/analytics', getStudentAnalytics);

export default router;
