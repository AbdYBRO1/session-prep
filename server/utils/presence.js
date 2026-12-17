// Кто сейчас онлайн: хранится в памяти сервера (после перезапуска список начинается заново)
export const ONLINE_WINDOW_MS = 2 * 60 * 1000; // онлайн = была активность за последние 2 минуты
const FORGET_AFTER_MS = 60 * 60 * 1000;        // записи старше часа удаляем

const lastSeen = new Map(); // studentId -> время последней активности (мс)

export function markSeen(studentId, now = Date.now()) {
  lastSeen.set(studentId, now);
}

export function getOnlineIds(now = Date.now()) {
  const ids = [];
  for (const [id, time] of lastSeen) {
    if (now - time <= ONLINE_WINDOW_MS) ids.push(id);
    else if (now - time > FORGET_AFTER_MS) lastSeen.delete(id);
  }
  return ids;
}