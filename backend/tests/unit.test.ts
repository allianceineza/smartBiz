import { describe, expect, it } from 'vitest';
import { hasPermission, PERMISSIONS } from '../src/permissions.js';
import { normalizeRwandaPhone } from '../src/utils/phone.js';

describe('normalizeRwandaPhone', () => {
  it.each([
    ['0788123456', '+250788123456'],
    ['788123456', '+250788123456'],
    ['250788123456', '+250788123456'],
    ['+250 788 123 456', '+250788123456'],
    ['0722-123-456', '+250722123456'],
  ])('%s → %s', (input, expected) => expect(normalizeRwandaPhone(input)).toBe(expected));

  it.each(['12345', '0688123456', '07881234567', 'abc'])('rejects %s', (input) =>
    expect(normalizeRwandaPhone(input)).toBeNull(),
  );
});

describe('permission matrix', () => {
  it('gives the owner every permission', () => {
    for (const p of Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[]) {
      expect(hasPermission('OWNER', p)).toBe(true);
    }
  });

  it('matches key rules from the SRS', () => {
    expect(hasPermission('SALES', 'sales.create')).toBe(true);
    expect(hasPermission('SALES', 'credit.overrideLimit')).toBe(false);
    expect(hasPermission('SALES', 'supplierPayments.record')).toBe(false);
    expect(hasPermission('ACCOUNTANT', 'supplierPayments.record')).toBe(true);
    expect(hasPermission('ACCOUNTANT', 'sales.create')).toBe(false);
    expect(hasPermission('MANAGER', 'users.manage')).toBe(false);
  });
});
