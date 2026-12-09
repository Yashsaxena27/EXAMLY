import { Router } from 'express';
import {
  getAdminAnalyticsOverview,
  getAdminAttemptAnalytics,
  getAdminCategoryAnalytics,
  getAdminStudents,
} from '../controllers/analyticsController.js';
import {
  createQuestion,
  deleteQuestion,
  getAdminDashboard,
  getAuditLogs,
  listQuestions,
  updateQuestion,
} from '../controllers/adminController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { adminMutationLimiter } from '../middleware/rateLimiters.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import {
  createQuestionSchema,
  updateQuestionSchema,
} from '../validators/adminValidators.js';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/dashboard', getAdminDashboard);
router.get('/analytics/overview', getAdminAnalyticsOverview);
router.get('/analytics/categories', getAdminCategoryAnalytics);
router.get('/analytics/attempts', getAdminAttemptAnalytics);
router.get('/students', getAdminStudents);
router.get('/audit-logs', getAuditLogs);
router.get('/questions', listQuestions);
router.post(
  '/questions',
  adminMutationLimiter,
  validate(createQuestionSchema),
  createQuestion
);
router.patch(
  '/questions/:id',
  validateObjectId('id'),
  adminMutationLimiter,
  validate(updateQuestionSchema),
  updateQuestion
);
router.delete(
  '/questions/:id',
  validateObjectId('id'),
  adminMutationLimiter,
  deleteQuestion
);

export default router;
