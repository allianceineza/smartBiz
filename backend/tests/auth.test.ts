import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { app, registerOwner, resetDb } from './helpers.js';

beforeEach(resetDb);

describe('registration (FR-01, FR-02)', () => {
  it('creates the user, the business and an OWNER membership, and logs the user in', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Uwase Alice',
      email: 'Alice@Example.test',
      password: 'Secret#123',
      businessName: 'Fictional Boutique',
      preferredLanguage: 'rw',
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: 'alice@example.test', preferredLanguage: 'rw' });
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.businesses).toHaveLength(1);
    expect(res.body.businesses[0]).toMatchObject({ name: 'Fictional Boutique', role: 'OWNER' });
    expect(res.body.businesses[0].permissions).toContain('users.manage');

    const cookie = res.headers['set-cookie']?.[0] ?? '';
    expect(cookie).toMatch(/^sb_token=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it('stores only a bcrypt hash of the password', async () => {
    const { userId } = await registerOwner({ password: 'Secret#123' });
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.passwordHash).not.toBe('Secret#123');
    expect(user.passwordHash).toMatch(/^\$2[aby]\$12\$/);
  });

  it('writes an audit record', async () => {
    const { userId } = await registerOwner();
    const log = await prisma.auditLog.findFirst({ where: { action: 'auth.register', userId } });
    expect(log).not.toBeNull();
  });

  it.each([
    [{ password: 'short' }, 'password', 'PASSWORD_TOO_SHORT'],
    [{ email: 'not-an-email' }, 'email', 'EMAIL_INVALID'],
    [{ email: undefined, phone: undefined }, 'email', 'EMAIL_OR_PHONE_REQUIRED'],
    [{ email: undefined, phone: '12345' }, 'phone', 'PHONE_INVALID'],
    [{ businessName: '' }, 'businessName', 'NAME_TOO_SHORT'],
  ])('rejects invalid input %o with a translatable code', async (override, field, code) => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Test User',
        email: 'valid@example.test',
        password: 'Secret#123',
        businessName: 'Shop',
        ...override,
      });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toContainEqual({ field, code });
  });

  it('rejects a duplicate email', async () => {
    await registerOwner({ email: 'dup@example.test' });
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Someone Else',
      email: 'DUP@example.test',
      password: 'Secret#123',
      businessName: 'Other Shop',
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('USER_EXISTS');
  });
});

describe('login (FR-01)', () => {
  it('accepts a Rwandan phone number in any common format', async () => {
    await registerOwner({ email: undefined, phone: '0788 123 456' });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ identifier: '+250788123456', password: 'Secret#123' });
    expect(res.status).toBe(200);
    expect(res.body.user.phone).toBe('+250788123456');
  });

  it('gives the same error for a wrong password and an unknown account', async () => {
    await registerOwner({ email: 'known@example.test' });
    const wrong = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'known@example.test', password: 'Wrong#123' });
    const unknown = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'nobody@example.test', password: 'Wrong#123' });

    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
    expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(await prisma.auditLog.count({ where: { action: 'auth.login_failed' } })).toBe(2);
  });

  it('records the last login time', async () => {
    const { userId } = await registerOwner({ email: 'time@example.test' });
    await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'time@example.test', password: 'Secret#123' })
      .expect(200);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.lastLoginAt).toBeInstanceOf(Date);
  });
});

describe('session', () => {
  it('requires authentication for /me', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });

  it('rejects a tampered token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOjF9.forged');
    expect(res.status).toBe(401);
  });

  it('returns the profile for a logged-in user and clears it on logout', async () => {
    const { agent, body } = await registerOwner();
    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.fullName).toBe(body.fullName);

    const out = await agent.post('/api/auth/logout');
    expect(out.status).toBe(204);
    expect(out.headers['set-cookie']?.[0]).toMatch(/sb_token=;/);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
});

describe('preferred language (FR-16)', () => {
  it('saves the language and returns it on the next login', async () => {
    const { agent } = await registerOwner({ email: 'lang@example.test', preferredLanguage: 'en' });
    await agent.patch('/api/auth/me/language').send({ preferredLanguage: 'rw' }).expect(200);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'lang@example.test', password: 'Secret#123' });
    expect(login.body.user.preferredLanguage).toBe('rw');
  });

  it('rejects unsupported languages', async () => {
    const { agent } = await registerOwner();
    const res = await agent.patch('/api/auth/me/language').send({ preferredLanguage: 'fr' });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].code).toBe('LANGUAGE_INVALID');
  });
});
