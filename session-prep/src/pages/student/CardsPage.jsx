import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import RoseBackground from '../../components/RoseBackground';
import { FiArrowLeft, FiEye, FiRefreshCw, FiCheck, FiLayers } from 'react-icons/fi';
import { GiRose } from 'react-icons/gi';
import MarkdownRenderer from '../../components/MarkdownRenderer';
export default function CardsPage({ subject, stats }) {
  // Собираем все вопросы из всех блоков предмета
  const initialCards = useMemo(() => {
    if (!subject?.blocks) return [];
    const list = [];
    subject.blocks.forEach((b) => {
      b.questions.forEach((q) => {
        list.push({ ...q, blockTitle: b.title });
      });
    });
    return list.sort(() => Math.random() - 0.5);
  }, [subject]);

  const [deck, setDeck] = useState(initialCards);
  const [masteredCount, setMasteredCount] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  useEffect(() => {
    setDeck(initialCards);
    setMasteredCount(0);
    setShowAnswer(false);
  }, [initialCards]);

  // Заглушка, если в предмете ещё нет вопросов для карточек
  if (!subject || initialCards.length === 0) {
    return (
      <div className="relative isolate min-h-screen bg-bg-main text-text-main flex flex-col items-center justify-center p-6 text-center">
<RoseBackground photoOpacity="opacity-15" petalCount={7} moteCount={4} />
        <div className="max-w-md bg-surface/80 backdrop-blur-sm rounded-3xl p-8 border-2 border-card shadow-lg">
          <FiLayers className="mx-auto mb-4 text-primary" size={40} />
          <h2 className="text-xl font-bold mb-2">Материалы по этому разделу скоро появятся</h2>
          <p className="text-sm opacity-75 mb-6">
            Для дисциплины «{subject?.title || 'Выбранный предмет'}» пока не добавлены вопросы для карточек.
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

  // Убрать карточку из колоды (выучено)
  const handleKnow = () => {
    setMasteredCount((prev) => prev + 1);
    setDeck((prev) => prev.slice(1));
    setShowAnswer(false);
  };

  // Отложить в конец колоды
  const handleRepeatLater = () => {
    setDeck((prev) => {
      if (prev.length <= 1) return prev;
      const [first, ...rest] = prev;
      return [...rest, first];
    });
    setShowAnswer(false);
  };

  // Сбросить колоду заново
  const handleResetDeck = () => {
    setDeck([...initialCards].sort(() => Math.random() - 0.5));
    setMasteredCount(0);
    setShowAnswer(false);
  };

  const currentCard = deck[0];

  return (
    <div className="relative isolate min-h-screen bg-bg-main text-text-main flex flex-col">
<RoseBackground photoOpacity="opacity-15" petalCount={7} moteCount={4} />
      <header className="bg-surface/80 backdrop-blur-sm border-b border-card sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-1.5 rounded-xl bg-card/60 hover:bg-card transition"
          >
            <FiArrowLeft size={15} /> На главную
          </Link>

          <span className="text-xs font-bold opacity-80">
            Выучено: {masteredCount} из {initialCards.length}
          </span>

          <div className="text-xs font-bold px-3 py-1.5 rounded-full bg-card text-primary">
            {stats.xp} XP
          </div>
        </div>
      </header>

      <main className="sp-in flex-1 max-w-3xl w-full mx-auto px-6 py-10 flex flex-col items-center justify-center">
        {!currentCard ? (
          <div className="w-full bg-surface/80 backdrop-blur-sm rounded-3xl p-10 border-2 border-primary text-center shadow-xl">
            <GiRose className="mx-auto mb-4 text-primary" size={52} />
            <h2 className="text-2xl font-bold mb-2">Вся колода пройдена!</h2>
            <p className="text-sm opacity-80 mb-6">
              Вы отметили как выученные все {initialCards.length} карточек по предмету «{subject.title}».
            </p>
            <button
              onClick={handleResetDeck}
              className="px-6 py-3 rounded-xl bg-primary text-bg-main font-bold text-sm hover:bg-secondary transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-2"><FiRefreshCw size={16} /> Повторить колоду заново</span>
            </button>
          </div>
        ) : (
          <div className="w-full">
            <div className="bg-surface/80 backdrop-blur-sm rounded-3xl p-8 border-2 border-card shadow-xl min-h-[300px] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="text-xs font-bold px-3 py-1 rounded-lg bg-card text-primary">
                    {currentCard.blockTitle}
                  </span>
                  <span className="text-xs opacity-60">
                    Осталось в колоде: {deck.length}
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-bold leading-snug">
                  {/* {currentCard.text} */}
                  <MarkdownRenderer content={currentCard.text} />
                </h2>
              </div>

              {showAnswer ? (
                <div className="mt-6 p-5 rounded-2xl bg-bg-main border border-primary/50 text-sm leading-relaxed">
                  <div className="text-xs font-bold text-primary mb-1">Ответ:</div>
                  {/* {currentCard.answer} */}
                  <MarkdownRenderer content={currentCard.answer} />
                </div>
              ) : (
                <div className="mt-8 text-center">
                  <button
                    onClick={() => setShowAnswer(true)}
                    className="px-6 py-3 rounded-xl bg-card hover:bg-primary hover:text-bg-main font-bold text-sm transition cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2"><FiEye size={16} /> Посмотреть ответ</span>
                  </button>
                </div>
              )}
            </div>

            {/* Кнопки управления колодой */}
            <div className="grid grid-cols-2 gap-4 mt-6">
              <button
                onClick={handleRepeatLater}
                className="py-3.5 px-5 rounded-2xl bg-surface/80 backdrop-blur-sm border-2 border-card hover:border-amber-400/70 font-bold text-sm transition cursor-pointer"
              >
                <span className="inline-flex items-center gap-2"><FiRefreshCw size={16} /> Повторить позже</span>
              </button>
              <button
                onClick={handleKnow}
                className="py-3.5 px-5 rounded-2xl bg-primary text-bg-main font-bold text-sm hover:bg-secondary transition cursor-pointer"
              >
                <span className="inline-flex items-center gap-2"><FiCheck size={16} /> Знаю</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}