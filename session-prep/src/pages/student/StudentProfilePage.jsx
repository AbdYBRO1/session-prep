import { useState } from 'react';
import { Link } from 'react-router-dom';
import RoseBackground from '../../components/RoseBackground';
import { FiArrowLeft, FiLogOut, FiZap, FiEdit3, FiTarget, FiTrendingUp, FiAward, FiSettings, FiClock } from 'react-icons/fi';
import { FaFire } from 'react-icons/fa';
import { GiRose } from 'react-icons/gi';

import { API_BASE_URL } from '../../config';
const API_STUDENT = `${API_BASE_URL}/api/student`;

// Определяем ранг студента по его уровню
function getStudentRank(level) {
  if (level >= 10) return 'Легенда сессии';
  if (level >= 6) return 'Магистр знаний';
  if (level >= 3) return 'Уверенный студент';
  return 'Новичок сессии';
}

export default function StudentProfilePage({
  profile,
  token,
  onProfileUpdated,
  onLogout,
}) {
  const [nameInput, setNameInput] = useState(profile?.name || '');
  const [passwordInput, setPasswordInput] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const xp = profile?.xp || 0;
  const level = profile?.level || 1;
  const streak = profile?.streakDays || 1;
  const testResults = profile?.testResults || [];

  const xpInLevel = xp % 100;
  const xpToNext = 100 - xpInLevel;

  // Подсчёт общей точности по всем пройденным тестам
  const totalCorrect = testResults.reduce((acc, r) => acc + r.correctCount, 0);
  const totalWrong = testResults.reduce((acc, r) => acc + r.wrongCount, 0);
  const totalQuestions = totalCorrect + totalWrong;
  const accuracy =
    totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

  // Список достижений (вычисляются динамически из прогресса)
  const achievements = [
    {
      id: 'first_xp',
      icon: FiZap,
      title: 'Первые шаги',
      desc: 'Набрать первые 50 XP',
      unlocked: xp >= 50,
    },
    {
      id: 'test_done',
      icon: FiEdit3,
      title: 'Пробный экзамен',
      desc: 'Пройти хотя бы 1 тест',
      unlocked: testResults.length >= 1,
    },
    {
      id: 'perfect_test',
      icon: FiTarget,
      title: 'Без единой ошибки',
      desc: 'Сдать тест на 100%',
      unlocked: testResults.some((r) => r.wrongCount === 0 && r.correctCount > 0),
    },
    {
      id: 'level_3',
      icon: FiTrendingUp,
      title: 'Опытный боец',
      desc: 'Достичь 3-го уровня',
      unlocked: level >= 3,
    },
  ];

  // Сохранение изменений имени / пароля
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveMessage('');

    try {
      const res = await fetch(`${API_STUDENT}/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: nameInput,
          newPassword: passwordInput || undefined,
        }),
      });

      if (res.ok) {
        const updated = await res.json();
        onProfileUpdated(updated);
        setPasswordInput('');
        setSaveMessage('Данные профиля успешно сохранены!');
      } else {
        setSaveMessage('Ошибка при сохранении');
      }
    } catch {
      setSaveMessage('Сервер недоступен');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="relative isolate min-h-screen bg-bg-main text-text-main pb-16">
<RoseBackground photoOpacity="opacity-15" petalCount={7} moteCount={4} />
      {/* Верхняя панель */}
      <header className="bg-surface/80 backdrop-blur-sm border-b border-card sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-1.5 rounded-xl bg-card/60 hover:bg-card transition"
          >
            <FiArrowLeft size={15} /> На главную
          </Link>

          <h1 className="font-serif font-bold text-lg">Профиль студента</h1>

          <button
            onClick={onLogout}
            className="text-xs px-3.5 py-1.5 rounded-xl border border-card hover:bg-rose-950/50 hover:border-rose-500/50 transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5"><FiLogOut size={14} /> Выйти из аккаунта</span>
          </button>
        </div>
      </header>

      <main className="sp-in max-w-5xl mx-auto px-6 pt-8 space-y-8">
        {/* 1. ГЛАВНАЯ КАРТОЧКА ПРОФИЛЯ */}
        <section className="bg-surface/80 backdrop-blur-sm rounded-3xl p-7 border-2 border-card shadow-lg relative overflow-hidden">
          <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
              {/* Аватар с первой буквой имени */}
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary to-secondary text-bg-main flex items-center justify-center text-3xl font-extrabold shadow-md shrink-0">
                {profile?.name?.charAt(0).toUpperCase() || 'S'}
              </div>

              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card text-primary text-xs font-bold mb-2">
                  <GiRose size={13} /> {getStudentRank(level)}
                </div>
                <h2 className="text-2xl font-bold">{profile?.name}</h2>
                <p className="text-sm opacity-70">{profile?.email}</p>
              </div>
            </div>

            {/* Бейдж ударного режима */}
            <div className="px-5 py-3 rounded-2xl bg-bg-main border border-card text-center shrink-0">
              <div className="text-2xl font-extrabold text-primary">
                <span className="inline-flex items-center gap-2"><FaFire size={22} /> {streak} дн.</span>
              </div>
              <div className="text-xs opacity-70 mt-0.5">Ударный режим</div>
            </div>
          </div>

          {/* Шкала опыта до следующего уровня */}
          <div className="mt-7 pt-6 border-t border-card">
            <div className="flex items-center justify-between text-xs font-bold mb-2">
              <span className="text-primary text-sm">Уровень {level}</span>
              <span className="opacity-75">
                {xpInLevel} / 100 XP (до {level + 1} ур. осталось {xpToNext} XP)
              </span>
            </div>
            <div className="w-full h-3.5 bg-bg-main rounded-full overflow-hidden border border-card">
              <div
                className="h-full bg-gradient-to-r from-secondary to-primary transition-all duration-500 rounded-full"
                style={{ width: `${xpInLevel}%` }}
              />
            </div>
          </div>
        </section>

        {/* 2. КЛЮЧЕВЫЕ ПОКАЗАТЕЛИ (3 карточки) */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-surface/80 backdrop-blur-sm rounded-2xl p-5 border border-card">
            <span className="text-xs font-bold opacity-65">Всего опыта</span>
            <div className="text-3xl font-extrabold text-primary mt-1">{xp} XP</div>
          </div>

          <div className="bg-surface/80 backdrop-blur-sm rounded-2xl p-5 border border-card">
            <span className="text-xs font-bold opacity-65">Пройдено тестов</span>
            <div className="text-3xl font-extrabold mt-1">{testResults.length}</div>
          </div>

          <div className="bg-surface/80 backdrop-blur-sm rounded-2xl p-5 border border-card">
            <span className="text-xs font-bold opacity-65">Точность ответов</span>
            <div className="text-3xl font-extrabold text-emerald-400 mt-1">
              {accuracy}%
            </div>
          </div>
        </section>

        {/* 3. ВИТРИНА ДОСТИЖЕНИЙ */}
        <section className="bg-surface/80 backdrop-blur-sm rounded-3xl p-6 border border-card">
          <h3 className="text-lg font-bold mb-4"><span className="inline-flex items-center gap-2"><FiAward className="text-primary" size={20} /> Достижения</span></h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-4 rounded-2xl border transition ${
                  ach.unlocked
                    ? 'bg-bg-main/80 border-primary/60'
                    : 'bg-bg-main/30 border-card opacity-45 grayscale'
                }`}
              >
                <ach.icon className="text-primary mb-2" size={26} />
                <div className="font-bold text-sm">{ach.title}</div>
                <p className="text-xs opacity-75 mt-1">{ach.desc}</p>
                <span className="inline-block mt-3 text-[11px] font-bold text-primary">
                  {ach.unlocked ? '✓ Получено' : 'Закрыто'}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 4. НАСТРОЙКИ АККАУНТА И ИСТОРИЯ ТЕСТОВ (2 колонки) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Редактирование профиля */}
          <section className="bg-surface/80 backdrop-blur-sm rounded-3xl p-6 border border-card">
            <h3 className="text-lg font-bold mb-4"><span className="inline-flex items-center gap-2"><FiSettings className="text-primary" size={18} /> Настройки профиля</span></h3>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-bold opacity-75 mb-1.5">
                  Отображаемое имя
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm rounded-xl bg-bg-main border border-card focus:border-primary outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold opacity-75 mb-1.5">
                  Новый пароль (оставьте пустым, если не меняете)
                </label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Минимум 4 символа"
                  className="w-full px-4 py-2.5 text-sm rounded-xl bg-bg-main border border-card focus:border-primary outline-none"
                />
              </div>

              {saveMessage && (
                <p className="text-xs font-semibold text-primary">{saveMessage}</p>
              )}

              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-xl bg-primary text-bg-main text-sm font-bold hover:bg-secondary transition cursor-pointer"
              >
                {isSaving ? 'Сохранение...' : 'Сохранить изменения'}
              </button>
            </form>
          </section>

          {/* Полная история тестов */}
          <section className="bg-surface/80 backdrop-blur-sm rounded-3xl p-6 border border-card">
            <h3 className="text-lg font-bold mb-4"><span className="inline-flex items-center gap-2"><FiClock className="text-primary" size={18} /> История тестов</span></h3>
            {testResults.length === 0 ? (
              <p className="text-sm opacity-70">
                Вы ещё не проходили тесты. Самое время начать!
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {testResults.map((res) => {
                  const total = res.correctCount + res.wrongCount;
                  const percent =
                    total > 0 ? Math.round((res.correctCount / total) * 100) : 0;
                  return (
                    <div
                      key={res.id}
                      className="p-3.5 rounded-xl bg-bg-main/70 border border-card flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-sm">{res.subject?.title}</div>
                        <div className="text-xs opacity-60">
                          {new Date(res.createdAt).toLocaleDateString('ru-RU')} •{' '}
                          {res.correctCount} из {total} верно
                        </div>
                      </div>
                      <span
                        className={`text-xs font-extrabold px-2.5 py-1 rounded-lg ${
                          percent >= 70
                            ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40'
                            : 'bg-rose-950/60 text-rose-300 border border-rose-500/40'
                        }`}
                      >
                        {percent}%
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}