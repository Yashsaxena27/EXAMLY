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
import { validate } from '../middleware/validate.js';
import { saveAnswerSchema } from '../validators/examValidators.js';

const router = Router();

router.use(authenticate);

router.post('/start', startExam);
router.get('/active', getActiveExam);
router.get('/:attemptId', getExamAttempt);
router.patch('/:attemptId/answers', validate(saveAnswerSchema), saveAnswer);
router.post('/:attemptId/submit', submitExam);
router.get('/:attemptId/result', getExamResult);

export default router;
