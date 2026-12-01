import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { requireAuth, requireBusiness, requirePermission } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { audit } from '../../utils/audit.js';
import { permissionsFor } from '../../permissions.js';
import { phoneField } from '../auth/auth.schemas.js';

export const businessesRouter = Router();
businessesRouter.use(requireAuth);

const businessSelect = {
  id: true,
  name: true,
  phone: true,
  address: true,
  tin: true,
  currency: true,
  allowNegativeStock: true,
} as const;

// Businesses the logged-in user belongs to.
businessesRouter.get('/', async (req, res, next) => {
  try {
    const memberships = await prisma.businessUser.findMany({
      where: { userId: req.user!.id, isActive: true },
      select: { role: true, business: { select: businessSelect } },
      orderBy: { businessId: 'asc' },
    });
    res.json({ data: memberships.map((m) => ({ ...m.business, role: m.role })) });
  } catch (err) {
    next(err);
  }
});

businessesRouter.get('/current', requireBusiness, async (req, res, next) => {
  try {
    const business = await prisma.business.findUniqueOrThrow({
      where: { id: req.business!.id },
      select: businessSelect,
    });
    res.json({
      ...business,
      role: req.business!.role,
      permissions: permissionsFor(req.business!.role),
    });
  } catch (err) {
    next(err);
  }
});

const blankToNull = (v: unknown) => (v === '' ? null : v);

const UpdateBusinessSchema = z
  .object({
    name: z.string().trim().min(2, 'NAME_TOO_SHORT').max(150, 'NAME_TOO_LONG'),
    phone: z.preprocess(blankToNull, phoneField.nullable()),
    address: z.preprocess(blankToNull, z.string().trim().max(255).nullable()),
    tin: z.preprocess(
      blankToNull,
      z
        .string()
        .trim()
        .regex(/^\d{9}$/, 'TIN_INVALID')
        .nullable(),
    ),
    allowNegativeStock: z.boolean(),
  })
  .partial()
  .strict();

businessesRouter.patch(
  '/current',
  requireBusiness,
  requirePermission('business.manage'),
  validateBody(UpdateBusinessSchema),
  async (req, res, next) => {
    try {
      const id = req.business!.id;
      const updated = await prisma.$transaction(async (tx) => {
        const before = await tx.business.findUniqueOrThrow({
          where: { id },
          select: businessSelect,
        });
        const after = await tx.business.update({
          where: { id },
          data: req.body,
          select: businessSelect,
        });
        await audit(
          {
            action: 'business.update',
            businessId: id,
            userId: req.user!.id,
            entityType: 'business',
            entityId: id,
            before,
            after,
            ipAddress: req.ip,
          },
          tx,
        );
        return after;
      });
      res.json(updated);
    } catch (err) {
      next(err);
    }
  },
);
