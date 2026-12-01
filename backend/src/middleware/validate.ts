import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny, z } from 'zod';
import { badRequest } from '../utils/http-error.js';

/** Validates req.body against a Zod schema and replaces it with the parsed (cleaned) value. */
export function validateBody<S extends ZodTypeAny>(schema: S) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const fields = result.error.issues.map((i) => ({
        field: i.path.join('.'),
        code: i.message, // messages in schemas are language-neutral codes, e.g. "PASSWORD_TOO_SHORT"
      }));
      return next(badRequest('VALIDATION_ERROR', 'Invalid request data', fields));
    }
    req.body = result.data as z.infer<S>;
    next();
  };
}
