import { useState } from 'react';
import { Link } from 'react-router-dom';
import RoseBackground from '../../components/RoseBackground';
import { FiArrowLeft, FiBookOpen, FiShuffle, FiRefreshCw, FiChevronDown, FiChevronUp } from 'react-icons/fi';

export default function QuestionsPage({ subject, stats, onAddXp }) {
  const [mode, setMode] = useState('prep'); // 'prep' | 'practice'
  const [openAnswers, setOpenAnswers] = useState({});
  const [ticket, setTicket] = useState([]);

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

  const toggleAnswer = (qId) => {
    setOpenAnswers((prev) => {
      const nextState = !prev[qId];
      if (nextState) onAddXp(2);
      return { ...prev, [qId]: nextState };
    });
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
    setOpenAnswers({});
    onAddXp(5);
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
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              mode === 'prep' ? 'bg-primary text-bg-main' : 'opacity-75 hover:opacity-100'
            }`}
          >
            <span className="inline-flex items-center gap-1.5"><FiBookOpen size={16} /> Подготовка</span>
          </button>
          <button
            onClick={() => {
              setMode('practice');
              if (ticket.length === 0) generateTicket();
            }}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              mode === 'practice' ? 'bg-primary text-bg-main' : 'opacity-75 hover:opacity-100'
            }`}
          >
            <span className="inline-flex items-center gap-1.5"><FiShuffle size={16} /> Практика (Билет)</span>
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
                    const isOpen = !!openAnswers[q.id];
                    return (
                      <div
                        key={q.id}
                        className="rounded-2xl bg-bg-main/70 border border-card overflow-hidden"
                      >
                        <button
                          onClick={() => toggleAnswer(q.id)}
                          className="w-full text-left p-4 flex items-center justify-between gap-4 hover:bg-card/30 transition cursor-pointer"
                        >
                          <span className="font-semibold text-sm">
                            {idx + 1}. {q.text}
                          </span>
                          <span className="text-xs font-bold text-primary shrink-0">
                            {isOpen ? <span className="inline-flex items-center gap-1">Скрыть <FiChevronUp size={14} /></span> : <span className="inline-flex items-center gap-1">Ответ <FiChevronDown size={14} /></span>}
                          </span>
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-4 pt-2 text-sm opacity-90 border-t border-card/50 bg-card/10 leading-relaxed">
                            {q.answer}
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
                <span className="inline-flex items-center gap-1.5"><FiRefreshCw size={14} /> Новый билет</span>
              </button>
            </div>

            {ticket.map((item, idx) => {
              const isOpen = !!openAnswers[`ticket_${item.id}`];
              return (
                <div key={item.id} className="bg-surface/80 backdrop-blur-sm rounded-2xl p-6 border border-card">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-card text-primary">
                    {item.blockTitle}
                  </span>
                  <h3 className="font-bold text-base mt-3 mb-4">
                    Вопрос {idx + 1}: {item.text}
                  </h3>
                  <button
                    onClick={() => toggleAnswer(`ticket_${item.id}`)}
                    className="px-4 py-2 rounded-xl bg-card hover:bg-secondary hover:text-bg-main text-xs font-bold transition cursor-pointer"
                  >
                    {isOpen ? 'Скрыть ответ' : 'Проверить себя'}
                  </button>
                  {isOpen && (
                    <div className="mt-4 p-4 rounded-xl bg-bg-main border border-card text-sm leading-relaxed">
                      {item.answer}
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