import User from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { recordAuditEvent } from '../services/auditService.js';
import {
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  clearAuthCookie,
  issueCsrfCookie,
  setAuthCookie,
  signAuthToken,
  verifyAuthToken,
} from '../utils/jwt.js';
import { serializeUser } from '../utils/serializers.js';

function getSafeEmailDomain(email) {
  if (typeof email !== 'string' || !email.includes('@')) return null;
  return email.split('@')[1]?.slice(0, 80) || null;
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return next(
        new AppError('An account with this email already exists', 409)
      );
    }

    const user = await User.create({
      name,
      email,
      password,
      role: 'student',
    });

    const token = signAuthToken(user._id);
    setAuthCookie(res, token);

    await recordAuditEvent({
      actorId: user._id,
      eventType: 'USER_REGISTERED',
      action: 'auth.register',
      resourceType: 'user',
      resourceId: String(user._id),
      outcome: 'success',
      requestId: req.requestId,
      metadata: {
        role: user.role,
        emailDomain: getSafeEmailDomain(user.email),
      },
    });

    return res.status(201).json({
      user: serializeUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return next(
        new AppError('An account with this email already exists', 409)
      );
    }
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      await recordAuditEvent({
        actorId: null,
        eventType: 'LOGIN_FAILURE',
        action: 'auth.login',
        resourceType: 'auth_session',
        outcome: 'failure',
        requestId: req.requestId,
        metadata: {
          reason: 'user_not_found',
          emailDomain: getSafeEmailDomain(email),
        },
      });
      return next(new AppError('Invalid email or password', 401));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      await recordAuditEvent({
        actorId: user._id,
        eventType: 'LOGIN_FAILURE',
        action: 'auth.login',
        resourceType: 'auth_session',
        resourceId: String(user._id),
        outcome: 'failure',
        requestId: req.requestId,
        metadata: {
          reason: 'invalid_password',
          emailDomain: getSafeEmailDomain(email),
        },
      });
      return next(new AppError('Invalid email or password', 401));
    }

    const token = signAuthToken(user._id);
    setAuthCookie(res, token);

    await recordAuditEvent({
      actorId: user._id,
      eventType: 'LOGIN_SUCCESS',
      action: 'auth.login',
      resourceType: 'auth_session',
      resourceId: String(user._id),
      outcome: 'success',
      requestId: req.requestId,
      metadata: {
        role: user.role,
      },
    });

    return res.status(200).json({
      user: serializeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export async function logout(req, res) {
  let actorId = null;
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (token) {
    try {
      const decoded = verifyAuthToken(token);
      if (decoded?.sub) actorId = decoded.sub;
    } catch {
      actorId = null;
    }
  }

  clearAuthCookie(res);

  await recordAuditEvent({
    actorId,
    eventType: 'LOGOUT',
    action: 'auth.logout',
    resourceType: 'auth_session',
    resourceId: actorId ? String(actorId) : null,
    outcome: 'success',
    requestId: req.requestId,
  });

  return res.status(200).json({
    message: 'Logged out successfully',
  });
}

export function getMe(req, res) {
  if (!req.cookies?.[CSRF_COOKIE_NAME]) {
    issueCsrfCookie(res);
  }
  return res.status(200).json({
    user: serializeUser(req.user),
  });
}

export function getCsrfToken(req, res) {
  const token = req.cookies?.[CSRF_COOKIE_NAME] || issueCsrfCookie(res);
  return res.status(200).json({ csrfToken: token });
}

export async function updateProfile(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { name: req.body.name } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!user) {
      return next(new AppError('Account no longer exists', 404));
    }

    return res.status(200).json({
      user: serializeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return next(new AppError('Account no longer exists', 404));
    }

    const matches = await user.comparePassword(currentPassword);
    if (!matches) {
      return next(new AppError('Current password is incorrect', 401));
    }

    user.password = newPassword;
    await user.save();

    const token = signAuthToken(user._id);
    setAuthCookie(res, token);

    return res.status(200).json({
      message: 'Password updated successfully',
    });
  } catch (error) {
    return next(error);
  }
}
