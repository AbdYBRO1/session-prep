import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiZap, FiUsers } from 'react-icons/fi';
import { FaGamepad } from 'react-icons/fa';
import RoseBackground from '../../components/RoseBackground';
import TicTacToeGame from '../../components/TicTacToeGame';
import TrueFalseSprint from '../../components/TrueFalseSprint';

export default function MiniGamesPage({ token, studentProfile, onRefreshProfile }) {
  const [selectedGame, setSelectedGame] = useState(null); // null | 'tictactoe' | 'sprint'
  const [isSprintLocked, setIsSprintLocked] = useState(false);

  return (
    <div className="relative isolate min-h-screen bg-bg-main text-text-main pb-16">
      <RoseBackground photoOpacity="opacity-15" petalCount={7} moteCount={5} />

      <style>{`
        @keyframes mg-pop { 0% { transform: scale(0.3); opacity: 0; } 70% { transform: scale(1.12); } 100% { transform: scale(1); opacity: 1; } }
        .mg-pop { display: inline-flex; animation: mg-pop 0.28s ease-out both; }
        .mg-glow { box-shadow: 0 0 26px -6px rgba(212, 132, 150, 0.55); }
        @media (prefers-reduced-motion: reduce) { .mg-pop { animation: none; } }
      `}</style>

      {/* Шапка */}
      <header className="bg-surface/80 backdrop-blur-md border-b border-card sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          {isSprintLocked ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-1.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-200 select-none">
              Раунд идёт…
            </span>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-1.5 rounded-xl bg-card/60 hover:bg-card transition"
            >
              <FiArrowLeft size={15} /> На главную
            </Link>
          )}

          <h1 className="font-serif font-bold text-lg flex items-center gap-2">
            <FaGamepad className="text-primary" size={20} />
            Мини-игры
          </h1>

          <div className="text-xs font-bold px-3 py-1.5 rounded-full bg-card text-primary">
            Ур. {studentProfile?.level || 1} • {studentProfile?.xp || 0} XP
          </div>
        </div>
      </header>

      <main className="sp-in max-w-4xl mx-auto px-6 pt-8">
        {!selectedGame ? (
          /* ============ МЕНЮ ВЫБОРА ИГРЫ ============ */
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-3xl font-bold">Выберите игру</h2>
              <p className="text-sm opacity-75 mt-1">
                Соревнуйтесь с одногруппниками или тренируйтесь в одиночном блиц-режиме.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <button
                onClick={() => setSelectedGame('sprint')}
                className="text-left bg-surface/80 backdrop-blur-sm rounded-3xl p-6 border-2 border-card hover:border-primary transition space-y-3 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
                  <FiZap size={22} />
                </div>
                <h3 className="text-xl font-bold">Спринт «Верно / Неверно»</h3>
                <p className="text-xs opacity-75 leading-relaxed">
                  Одиночный блиц: до 15 случайных карточек за 120 секунд. +2 XP за каждый верный ответ (до 30 XP).
                </p>
                <span className="inline-block text-xs font-bold text-primary">Одиночная →</span>
              </button>

              <button
                onClick={() => setSelectedGame('tictactoe')}
                className="text-left bg-surface/80 backdrop-blur-sm rounded-3xl p-6 border-2 border-card hover:border-primary transition space-y-3 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-300 flex items-center justify-center">
                  <FiUsers size={22} />
                </div>
                <h3 className="text-xl font-bold">Крестики-нолики</h3>
                <p className="text-xs opacity-75 leading-relaxed">
                  Онлайн-дуэль с другими студентами в сети. Победа +25 XP, ничья +5 XP.
                </p>
                <span className="inline-block text-xs font-bold text-amber-300">Онлайн (2 игрока) →</span>
              </button>
            </div>
          </div>
        ) : selectedGame === 'sprint' ? (
          /* ============ ОДИНОЧНЫЙ СПРИНТ ============ */
          <TrueFalseSprint
            token={token}
            onStatsUpdate={() => onRefreshProfile && onRefreshProfile()}
            onPhaseChange={(phase) =>
              setIsSprintLocked(phase === 'playing' || phase === 'submitting')
            }
            onExit={() => {
              setIsSprintLocked(false);
              setSelectedGame(null);
            }}
          />
        ) : (
          /* ============ ОНЛАЙН КРЕСТИКИ-НОЛИКИ ============ */
          <TicTacToeGame
            token={token}
            studentProfile={studentProfile}
            onRefreshProfile={onRefreshProfile}
            onActiveChange={(active) => setIsSprintLocked(active)}
            onExit={() => {
              setIsSprintLocked(false);
              setSelectedGame(null);
            }}
          />
        )}
      </main>
    </div>
  );
}