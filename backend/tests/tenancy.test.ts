import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { createStaff, registerOwner, resetDb } from './helpers.js';

beforeEach(resetDb);

describe('business data isolation (FR-02.1, NFR-02)', () => {
  it('denies access to another business by changing the X-Business-Id header', async () => {
    const a = await registerOwner();
    const b = await registerOwner();
    const res = await a.agent
      .get('/api/businesses/current')
      .set('X-Business-Id', String(b.businessId));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('BUSINESS_ACCESS_DENIED');
    expect(JSON.stringify(res.body)).not.toContain(b.body.businessName as string);
  });

  it('gives the same answer for a business that does not exist', async () => {
    const a = await registerOwner();
    const res = await a.agent.get('/api/businesses/current').set('X-Business-Id', '999999');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('BUSINESS_ACCESS_DENIED');
  });

  it("lists only the current business's staff", async () => {
    const a = await registerOwner();
    const b = await registerOwner();
    await createStaff(b, 'SALES');
    const res = await a.agent.get('/api/users');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe(a.userId);
  });

  it('cannot change the role of a user in another business (reported as not found)', async () => {
    const a = await registerOwner();
    const b = await registerOwner();
    const bStaff = await createStaff(b, 'SALES');
    const res = await a.agent.patch(`/api/users/${bStaff.userId}/role`).send({ role: 'MANAGER' });
    expect(res.status).toBe(404);
    const membership = await prisma.businessUser.findFirstOrThrow({
      where: { userId: bStaff.userId },
    });
    expect(membership.role).toBe('SALES');
  });

  it('ignores a businessId sent in the request body', async () => {
    const a = await registerOwner();
    const b = await registerOwner();
    const res = await a.agent
      .patch('/api/businesses/current')
      .send({ name: 'Renamed', businessId: b.businessId });
    // .strict() schema rejects unknown fields outright
    expect(res.status).toBe(400);
    const bBusiness = await prisma.business.findUniqueOrThrow({ where: { id: b.businessId } });
    expect(bBusiness.name).toBe(b.body.businessName);
  });
});

describe('roles and permissions (FR-03, FR-03.1)', () => {
  it('lets the owner create staff who can log in with the right role', async () => {
    const owner = await registerOwner();
    const sales = await createStaff(owner, 'SALES');
    const me = await sales.agent.get('/api/businesses/current');
    expect(me.status).toBe(200);
    expect(me.body.role).toBe('SALES');
    expect(me.body.permissions).toContain('sales.create');
    expect(me.body.permissions).not.toContain('users.manage');
    expect(me.body.permissions).not.toContain('supplierPayments.record');
  });

  it.each(['MANAGER', 'SALES', 'ACCOUNTANT'] as const)(
    'blocks a %s from managing users (enforced by the API, not just the UI)',
    async (role) => {
      const owner = await registerOwner();
      const staff = await createStaff(owner, role);
      expect((await staff.agent.get('/api/users')).status).toBe(403);
      const res = await staff.agent
        .post('/api/users')
        .send({
          fullName: 'Sneaky',
          email: 'x@example.test',
          password: 'Secret#123',
          role: 'OWNER',
        });
      expect(res.status).toBe(403);
    },
  );

  it('blocks a manager from changing business settings', async () => {
    const owner = await registerOwner();
    const manager = await createStaff(owner, 'MANAGER');
    const res = await manager.agent.patch('/api/businesses/current').send({ name: 'Hijacked' });
    expect(res.status).toBe(403);
  });

  it('lets the owner change a role and records it in the audit log', async () => {
    const owner = await registerOwner();
    const staff = await createStaff(owner, 'SALES');
    const res = await owner.agent
      .patch(`/api/users/${staff.userId}/role`)
      .send({ role: 'MANAGER' });
    expect(res.status).toBe(200);
    expect(res.body.role).toBe('MANAGER');

    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'user.role_change' } });
    expect(log).toMatchObject({
      businessId: owner.businessId,
      userId: owner.userId,
      entityId: staff.userId,
      beforeData: { role: 'SALES' },
      afterData: { role: 'MANAGER' },
    });
  });

  it('stops an owner from changing their own role or deactivating themselves', async () => {
    const owner = await registerOwner();
    const role = await owner.agent.patch(`/api/users/${owner.userId}/role`).send({ role: 'SALES' });
    expect(role.body.error.code).toBe('CANNOT_CHANGE_OWN_ROLE');
    const status = await owner.agent
      .patch(`/api/users/${owner.userId}/status`)
      .send({ isActive: false });
    expect(status.body.error.code).toBe('CANNOT_DEACTIVATE_SELF');
  });

  it('removes access immediately when a staff member is deactivated', async () => {
    const owner = await registerOwner();
    const staff = await createStaff(owner, 'SALES');
    expect((await staff.agent.get('/api/businesses/current')).status).toBe(200);

    await owner.agent
      .patch(`/api/users/${staff.userId}/status`)
      .send({ isActive: false })
      .expect(200);
    const res = await staff.agent.get('/api/businesses/current');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NO_BUSINESS');
  });

  it('lets the owner update business settings with validation and an audit record', async () => {
    const owner = await registerOwner();
    const bad = await owner.agent.patch('/api/businesses/current').send({ tin: '12' });
    expect(bad.status).toBe(400);

    const ok = await owner.agent
      .patch('/api/businesses/current')
      .send({ name: 'Fictional Mini-Market', phone: '0788000111', tin: '123456789' });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ name: 'Fictional Mini-Market', phone: '+250788000111' });
    expect(await prisma.auditLog.count({ where: { action: 'business.update' } })).toBe(1);
  });
});
