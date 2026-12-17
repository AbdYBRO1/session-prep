import jwt from 'jsonwebtoken';
import { markSeen } from '../utils/presence.js';
// Секретный ключ для подписи токенов (в реальном проекте выносится в .env)
export const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) throw new Error('JWT_SECRET не задан');
// Охранник для маршрутов Админа
export function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'Требуется авторизация администратора' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Доступ запрещён: вы не администратор' });
    }
    req.admin = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Недействительный или просроченный токен' });
  }
}

// Охранник для маршрутов Студента
export function requireStudent(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'Требуется вход в аккаунт студента' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'STUDENT') {
      return res.status(403).json({ error: 'Доступ только для студентов' });
    }
    req.student = decoded;
    markSeen(decoded.id);
    next();
  } catch {
    return res.status(401).json({ error: 'Недействительный или просроченный токен' });
  }
}