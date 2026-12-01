import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { verifyToken } from '../lib/jwt.js';
import { forbidden, unauthorized } from '../utils/http-error.js';
import { hasPermission, type Permission } from '../permissions.js';

export const AUTH_COOKIE = 'sb_token';

/** Reads the session cookie (or a Bearer token for API tools such as Postman). */
function readToken(req: Request): string | undefined {
  const cookie = req.cookies?.[AUTH_COOKIE] as string | undefined;
  if (cookie) return cookie;
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return undefined;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = readToken(req);
    const payload = token ? verifyToken(token) : null;
    if (!payload) throw unauthorized();

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, fullName: true, preferredLanguage: true, isActive: true },
    });
    if (!user || !user.isActive) throw unauthorized();

    req.user = { id: user.id, fullName: user.fullName, preferredLanguage: user.preferredLanguage };
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Resolves which business the request acts on, from the `X-Business-Id` header.
 * If the header is missing and the user belongs to exactly one active business, that one is used.
 * The business id ALWAYS comes from a verified membership, never from the request body (NFR-02).
 */
export async function requireBusiness(req: Request, _res: Response, next: NextFunction) {
  try {
    if (!req.user) throw unauthorized();
    const header = req.header('x-business-id');

    const memberships = await prisma.businessUser.findMany({
      where: { userId: req.user.id, isActive: true },
      select: { businessId: true, role: true },
    });

    let membership;
    if (header !== undefined) {
      const requested = Number(header);
      membership = memberships.find((m) => m.businessId === requested);
      // Same response whether the business doesn't exist or isn't the user's.
      if (!Number.isInteger(requested) || !membership) {
        throw forbidden('BUSINESS_ACCESS_DENIED', 'You are not a member of this business');
      }
    } else if (memberships.length === 1) {
      membership = memberships[0];
    } else if (memberships.length === 0) {
      throw forbidden('NO_BUSINESS', 'Your account is not linked to an active business');
    } else {
      throw forbidden('BUSINESS_REQUIRED', 'Select a business (X-Business-Id header)');
    }

    req.business = { id: membership!.businessId, role: membership!.role };
    next();
  } catch (err) {
    next(err);
  }
}

export function requirePermission(permission: Permission) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.business) return next(unauthorized());
    if (!hasPermission(req.business.role, permission)) return next(forbidden());
    next();
  };
}
