import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { hashPassword } from '../../lib/password.js';
import { requireAuth, requireBusiness, requirePermission } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { audit } from '../../utils/audit.js';
import { badRequest, conflict, notFound } from '../../utils/http-error.js';
import {
  emailField,
  languageField,
  nameField,
  passwordField,
  phoneField,
} from '../auth/auth.schemas.js';

/** Staff management within the current business (owner only). */
export const usersRouter = Router();
usersRouter.use(requireAuth, requireBusiness, requirePermission('users.manage'));

const roleField = z.enum(['OWNER', 'MANAGER', 'SALES', 'ACCOUNTANT'], { message: 'ROLE_INVALID' });

const memberSelect = {
  role: true,
  isActive: true,
  createdAt: true,
  user: {
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      preferredLanguage: true,
      lastLoginAt: true,
    },
  },
} as const;

type Member = {
  role: string;
  isActive: boolean;
  createdAt: Date;
  user: Record<string, unknown> & { id: number };
};
const toDto = (m: Member) => ({
  ...m.user,
  role: m.role,
  isActive: m.isActive,
  memberSince: m.createdAt,
});

usersRouter.get('/', async (req, res, next) => {
  try {
    const members = await prisma.businessUser.findMany({
      where: { businessId: req.business!.id },
      select: memberSelect,
      orderBy: { createdAt: 'asc' },
    });
    res.json({ data: members.map(toDto) });
  } catch (err) {
    next(err);
  }
});

const blank = (v: unknown) => (v === '' || v === null ? undefined : v);
const CreateUserSchema = z
  .object({
    fullName: nameField,
    email: z.preprocess(blank, emailField.optional()),
    phone: z.preprocess(blank, phoneField.optional()),
    password: passwordField,
    role: roleField,
    preferredLanguage: languageField.default('rw'),
  })
  .refine((d) => d.email || d.phone, { message: 'EMAIL_OR_PHONE_REQUIRED', path: ['email'] });

usersRouter.post('/', validateBody(CreateUserSchema), async (req, res, next) => {
  try {
    const input = req.body as z.infer<typeof CreateUserSchema>;
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          ...(input.email ? [{ email: input.email }] : []),
          ...(input.phone ? [{ phone: input.phone }] : []),
        ],
      },
      select: { id: true },
    });
    if (existing)
      throw conflict('USER_EXISTS', 'An account with this email or phone already exists');

    const passwordHash = await hashPassword(input.password);
    const member = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          fullName: input.fullName,
          email: input.email,
          phone: input.phone,
          passwordHash,
          preferredLanguage: input.preferredLanguage,
        },
      });
      const m = await tx.businessUser.create({
        data: { businessId: req.business!.id, userId: user.id, role: input.role },
        select: memberSelect,
      });
      await audit(
        {
          action: 'user.create',
          businessId: req.business!.id,
          userId: req.user!.id,
          entityType: 'user',
          entityId: user.id,
          after: { role: input.role },
          ipAddress: req.ip,
        },
        tx,
      );
      return m;
    });
    res.status(201).json(toDto(member));
  } catch (err) {
    next(err);
  }
});

/** Loads a membership in the CURRENT business only; other businesses' users look "not found". */
async function findMember(businessId: number, rawUserId: string) {
  const userId = Number(rawUserId);
  if (!Number.isInteger(userId) || userId <= 0) throw notFound();
  const m = await prisma.businessUser.findUnique({
    where: { businessId_userId: { businessId, userId } },
  });
  if (!m) throw notFound();
  return m;
}

usersRouter.patch(
  '/:id/role',
  validateBody(z.object({ role: roleField })),
  async (req, res, next) => {
    try {
      const m = await findMember(req.business!.id, req.params.id!);
      // Prevents an owner from accidentally locking everyone out of user management.
      if (m.userId === req.user!.id) throw badRequest('CANNOT_CHANGE_OWN_ROLE');
      const updated = await prisma.$transaction(async (tx) => {
        const u = await tx.businessUser.update({
          where: { id: m.id },
          data: { role: req.body.role },
          select: memberSelect,
        });
        await audit(
          {
            action: 'user.role_change',
            businessId: m.businessId,
            userId: req.user!.id,
            entityType: 'user',
            entityId: m.userId,
            before: { role: m.role },
            after: { role: req.body.role },
            ipAddress: req.ip,
          },
          tx,
        );
        return u;
      });
      res.json(toDto(updated));
    } catch (err) {
      next(err);
    }
  },
);

usersRouter.patch(
  '/:id/status',
  validateBody(z.object({ isActive: z.boolean() })),
  async (req, res, next) => {
    try {
      const m = await findMember(req.business!.id, req.params.id!);
      if (m.userId === req.user!.id) throw badRequest('CANNOT_DEACTIVATE_SELF');
      const updated = await prisma.$transaction(async (tx) => {
        const u = await tx.businessUser.update({
          where: { id: m.id },
          data: { isActive: req.body.isActive },
          select: memberSelect,
        });
        await audit(
          {
            action: req.body.isActive ? 'user.activate' : 'user.deactivate',
            businessId: m.businessId,
            userId: req.user!.id,
            entityType: 'user',
            entityId: m.userId,
            ipAddress: req.ip,
          },
          tx,
        );
        return u;
      });
      res.json(toDto(updated));
    } catch (err) {
      next(err);
    }
  },
);
