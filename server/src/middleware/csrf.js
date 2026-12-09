import crypto from 'node:crypto';
import { AppError } from './errorHandler.js';
import { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME } from '../utils/jwt.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const DISALLOWED_FORM_CONTENT_TYPES = [
  'application/x-www-form-urlencoded',
  'multipart/form-data',
  'text/plain',
];

function normalizeOrigin(rawOrigin) {
  if (!rawOrigin || typeof rawOrigin !== 'string') return null;
  if (rawOrigin.trim().toLowerCase() === 'null') return 'null';
  try {
    return new URL(rawOrigin).origin;
  } catch {
    return null;
  }
}

function getRequestServerOrigin(req) {
  const host = req.get('x-forwarded-host') || req.get('host');
  if (!host) return null;
  const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
  return normalizeOrigin(`${proto.split(',')[0].trim()}://${host.split(',')[0].trim()}`);
}

function tokensMatch(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) {
    return false;
  }
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createCsrfProtection(configuredOrigins = []) {
  const allowedOriginSet = new Set(
    configuredOrigins.map((origin) => normalizeOrigin(origin)).filter(Boolean)
  );

  return (req, _res, next) => {
    if (SAFE_METHODS.has(req.method)) {
      return next();
    }

    const secFetchSite = req.get('sec-fetch-site')?.toLowerCase();
    if (secFetchSite === 'cross-site') {
      return next(
        new AppError('Cross-site request blocked by CSRF protection', 403)
      );
    }

    const contentType = req.get('content-type')?.toLowerCase() || '';
    if (
      DISALLOWED_FORM_CONTENT_TYPES.some((disallowed) =>
        contentType.includes(disallowed)
      )
    ) {
      return next(
        new AppError(
          'Unsupported content type for state-changing API request',
          403
        )
      );
    }

    const serverOrigin = getRequestServerOrigin(req);
    const validOrigins = new Set(allowedOriginSet);
    if (serverOrigin) {
      validOrigins.add(serverOrigin);
    }

    const originHeader = req.get('origin');
    const refererHeader = req.get('referer');

    if (originHeader !== undefined) {
      const normalized = normalizeOrigin(originHeader);
      if (!normalized || normalized === 'null' || !validOrigins.has(normalized)) {
        return next(new AppError('Request origin is not permitted', 403));
      }
    } else if (refererHeader !== undefined) {
      const refererOrigin = normalizeOrigin(refererHeader);
      if (!refererOrigin || !validOrigins.has(refererOrigin)) {
        return next(new AppError('Request referer is not permitted', 403));
      }
    }

    const hasBrowserOriginSignal = Boolean(
      originHeader !== undefined ||
        refererHeader !== undefined ||
        secFetchSite !== undefined
    );
    const hasAuthCookie = Boolean(req.cookies?.[AUTH_COOKIE_NAME]);
    const headerCsrf = req.get('x-csrf-token');
    const cookieCsrf = req.cookies?.[CSRF_COOKIE_NAME];

    if (headerCsrf !== undefined || (hasBrowserOriginSignal && hasAuthCookie)) {
      if (!tokensMatch(headerCsrf, cookieCsrf)) {
        return next(new AppError('Invalid or missing CSRF token', 403));
      }
    }

    return next();
  };
}
