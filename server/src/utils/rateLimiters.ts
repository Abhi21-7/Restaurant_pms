import { rateLimit } from 'express-rate-limit';
import { fail } from './apiResponse';

function applyHeaders() {
  return {
    standardHeaders: 'draft-8' as const,
    legacyHeaders: false,
  };
}

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  skipSuccessfulRequests: true,
  ...applyHeaders(),
  handler: (_req, res) => fail(res, 'Too many login attempts', 'RATE_LIMITED', 429),
});

export const publicReadLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  ...applyHeaders(),
  handler: (_req, res) => fail(res, 'Too many requests', 'RATE_LIMITED', 429),
});

export const publicOrderLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  ...applyHeaders(),
  handler: (_req, res) => fail(res, 'Too many requests', 'RATE_LIMITED', 429),
});
