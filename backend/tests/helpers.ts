import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

export const app = createApp();

const TABLES = ['audit_logs', 'business_users', 'businesses', 'users'];

/** Empties every table so each test starts from a known state. */
export async function resetDb() {
  await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 0');
  for (const t of TABLES) await prisma.$executeRawUnsafe(`TRUNCATE TABLE \`${t}\``);
  await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 1');
}

let counter = 0;

/** Registers a new owner + business and returns a logged-in agent (keeps the session cookie). */
export async function registerOwner(overrides: Record<string, unknown> = {}) {
  counter += 1;
  const agent = request.agent(app);
  const body = {
    fullName: `Owner ${counter}`,
    email: `owner${counter}@example.test`,
    password: 'Secret#123',
    businessName: `Fictional Shop ${counter}`,
    ...overrides,
  };
  const res = await agent.post('/api/auth/register').send(body);
  if (res.status !== 201)
    throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return {
    agent,
    body,
    userId: res.body.user.id as number,
    businessId: res.body.businesses[0].id as number,
  };
}

/** Creates a staff member in the owner's business and returns a logged-in agent for them. */
export async function createStaff(
  owner: Awaited<ReturnType<typeof registerOwner>>,
  role: 'MANAGER' | 'SALES' | 'ACCOUNTANT' | 'OWNER',
) {
  counter += 1;
  const email = `staff${counter}@example.test`;
  const created = await owner.agent
    .post('/api/users')
    .send({ fullName: `Staff ${counter}`, email, password: 'Staff#1234', role });
  if (created.status !== 201)
    throw new Error(`create staff failed: ${JSON.stringify(created.body)}`);
  const agent = request.agent(app);
  await agent
    .post('/api/auth/login')
    .send({ identifier: email, password: 'Staff#1234' })
    .expect(200);
  return { agent, userId: created.body.id as number, email };
}
