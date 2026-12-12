import jwt, { type JwtPayload } from 'jsonwebtoken';
import type { UserRole } from '../models/constants';
import type { AuthUser } from '../types/auth';
import { env } from './env';

export function signAuthToken(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      restaurantId: user.restaurantId,
    },
    env.JWT_SECRET,
    { expiresIn: '8h' },
  );
}

export function verifyAuthToken(token: string): AuthUser {
  const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;

  if (!payload.sub || !payload.role || !payload.restaurantId) {
    throw new Error('Invalid token payload');
  }

  return {
    id: String(payload.sub),
    role: payload.role as UserRole,
    restaurantId: String(payload.restaurantId),
  };
}
