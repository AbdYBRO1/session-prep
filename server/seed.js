import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('admin123', 10);
  const studentPassword = await bcrypt.hash('student123', 10);

  // 1. Админ
  await prisma.admin.upsert({
    where: { email: 'admin@session.kz' },
    update: { passwordHash: adminPassword },
    create: {
      email: 'admin@session.kz',
      name: 'Главный Админ',
      passwordHash: adminPassword,
    },
  });

  // 2. Тестовый студент
  await prisma.student.upsert({
    where: { email: 'student@session.kz' },
    update: { passwordHash: studentPassword },
    create: {
      email: 'student@session.kz',
      name: 'Алихан',
      passwordHash: studentPassword,
      xp: 40,
      level: 1,
      streakDays: 1,
    },
  });

  console.log('✅ Пароли успешно зашифрованы и обновлены!');
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());