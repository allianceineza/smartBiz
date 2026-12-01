import type { Role } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      /** Set by requireAuth. */
      user?: { id: number; fullName: string; preferredLanguage: 'en' | 'rw' };
      /** Set by requireBusiness: the business this request acts on, and the user's role in it. */
      business?: { id: number; role: Role };
    }
  }
}

export {};
