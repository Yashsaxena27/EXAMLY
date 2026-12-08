import jwt from 'jsonwebtoken';
import { AppError } from '../middleware/errorHandler.js';

export const AUTH_COOKIE_NAME = 'examly_token';

const DEFAULT_EXPIRES_IN = '1d';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new AppError(
      'Server authentication secret (JWT_SECRET) is not configured',
      500
    );
  }
  return secret;
}

function parseMaxAgeMs(expiresIn) {
  if (typeof expiresIn === 'number' && Number.isFinite(expiresIn)) {
    return expiresIn * 1000;
  }
  if (typeof expiresIn !== 'string') {
    return ONE_DAY_MS;
  }
  const match = expiresIn.trim().match(/^(\d+)([smhd])$/i);
  if (!match) {
    return ONE_DAY_MS;
  }
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: ONE_DAY_MS,
  };
  return value * (multipliers[unit] || ONE_DAY_MS);
}

export function signAuthToken(userId) {
  const expiresIn = process.env.JWT_EXPIRES_IN?.trim() || DEFAULT_EXPIRES_IN;
  return jwt.sign({ sub: String(userId) }, getJwtSecret(), { expiresIn });
}

export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret());
}

export function getAuthCookieOptions() {
  const expiresIn = process.env.JWT_EXPIRES_IN?.trim() || DEFAULT_EXPIRES_IN;
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: parseMaxAgeMs(expiresIn),
  };
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
}

export function clearAuthCookie(res) {
  const { maxAge: _unused, ...clearOptions } = getAuthCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, clearOptions);
}
