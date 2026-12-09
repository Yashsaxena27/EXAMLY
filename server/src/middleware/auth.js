import User from '../models/User.js';
import { recordAuditEvent } from '../services/auditService.js';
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

    const user = await User.findById(decoded.sub).lean();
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

export async function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'admin') {
    await recordAuditEvent({
      actorId: req.user?._id || null,
      eventType: 'ACCESS_DENIED',
      action: 'admin.access_denied',
      resourceType: 'route',
      resourceId: req.originalUrl?.split('?')[0] || null,
      outcome: 'denied',
      requestId: req.requestId,
      metadata: {
        method: req.method,
        role: req.user?.role || 'anonymous',
      },
    });
    return next(new AppError('Administrator access required', 403));
  }
  return next();
}
