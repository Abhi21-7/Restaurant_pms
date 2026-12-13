import type { CookieOptions, Response } from 'express';
import { env } from './env';

export const AUTH_COOKIE = 'rms_token';
export const AUTH_MAX_AGE_MS = 8 * 60 * 60 * 1000;

const isSecureCookie = env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

export function authCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureCookie,
    maxAge: AUTH_MAX_AGE_MS,
    path: '/',
  };
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE, token, authCookieOptions());
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureCookie,
    path: '/',
  });
}