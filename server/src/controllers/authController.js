import User from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  CSRF_COOKIE_NAME,
  clearAuthCookie,
  issueCsrfCookie,
  setAuthCookie,
  signAuthToken,
} from '../utils/jwt.js';
import { serializeUser } from '../utils/serializers.js';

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
      return next(new AppError('Invalid email or password', 401));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(new AppError('Invalid email or password', 401));
    }

    const token = signAuthToken(user._id);
    setAuthCookie(res, token);

    return res.status(200).json({
      user: serializeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export function logout(_req, res) {
  clearAuthCookie(res);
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
