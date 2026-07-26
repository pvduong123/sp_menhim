import { PrismaClient, ShopPermission, UserRole } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await argon2.hash('admin123456');

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      fullName: 'Local Admin',
      passwordHash,
      role: UserRole.ADMIN,
    },
  });

  const operatorPasswordHash = await argon2.hash('operator123456');
  const operator = await prisma.user.upsert({
    where: { email: 'operator@example.com' },
    update: {},
    create: {
      email: 'operator@example.com',
      fullName: 'Local Operator',
      passwordHash: operatorPasswordHash,
      role: UserRole.OPERATOR,
    },
  });

  const shop = await prisma.targetShop.upsert({
    where: { internalCode: 'DEFAULT_SHOP' },
    update: {},
    create: {
      name: 'Default Shopee Shop',
      internalCode: 'DEFAULT_SHOP',
      address: 'Update shop address before publishing',
      contactEmail: 'seller@example.com',
      createdById: admin.id,
    },
  });

  await prisma.userShop.upsert({
    where: { userId_targetShopId: { userId: operator.id, targetShopId: shop.id } },
    update: { permission: ShopPermission.MANAGE },
    create: {
      userId: operator.id,
      targetShopId: shop.id,
      permission: ShopPermission.MANAGE,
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
