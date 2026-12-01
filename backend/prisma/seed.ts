/**
 * Development seed data. ALL DATA HERE IS FICTIONAL (guide Phase 7).
 * Run: npm run db:seed -w backend
 */
import { PrismaClient, type Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const PASSWORD = 'Demo#2026';

const staff: { fullName: string; email: string; role: Role; lang: 'en' | 'rw' }[] = [
  { fullName: 'Demo Owner', email: 'owner@demo.smartbiz', role: 'OWNER', lang: 'en' },
  { fullName: 'Demo Manager', email: 'manager@demo.smartbiz', role: 'MANAGER', lang: 'rw' },
  { fullName: 'Demo Sales', email: 'sales@demo.smartbiz', role: 'SALES', lang: 'rw' },
  {
    fullName: 'Demo Accountant',
    email: 'accountant@demo.smartbiz',
    role: 'ACCOUNTANT',
    lang: 'en',
  },
];

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const business =
    (await prisma.business.findFirst({ where: { name: 'Demo Mini-Market (fictional)' } })) ??
    (await prisma.business.create({
      data: { name: 'Demo Mini-Market (fictional)', address: 'Kigali (fictional address)' },
    }));

  for (const s of staff) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: { fullName: s.fullName, email: s.email, passwordHash, preferredLanguage: s.lang },
    });
    await prisma.businessUser.upsert({
      where: { businessId_userId: { businessId: business.id, userId: user.id } },
      update: { role: s.role },
      create: { businessId: business.id, userId: user.id, role: s.role },
    });
  }
  console.log(`Seeded "${business.name}". Log in with any of:`);
  for (const s of staff) console.log(`  ${s.role.padEnd(10)} ${s.email}  /  ${PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
