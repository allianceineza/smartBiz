import { randomBytes } from 'node:crypto';
import type { Language } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { conflict, unauthorized } from '../../utils/http-error.js';
import { audit } from '../../utils/audit.js';
import { normalizeRwandaPhone } from '../../utils/phone.js';
import { permissionsFor } from '../../permissions.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';

// Used when the account does not exist, so a failed login takes the same time
// whether or not the email/phone is registered.
const dummyHash = hashPassword(randomBytes(16).toString('hex'));

export async function register(input: RegisterInput, ip?: string) {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        ...(input.email ? [{ email: input.email }] : []),
        ...(input.phone ? [{ phone: input.phone }] : []),
      ],
    },
    select: { id: true },
  });
  if (existing) throw conflict('USER_EXISTS', 'An account with this email or phone already exists');

  const passwordHash = await hashPassword(input.password);

  // User, business and owner membership are created together or not at all.
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        passwordHash,
        preferredLanguage: input.preferredLanguage,
      },
    });
    const business = await tx.business.create({ data: { name: input.businessName } });
    await tx.businessUser.create({
      data: { businessId: business.id, userId: user.id, role: 'OWNER' },
    });
    await audit(
      {
        action: 'auth.register',
        businessId: business.id,
        userId: user.id,
        entityType: 'user',
        entityId: user.id,
        ipAddress: ip,
      },
      tx,
    );
    return user;
  });
}

export async function login(input: LoginInput, ip?: string) {
  const id = input.identifier;
  const phone = normalizeRwandaPhone(id);
  const user = await prisma.user.findFirst({
    where: id.includes('@') ? { email: id.toLowerCase() } : { phone: phone ?? '__invalid__' },
  });

  const ok = await verifyPassword(input.password, user?.passwordHash ?? (await dummyHash));
  if (!user || !ok || !user.isActive) {
    await audit({ action: 'auth.login_failed', userId: user?.id ?? null, ipAddress: ip });
    // One generic message: never reveal whether the account exists.
    throw unauthorized('INVALID_CREDENTIALS', 'Incorrect email/phone or password');
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit({ action: 'auth.login', userId: user.id, ipAddress: ip });
  return user;
}

/** Profile plus every active business the user belongs to, with role and permissions. */
export async function getProfile(userId: number) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      preferredLanguage: true,
      memberships: {
        where: { isActive: true },
        select: { role: true, business: { select: { id: true, name: true } } },
        orderBy: { businessId: 'asc' },
      },
    },
  });
  const { memberships, ...profile } = user;
  return {
    user: profile,
    businesses: memberships.map((m) => ({
      id: m.business.id,
      name: m.business.name,
      role: m.role,
      permissions: permissionsFor(m.role),
    })),
  };
}

export async function setLanguage(userId: number, preferredLanguage: Language) {
  await prisma.user.update({ where: { id: userId }, data: { preferredLanguage } });
}
