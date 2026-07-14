import { PrismaClient, RoleName } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function ensureRole(name: RoleName) {
  return prisma.role.upsert({
    where: { name },
    update: {},
    create: { name },
  });
}

async function upsertUser(
  email: string,
  password: string,
  roles: RoleName[],
) {
  const passwordHash = await bcrypt.hash(password, 10);
  const roleRows = await prisma.role.findMany({
    where: { name: { in: roles } },
  });

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    await prisma.userRole.deleteMany({ where: { userId: existing.id } });
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        passwordHash,
        roles: {
          create: roleRows.map((role) => ({ roleId: role.id })),
        },
      },
    });
    return existing;
  }

  return prisma.user.create({
    data: {
      email,
      passwordHash,
      roles: {
        create: roleRows.map((role) => ({ roleId: role.id })),
      },
    },
  });
}

async function main() {
  await ensureRole('USER');
  await ensureRole('ADMIN');

  const adminEmail =
    process.env.SEED_ADMIN_EMAIL ?? 'admin@mini-wallet.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin123!';
  const userEmail = process.env.SEED_USER_EMAIL ?? 'user@mini-wallet.local';
  const userPassword = process.env.SEED_USER_PASSWORD ?? 'User123!';

  const admin = await upsertUser(adminEmail, adminPassword, [
    'ADMIN',
    'USER',
  ]);
  const user = await upsertUser(userEmail, userPassword, ['USER']);

  await prisma.wallet.upsert({
    where: {
      userId_currency: { userId: user.id, currency: 'IDR' },
    },
    update: {},
    create: {
      userId: user.id,
      currency: 'IDR',
      balance: 0,
    },
  });

  // eslint-disable-next-line no-console
  console.log('Seed complete:');
  // eslint-disable-next-line no-console
  console.log(`  ADMIN -> ${adminEmail} / ${adminPassword}`);
  // eslint-disable-next-line no-console
  console.log(`  USER  -> ${userEmail} / ${userPassword}`);
  // eslint-disable-next-line no-console
  console.log(`  admin id: ${admin.id}`);
  // eslint-disable-next-line no-console
  console.log(`  user  id: ${user.id}`);
}

main()
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
