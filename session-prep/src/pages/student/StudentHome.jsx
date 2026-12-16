import { Link } from 'react-router-dom';
import { GiRose } from 'react-icons/gi';
import { FaFire } from 'react-icons/fa';
import {
  FiUser,
  FiAward,
  FiMessageCircle,
  FiLogOut,
  FiCheckSquare,
  FiBookOpen,
  FiLayers,
  FiArrowRight,
  FiBarChart2,
  FiCheck,
  FiX,
} from 'react-icons/fi';
import { IoGameController } from "react-icons/io5";
import RoseBackground from '../../components/RoseBackground';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 6) return 'Доброй ночи';
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
}

export default function StudentHome({
  subjects,
  selectedSubject,
  onSelectSubject,
  stats,
  studentName,
  testResults = [],
  onLogout,
}) {
  // Каждые 100 XP = новый уровень
  const xpInCurrentLevel = stats.xp % 100;

  const modes = [
    {
      to: '/tests',
      icon: FiCheckSquare,
      title: 'Тесты',
      text: '4 варианта ответа, одиночный или множественный выбор. Разбор ошибок сразу после ответа и итоговая статистика.',
      badge: `Тестов: ${selectedSubject?.testSets?.length || 0}`,
      cta: 'Начать',
    },
    {
      to: '/questions',
      icon: FiBookOpen,
      title: 'Вопросы по блокам',
      text: (
        <>
          Два режима: <strong>Подготовка</strong> (ответы по клику) и <strong>Практика</strong> (билет по 1 вопросу из каждого блока).
        </>
      ),
      badge: `Блоков: ${selectedSubject?.blocks?.length || 0}`,
      cta: 'Открыть',
    },
    {
      to: '/cards',
      icon: FiLayers,
      title: 'Карточки',
      text: 'Случайные вопросы из всех блоков. Смотрите ответ и отмечайте «Знаю» или «Повторить позже».',
      badge: 'Быстрый повтор',
      cta: 'Листать',
    },
  ];

  return (
    <div className="relative isolate min-h-screen bg-bg-main text-text-main">
      <RoseBackground photoOpacity="opacity-20" petalCount={9} moteCount={6} />

      <div className="relative z-10">
        {/* Шапка */}
        <header className="bg-surface/70 backdrop-blur-md border-b border-card sticky top-0 z-20">
          <div className="max-w-5xl mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary text-bg-main flex items-center justify-center shrink-0">
                <GiRose size={22} />
              </div>
              <div>
                <span className="font-serif font-bold text-lg tracking-tight block leading-none">
                  SessionPrep
                </span>
                <Link
                  to="/profile"
                  className="mt-1 inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-semibold"
                >
                  <FiUser size={12} />
                  {studentName}
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Серия + уровень */}
              <div className="flex items-center gap-4 px-4 py-1.5 rounded-full bg-card/60 border border-card">
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <FaFire className="text-primary" size={14} />
                  {stats.streak} дн.
                </span>
                <span className="w-px h-4 bg-card" />
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-bold text-primary">Ур. {stats.level}</span>
                  <div className="w-20 sm:w-28 h-2 bg-bg-main rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-secondary to-primary transition-all duration-300"
                      style={{ width: `${xpInCurrentLevel}%` }}
                    />
                  </div>
                  <span className="text-xs opacity-80">{stats.xp} XP</span>
                </div>
              </div>

              <Link
                to="/leaderboard"
                className="px-3 py-1.5 rounded-full bg-card/70 hover:bg-primary hover:text-bg-main text-sm font-semibold transition flex items-center gap-1.5"
              >
                <FiAward size={16} />
                <span className="hidden sm:inline">Рейтинг</span>
              </Link>

              <Link
                to="/chat"
                className="px-3 py-1.5 rounded-full bg-card/70 hover:bg-primary hover:text-bg-main text-sm font-semibold transition flex items-center gap-1.5"
              >
                <FiMessageCircle size={16} />
                <span className="hidden sm:inline">Чат</span>
              </Link>
              <Link
                to="/games"
                className="px-3 py-1.5 rounded-full bg-card/70 hover:bg-primary hover:text-bg-main text-sm font-semibold transition flex items-center gap-1.5"
              >
                <IoGameController size={16} />
                <span className="hidden sm:inline">Мини-игры</span>
              </Link>
              <button
                onClick={onLogout}
                aria-label="Выйти"
                className="text-sm px-3 py-1.5 rounded-full border border-card hover:bg-card/60 transition cursor-pointer flex items-center gap-1.5"
              >
                <FiLogOut size={15} />
                <span className="hidden sm:inline">Выйти</span>
              </button>
            </div>
          </div>
        </header>

        <main className="sp-in max-w-5xl mx-auto px-6 py-10">
          {/* Приветствие и выбор предмета */}
          <section className="mb-10">
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight">
              {getGreeting()}, {studentName}
            </h1>
            <p className="mt-2 text-sm opacity-75">Выберите дисциплину и способ подготовки.</p>

            <div className="flex flex-wrap gap-3 mt-6">
              {subjects.map((subj) => {
                const isActive = subj.id === selectedSubject?.id;
                return (
                  <button
                    key={subj.id}
                    onClick={() => onSelectSubject(subj)}
                    className={`px-5 py-2.5 rounded-xl font-medium transition cursor-pointer ${isActive
                        ? 'bg-primary text-bg-main font-bold shadow-sm'
                        : 'bg-surface/80 backdrop-blur-sm border border-card hover:bg-card/60'
                      }`}
                  >
                    {subj.title}
                  </button>
                );
              })}
            </div>
            {selectedSubject?.description && (
              <p className="mt-3 text-sm opacity-80 max-w-2xl">{selectedSubject.description}</p>
            )}
          </section>

          {/* Три режима подготовки */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            {modes.map(({ to, icon: Icon, title, text, badge, cta }) => (
              <Link
                key={to}
                to={to}
                className="group bg-surface/80 backdrop-blur-sm rounded-2xl p-6 border-2 border-card hover:border-primary transition flex flex-col justify-between shadow-sm"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-card/70 text-primary group-hover:bg-primary group-hover:text-bg-main transition flex items-center justify-center mb-5">
                    <Icon size={24} />
                  </div>
                  <h2 className="text-xl font-bold mb-2">{title}</h2>
                  <p className="text-sm opacity-80 leading-relaxed mb-6">{text}</p>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-card/60">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-card/60">
                    {badge}
                  </span>
                  <span className="flex items-center gap-1.5 text-sm font-bold text-primary group-hover:translate-x-1 transition-transform">
                    {cta}
                    <FiArrowRight size={16} />
                  </span>
                </div>
              </Link>
            ))}
          </section>

          {/* История последних тестов */}
          {testResults.length > 0 && (
            <section className="bg-surface/80 backdrop-blur-sm rounded-2xl p-6 border border-card">
              <h3 className="text-base font-bold mb-4 flex items-center gap-2">
                <FiBarChart2 className="text-primary" size={18} />
                Мои последние результаты
              </h3>
              <div className="space-y-2.5">
                {testResults.map((res) => (
                  <div
                    key={res.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-bg-main/70 border border-card text-sm"
                  >
                    <div>
                      <span className="font-bold">{res.subject?.title}</span>
                      <span className="text-xs opacity-60 ml-3">
                        {new Date(res.createdAt).toLocaleDateString('ru-RU')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-bold">
                      <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/60 text-emerald-300 border border-emerald-500/40">
                        <FiCheck size={13} />
                        Верно: {res.correctCount}
                      </span>
                      <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/60 text-rose-300 border border-rose-500/40">
                        <FiX size={13} />
                        Ошибок: {res.wrongCount}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}