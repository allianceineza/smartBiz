import { z } from 'zod';
import { normalizeRwandaPhone } from '../../utils/phone.js';

// Messages are language-neutral codes; the frontend translates them.
export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email('EMAIL_INVALID')
  .max(191, 'EMAIL_INVALID');

export const phoneField = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const p = normalizeRwandaPhone(v);
    if (!p) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'PHONE_INVALID' });
      return z.NEVER;
    }
    return p;
  });

// bcrypt only uses the first 72 bytes, so cap the length.
export const passwordField = z.string().min(8, 'PASSWORD_TOO_SHORT').max(72, 'PASSWORD_TOO_LONG');

export const nameField = z.string().trim().min(2, 'NAME_TOO_SHORT').max(120, 'NAME_TOO_LONG');

export const languageField = z.enum(['en', 'rw'], { message: 'LANGUAGE_INVALID' });

/** Empty strings from HTML forms are treated as "not provided". */
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === '' || v === null ? undefined : v), schema.optional());

export const RegisterSchema = z
  .object({
    fullName: nameField,
    email: optional(emailField),
    phone: optional(phoneField),
    password: passwordField,
    businessName: z.string().trim().min(2, 'NAME_TOO_SHORT').max(150, 'NAME_TOO_LONG'),
    preferredLanguage: languageField.default('en'),
  })
  .refine((d) => d.email || d.phone, { message: 'EMAIL_OR_PHONE_REQUIRED', path: ['email'] });

export const LoginSchema = z.object({
  identifier: z.string().trim().min(1, 'IDENTIFIER_REQUIRED').max(191),
  password: z.string().min(1, 'PASSWORD_REQUIRED').max(72),
});

export const LanguageSchema = z.object({ preferredLanguage: languageField });

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
