import type { RequestHandler } from 'express';
import { z } from 'zod';
import { getCurrentUser, login as loginUser } from '../services/auth.service';
import { ok } from '../utils/apiResponse';
import { clearAuthCookie, setAuthCookie } from '../utils/authCookie';

const loginSchema = z.object({
  email: z.email().transform((email) => email.trim().toLowerCase()),
  password: z.string().min(1, 'Password is required'),
});

export const login: RequestHandler = async (req, res) => {
  const input = loginSchema.parse(req.body);
  const result = await loginUser(input.email, input.password);

  setAuthCookie(res, result.token);
  return ok(res, { user: result.user });
};

export const logout: RequestHandler = (_req, res) => {
  clearAuthCookie(res);
  return ok(res, { success: true });
};

export const me: RequestHandler = async (req, res) => {
  const user = await getCurrentUser(req.user!.id);
  return ok(res, user);
};
