import { Router } from 'express';
import {
  getActiveExam,
  getExamAttempt,
  getExamResult,
  saveAnswer,
  startExam,
  submitExam,
} from '../controllers/examController.js';
import { authenticate } from '../middleware/auth.js';
import {
  examAnswerLimiter,
  examStartLimiter,
  examSubmitLimiter,
} from '../middleware/rateLimiters.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import { saveAnswerSchema } from '../validators/examValidators.js';

const router = Router();

router.use(authenticate);

router.post('/start', examStartLimiter, startExam);
router.get('/active', getActiveExam);
router.get('/:attemptId', validateObjectId('attemptId'), getExamAttempt);
router.patch(
  '/:attemptId/answers',
  validateObjectId('attemptId'),
  examAnswerLimiter,
  validate(saveAnswerSchema),
  saveAnswer
);
router.post(
  '/:attemptId/submit',
  validateObjectId('attemptId'),
  examSubmitLimiter,
  submitExam
);
router.get('/:attemptId/result', validateObjectId('attemptId'), getExamResult);

export default router;
