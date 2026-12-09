import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

function testAwareSkip(req) {
  return process.env.NODE_ENV === 'test' && !req.headers['x-test-rate-limit'];
}

function userOrIpKey(req) {
  if (req.user?._id) {
    return `user:${String(req.user._id)}`;
  }
  return ipKeyGenerator(req.ip || '127.0.0.1');
}

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: testAwareSkip,
  message: {
    status: 'error',
    message: 'Too many requests, please try again later.',
  },
});

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  skip: testAwareSkip,
  message: {
    status: 'error',
    message: 'Too many login attempts. Please wait 15 minutes before trying again.',
  },
});

export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: testAwareSkip,
  message: {
    status: 'error',
    message: 'Too many registration attempts. Please try again later.',
  },
});

export const examStartLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  skip: testAwareSkip,
  message: {
    status: 'error',
    message: 'Too many examination start requests. Please wait a moment and try again.',
  },
});

export const examAnswerLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 180,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  skip: testAwareSkip,
  message: {
    status: 'error',
    message: 'Too many answer updates in a short period. Please slow down.',
  },
});

export const examSubmitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  skip: testAwareSkip,
  message: {
    status: 'error',
    message: 'Too many submission requests. Please wait before retrying.',
  },
});

export const adminMutationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  skip: testAwareSkip,
  message: {
    status: 'error',
    message: 'Too many administrative changes. Please try again shortly.',
  },
});
