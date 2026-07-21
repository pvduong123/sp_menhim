import { PrismaClient, UserRole } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await argon2.hash('admin123456');

  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      fullName: 'Local Admin',
      passwordHash,
      role: UserRole.ADMIN,
    },
  });

  await prisma.targetShop.upsert({
    where: { internalCode: 'DEFAULT_SHOP' },
    update: {},
    create: {
      name: 'Default Shopee Shop',
      internalCode: 'DEFAULT_SHOP',
      address: 'Update shop address before publishing',
      contactEmail: 'seller@example.com',
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
