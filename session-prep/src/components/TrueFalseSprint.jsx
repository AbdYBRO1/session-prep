import { useEffect, useRef, useState } from 'react';
import { FiCheck, FiX, FiClock, FiRefreshCw, FiAlertCircle } from 'react-icons/fi';
import { API_BASE_URL } from '../config';
import MarkdownRenderer from './MarkdownRenderer';

const API_URL = `${API_BASE_URL}/api`;
const TOTAL_TIME = 150; // секунд

export default function TrueFalseSprint({ token, onStatsUpdate, onPhaseChange, onExit }) {
  const [phase, setPhase] = useState('intro'); // 'intro' | 'playing' | 'submitting' | 'result'
  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const answersRef = useRef([]);
  const finishedRef = useRef(false);

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Отправка ответов и завершение игры
  const finishGame = async (collectedAnswers) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPhase('submitting');

    try {
      const authToken = token || localStorage.getItem('student_token');
      const res = await fetch(`${API_URL}/student/games/sprint/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ answers: collectedAnswers }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ошибка проверки результатов');

      setResult(data);
      setPhase('result');

      if (onStatsUpdate && data.xp !== undefined) {
        onStatsUpdate({ xp: data.xp, level: data.level });
      }
    } catch (err) {
      setError(err.message);
      setPhase('result');
    }
  };

  // Старт новой игры
  const startGame = async () => {
    setError('');
    setResult(null);
    answersRef.current = [];
    finishedRef.current = false;

    try {
      const authToken = token || localStorage.getItem('student_token');
      const res = await fetch(`${API_URL}/student/games/sprint`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Не удалось загрузить вопросы');
        return;
      }

      setCards(data.cards);
      setCurrentIndex(0);
      setTimeLeft(data.timeLimitSec || TOTAL_TIME);
      setPhase('playing');
    } catch {
      setError('Ошибка соединения с сервером.');
    }
  };

  // Таймер (120 секунд)
  useEffect(() => {
    if (phase !== 'playing') return;
    if (onPhaseChange) onPhaseChange(phase);
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finishGame(answersRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
    
  }, [phase, onPhaseChange]);

  // Защита от случайного закрытия/обновления вкладки во время игры
  useEffect(() => {
    if (phase !== 'playing') return;
    if (onPhaseChange) onPhaseChange(phase);
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [phase, onPhaseChange]);

  // Ответ на текущую карточку (только вперёд)
  const handleAnswer = (userChoice) => {
    const currentCard = cards[currentIndex];
    if (!currentCard || finishedRef.current) return;

    const nextAnswers = [
      ...answersRef.current,
      { questionId: currentCard.id, answer: userChoice },
    ];
    answersRef.current = nextAnswers;

    if (currentIndex + 1 >= cards.length) {
      finishGame(nextAnswers);
    } else {
      setCurrentIndex((i) => i + 1);
    }
  };

  // ЭКРАН 1: СТАРТ
  if (phase === 'intro') {
    return (
      <div className="bg-surface/80 backdrop-blur-sm rounded-3xl p-7 border-2 border-card max-w-xl mx-auto text-center space-y-5">
        <h2 className="text-2xl font-bold text-primary">⚡ Спринт «Верно / Неверно»</h2>
        <p className="text-sm opacity-80 leading-relaxed">
          Проверьте свои знания в блиц-режиме! Вопросы перемешиваются случайным образом.
        </p>

        <div className="grid grid-cols-2 gap-3 text-xs text-left bg-bg-main/70 p-4 rounded-2xl border border-card">
          <div>🃏 Карточек: <strong>до 15 шт.</strong></div>
          <div>⏱ Время: <strong>120 секунд</strong></div>
          <div>⭐ Награда: <strong>+2 XP за верный</strong></div>
          <div>🏆 Максимум: <strong>30 XP</strong></div>
        </div>

        <p className="text-xs text-amber-300/90 flex items-center justify-center gap-1.5">
          <FiAlertCircle size={14} /> Во время игры нельзя выйти или вернуться к прошлому вопросу.
        </p>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            onClick={startGame}
            className="px-6 py-3 rounded-xl bg-primary text-bg-main font-bold text-sm hover:bg-secondary transition cursor-pointer"
          >
            Начать спринт
          </button>
          {onExit && (
            <button
              onClick={onExit}
              className="px-6 py-3 rounded-xl bg-card font-bold text-sm hover:opacity-90 transition cursor-pointer"
            >
              Назад к играм
            </button>
          )}
        </div>
      </div>
    );
  }

  // ЭКРАН ЗАГРУЗКИ РЕЗУЛЬТАТА
  if (phase === 'submitting') {
    return (
      <div className="bg-surface/80 rounded-3xl p-10 border-2 border-card max-w-xl mx-auto text-center text-sm font-bold text-primary">
        Подсчитываем результаты и начисляем XP…
      </div>
    );
  }

  // ЭКРАН 3: РЕЗУЛЬТАТЫ И РАЗБОР ОШИБОК
  if (phase === 'result') {
    return (
      <div className="bg-surface/80 backdrop-blur-sm rounded-3xl p-7 border-2 border-card max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold">🏁 Спринт завершён!</h2>
          {error && <p className="text-xs text-rose-400">{error}</p>}
        </div>

        {result && (
          <>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-4 rounded-2xl bg-emerald-950/50 border border-emerald-500/40">
                <div className="text-2xl font-extrabold text-emerald-300">
                  {result.correctCount}
                </div>
                <div className="text-xs opacity-75">Верных</div>
              </div>
              <div className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/40">
                <div className="text-2xl font-extrabold text-rose-300">
                  {result.wrongCount}
                </div>
                <div className="text-xs opacity-75">Ошибок</div>
              </div>
              <div className="p-4 rounded-2xl bg-primary/15 border border-primary/40">
                <div className="text-2xl font-extrabold text-primary">
                  +{result.earnedXp}
                </div>
                <div className="text-xs opacity-75">XP (макс 30)</div>
              </div>
            </div>

            {result.mistakes?.length > 0 ? (
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-amber-300">
                  Разбор ошибок ({result.mistakes.length}):
                </h3>
                {result.mistakes.map((m, idx) => (
                  <div
                    key={m.id}
                    className="p-4 rounded-2xl bg-bg-main/80 border border-rose-500/30 text-sm space-y-2"
                  >
                    <div className="font-semibold flex items-start gap-1.5">
                      <span>{idx + 1}.</span>
                      <MarkdownRenderer content={m.text} />
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span className="text-rose-300">
                        Ваш ответ: <strong>{m.userAnswer ? 'Верно' : 'Неверно'}</strong>
                      </span>
                      <span className="text-emerald-300">
                        Правильно: <strong>{m.correctAnswer ? 'Верно' : 'Неверно'}</strong>
                      </span>
                    </div>
                    {m.explanation && (
                      <div className="text-xs opacity-80 pt-1 border-t border-card/60">
                        <MarkdownRenderer content={m.explanation} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-center text-sm text-emerald-200">
                Отличный результат! Ошибок нет 🎉
              </div>
            )}
          </>
        )}

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            onClick={startGame}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-bg-main font-bold text-sm hover:bg-secondary transition cursor-pointer"
          >
            <FiRefreshCw size={15} /> Играть ещё раз
          </button>
          {onExit && (
            <button
              onClick={onExit}
              className="px-6 py-3 rounded-xl bg-card font-bold text-sm hover:opacity-90 transition cursor-pointer"
            >
              В меню мини-игр
            </button>
          )}
        </div>
      </div>
    );
  }

  // ЭКРАН 2: АКТИВНАЯ ИГРА (без кнопки выхода и без возврата назад)
  const card = cards[currentIndex];
  const progressPct = ((currentIndex + 1) / cards.length) * 100;
  const isLowTime = timeLeft <= 20;

  return (
    <div className="bg-surface/80 backdrop-blur-sm rounded-3xl p-7 border-2 border-card max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="px-3 py-1.5 rounded-lg bg-card text-primary">
          Карточка {currentIndex + 1} из {cards.length}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${
            isLowTime
              ? 'bg-rose-950/60 border-rose-500 text-rose-300'
              : 'bg-bg-main border-card text-text-main'
          }`}
        >
          <FiClock size={14} /> {formatTime(timeLeft)}
        </span>
      </div>

      {/* Полоса прогресса */}
      <div className="w-full h-2 rounded-full bg-bg-main overflow-hidden">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Вопрос с поддержкой Markdown */}
      <div className="min-h-[150px] flex items-center justify-center p-5 rounded-2xl bg-bg-main/70 border border-card text-base sm:text-lg font-medium">
        <div className="w-full">
          <MarkdownRenderer content={card?.text} />
        </div>
      </div>

      {/* Кнопки ответа */}
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={() => handleAnswer(true)}
          className="py-4 rounded-2xl bg-emerald-600/20 hover:bg-emerald-600/35 border-2 border-emerald-500/60 text-emerald-200 font-bold text-base flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <FiCheck size={20} /> Верно
        </button>
        <button
          onClick={() => handleAnswer(false)}
          className="py-4 rounded-2xl bg-rose-600/20 hover:bg-rose-600/35 border-2 border-rose-500/60 text-rose-200 font-bold text-base flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <FiX size={20} /> Неверно
        </button>
      </div>
    </div>
  );
}