import type { Role } from '@prisma/client';

/**
 * Permission matrix from docs/02-srs.md §2. This is the single source of truth:
 * the API checks it on every request and the assistant will reuse it.
 * Permissions for later modules are listed now so the matrix stays complete.
 */
export const PERMISSIONS = {
  'business.manage': ['OWNER'],
  'users.manage': ['OWNER'],
  'audit.view': ['OWNER'],
  'products.manage': ['OWNER', 'MANAGER'],
  'products.view': ['OWNER', 'MANAGER', 'SALES', 'ACCOUNTANT'],
  'stock.adjust': ['OWNER', 'MANAGER'],
  'customers.manage': ['OWNER', 'MANAGER'],
  'customers.create': ['OWNER', 'MANAGER', 'SALES'],
  'customers.view': ['OWNER', 'MANAGER', 'SALES', 'ACCOUNTANT'],
  'suppliers.manage': ['OWNER', 'MANAGER'],
  'suppliers.view': ['OWNER', 'MANAGER', 'ACCOUNTANT'],
  'sales.create': ['OWNER', 'MANAGER', 'SALES'],
  'sales.discount': ['OWNER', 'MANAGER'],
  'sales.credit': ['OWNER', 'MANAGER', 'SALES'],
  'credit.overrideLimit': ['OWNER', 'MANAGER'],
  'sales.void': ['OWNER', 'MANAGER'],
  'customerPayments.record': ['OWNER', 'MANAGER', 'SALES', 'ACCOUNTANT'],
  'purchases.manage': ['OWNER', 'MANAGER'],
  'supplierPayments.record': ['OWNER', 'MANAGER', 'ACCOUNTANT'],
  'reports.sales': ['OWNER', 'MANAGER', 'ACCOUNTANT'],
  'reports.salesOwn': ['OWNER', 'MANAGER', 'SALES', 'ACCOUNTANT'],
  'reports.financial': ['OWNER', 'MANAGER', 'ACCOUNTANT'],
  'assistant.use': ['OWNER', 'MANAGER', 'SALES', 'ACCOUNTANT'],
  'forecasts.view': ['OWNER', 'MANAGER', 'ACCOUNTANT'],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function hasPermission(role: Role, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

export function permissionsFor(role: Role): Permission[] {
  return (Object.keys(PERMISSIONS) as Permission[]).filter((p) => hasPermission(role, p));
}
