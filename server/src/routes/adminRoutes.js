import { Router } from 'express';
import {
  createQuestion,
  deleteQuestion,
  getAdminDashboard,
  listQuestions,
  updateQuestion,
} from '../controllers/adminController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createQuestionSchema,
  updateQuestionSchema,
} from '../validators/adminValidators.js';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/dashboard', getAdminDashboard);
router.get('/questions', listQuestions);
router.post('/questions', validate(createQuestionSchema), createQuestion);
router.patch('/questions/:id', validate(updateQuestionSchema), updateQuestion);
router.delete('/questions/:id', deleteQuestion);

export default router;
