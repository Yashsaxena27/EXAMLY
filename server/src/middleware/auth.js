import User from '../models/User.js';
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/jwt.js';
import { AppError } from './errorHandler.js';

export async function authenticate(req, _res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      return next(new AppError('Authentication required', 401));
    }

    const decoded = verifyAuthToken(token);
    if (!decoded?.sub) {
      return next(new AppError('Invalid authentication session', 401));
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return next(new AppError('Account no longer exists', 401));
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }
    return next(new AppError('Invalid or expired session', 401));
  }
}

export function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Administrator access required', 403));
  }
  return next();
}
