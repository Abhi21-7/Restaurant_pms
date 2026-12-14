import type { RequestHandler } from 'express';
import type { UserRole } from '../models/constants';
import { AUTH_COOKIE } from '../utils/authCookie';
import { fail } from '../utils/apiResponse';
import { verifyAuthToken } from '../utils/jwt';

type AuthUser = ReturnType<typeof verifyAuthToken>;

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const auth: RequestHandler = (req, res, next) => {
  const token = req.cookies?.[AUTH_COOKIE];

  if (!token) {
    return fail(res, 'Authentication required', 'UNAUTHENTICATED', 401);
  }

  try {
    req.user = verifyAuthToken(token);
    return next();
  } catch {
    return fail(res, 'Session expired', 'UNAUTHENTICATED', 401);
  }
};

export function requireRole(...roles: UserRole[]): RequestHandler {
  return (req, res, next) => {
    if (!req.user) {
      return fail(res, 'Authentication required', 'UNAUTHENTICATED', 401);
    }

    if (!roles.includes(req.user.role)) {
      return fail(res, 'You do not have access to this resource', 'FORBIDDEN', 403);
    }

    return next();
  };
}