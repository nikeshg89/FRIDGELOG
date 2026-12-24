import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const AUTH_COOKIE_NAME = 'fridgelog_token';

export function signToken(userId) {
  return jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

export function setAuthCookie(res, token) {
  const maxAgeMs = 7 * 24 * 60 * 60 * 1000;
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'strict' : 'lax',
    path: '/',
    maxAge: maxAgeMs,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'strict' : 'lax',
    path: '/',
  });
}

/**
 * Authenticates requests via HTTP-only cookie (primary) or Bearer header (optional fallback for API tests).
 */
export async function requireAuth(req, res, next) {
  try {
    let token = req.cookies?.[AUTH_COOKIE_NAME] || null;
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.slice(7).trim();
    }

    if (!token) {
      throw new ApiError(401, 'Authentication required. Please log in.');
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.sub);
    if (!user) {
      clearAuthCookie(res);
      throw new ApiError(401, 'Session is no longer valid. Please log in again.');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      clearAuthCookie(res);
      return next(new ApiError(401, 'Invalid or expired session. Please log in again.'));
    }
    next(err);
  }
}

/**
 * Origin-based CSRF protection for cookie-authenticated state-changing requests.
 */
export function csrfOriginCheck(req, res, next) {
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
  if (safeMethods.has(req.method)) return next();

  // requireAuth prefers the cookie, so a Bearer header is not a CSRF bypass
  // when a cookie is also present.
  const hasCookie = Boolean(req.cookies?.[AUTH_COOKIE_NAME]);
  const authorization = req.headers.authorization;
  const hasBearer =
    typeof authorization === 'string' &&
    authorization.startsWith('Bearer ') &&
    authorization.slice(7).trim().length > 0;

  if (!hasCookie && hasBearer) return next();
  if (!hasCookie) return next();

  const origin = req.headers.origin;
  const referer = req.headers.referer;

  if (origin) {
    try {
      const originValue = new URL(origin).origin;
      if (origin !== originValue || !env.allowedOrigins.has(originValue)) {
        return next(new ApiError(403, 'Request blocked due to invalid origin.'));
      }
      return next();
    } catch {
      return next(new ApiError(403, 'Request blocked due to invalid origin.'));
    }
  }

  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!env.allowedOrigins.has(refOrigin)) {
        return next(new ApiError(403, 'Request blocked due to invalid referer origin.'));
      }
      return next();
    } catch {
      return next(new ApiError(403, 'Invalid referer header.'));
    }
  }

  return next(new ApiError(403, 'Origin verification failed.'));
}
