import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const prisma = new PrismaClient();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const filePath = path.join(__dirname, 'seed.json');
  if (!fs.existsSync(filePath)) {
    console.log('⚠️ Файл seed.json не найден.');
    return;
  }

  const rawData = fs.readFileSync(filePath, 'utf-8');
  const data = JSON.parse(rawData);

  // 1. Создание / обновление администраторов (если блок admins есть в JSON)
  if (Array.isArray(data.admins)) {
    for (const adm of data.admins) {
      if (!adm.email || !adm.password) continue;

      const passwordHash = await bcrypt.hash(adm.password, 10);
      await prisma.admin.upsert({
        where: { email: adm.email.trim() },
        update: {
          name: adm.name || 'Главный админ',
          isSuper: Boolean(adm.isSuper),
        },
        create: {
          email: adm.email.trim(),
          name: adm.name || 'Главный админ',
          passwordHash,
          isSuper: Boolean(adm.isSuper),
        },
      });
      console.log(`🛡️ Админ готов: ${adm.email} (isSuper: ${Boolean(adm.isSuper)})`);
    }
  }

  // 2. Загрузка предметов, блоков и тестов
  if (Array.isArray(data.subjects)) {
    for (const subj of data.subjects) {
      if (!subj.title?.trim()) continue;

      const exists = await prisma.subject.findFirst({
        where: { title: { equals: subj.title.trim(), mode: 'insensitive' } },
      });

      if (exists) {
        console.log(`⏭️ Предмет «${subj.title}» уже существует, пропускаем.`);
        continue;
      }

      const author = subj.createdBy || 'admin@session.kz';

      await prisma.subject.create({
        data: {
          title: subj.title.trim(),
          description: subj.description?.trim() || '',
          createdBy: author,
          blocks: {
            create: (subj.blocks || []).map((b) => ({
              title: b.title.trim(),
              createdBy: author,
              questions: {
                create: (b.questions || []).map((q) => ({
                  text: q.text.trim(),
                  answer: q.answer.trim(),
                })),
              },
            })),
          },
          testSets: {
            create: (subj.testSets || []).map((ts) => ({
              title: ts.title.trim(),
              createdBy: author,
              questions: {
                create: (ts.questions || []).map((tq) => {
                  const correctCount = (tq.options || []).filter((o) => o.isCorrect).length;
                  return {
                    text: tq.text.trim(),
                    isMultiple: correctCount > 1,
                    explanation: tq.explanation?.trim() || '',
                    options: {
                      create: (tq.options || []).map((opt) => ({
                        text: opt.text.trim(),
                        isCorrect: Boolean(opt.isCorrect),
                      })),
                    },
                  };
                }),
              },
            })),
          },
        },
      });

      console.log(`✅ Загружен предмет: ${subj.title}`);
    }
  }
}

main()
  .catch((e) => {
    console.error('❌ Ошибка при заполнении базы:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());