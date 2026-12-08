import { Router } from 'express';
import { getHistory } from '../controllers/examController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/', getHistory);

export default router;
