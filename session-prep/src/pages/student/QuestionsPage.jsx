import { useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from '../../config';
import RoseBackground from '../../components/RoseBackground';
import { FiArrowLeft, FiBookOpen, FiShuffle, FiRefreshCw, FiChevronDown, FiChevronUp } from 'react-icons/fi';
import MarkdownRenderer from '../../components/MarkdownRenderer';
const API_URL = `${API_BASE_URL}/api`;

export default function QuestionsPage({ subject, stats, onAddXp, token }) {
  const [mode, setMode] = useState('prep'); // 'prep' | 'practice'
  const [openAnswers, setOpenAnswers] = useState({});
  const [ticket, setTicket] = useState([]);

  // Храним ответы и вердикты ИИ по ID каждого вопроса в билете: { [item.id]: ... }
  const [userAnswers, setUserAnswers] = useState({});
  const [aiResults, setAiResults] = useState({});
  const [checkingAiIds, setCheckingAiIds] = useState({});
  const [rewardedIds, setRewardedIds] = useState({});

  const [simpleExplanations, setSimpleExplanations] = useState({});
  const [activePrepTab, setActivePrepTab] = useState({});
  const [explainingIds, setExplainingIds] = useState({});

  const blocks = subject?.blocks || [];
  const hasQuestions = blocks.some((b) => b.questions && b.questions.length > 0);

  // Заглушка, если админ ещё не добавил блоки или вопросы
  if (!subject || blocks.length === 0 || !hasQuestions) {
    return (
      <div className="relative isolate min-h-screen bg-bg-main text-text-main flex flex-col items-center justify-center p-6 text-center">
        <RoseBackground photoOpacity="opacity-15" petalCount={7} moteCount={4} />
        <div className="max-w-md bg-surface/80 backdrop-blur-sm rounded-3xl p-8 border-2 border-card shadow-lg">
          <FiBookOpen className="mx-auto mb-4 text-primary" size={40} />
          <h2 className="text-xl font-bold mb-2">Материалы по этому разделу скоро появятся</h2>
          <p className="text-sm opacity-75 mb-6">
            Администратор ещё не добавил блоки с вопросами для дисциплины «{subject?.title || 'Выбранный предмет'}».
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-bg-main font-bold text-sm hover:bg-secondary transition"
          >
            <FiArrowLeft size={16} /> Вернуться на главную
          </Link>
        </div>
      </div>
    );
  }

  // Кнопка «Ответ»
  const handleTogglePrepAnswer = (qId) => {
    setActivePrepTab((prev) => {
      const next = prev[qId] === 'answer' ? null : 'answer';
      return { ...prev, [qId]: next };
    });
  };

  // Кнопка «Объясни проще»
  const handleToggleSimpleExplanation = async (q) => {
    const isAlreadyOpen = activePrepTab[q.id] === 'ai';

    // Если блок ИИ уже открыт — просто скрываем его
    if (isAlreadyOpen) {
      setActivePrepTab((prev) => ({ ...prev, [q.id]: null }));
      return;
    }

    // Переключаем вид на блок ИИ (эталонный ответ автоматически скроется)
    setActivePrepTab((prev) => ({ ...prev, [q.id]: 'ai' }));

    // Если объяснение уже есть в памяти или пришло из базы — НЕ делаем запрос
    if (simpleExplanations[q.id] || q.simpleExplanation) return;

    const authToken = token || localStorage.getItem('student_token');
    setExplainingIds((prev) => ({ ...prev, [q.id]: true }));

    try {
      const res = await fetch(`${API_URL}/student/explain-simple`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          questionId: q.id,
          questionText: q.text,
          answerText: q.answer,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSimpleExplanations((prev) => ({ ...prev, [q.id]: data.explanation }));
      } else {
        alert(data.error || 'Не удалось получить объяснение.');
        setActivePrepTab((prev) => ({ ...prev, [q.id]: null }));
      }
    } catch {
      alert('Ошибка соединения с сервером.');
      setActivePrepTab((prev) => ({ ...prev, [q.id]: null }));
    } finally {
      setExplainingIds((prev) => ({ ...prev, [q.id]: false }));
    }
  };

  const generateTicket = () => {
    const generated = blocks
      .filter((b) => b.questions.length > 0)
      .map((block) => {
        const randIdx = Math.floor(Math.random() * block.questions.length);
        return {
          blockTitle: block.title,
          ...block.questions[randIdx],
        };
      });
    setTicket(generated);
    setUserAnswers({});
    setAiResults({});
    setCheckingAiIds({});
    setRewardedIds({});
    setOpenAnswers({});
  };

  const handleRetryQuestion = (itemId) => {
    setAiResults((prev) => ({ ...prev, [itemId]: null }));
  };

  const handleCheckWithAi = async (item) => {
    const answerText = (userAnswers[item.id] || '').trim();
    if (!answerText || !item) return;

    const authToken = token || localStorage.getItem('student_token');
    setCheckingAiIds((prev) => ({ ...prev, [item.id]: true }));
    setAiResults((prev) => ({ ...prev, [item.id]: null }));

    try {
      const res = await fetch(`${API_URL}/student/check-answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          questionText: item.text,
          correctAnswer: item.answer,
          userAnswer: answerText,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setAiResults((prev) => ({ ...prev, [item.id]: data }));
        if (data.status === 'correct' && !rewardedIds[item.id]) {
          setRewardedIds((prev) => ({ ...prev, [item.id]: true }));
          onAddXp(25);
        }
      } else {
        alert(data.error || 'Ошибка проверки ИИ');
      }
    } catch {
      alert('Ошибка соединения с сервером.');
    } finally {
      setCheckingAiIds((prev) => ({ ...prev, [item.id]: false }));
    }
  };


  const handleExplainSimple = async (e, q) => {
    e.stopPropagation(); // чтобы не сворачивалась карточка при клике по кнопке

    // Если ответ ещё закрыт — сразу откроем его
    setOpenAnswers((prev) => ({ ...prev, [q.id]: true }));

    // Если объяснение для этого вопроса уже загружено — повторно не тратим запрос к ИИ
    if (simpleExplanations[q.id]) return;

    const authToken = token || localStorage.getItem('student_token');
    setExplainingIds((prev) => ({ ...prev, [q.id]: true }));

    try {
      const res = await fetch(`${API_URL}/student/explain-simple`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          questionText: q.text,
          answerText: q.answer,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSimpleExplanations((prev) => ({ ...prev, [q.id]: data.explanation }));
      } else {
        alert(data.error || 'Не удалось получить объяснение.');
      }
    } catch {
      alert('Ошибка соединения с сервером.');
    } finally {
      setExplainingIds((prev) => ({ ...prev, [q.id]: false }));
    }
  };

  return (
    <div className="relative isolate min-h-screen bg-bg-main text-text-main pb-16">
      <RoseBackground photoOpacity="opacity-15" petalCount={7} moteCount={4} />
      <header className="bg-surface/80 backdrop-blur-sm border-b border-card sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-1.5 rounded-xl bg-card/60 hover:bg-card transition"
          >
            <FiArrowLeft size={15} /> На главную
          </Link>

          <h1 className="font-serif font-bold text-base sm:text-lg truncate">{subject.title}</h1>

          <div className="text-xs font-bold px-3 py-1.5 rounded-full bg-card text-primary">
            Ур. {stats.level} • {stats.xp} XP
          </div>
        </div>
      </header>

      <main className="sp-in max-w-4xl mx-auto px-6 pt-8">
        {/* Переключатель режимов */}
        <div className="flex p-1.5 rounded-2xl bg-surface/80 backdrop-blur-sm border border-card mb-8 max-w-md mx-auto">
          <button
            onClick={() => setMode('prep')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${mode === 'prep' ? 'bg-primary text-bg-main' : 'opacity-75 hover:opacity-100'
              }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <FiBookOpen size={16} /> Подготовка
            </span>
          </button>
          <button
            onClick={() => {
              setMode('practice');
              if (ticket.length === 0) generateTicket();
            }}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${mode === 'practice' ? 'bg-primary text-bg-main' : 'opacity-75 hover:opacity-100'
              }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <FiShuffle size={16} /> Практика (Билет)
            </span>
          </button>
        </div>

        {mode === 'prep' ? (
          <div className="space-y-8">
            {blocks.map((block) => (
              <section key={block.id} className="bg-surface/80 backdrop-blur-sm rounded-3xl p-6 border border-card">
                <h2 className="text-lg font-bold text-primary mb-4 pb-3 border-b border-card">
                  {block.title}
                </h2>
                <div className="space-y-3">
                  {block.questions.map((q, idx) => {
                    const tab = activePrepTab[q.id] || null;
                    // const isOpen = !!openAnswers[q.id];
                    const isExplaining = !!explainingIds[q.id];
                    const simpleText = simpleExplanations[q.id] || q.simpleExplanation;
                    return (
                      <div
                        key={q.id}
                        className="rounded-2xl bg-bg-main/70 border border-card overflow-hidden"
                      >
                        <div className="w-full p-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="shrink-0 w-7 h-7 rounded-lg bg-card text-primary text-xs font-extrabold flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <div className="min-w-0 flex-1 text-sm sm:text-base leading-relaxed">
                              <MarkdownRenderer content={q.text} />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-card/60">
                            <button
                              type="button"
                              onClick={() => handleToggleSimpleExplanation(q)}
                              disabled={isExplaining}
                              className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer disabled:opacity-50 ${tab === 'ai'
                                ? 'bg-indigo-500/25 text-indigo-200 border-indigo-400/50'
                                : 'bg-primary/15 text-primary border-primary/30 hover:bg-primary/25'
                                }`}
                            >
                              {isExplaining
                                ? 'Думаю…'
                                : tab === 'ai'
                                  ? 'Скрыть ИИ'
                                  : '✨ Объясни проще'}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleTogglePrepAnswer(q.id)}
                              className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer inline-flex items-center gap-1 ${tab === 'answer'
                                ? 'bg-primary text-bg-main border-primary'
                                : 'bg-card text-primary border-card hover:border-primary/40'
                                }`}
                            >
                              {tab === 'answer' ? (
                                <span>Скрыть <FiChevronUp size={14} /></span>
                              ) : (
                                <span>Ответ <FiChevronDown size={14} /></span>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Показываем ТОЛЬКО эталонный ответ */}
                        {tab === 'answer' && (
                          <div className="px-4 pb-4 pt-3 text-sm opacity-90 border-t border-card/50 bg-card/10 leading-relaxed">
                            <MarkdownRenderer content={q.answer} />
                          </div>
                        )}
                        {/* Показываем ТОЛЬКО объяснение от ИИ */}
                        {tab === 'ai' && (
                          <div className="px-4 pb-4 pt-3 text-sm border-t border-indigo-500/30 bg-indigo-950/30 leading-relaxed">
                            {isExplaining ? (
                              <div className="text-xs text-indigo-200 font-medium">
                                ✨ ИИ готовит простое объяснение с примером…
                              </div>
                            ) : simpleText ? (
                              <div className="space-y-1.5">
                                <div className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                                  ✨ Простыми словами:
                                </div>
                                <MarkdownRenderer content={simpleText} />
                              </div>
                            ) : null}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-surface/80 backdrop-blur-sm p-5 rounded-2xl border border-card">
              <div>
                <h2 className="font-bold text-base">Экзаменационный билет</h2>
                <p className="text-xs opacity-70">По 1 случайному вопросу из каждого блока</p>
              </div>
              <button
                onClick={generateTicket}
                className="px-4 py-2 rounded-xl bg-primary text-bg-main text-xs font-bold hover:bg-secondary transition cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <FiRefreshCw size={14} /> Новый билет
                </span>
              </button>
            </div>

            {ticket.map((item, idx) => {
              const isOpen = !!openAnswers[`ticket_${item.id}`];
              const currentAnswer = userAnswers[item.id] || '';
              const currentAiResult = aiResults[item.id];
              const isChecking = !!checkingAiIds[item.id];

              return (
                <div key={item.id} className="bg-surface/80 backdrop-blur-sm rounded-2xl p-6 border border-card">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-card text-primary">
                    {item.blockTitle}
                  </span>
                  <h3 className="font-bold text-base mt-3 mb-4">
                    Вопрос {idx + 1}: <MarkdownRenderer content={item.text} />
                  </h3>

                  <div className="mt-4 space-y-3">
                    <label className="block text-xs font-bold uppercase tracking-wider opacity-75">
                      Ваш ответ своими словами:
                    </label>
                    <textarea
                      rows={3}
                      value={currentAnswer}
                      disabled={isChecking || Boolean(currentAiResult)}
                      onChange={(e) =>
                        setUserAnswers((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Напишите, как вы понимаете этот вопрос..."
                      className="w-full p-3.5 rounded-xl bg-bg-main border border-card focus:border-primary outline-none text-sm"
                    />

                    <div className="flex flex-wrap items-center gap-3">
                      {!currentAiResult && (
                        <button
                          type="button"
                          onClick={() => handleCheckWithAi(item)}
                          disabled={isChecking || !currentAnswer.trim()}
                          className="px-5 py-2.5 rounded-xl bg-primary text-bg-main text-xs font-bold hover:bg-secondary transition disabled:opacity-50 cursor-pointer"
                        >
                          {isChecking ? '🤖 ИИ анализирует ответ...' : '🤖 Проверить через ИИ'}
                        </button>
                      )}
                      {currentAiResult?.status === 'correct' && (
                        <button
                          type="button"
                          onClick={() => toggleAnswer(`ticket_${item.id}`)}
                          className="px-4 py-2.5 rounded-xl bg-card hover:bg-secondary hover:text-bg-main text-xs font-bold transition cursor-pointer"
                        >
                          {isOpen ? 'Скрыть эталонный ответ' : 'Эталонный ответ'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Блок с результатом проверки ИИ */}
                  {currentAiResult && (
                    <div
                      className={`mt-4 p-4 rounded-2xl border text-sm space-y-3 ${currentAiResult.status === 'correct'
                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                        : currentAiResult.status === 'partial'
                          ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                          : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                        }`}
                    >
                      <div className="space-y-1.5">
                        <div className="font-bold text-xs uppercase tracking-wider">
                          {currentAiResult.status === 'correct' && '✅ Отлично! Ответ засчитан (+5 XP)'}
                          {currentAiResult.status === 'partial' && '⚠️ Почти верно, но есть что уточнить'}
                          {currentAiResult.status === 'incorrect' && '❌ Стоит повторить тему'}
                        </div>
                        <p className="leading-relaxed opacity-95">{currentAiResult.feedback}</p>
                      </div>

                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => handleRetryQuestion(item.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-bg-main/70 hover:bg-bg-main border border-current/25 text-xs font-bold transition cursor-pointer"
                        >
                          <FiRefreshCw size={13} /> Попробовать ещё раз
                        </button>
                      </div>
                    </div>
                  )}

                  {isOpen && currentAiResult?.status === 'correct' && (
                    <div className="mt-4 p-4 rounded-xl bg-bg-main border border-card text-sm leading-relaxed">
                      <div className="text-xs font-bold uppercase opacity-60 mb-1">Эталонный ответ:</div>
                      <MarkdownRenderer content={item.answer} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}