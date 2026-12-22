import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JWT_SECRET, requireAdmin, requireStudent } from './middleware/auth.js';
import rateLimit from 'express-rate-limit';
import { hideTestAnswers, gradeAnswer } from './utils/tests.js';

import { getOnlineIds } from './utils/presence.js';
const PORT = process.env.PORT || 3000;


const app = express();
const prisma = new PrismaClient();


app.set('trust proxy', 1);
app.use(cors());
app.use(express.json());

// Защита входа от перебора паролей (считаются только неудачные попытки)
const makeLoginLimiter = (limit) => rateLimit({
    windowMs: 5 * 60 * 1000,
    limit,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        success: false,
        error: 'Слишком много неудачных попыток. Попробуйте через 5 минут.',
        message: 'Слишком много неудачных попыток. Попробуйте через 5 минут.',
    },
});

app.use('/api/student/login', makeLoginLimiter(30));
app.use('/api/admin/login', makeLoginLimiter(5));


// Лимит проверок ответа через ИИ (на каждого студента)
const aiLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    limit: 20,
    keyGenerator: (req) => `student-${req.student.id}`,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Слишком много проверок. Подождите немного.' },
});


// Вспомогательная функция расчёта ударного режима (Streak)
async function calculateNewStreak(student) {
    const now = new Date();
    const offsetMs = 5 * 60 * 60 * 1000;
    const todayStr = new Date(now.getTime() + offsetMs).toISOString().slice(0, 10);

    if (student.lastActiveAt) {
        const lastStr = new Date(new Date(student.lastActiveAt).getTime() + offsetMs)
            .toISOString()
            .slice(0, 10);
        // Если сегодня стрик уже засчитан — просто возвращаем студента (если вдруг было 0, ставим 1)
        if (lastStr === todayStr) {
            if (student.streakDays > 0) return student;
        }

        const yesterdayStr = new Date(now.getTime() + offsetMs - 24 * 60 * 60 * 1000)
            .toISOString()
            .slice(0, 10);

        const nextStreak = lastStr === yesterdayStr ? student.streakDays + 1 : 1;
        return await prisma.student.update({
            where: { id: student.id },
            data: {
                streakDays: nextStreak,
                lastActiveAt: now,
            },
        });


    }

    // Если студент заходит впервые после обновления
    return await prisma.student.update({
        where: { id: student.id },
        data: {
            streakDays: 1,
            lastActiveAt: now,
        },
    });
}


// Сколько дней серии показывать другим: если студент не заходил со вчерашнего дня — серия прервана
function activeStreak({ streakDays, lastActiveAt }, now = new Date()) {
    const offsetMs = 5 * 60 * 60 * 1000;
    const day = (d) => new Date(new Date(d).getTime() + offsetMs).toISOString().slice(0, 10);
    const last = day(lastActiveAt);
    const today = day(now);
    const yesterday = day(new Date(now.getTime() - 24 * 60 * 60 * 1000));
    return last === today || last === yesterday ? streakDays : 0;
}

function hasVersionConflict(record, clientUpdatedAt) {
    if (!record || !clientUpdatedAt) return false;
    return new Date(record.updatedAt).getTime() !== new Date(clientUpdatedAt).getTime();
}

function canDeleteRecord(record, adminUser) {
    if (!record.createdBy) return true; // старые записи без автора
    return adminUser.isSuper || record.createdBy === adminUser.email;
}


// Сигнал «я на сайте» (фронтенд шлёт раз в минуту; онлайн отмечает сам requireStudent)
app.post('/api/student/ping', requireStudent, (req, res) => {
    res.json({ ok: true });
});

// Кто сейчас онлайн — только для админов
app.get('/api/admin/online', requireAdmin, (req, res) => {
    res.json({ onlineIds: getOnlineIds() });
});

// ==========================================
// 1. АВТОРИЗАЦИЯ И РЕГИСТРАЦИЯ СТУДЕНТОВ
// ==========================================
app.post('/api/student/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Заполните все поля' });
        }

        const existing = await prisma.student.findUnique({ where: { email } });
        if (existing) {
            return res.status(400).json({ error: 'Студент с таким email уже существует' });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const student = await prisma.student.create({
            data: { name, email, passwordHash, streakDays: 1 },
        });

        const token = jwt.sign({ id: student.id, role: 'STUDENT' }, JWT_SECRET, {
            expiresIn: '7d',
        });

        res.json({
            token,
            student: {
                id: student.id,
                name: student.name,
                email: student.email,
                xp: student.xp,
                level: student.level,
                streakDays: student.streakDays,
            },
        });
    } catch {
        res.status(500).json({ error: 'Ошибка при регистрации' });
    }
});

app.post('/api/student/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const student = await prisma.student.findUnique({ where: { email } });

        if (!student || !(await bcrypt.compare(password, student.passwordHash))) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }

        // Обновляем Streak при входе
        const updatedStudent = await calculateNewStreak(student);
        // const updatedStudent = await prisma.student.update({
        //     where: { id: student.id },
        //     data: { streakDays: updatedStreak, lastActiveAt: new Date() },
        // });

        const token = jwt.sign({ id: updatedStudent.id, role: 'STUDENT' }, JWT_SECRET, {
            expiresIn: '7d',
        });

        res.json({
            token,
            student: {
                id: updatedStudent.id,
                name: updatedStudent.name,
                email: updatedStudent.email,
                xp: updatedStudent.xp,
                level: updatedStudent.level,
                streakDays: updatedStudent.streakDays,
            },
        });
    } catch {
        res.status(500).json({ error: 'Ошибка входа' });
    }
});

// ==========================================
// 2. АВТОРИЗАЦИЯ АДМИНА
// ==========================================
app.post('/api/admin/login', async (req, res) => {
    try {

        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Введите email и пароль' });
        }

        const admin = await prisma.admin.findUnique({
            where: { email: email.trim() },
        });
        if (!admin) {
            return res.status(401).json({ success: false, message: 'Неверный email или пароль' });
        }

        const isMatch = await bcrypt.compare(password, admin.passwordHash);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Неверный email или пароль' });
        }

        const token = jwt.sign(
            { id: admin.id, email: admin.email, name: admin.name, role: 'ADMIN', isSuper: admin.isSuper },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            success: true,
            token,
            admin: { id: admin.id, email: admin.email, name: admin.name, isSuper: admin.isSuper },
        });

    } catch (err) {
        console.error('Ошибка входа администратора:', err);
        res.status(500).json({ success: false, message: 'Ошибка входа администратора' });
    }

});

// Получить список всех администраторов
app.get('/api/admin/admins', requireAdmin, async (req, res) => {
    try {
        const admins = await prisma.admin.findMany({
            select: { id: true, email: true, name: true, isSuper: true },
            orderBy: { id: 'asc' },
        });
        res.json(admins);
    } catch {
        res.status(500).json({ error: 'Ошибка загрузки списка администраторов' });
    }
});

// Создать нового администратора
app.post('/api/admin/admins', requireAdmin, async (req, res) => {
    try {
        const { email, name, password } = req.body;
        if (!email?.trim() || !name?.trim() || !password || password.trim().length < 4) {
            return res
                .status(400)
                .json({ error: 'Укажите корректный email и пароль (минимум 4 символа)' });
        }

        const passwordHash = await bcrypt.hash(password.trim(), 10);
        const created = await prisma.admin.create({
            data: {
                email: email.trim(),
                name: name.trim(),
                passwordHash,
            },
            select: { id: true, email: true, name: true, isSuper: true },
        });

        res.json(created);
    } catch (err) {
        if (err.code === 'P2002') {
            return res.status(400).json({ error: 'Администратор с таким email уже существует' });
        }
        res.status(500).json({ error: 'Не удалось создать администратора' });
    }
});

// Удаление администратора (разрешено только главному админу isSuper)
app.delete('/api/admin/admins/:id', requireAdmin, async (req, res) => {
    try {
        if (!req.admin.isSuper) {
            return res.status(403).json({ error: 'Удалять администраторов может только главный админ' });
        }
        const targetId = Number(req.params.id);
        if (targetId === req.admin.id) {
            return res.status(400).json({ error: 'Нельзя удалить собственный аккаунт' });
        }

        const total = await prisma.admin.count();
        if (total <= 1) {
            return res.status(400).json({ error: 'В системе должен оставаться хотя бы один администратор' });
        }

        await prisma.admin.delete({ where: { id: targetId } });
        res.json({ success: true });
    } catch (err) {
        if (err.code === 'P2025') {
            return res.status(404).json({ error: 'Администратор уже удалён' });
        }
        res.status(500).json({ error: 'Ошибка при удалении администратора' });
    }
});

// ==========================================
// ОБЩИЕ ДАННЫЕ (Предметы со всеми блоками и тестами)
// ==========================================

const subjectInclude = {
    blocks: { include: { questions: true } },
    testSets: {
        include: {
            questions: { include: { options: true } },
        },
    },

};


app.get('/api/subjects', async (req, res) => {
    try {
        const subjects = await prisma.subject.findMany({ include: subjectInclude });

        res.json(hideTestAnswers(subjects));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка загрузки предметов' });
    }
});

// ==========================================
// 4. ЗАЩИЩЁННЫЕ МАРШРУТЫ СТУДЕНТА
// ==========================================
app.get('/api/student/me', requireStudent, async (req, res) => {
    let student = await prisma.student.findUnique({
        where: { id: req.student.id },
        include: {
            testResults: {
                include: { subject: { select: { title: true } } },
                orderBy: { createdAt: 'desc' },
                take: 10,
            },
        },
    });

    if (!student) return res.status(404).json({ error: 'Студент не найден' });


    const updated = await calculateNewStreak(student);

    res.json({
        id: updated.id,
        name: updated.name,
        email: updated.email,
        xp: updated.xp,
        level: updated.level,
        streakDays: updated.streakDays,
        testResults: student.testResults,
    });
});

app.post('/api/student/xp', requireStudent, async (req, res) => {
    const amount = Number(req.body.amount);
    if (!Number.isInteger(amount) || amount < 1 || amount > 20) {
        return res.status(400).json({ error: 'Некорректное количество XP' });
    }
    const student = await prisma.student.findUnique({ where: { id: req.student.id } });
    if (!student) return res.status(404).json({ error: 'Студент не найден' });

    const syncedStudent = await calculateNewStreak(student);
    const newXp = syncedStudent.xp + amount;
    const newLevel = Math.floor(newXp / 100) + 1;

    const updated = await prisma.student.update({
        where: { id: syncedStudent.id },
        data: {
            xp: newXp,
            level: newLevel,
        },
    });

    res.json({ xp: updated.xp, level: updated.level, streakDays: updated.streakDays });
});

// Сохранение результата пройденного теста
app.post('/api/student/test-results', requireStudent, async (req, res) => {
    const subjectId = Number(req.body.subjectId);
    const correctCount = Number(req.body.correctCount);
    const wrongCount = Number(req.body.wrongCount);
    const valid = [subjectId, correctCount, wrongCount].every(Number.isInteger);
    if (!valid || correctCount < 0 || wrongCount < 0 || correctCount + wrongCount > 500) {
        return res.status(400).json({ error: 'Некорректный результат теста' });
    }
    const result = await prisma.testResult.create({
        data: {
            studentId: req.student.id,
            subjectId: subjectId,
            correctCount: correctCount,
            wrongCount: wrongCount,
        },
        include: { subject: { select: { title: true } } },
    });

    res.json(result);
});

// ==========================================
// 5. ЗАЩИЩЁННЫЕ МАРШРУТЫ АДМИНА (requireAdmin)
// ==========================================


// Проверка ответа на тестовый вопрос (правильные ответы хранятся только на сервере)
app.post('/api/student/tests/check', requireStudent, async (req, res) => {
    try {
        const questionId = Number(req.body.questionId);
        const { optionIds } = req.body;
        if (
            !Number.isInteger(questionId) ||
            !Array.isArray(optionIds) ||
            optionIds.length === 0 ||
            optionIds.length > 20 ||
            !optionIds.every(Number.isInteger)
        ) {
            return res.status(400).json({ error: 'Некорректный запрос' });
        }

        const question = await prisma.testQuestion.findUnique({
            where: { id: questionId },
            include: { options: true },
        });
        if (!question) return res.status(404).json({ error: 'Вопрос не найден' });

        const { isCorrect, correctOptionIds } = gradeAnswer(question.options, optionIds);
        res.json({ isCorrect, correctOptionIds, explanation: question.explanation || '' });
    } catch (err) {
        console.error('Ошибка проверки теста:', err);
        res.status(500).json({ error: 'Не удалось проверить ответ' });
    }
});

// Список всех студентов и их статистика для админки
app.get('/api/admin/students', requireAdmin, async (req, res) => {
    const students = await prisma.student.findMany({
        select: {
            id: true,
            name: true,
            email: true,
            xp: true,
            level: true,
            streakDays: true,
            lastActiveAt: true,
            testResults: {
                include: { subject: { select: { title: true } } },
                orderBy: { createdAt: 'desc' },
            },
        },
        orderBy: { xp: 'desc' },
    });
    res.json(students);
});

// Редактирование данных студента (имя, email, XP, уровень, streak, сброс пароля)
app.put('/api/admin/students/:id', requireAdmin, async (req, res) => {
    try {
        const studentId = Number(req.params.id);
        const { name, email, xp, level, streakDays, newPassword, updatedAt } = req.body;

        const current = await prisma.student.findUnique({ where: { id: studentId } });
        if (!current) return res.status(404).json({ error: 'Студент не найден' });

        if (hasVersionConflict(current, updatedAt)) {
            return res.status(409).json({
                error: 'Конфликт: другой администратор только что изменил данные этого студента. Список обновлён.',
            });
        }
        const updateData = {};
        if (name !== undefined && name.trim()) updateData.name = name.trim();
        if (email !== undefined && email.trim()) updateData.email = email.trim();
        if (xp !== undefined) updateData.xp = Number(xp);
        if (level !== undefined) updateData.level = Number(level);
        if (streakDays !== undefined) updateData.streakDays = Number(streakDays);

        if (newPassword && newPassword.trim().length >= 4) {
            updateData.passwordHash = await bcrypt.hash(newPassword.trim(), 10);
        }

        const updated = await prisma.student.update({
            where: { id: studentId },
            data: updateData,
        });

        res.json(updated);
    } catch (err) {
        console.error('Ошибка обновления студента:', err);
        res.status(500).json({ error: 'Не удалось обновить данные студента (возможно, email занят)' });
    }
});


// Удаление студента (вместе с его результатами тестов и сообщениями)
app.delete('/api/admin/students/:id', requireAdmin, async (req, res) => {
    try {
        const studentId = Number(req.params.id);
        await prisma.$transaction([
            prisma.testResult.deleteMany({ where: { studentId } }),
            prisma.message.deleteMany({ where: { studentId } }),
            prisma.student.delete({ where: { id: studentId } }),
        ]);
        res.json({ success: true });
    } catch (err) {
        console.error('Ошибка удаления студента:', err);
        res.status(500).json({ error: 'Не удалось удалить студента' });
    }
});

// Полные данные для админки (с правильными ответами)
app.get('/api/admin/subjects', requireAdmin, async (req, res) => {
    try {
        const subjects = await prisma.subject.findMany({ include: subjectInclude });
        res.json(subjects);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка загрузки предметов' });
    }
});

app.post('/api/admin/subjects', requireAdmin, async (req, res) => {
    const { title, description } = req.body;
    const cleanTitle = title?.trim();
    if (!cleanTitle) return res.status(400).json({ error: 'Введите название предмета' });
    // Защита от создания двух одинаковых предметов разными админами
    const exists = await prisma.subject.findFirst({
        where: { title: { equals: cleanTitle, mode: 'insensitive' } },
    });
    if (exists) {
        return res.status(409).json({
            error: `Предмет «${exists.title}» уже создан (${exists.createdBy || 'администратором'})`,
        });
    }

    const created = await prisma.subject.create({
        data: {
            title: cleanTitle,
            description: description?.trim() || '',
            createdBy: req.admin.email,
        },
        include: {
            blocks: { include: { questions: true } },
            testSets: { include: { questions: { include: { options: true } } } },
        },
    });
    res.json(created);
});

// Редактирование предмета
app.put('/api/admin/subjects/:id', requireAdmin, async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { title, description, updatedAt } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({ error: 'Название предмета не может быть пустым' });
        }

        const current = await prisma.subject.findUnique({ where: { id } });
        if (!current) {
            return res.status(404).json({ error: 'Предмет не найден или уже удалён' });
        }
        if (hasVersionConflict(current, updatedAt)) {
            return res.status(409).json({
                error: 'Конфликт: другой администратор уже обновил этот предмет.',
            });
        }

        const updated = await prisma.subject.update({
            where: { id },
            data: { title: title.trim(), description: (description || '').trim() },
        });
        res.json(updated);
    } catch {
        res.status(500).json({ error: 'Ошибка обновления предмета' });
    }
});
// Удаление предмета
app.delete('/api/admin/subjects/:id', requireAdmin, async (req, res) => {
    try {
        const id = Number(req.params.id);
        const subject = await prisma.subject.findUnique({ where: { id } });

        if (!subject) {
            return res.status(404).json({ error: 'Этот предмет уже был удалён другим администратором.' });
        }
        if (!canDeleteRecord(subject, req.admin)) {
            return res.status(403).json({
                error: `Удалить предмет может только его автор (${subject.createdBy}) или главный админ.`,
            });
        }

        await prisma.subject.delete({ where: { id } });
        res.json({ success: true });
    } catch {
        res.status(500).json({ error: 'Ошибка при удалении предмета' });
    }
});

app.post('/api/admin/blocks', requireAdmin, async (req, res) => {
    const { subjectId, title } = req.body;
    const block = await prisma.block.create({
        data: { subjectId: Number(subjectId), title: title.trim(), createdBy: req.admin.email },
        include: { questions: true },
    });
    res.json(block);
});

// Редактирование блока
app.put('/api/admin/blocks/:id', requireAdmin, async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { title, updatedAt } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({ error: 'Название блока не может быть пустым' });
        }


        const current = await prisma.block.findUnique({ where: { id } });
        if (!current) {
            return res.status(404).json({ error: 'Блок не найден или уже удалён' });
        }
        if (hasVersionConflict(current, updatedAt)) {
            return res.status(409).json({
                error: 'Конфликт: другой администратор уже изменил этот блок.',
            });
        }

        const updated = await prisma.block.update({
            where: { id },
            data: { title: title.trim() },
        });
        res.json(updated);
    } catch {
        res.status(500).json({ error: 'Ошибка обновления блока' });
    }
});

app.delete('/api/admin/blocks/:id', requireAdmin, async (req, res) => {
    await prisma.block.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true });
});

app.post('/api/admin/block-questions', requireAdmin, async (req, res) => {
    const { blockId, text, answer } = req.body;
    const question = await prisma.blockQuestion.create({
        data: { blockId: Number(blockId), text, answer },
    });
    res.json(question);
});

// Редактирование вопроса в блоке
app.put('/api/admin/block-questions/:id', requireAdmin, async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { text, answer, updatedAt } = req.body;

        if (!text?.trim() || !answer?.trim()) {
            return res.status(400).json({ error: 'Вопрос и ответ не могут быть пустыми' });
        }

        const current = await prisma.blockQuestion.findUnique({ where: { id } });
        if (!current) {
            return res.status(404).json({ error: 'Вопрос не найден или уже удалён' });
        }
        if (hasVersionConflict(current, updatedAt)) {
            return res.status(409).json({
                error: 'Конфликт: этот вопрос только что отредактировал другой админ.',
            });
        }

        const updated = await prisma.blockQuestion.update({
            where: { id },
            data: { text: text.trim(), answer: answer.trim() },
        });
        res.json(updated);
    } catch {
        res.status(500).json({ error: 'Ошибка обновления вопроса' });
    }
});

app.delete('/api/admin/block-questions/:id', requireAdmin, async (req, res) => {
    await prisma.blockQuestion.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true });
});

// Создание и удаление конкретного теста (Тест 1, Тест 2...)
app.post('/api/admin/test-sets', requireAdmin, async (req, res) => {
    const { subjectId, title } = req.body;
    const testSet = await prisma.testSet.create({
        data: { subjectId: Number(subjectId), title },
        include: { questions: { include: { options: true } } },
    });
    res.json(testSet);
});

// Редактирование названия набора тестов (Тест 1, Тест 2...)
app.put('/api/admin/test-sets/:id', requireAdmin, async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { title, updatedAt } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({ error: 'Название теста не может быть пустым' });
        }

        const current = await prisma.testSet.findUnique({ where: { id } });
        if (!current) {
            return res.status(404).json({ error: 'Тест не найден или уже удалён' });
        }
        if (hasVersionConflict(current, updatedAt)) {
            return res.status(409).json({
                error: 'Конфликт: название теста уже было изменено другим админом.',
            });
        }

        const updated = await prisma.testSet.update({
            where: { id },
            data: { title: title.trim() },
        });
        res.json(updated);
    } catch {
        res.status(500).json({ error: 'Ошибка обновления названия теста' });
    }
});

// Удаление набора тестов (аналогично для blocks, block-questions и tests)
app.delete('/api/admin/test-sets/:id', requireAdmin, async (req, res) => {
    try {
        const id = Number(req.params.id);
        const testSet = await prisma.testSet.findUnique({ where: { id } });

        if (!testSet) {
            return res.status(404).json({ error: 'Этот тест уже был удалён другим администратором.' });
        }
        if (!canDeleteRecord(testSet, req.admin)) {
            return res.status(403).json({
                error: `Удалить тест может только его автор (${testSet.createdBy}) или главный админ.`,
            });
        }

        await prisma.testSet.delete({ where: { id } });
        res.json({ success: true });
    } catch {
        res.status(500).json({ error: 'Ошибка при удалении теста' });
    }
});

// Добавление вопроса внутрь выбранного теста (testSetId)
app.post('/api/admin/tests', requireAdmin, async (req, res) => {
    const { testSetId, text, isMultiple, explanation, options } = req.body;
    const test = await prisma.testQuestion.create({
        data: {
            testSetId: Number(testSetId),
            text,
            isMultiple: Boolean(isMultiple),
            explanation,
            options: {
                create: options.map((opt) => ({
                    text: opt.text,
                    isCorrect: Boolean(opt.isCorrect),
                })),
            },
        },
        include: { options: true },
    });
    res.json(test);
});

// Редактирование тестового вопроса и его вариантов ответа
app.put('/api/admin/tests/:id', requireAdmin, async (req, res) => {
    try {
        const testId = Number(req.params.id);
        const { text, isMultiple, explanation, options, updatedAt } = req.body;

        const current = await prisma.testQuestion.findUnique({ where: { id: testId } });
        if (hasVersionConflict(current, updatedAt)) {
            return res.status(409).json({
                error: 'Конфликт: этот тестовый вопрос только что обновил другой админ.',
            });
        }

        const [, updated] = await prisma.$transaction([
            prisma.testOption.deleteMany({ where: { testQuestionId: testId } }),
            prisma.testQuestion.update({
                where: { id: testId },
                data: {
                    text: text.trim(),
                    isMultiple: Boolean(isMultiple),
                    explanation: explanation?.trim() || '',
                    options: {
                        create: options.map((opt) => ({
                            text: opt.text.trim(),
                            isCorrect: Boolean(opt.isCorrect),
                        })),
                    },
                },
                include: { options: true },
            }),
        ]);

        res.json(updated);
    } catch (err) {
        console.error('Ошибка обновления теста:', err);
        res.status(500).json({ error: 'Ошибка обновления тестового вопроса' });
    }
});

app.delete('/api/admin/tests/:id', requireAdmin, async (req, res) => {
    await prisma.testQuestion.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true });
});


// Обновление имени и пароля студента
app.put('/api/student/profile', requireStudent, async (req, res) => {
    try {
        const { name, newPassword } = req.body;
        const updateData = {};

        if (name && name.trim()) {
            updateData.name = name.trim();
        }
        if (newPassword && newPassword.trim().length >= 4) {
            updateData.passwordHash = await bcrypt.hash(newPassword.trim(), 10);
        }

        const updated = await prisma.student.update({
            where: { id: req.student.id },
            data: updateData,
        });

        res.json({
            id: updated.id,
            name: updated.name,
            email: updated.email,
            xp: updated.xp,
            level: updated.level,
            streakDays: updated.streakDays,
        });
    } catch {
        res.status(500).json({ error: 'Не удалось обновить профиль' });
    }
});

// ==========================================
// РЕЙТИНГ СТУДЕНТОВ (Топ-30 + позиция текущего студента)
// ==========================================
app.get('/api/student/leaderboard', requireStudent, async (req, res) => {
    try {
        // Получаем всех студентов, отсортированных по опыту (XP)
        const allStudents = await prisma.student.findMany({
            select: {
                id: true,
                name: true,
                xp: true,
                level: true,
                streakDays: true,
                lastActiveAt: true,
            },
            orderBy: [{ xp: 'desc' }, { level: 'desc' }, { id: 'asc' }],
        });

        // Присваиваем каждому место (1, 2, 3...)
        const rankedList = allStudents.map(({ lastActiveAt, ...st }, index) => ({
            ...st,
            streakDays: activeStreak({ streakDays: st.streakDays, lastActiveAt }),
            rank: index + 1,
        }));

        // Берём первые 30 человек
        const top30 = rankedList.slice(0, 30);

        // Находим место текущего студента в общем списке
        const myIndex = rankedList.findIndex((st) => st.id === req.student.id);
        const myEntry = myIndex !== -1 ? rankedList[myIndex] : null;
        const aheadEntry = myIndex > 0 ? rankedList[myIndex - 1] : null;

        res.json({
            top30,
            myEntry,
            xpToNextRank: aheadEntry ? Math.max(1, aheadEntry.xp - myEntry.xp) : 0,
            totalStudents: rankedList.length,
        });
    } catch {
        res.status(500).json({ error: 'Не удалось загрузить рейтинг' });
    }
});


// ==========================================
// 6. ЧАТЫ И СООБЩЕНИЯ (Общий чат + Поддержка)
// ==========================================

// Студент получает сообщения (общий чат + свой личный диалог с админом)
app.get('/api/student/messages', requireStudent, async (req, res) => {
    try {
        const general = await prisma.message.findMany({
            where: { channel: 'GENERAL' },
            orderBy: { createdAt: 'asc' },
            take: 100,
        });

        const support = await prisma.message.findMany({
            where: { channel: 'SUPPORT', studentId: req.student.id },
            orderBy: { createdAt: 'asc' },
            take: 100,
        });

        res.json({ general, support });
    } catch {
        res.status(500).json({ error: 'Ошибка загрузки сообщений' });
    }
});

// Студент отправляет сообщение в общий чат или админу
app.post('/api/student/messages', requireStudent, async (req, res) => {
    try {
        const { text, channel } = req.body;
        if (!text || !text.trim()) {
            return res.status(400).json({ error: 'Пустое сообщение' });
        }
        if (!['GENERAL', 'SUPPORT'].includes(channel)) {
            return res.status(400).json({ error: 'Неверный канал' });
        }

        const student = await prisma.student.findUnique({
            where: { id: req.student.id },
        });

        const msg = await prisma.message.create({
            data: {
                text: text.trim(),
                channel,
                senderRole: 'STUDENT',
                senderName: student.name,
                studentId: student.id,
            },
        });

        res.json(msg);
    } catch {
        res.status(500).json({ error: 'Не удалось отправить сообщение' });
    }
});

// Админ получает все диалоги поддержки (сгруппированные по студентам) и общий чат
app.get('/api/admin/messages', requireAdmin, async (req, res) => {
    try {
        const general = await prisma.message.findMany({
            where: { channel: 'GENERAL' },
            orderBy: { createdAt: 'asc' },
            take: 100,
        });

        const support = await prisma.message.findMany({
            where: { channel: 'SUPPORT' },
            include: { student: { select: { id: true, name: true, email: true } } },
            orderBy: { createdAt: 'asc' },
        });

        res.json({ general, support });
    } catch {
        res.status(500).json({ error: 'Ошибка загрузки чатов' });
    }
});

// Админ отвечает в общий чат или конкретному студенту
app.post('/api/admin/messages', requireAdmin, async (req, res) => {
    try {
        const { text, channel, studentId } = req.body;
        if (!text || !text.trim()) {
            return res.status(400).json({ error: 'Пустое сообщение' });
        }

        const adminName = req.admin.name || req.admin.email;
        const roleBadge = req.admin.isSuper ? ' • Главный админ' : '';
        const senderLabel = `${adminName}${roleBadge}`;
        // Для общего чата привязываем к первому студенту технически (т.к. studentId обязателен в схеме),
        // либо к переданному studentId в личке
        let targetStudentId = Number(studentId);
        if (channel === 'GENERAL' && !targetStudentId) {
            const firstStudent = await prisma.student.findFirst();
            if (!firstStudent) {
                return res.status(400).json({ error: 'В системе пока нет студентов' });
            }
            targetStudentId = firstStudent.id;
        }

        const msg = await prisma.message.create({
            data: {
                text: text.trim(),
                channel,
                senderRole: 'ADMIN',
                senderName: senderLabel,
                studentId: targetStudentId,
            },
        });

        res.json(msg);
    } catch {
        res.status(500).json({ error: 'Ошибка отправки ответа' });
    }
});

// Студент редактирует своё сообщение
app.put('/api/student/messages/:id', requireStudent, async (req, res) => {
    try {
        const messageId = Number(req.params.id);
        const { text } = req.body;
        if (!text || !text.trim()) {
            return res.status(400).json({ error: 'Текст сообщения не может быть пустым' });
        }

        const existing = await prisma.message.findUnique({ where: { id: messageId } });
        if (!existing || existing.senderRole !== 'STUDENT' || existing.studentId !== req.student.id) {
            return res.status(403).json({ error: 'Вы можете редактировать только свои сообщения' });
        }

        const updated = await prisma.message.update({
            where: { id: messageId },
            data: { text: text.trim() },
        });

        res.json(updated);
    } catch {
        res.status(500).json({ error: 'Ошибка при редактировании сообщения' });
    }
});

// Студент удаляет своё сообщение
app.delete('/api/student/messages/:id', requireStudent, async (req, res) => {
    try {
        const messageId = Number(req.params.id);
        const existing = await prisma.message.findUnique({ where: { id: messageId } });

        if (!existing || existing.senderRole !== 'STUDENT' || existing.studentId !== req.student.id) {
            return res.status(403).json({ error: 'Вы можете удалять только свои сообщения' });
        }

        await prisma.message.delete({ where: { id: messageId } });
        res.json({ success: true });
    } catch {
        res.status(500).json({ error: 'Ошибка при удалении сообщения' });
    }
});

// Админ редактирует своё сообщение
app.put('/api/admin/messages/:id', requireAdmin, async (req, res) => {
    try {
        const messageId = Number(req.params.id);
        const { text } = req.body;
        if (!text || !text.trim()) {
            return res.status(400).json({ error: 'Текст сообщения не может быть пустым' });
        }

        const existing = await prisma.message.findUnique({ where: { id: messageId } });
        if (!existing || existing.senderRole !== 'ADMIN') {
            return res.status(403).json({ error: 'Администратор может редактировать только свои сообщения' });
        }

        const updated = await prisma.message.update({
            where: { id: messageId },
            data: { text: text.trim() },
        });

        res.json(updated);
    } catch {
        res.status(500).json({ error: 'Ошибка при редактировании' });
    }
});

// Админ удаляет любое сообщение (модерация)
app.delete('/api/admin/messages/:id', requireAdmin, async (req, res) => {
    try {
        const messageId = Number(req.params.id);
        await prisma.message.delete({ where: { id: messageId } });
        res.json({ success: true });
    } catch {
        res.status(500).json({ error: 'Ошибка при удалении сообщения' });
    }
});

// ==========================================
// 7. МИНИ-ИГРЫ: КРЕСТИКИ-НОЛИКИ (В памяти сервера)
// ==========================================
const onlineStudents = new Map(); // studentId -> { id, name, level, xp, lastSeen }
const gameInvites = new Map();    // inviteId -> { id, fromId, fromName, toId, toName, createdAt }
const activeGames = new Map();    // gameId -> { id, playerX, playerO, board, turn, winner, isDraw, xpAwarded }

const WIN_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // горизонтали
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // вертикали
    [0, 4, 8], [2, 4, 6],            // диагонали
];

function checkTicTacToeWinner(board) {
    for (const [a, b, c] of WIN_LINES) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return board[a]; // 'X' или 'O'
        }
    }
    return null;
}

// Лобби: обновляем статус "онлайн", возвращаем игроков, приглашения и текущую игру
app.get('/api/student/games/lobby', requireStudent, async (req, res) => {
    try {
        const me = await prisma.student.findUnique({
            where: { id: req.student.id },
            select: { id: true, name: true, level: true, xp: true },
        });
        if (!me) return res.status(404).json({ error: 'Студент не найден' });

        const now = Date.now();
        onlineStudents.set(me.id, { ...me, lastSeen: now });

        // Очищаем тех, кто закрыл вкладку больше 15 секунд назад
        for (const [id, st] of onlineStudents.entries()) {
            if (now - st.lastSeen > 15000) onlineStudents.delete(id);
        }

        // Очищаем старые приглашения (старше 2 минут)
        for (const [invId, inv] of gameInvites.entries()) {
            if (now - inv.createdAt > 120000) gameInvites.delete(invId);
        }

        const onlinePlayers = Array.from(onlineStudents.values()).filter(
            (st) => st.id !== me.id
        );

        const incomingInvites = Array.from(gameInvites.values()).filter(
            (inv) => inv.toId === me.id
        );

        const outgoingInvites = Array.from(gameInvites.values()).filter(
            (inv) => inv.fromId === me.id
        );

        // Ищем активную игру с участием текущего студента
        const currentGame =
            Array.from(activeGames.values()).find(
                (g) => g.playerX.id === me.id || g.playerO.id === me.id
            ) || null;

        res.json({
            onlinePlayers,
            incomingInvites,
            outgoingInvites,
            activeGame: currentGame,
        });
    } catch {
        res.status(500).json({ error: 'Ошибка загрузки игрового лобби' });
    }
});

// Отправить приглашение на игру другому студенту
app.post('/api/student/games/invite', requireStudent, async (req, res) => {
    const toId = Number(req.body.toStudentId);
    if (toId === req.student.id) {
        return res.status(400).json({ error: 'Нельзя пригласить себя' });
    }
    const fromPlayer = onlineStudents.get(req.student.id);
    const toPlayer = onlineStudents.get(toId);

    if (!fromPlayer || !toPlayer) {
        return res.status(400).json({ error: 'Игрок сейчас не в сети' });
    }

    // Проверяем, нет ли уже активного приглашения между ними
    const alreadyInvited = Array.from(gameInvites.values()).some(
        (inv) => inv.fromId === fromPlayer.id && inv.toId === toPlayer.id
    );
    if (alreadyInvited) {
        return res.status(400).json({ error: 'Приглашение уже отправлено' });
    }

    const id = `${fromPlayer.id}_${toPlayer.id}_${Date.now()}`;
    const invite = {
        id,
        fromId: fromPlayer.id,
        fromName: fromPlayer.name,
        toId: toPlayer.id,
        toName: toPlayer.name,
        createdAt: Date.now(),
    };

    gameInvites.set(id, invite);
    res.json(invite);
});

// Принять или отклонить приглашение
app.post('/api/student/games/invite/:id/respond', requireStudent, async (req, res) => {
    const invite = gameInvites.get(req.params.id);
    if (!invite || invite.toId !== req.student.id) {
        return res.status(404).json({ error: 'Приглашение не найдено или устарело' });
    }

    gameInvites.delete(invite.id);

    if (!req.body.accept) {
        return res.json({ declined: true });
    }

    // Создаём динамическую партию (пригласивший играет за X, принявший — за O)
    const gameId = `game_${Date.now()}`;
    const newGame = {
        id: gameId,
        playerX: { id: invite.fromId, name: invite.fromName },
        playerO: { id: invite.toId, name: invite.toName },
        board: Array(9).fill(null),
        turn: 'X',
        winner: null,     // null | 'X' | 'O'
        winnerName: null,
        isDraw: false,
        xpAwarded: false,
    };

    activeGames.set(gameId, newGame);
    res.json({ game: newGame });
});

// Сделать ход в игре
app.post('/api/student/games/:id/move', requireStudent, async (req, res) => {
    const game = activeGames.get(req.params.id);
    if (!game) return res.status(404).json({ error: 'Игра не найдена' });
    if (game.winner || game.isDraw) return res.json(game);

    const index = Number(req.body.index);
    if (index < 0 || index > 8 || game.board[index] !== null) {
        return res.status(400).json({ error: 'Недопустимый ход' });
    }

    // Проверяем, чей сейчас ход
    const mySymbol =
        game.playerX.id === req.student.id
            ? 'X'
            : game.playerO.id === req.student.id
                ? 'O'
                : null;

    if (!mySymbol || mySymbol !== game.turn) {
        return res.status(403).json({ error: 'Сейчас ход соперника' });
    }

    game.board[index] = mySymbol;

    const winSymbol = checkTicTacToeWinner(game.board);
    if (winSymbol) {
        game.winner = winSymbol;
        const winnerPlayer = winSymbol === 'X' ? game.playerX : game.playerO;
        game.winnerName = winnerPlayer.name;

        // Начисляем +25 XP победителю в базу данных
        if (!game.xpAwarded) {
            game.xpAwarded = true;
            const st = await prisma.student.findUnique({ where: { id: winnerPlayer.id } });
            if (st) {
                const nextXp = st.xp + 25;
                await prisma.student.update({
                    where: { id: st.id },
                    data: { xp: nextXp, level: Math.floor(nextXp / 100) + 1 },
                });
            }
        }
    } else if (game.board.every((cell) => cell !== null)) {
        game.isDraw = true;

        // При ничьей начисляем по +5 XP обоим игрокам
        if (!game.xpAwarded) {
            game.xpAwarded = true;
            for (const p of [game.playerX, game.playerO]) {
                const st = await prisma.student.findUnique({ where: { id: p.id } });
                if (st) {
                    const nextXp = st.xp + 5;
                    await prisma.student.update({
                        where: { id: st.id },
                        data: { xp: nextXp, level: Math.floor(nextXp / 100) + 1 },
                    });
                }
            }
        }
    } else {
        game.turn = game.turn === 'X' ? 'O' : 'X';
    }

    res.json(game);
});

// Выйти из завершённой или текущей игры обратно в лобби
app.post('/api/student/games/:id/leave', requireStudent, (req, res) => {
    const game = activeGames.get(req.params.id);
    if (!game) return res.json({ success: true });
    if (game.playerX.id !== req.student.id && game.playerO.id !== req.student.id) {
        return res.status(403).json({ error: 'Вы не участник этой партии' });
    }
    if (!game.winner && !game.isDraw) {
        return res.status(400).json({ error: 'Нельзя выйти до окончания партии' });
    }

    activeGames.delete(game.id);
    res.json({ success: true });
});


// Импорт предметов, блоков и тестов из JSON
app.post('/api/admin/import-json', requireAdmin, async (req, res) => {
    try {
        const { subjects } = req.body;

        if (!Array.isArray(subjects) || subjects.length === 0) {
            return res.status(400).json({
                error: 'Неверный формат JSON: ожидается объект с непустым массивом "subjects".',
            });
        }

        const authorEmail = req.admin.email;
        let createdSubjects = 0;
        let createdBlocks = 0;
        let createdTestSets = 0;

        for (const subj of subjects) {
            if (!subj.title?.trim()) continue;

            // Проверяем, есть ли уже такой предмет (без учёта регистра)
            let targetSubject = await prisma.subject.findFirst({
                where: { title: { equals: subj.title.trim(), mode: 'insensitive' } },
            });

            if (!targetSubject) {
                targetSubject = await prisma.subject.create({
                    data: {
                        title: subj.title.trim(),
                        description: subj.description?.trim() || '',
                        createdBy: authorEmail,
                    },
                });
                createdSubjects++;
            }

            // Добавляем блоки с вопросами
            if (Array.isArray(subj.blocks)) {
                for (const b of subj.blocks) {
                    const blockTitle = b.title?.trim();
                    if (!blockTitle) continue;

                    let block = await prisma.block.findFirst({
                        where: {
                            subjectId: targetSubject.id,
                            title: { equals: blockTitle, mode: 'insensitive' },
                        },
                    });

                    if (!block) {
                        block = await prisma.block.create({
                            data: {
                                title: blockTitle,
                                subjectId: targetSubject.id,
                                createdBy: authorEmail,
                            },
                        });
                        createdBlocks++;
                    }

                    for (const q of b.questions || []) {
                        const qText = q.text?.trim();
                        const qAnswer = q.answer?.trim();
                        if (!qText || !qAnswer) continue;

                        const existingQuestion = await prisma.blockQuestion.findFirst({
                            where: {
                                blockId: block.id,
                                text: qText,
                            },
                        });

                        if (existingQuestion) {
                            await prisma.blockQuestion.update({
                                where: { id: existingQuestion.id },
                                data: {
                                    answer: qAnswer,
                                    simpleExplanation: null, // сбрасываем кэш ИИ, если ответ обновился
                                },
                            });
                        } else {
                            await prisma.blockQuestion.create({
                                data: {
                                    blockId: block.id,
                                    text: qText,
                                    answer: qAnswer,
                                },
                            });
                        }
                    }
                }
            }

            // Добавляем наборы тестов с вариантами ответов
            if (Array.isArray(subj.testSets)) {
                for (const ts of subj.testSets) {
                    if (!ts.title?.trim()) continue;
                    await prisma.testSet.create({
                        data: {
                            title: ts.title.trim(),
                            subjectId: targetSubject.id,
                            createdBy: authorEmail,
                            questions: {
                                create: (ts.questions || [])
                                    .filter((tq) => tq.text?.trim() && Array.isArray(tq.options) && tq.options.length > 0)
                                    .map((tq) => {
                                        const correctCount = tq.options.filter((o) => o.isCorrect).length;
                                        return {
                                            text: tq.text.trim(),
                                            isMultiple: correctCount > 1,
                                            explanation: tq.explanation?.trim() || '',
                                            options: {
                                                create: tq.options.map((opt) => ({
                                                    text: String(opt.text || '').trim(),
                                                    isCorrect: Boolean(opt.isCorrect),
                                                })),
                                            },
                                        };
                                    }),
                            },
                        },
                    });
                    createdTestSets++;
                }
            }
        }

        res.json({
            success: true,
            summary: { createdSubjects, createdBlocks, createdTestSets },
        });
    } catch (err) {
        console.error('Ошибка импорта JSON:', err);
        res.status(500).json({ error: 'Ошибка сервера при импорте данных.' });
    }
});




async function callGemini(prompt) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('GEMINI_API_KEY не задан в файле .env');
    }

    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            contents: [
                {
                    parts: [{ text: prompt }],
                },
            ],
        }),
    });

    const data = await response.json();

    if (!response.ok) {
        console.error('Ошибка Gemini API:', data);
        throw new Error(data.error?.message || `Ошибка Gemini API: ${response.status}`);
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
        throw new Error('Gemini вернул пустой ответ');
    }

    return text.trim();
}


// Проверка ответа студента на вопрос из блока с помощью Gemini AI
app.post('/api/student/check-answer', requireStudent, aiLimiter, async (req, res) => {
    try {
        const { questionText, correctAnswer, userAnswer } = req.body;

        if (!userAnswer || !userAnswer.trim()) {
            return res.status(400).json({ error: 'Напишите ваш ответ перед проверкой.' });
        }



        if (userAnswer.length > 2000) {
            return res.status(400).json({ error: 'Ответ слишком длинный (максимум 2000 символов).' });
        }

        const prompt = `Ты — доброжелательный и опытный преподаватель, помогающий студенту готовиться к экзамену.
Оцени ответ студента, сравнив его с эталонным правильным ответом. Не требуй дословного совпадения: если суть передана верно своими словами — засчитывай как правильный ответ. Отвечай на том же языке, на котором написан вопрос.

Вопрос: "${questionText}"
Эталонный ответ: "${correctAnswer}"
Ответ студента: "${userAnswer.trim()}"

Верни ответ СТРОГО в формате чистого JSON (без markdown-обёрток и лишнего текста) со следующими полями:
- "status": одно из трёх значений:
  - "correct" (если ответ полностью верный или передаёт главную суть),
  - "partial" (если мысль правильная, но упущены важные детали или термины),
  - "incorrect" (если ответ неверный или не по теме).
- "feedback": твой живой, поддерживающий комментарий для студента (2–4 предложения). Если всё верно — похвали; если "partial" или "incorrect" — мягко подскажи, какие именно пункты нужно уточнить или дополнить.`;
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return res.status(500).json({ error: 'API-ключ ИИ не настроен на сервере.' });
        }

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        responseMimeType: 'application/json',
                        temperature: 0.3,
                    },
                }),
            }
        );

        if (!response.ok) {
            const errData = await response.text();
            console.error('Ошибка Gemini API:', errData);
            return res.status(502).json({ error: 'Не удалось получить ответ от ИИ. Попробуйте ещё раз.' });
        }

        const data = await response.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!rawText) {
            return res.status(502).json({ error: 'Пустой ответ от ИИ.' });
        }

        const result = JSON.parse(rawText);
        res.json({
            status: result.status || 'partial',
            feedback: result.feedback || 'Не удалось сформировать разбор.',
        });
    } catch (err) {
        console.error('Ошибка при проверке ответа через ИИ:', err);
        res.status(500).json({ error: 'Внутренняя ошибка сервера при проверке ответа.' });
    }
});

// Объяснить вопрос и эталонный ответ простыми словами с примером
app.post('/api/student/explain-simple', requireStudent, aiLimiter, async (req, res) => {
    try {
        const { questionId, questionText, answerText } = req.body;
        const id = Number(questionId);

        if (!id && (!questionText || !answerText)) {
            return res.status(400).json({ error: 'Не передан вопрос или ответ.' });
        }

        let question = questionText;
        let answer = answerText;
        // 1. Проверяем, не сохранено ли объяснение уже в базе
        if (id) {
            const existing = await prisma.blockQuestion.findUnique({ where: { id } });
            if (!existing) return res.status(404).json({ error: 'Вопрос не найден' });
            if (existing.simpleExplanation) {
                return res.json({ explanation: existing.simpleExplanation, cached: true });
            }
            question = existing.text;
            answer = existing.answer;
        }



        const prompt = `Ты — терпеливый и понятный преподаватель. Объясни студенту этот экзаменационный вопрос и эталонный ответ МАКСИМАЛЬНО простыми словами, как будто объясняешь новичку.

Требования:
- Отвечай на том же языке, на котором написан вопрос.
- Если используешь сложный термин — сразу дай ему короткое и понятное определение (в скобках или одной строкой).
- Добавь короткую аналогию из жизни или простой пример (если тема про код — добавь короткий понятный пример в \`\`\`язык ... \`\`\`).
- Используй Markdown (**жирный** для ключевых мыслей, короткие абзацы и списки).
- Для формул и математических знаков используй LaTeX: в строке \`$...$\`, отдельной строкой \`$$...$$\`.
- Не рисуй схемы через ASCII-символы. Если нужна блок-схема, алгоритм или связь элементов — используй \`\`\`mermaid ... \`\`\`.
- Если действительно нужен график зависимости или функции — используй \`\`\`chart ... \`\`\` со строгим JSON (двойные кавычки, без лишних запятых). В поле "expr" пиши JavaScript Math-синтаксис (например, pow(x, 2), sin(x), sqrt(x), а НЕ x^2), либо передай массив "points": [{"x": 0, "y": 1}, ...].
- Chart.js формате ("type": "line", "labels", "datasets") НЕ ИСПОЛЬЗУЙ. Только {"title": "...", "expr": "...", "xMin": ..., "xMax": ...} или {"title": "...", "points": [{"x": 2, "y": 10}, ...]} форматы используй.
- Добавляй схему или график только если они реально помогают понять ответ.
- Не лей воду: уложись в 4–7 коротких предложений или пунктов.

Вопрос: "${question}"
Эталонный ответ: "${answer}"`;

        const explanation = await callGemini(prompt);

        if (id) {
            await prisma.blockQuestion.update({
                where: { id },
                data: { simpleExplanation: explanation },
            });
        }

        res.json({ explanation, cached: false });
    } catch (err) {
        console.error('Ошибка при упрощении ответа через ИИ:', err);
        res.status(502).json({
            error: 'Не удалось получить объяснение от ИИ. Попробуйте ещё раз.',
        });
    }
});



// ==========================================
// 8. МИНИ-ИГРА: СПРИНТ «ВЕРНО / НЕВЕРНО»
// ==========================================

// Получить до 15 случайных карточек (без поля isTrue)
app.get('/api/student/games/sprint', requireStudent, async (req, res) => {
    try {
        const all = await prisma.trueFalseQuestion.findMany({
            select: { id: true, text: true },
        });

        if (all.length === 0) {
            return res.status(404).json({ error: 'В базе пока нет вопросов для спринта.' });
        }

        // Перемешивание Фишера–Йетса
        for (let i = all.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [all[i], all[j]] = [all[j], all[i]];
        }

        const cards = all.slice(0, 15);
        res.json({ cards, timeLimitSec: 120 });
    } catch (err) {
        console.error('Ошибка загрузки спринта:', err);
        res.status(500).json({ error: 'Не удалось загрузить вопросы для спринта' });
    }
});

// Проверить ответы спринта, начислить XP (2 за верный, макс 30) и вернуть ошибки
app.post('/api/student/games/sprint/submit', requireStudent, async (req, res) => {
    try {
        const { answers } = req.body; // [{ questionId, answer: true | false }]
        const safeAnswers = Array.isArray(answers)
            ? [...new Map(answers.map((a) => [Number(a?.questionId), a])).values()].slice(0, 15)
            : [];

        const ids = safeAnswers.map((a) => Number(a.questionId)).filter(Boolean);
        const questions = await prisma.trueFalseQuestion.findMany({
            where: { id: { in: ids } },
        });
        const qMap = new Map(questions.map((q) => [q.id, q]));

        let correctCount = 0;
        const mistakes = [];

        for (const item of safeAnswers) {
            const q = qMap.get(Number(item.questionId));
            if (!q) continue;

            const userAnswer = Boolean(item.answer);
            if (userAnswer === q.isTrue) {
                correctCount++;
            } else {
                mistakes.push({
                    id: q.id,
                    text: q.text,
                    userAnswer,
                    correctAnswer: q.isTrue,
                    explanation: q.explanation || '',
                });
            }
        }

        const earnedXp = Math.min(correctCount * 2, 30);

        let updatedStudent = null;
        if (earnedXp > 0) {
            const student = await prisma.student.findUnique({ where: { id: req.student.id } });
            if (student) {
                const synced = await calculateNewStreak(student);
                const newXp = synced.xp + earnedXp;
                updatedStudent = await prisma.student.update({
                    where: { id: synced.id },
                    data: { xp: newXp, level: Math.floor(newXp / 100) + 1 },
                });
            }
        }

        res.json({
            answeredCount: safeAnswers.length,
            correctCount,
            wrongCount: mistakes.length,
            earnedXp,
            mistakes,
            xp: updatedStudent?.xp,
            level: updatedStudent?.level,
        });
    } catch (err) {
        console.error('Ошибка проверки спринта:', err);
        res.status(500).json({ error: 'Ошибка при проверке результатов спринта' });
    }
});


// Сдаться в партии «Крестики-нолики» — победа и +25 XP уходят сопернику
app.post('/api/student/games/:id/surrender', requireStudent, async (req, res) => {
    try {
        const game = activeGames.get(req.params.id); // или ваш Map / массив активных игр
        if (!game) return res.status(404).json({ error: 'Партия не найдена' });

        if (game.winner || game.isDraw) {
            return res.json(game);
        }

        const isX = game.playerX.id === req.student.id;
        const isO = game.playerO.id === req.student.id;
        if (!isX && !isO) {
            return res.status(403).json({ error: 'Вы не участник этой партии' });
        }

        const winnerSymbol = isX ? 'O' : 'X';
        const winnerPlayer = isX ? game.playerO : game.playerX;

        game.winner = winnerSymbol;
        game.winnerName = winnerPlayer.name;
        game.surrenderedBy = req.student.id;

        // Начисляем +25 XP сопернику
        const opponent = await prisma.student.findUnique({ where: { id: winnerPlayer.id } });
        if (opponent) {
            const synced = await calculateNewStreak(opponent);
            const newXp = synced.xp + 25;
            await prisma.student.update({
                where: { id: synced.id },
                data: { xp: newXp, level: Math.floor(newXp / 100) + 1 },
            });
        }

        res.json(game);
    } catch (err) {
        console.error('Ошибка при сдаче в крестиках-ноликах:', err);
        res.status(500).json({ error: 'Не удалось обработать сдачу' });
    }
});

// --- Админ: управление вопросами «Верно / Неверно» ---
app.get('/api/admin/true-false', requireAdmin, async (req, res) => {
    const list = await prisma.trueFalseQuestion.findMany({ orderBy: { id: 'desc' } });
    res.json(list);
});

app.post('/api/admin/true-false', requireAdmin, async (req, res) => {
    try {
        const { text, isTrue, explanation } = req.body;
        if (!text?.trim()) return res.status(400).json({ error: 'Введите текст вопроса' });

        const created = await prisma.trueFalseQuestion.create({
            data: {
                text: text.trim(),
                isTrue: Boolean(isTrue),
                explanation: explanation?.trim() || null,
                createdBy: req.admin.email,
            },
        });
        res.json(created);
    } catch {
        res.status(500).json({ error: 'Не удалось добавить вопрос' });
    }
});

app.delete('/api/admin/true-false/:id', requireAdmin, async (req, res) => {
    try {
        await prisma.trueFalseQuestion.delete({ where: { id: Number(req.params.id) } });
        res.json({ success: true });
    } catch {
        res.status(500).json({ error: 'Не удалось удалить вопрос' });
    }
});


// Массовый импорт вопросов «Верно / Неверно» из JSON
app.post('/api/admin/true-false/import', requireAdmin, async (req, res) => {
    try {
        const { questions } = req.body;
        if (!Array.isArray(questions) || questions.length === 0) {
            return res.status(400).json({ error: 'Передайте непустой массив вопросов в поле questions.' });
        }

        const prepared = questions
            .filter((q) => q && typeof q.text === 'string' && q.text.trim())
            .map((q) => ({
                text: q.text.trim(),
                isTrue: Boolean(q.isTrue),
                explanation: q.explanation ? String(q.explanation).trim() : null,
                createdBy: req.admin.email,
            }));

        if (prepared.length === 0) {
            return res.status(400).json({ error: 'В JSON не найдено ни одного корректного вопроса (нужно поле text).' });
        }

        const result = await prisma.trueFalseQuestion.createMany({
            data: prepared,
        });

        res.json({ importedCount: result.count });
    } catch (err) {
        console.error('Ошибка импорта вопросов спринта:', err);
        res.status(500).json({ error: 'Не удалось импортировать JSON' });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на порту ${PORT}`);
});