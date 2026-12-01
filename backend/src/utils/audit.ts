import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

type Db = Prisma.TransactionClient | typeof prisma;

export interface AuditEntry {
  action: string;
  businessId?: number | null;
  userId?: number | null;
  entityType?: string;
  entityId?: number;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  ipAddress?: string;
}

/** Write an audit record. Pass a transaction client to make it part of the same transaction. */
export async function audit(entry: AuditEntry, db: Db = prisma): Promise<void> {
  await db.auditLog.create({
    data: {
      action: entry.action,
      businessId: entry.businessId ?? null,
      userId: entry.userId ?? null,
      entityType: entry.entityType,
      entityId: entry.entityId,
      beforeData: entry.before,
      afterData: entry.after,
      ipAddress: entry.ipAddress,
    },
  });
}
