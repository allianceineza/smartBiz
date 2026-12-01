/**
 * Errors carry a language-neutral `code`. The frontend translates the code
 * into English or Kinyarwanda; `message` is an English fallback for logs and API tools.
 */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message?: string,
    public readonly details?: unknown,
  ) {
    super(message ?? code);
  }
}

export const badRequest = (code: string, message?: string, details?: unknown) =>
  new HttpError(400, code, message, details);
export const unauthorized = (code = 'AUTH_REQUIRED', message = 'Authentication required') =>
  new HttpError(401, code, message);
export const forbidden = (
  code = 'FORBIDDEN',
  message = 'You do not have permission for this action',
) => new HttpError(403, code, message);
// Records belonging to another business are reported as "not found" so that
// their existence is not revealed (SRS E9).
export const notFound = (code = 'NOT_FOUND', message = 'Record not found') =>
  new HttpError(404, code, message);
export const conflict = (code: string, message?: string) => new HttpError(409, code, message);
