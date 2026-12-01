import { Router, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { isProduction, isTest } from '../../config/env.js';
import { signToken } from '../../lib/jwt.js';
import { AUTH_COOKIE, requireAuth } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { LanguageSchema, LoginSchema, RegisterSchema } from './auth.schemas.js';
import * as service from './auth.service.js';

export const authRouter = Router();

// FR-01.2: slow down password guessing.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isTest ? 1000 : 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'TOO_MANY_ATTEMPTS', message: 'Too many attempts, try again later' } },
});

function setSessionCookie(res: Response, userId: number) {
  const token = signToken(userId);
  const exp = (jwt.decode(token) as { exp: number }).exp;
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true, // not readable by JavaScript (protects against XSS token theft)
    secure: isProduction, // HTTPS only in production
    sameSite: 'lax',
    path: '/',
    expires: new Date(exp * 1000),
  });
}

authRouter.post('/register', loginLimiter, validateBody(RegisterSchema), async (req, res, next) => {
  try {
    const user = await service.register(req.body, req.ip);
    setSessionCookie(res, user.id);
    res.status(201).json(await service.getProfile(user.id));
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', loginLimiter, validateBody(LoginSchema), async (req, res, next) => {
  try {
    const user = await service.login(req.body, req.ip);
    setSessionCookie(res, user.id);
    res.json(await service.getProfile(user.id));
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(AUTH_COOKIE, { path: '/' });
  res.status(204).end();
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    res.json(await service.getProfile(req.user!.id));
  } catch (err) {
    next(err);
  }
});

// FR-16: save the user's preferred language.
authRouter.patch(
  '/me/language',
  requireAuth,
  validateBody(LanguageSchema),
  async (req, res, next) => {
    try {
      await service.setLanguage(req.user!.id, req.body.preferredLanguage);
      res.json({ preferredLanguage: req.body.preferredLanguage });
    } catch (err) {
      next(err);
    }
  },
);
