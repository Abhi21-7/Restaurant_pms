import { Router } from 'express';
import { login, logout, me } from '../controllers/auth.controller';
import { auth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { loginLimiter } from '../utils/rateLimiters';

export const authRouter = Router();

authRouter.post('/login', loginLimiter, asyncHandler(login));
authRouter.post('/logout', auth, logout);
authRouter.get('/me', auth, asyncHandler(me));
