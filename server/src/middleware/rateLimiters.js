import rateLimit from 'express-rate-limit';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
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
  skip: (req) =>
    process.env.NODE_ENV === 'test' && !req.headers['x-test-rate-limit'],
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
  skip: (req) =>
    process.env.NODE_ENV === 'test' && !req.headers['x-test-rate-limit'],
  message: {
    status: 'error',
    message: 'Too many registration attempts. Please try again later.',
  },
});
