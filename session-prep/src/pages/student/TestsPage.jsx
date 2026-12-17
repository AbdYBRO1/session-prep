import { useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from '../../config';
import RoseBackground from '../../components/RoseBackground';
import { FiArrowLeft, FiArrowRight, FiCheck } from 'react-icons/fi';
import { HiOutlineLightBulb } from 'react-icons/hi';
import { GiRose } from 'react-icons/gi';
import MarkdownRenderer from '../../components/MarkdownRenderer';
const API_URL = `${API_BASE_URL}/api`;

export default function TestsPage({ subject, stats, onAddXp, onSaveTestResult, token }) {
  const testSets = subject?.testSets || [];
  const [selectedTestSet, setSelectedTestSet] = useState(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionIds, setSelectedOptionIds] = useState([]);
  const [isChecked, setIsChecked] = useState(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState(false);
  const [correctOptionIds, setCorrectOptionIds] = useState([]);
  const [explanation, setExplanation] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [checkError, setCheckError] = useState('');
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);

  const startTest = (testSet) => {
    setSelectedTestSet(testSet);
    setCurrentIndex(0);
    setSelectedOptionIds([]);
    setIsChecked(false);
    setIsCurrentCorrect(false);
    setCorrectOptionIds([]);
    setExplanation('');
    setCheckError('');
    setCorrectCount(0);
    setWrongCount(0);
  };

  // ЭКРАН 1: Выбор теста из списка (Тест 1, Тест 2...)
  if (!selectedTestSet) {
    return (
      <div className="relative isolate min-h-screen bg-bg-main text-text-main pb-16">
        <RoseBackground photoOpacity="opacity-15" petalCount={7} moteCount={4} />
        <header className="bg-surface/80 backdrop-blur-sm border-b border-card sticky top-0 z-10">
          <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-1.5 rounded-xl bg-card/60 hover:bg-card transition"
            >
              <FiArrowLeft size={15} /> На главную
            </Link>
            <h1 className="font-serif font-bold text-lg truncate">{subject?.title} — Тесты</h1>
            <div className="text-xs font-bold text-primary">
              Ур. {stats.level} ({stats.xp} XP)
            </div>
          </div>
        </header>

        <main className="sp-in max-w-4xl mx-auto px-6 pt-10">
          <h2 className="text-xl font-bold mb-2">Выберите вариант теста</h2>
          <p className="text-sm opacity-75 mb-6">
            Каждый тест можно проходить в спокойном темпе без ограничения по времени.
          </p>

          {testSets.length === 0 ? (
            <div className="bg-surface/80 backdrop-blur-sm rounded-2xl p-8 border border-card text-center text-sm opacity-75">
              Для этой дисциплины тесты пока не добавлены.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {testSets.map((ts) => (
                <button
                  key={ts.id}
                  onClick={() => startTest(ts)}
                  disabled={ts.questions.length === 0}
                  className="text-left bg-surface/80 backdrop-blur-sm rounded-2xl p-6 border-2 border-card hover:border-primary transition flex items-center justify-between gap-4 cursor-pointer disabled:opacity-50"
                >
                  <div>
                    <h3 className="text-lg font-bold">{ts.title}</h3>
                    <p className="text-xs opacity-75 mt-1">
                      Количество вопросов: <strong>{ts.questions.length}</strong>
                    </p>
                  </div>
                  <span className="px-4 py-2 rounded-xl bg-primary text-bg-main text-xs font-bold shrink-0">
                    <span className="inline-flex items-center gap-1">Начать <FiArrowRight size={13} /></span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </main>
      </div>
    );
  }

  // ЭКРАН 2: Прохождение выбранного теста
  const questions = selectedTestSet.questions;
  const isFinished = currentIndex >= questions.length;
  const currentQuestion = questions[currentIndex];

  const handleToggleOption = (optionId) => {
    if (isChecked) return;
    if (currentQuestion.isMultiple) {
      setSelectedOptionIds((prev) =>
        prev.includes(optionId)
          ? prev.filter((id) => id !== optionId)
          : [...prev, optionId]
      );
    } else {
      setSelectedOptionIds([optionId]);
    }
  };

  // Правильные ответы хранятся на сервере — спрашиваем у него
  const handleCheckAnswer = async () => {
    if (selectedOptionIds.length === 0 || isChecking) return;

    setIsChecking(true);
    setCheckError('');
    try {
      const res = await fetch(`${API_URL}/student/tests/check`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          optionIds: selectedOptionIds,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setCheckError(data.error || 'Не удалось проверить ответ. Попробуйте ещё раз.');
        return;
      }

      setCorrectOptionIds(data.correctOptionIds);
      setExplanation(data.explanation || '');
      setIsCurrentCorrect(data.isCorrect);
      setIsChecked(true);

      if (data.isCorrect) {
        setCorrectCount((c) => c + 1);
        onAddXp(15);
      } else {
        setWrongCount((w) => w + 1);
      }
    } catch {
      setCheckError('Сервер не отвечает. Проверьте подключение.');
    } finally {
      setIsChecking(false);
    }
  };

  const handleNextQuestion = () => {
    const nextIndex = currentIndex + 1;
    if (nextIndex >= questions.length && onSaveTestResult) {
      onSaveTestResult(subject.id, correctCount, wrongCount);
    }
    setSelectedOptionIds([]);
    setIsChecked(false);
    setIsCurrentCorrect(false);
    setCorrectOptionIds([]);
    setExplanation('');
    setCheckError('');
    setCurrentIndex(nextIndex);
  };

  return (
    <div className="relative isolate min-h-screen bg-bg-main text-text-main pb-16">
      <RoseBackground photoOpacity="opacity-15" petalCount={7} moteCount={4} />
      <header className="bg-surface/80 backdrop-blur-sm border-b border-card sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <button
            onClick={() => setSelectedTestSet(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-1.5 rounded-xl bg-card/60 hover:bg-card transition cursor-pointer"
          >
            <FiArrowLeft size={15} /> К списку тестов
          </button>

          <h1 className="font-serif font-bold text-base truncate">{selectedTestSet.title}</h1>

          <div className="text-xs font-bold text-primary">
            Ур. {stats.level} ({stats.xp} XP)
          </div>
        </div>
      </header>

      <main className="sp-in max-w-3xl mx-auto px-6 pt-8">
        {isFinished ? (
          <div className="bg-surface/80 backdrop-blur-sm rounded-3xl p-8 border-2 border-card text-center space-y-6">
            <GiRose className="mx-auto text-primary" size={48} />
            <h2 className="text-2xl font-bold">
              «{selectedTestSet.title}» завершён!
            </h2>

            <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
              <div className="p-4 rounded-2xl bg-emerald-950/50 border border-emerald-500/40">
                <div className="text-2xl font-extrabold text-emerald-300">
                  {correctCount}
                </div>
                <div className="text-xs opacity-75">Правильных</div>
              </div>
              <div className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/40">
                <div className="text-2xl font-extrabold text-rose-300">
                  {wrongCount}
                </div>
                <div className="text-xs opacity-75">Ошибок</div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                onClick={() => startTest(selectedTestSet)}
                className="px-6 py-3 rounded-xl bg-primary text-bg-main font-bold text-sm hover:bg-secondary transition cursor-pointer"
              >
                Пройти заново
              </button>
              <button
                onClick={() => setSelectedTestSet(null)}
                className="px-6 py-3 rounded-xl bg-card font-bold text-sm hover:opacity-90 transition cursor-pointer"
              >
                Выбрать другой тест
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-surface/80 backdrop-blur-sm rounded-3xl p-7 border-2 border-card shadow-lg">
            <div className="flex items-center justify-between text-xs font-bold opacity-75 mb-4">
              <span>
                Вопрос {currentIndex + 1} из {questions.length}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-card text-primary">
                {currentQuestion.isMultiple
                  ? 'Несколько правильных ответов'
                  : 'Один правильный ответ'}
              </span>
            </div>

            <h2 className="text-lg font-bold mb-6 leading-snug">
              <MarkdownRenderer content={currentQuestion.text} />
            </h2>

            <div className="space-y-3 mb-6">
              {currentQuestion.options.map((opt) => {
                const isSelected = selectedOptionIds.includes(opt.id);
                let cardStyle =
                  'bg-bg-main/70 border-card hover:border-primary/60';

                if (isChecked) {
                  if (correctOptionIds.includes(opt.id)) {
                    cardStyle =
                      'bg-emerald-950/60 border-emerald-500 text-emerald-200';
                  } else if (isSelected) {
                    cardStyle = 'bg-rose-950/60 border-rose-500 text-rose-200';
                  }
                } else if (isSelected) {
                  cardStyle = 'bg-primary/20 border-primary';
                }

                return (
                  <button
                    key={opt.id}
                    onClick={() => handleToggleOption(opt.id)}
                    className={`w-full text-left p-4 rounded-2xl border-2 transition flex items-center gap-3 cursor-pointer ${cardStyle}`}
                  >
                    <span className="w-5 h-5 rounded-md border border-current flex items-center justify-center text-xs shrink-0">
                      {isSelected ? <FiCheck size={12} /> : null}
                    </span>
                    <span className="text-sm font-medium"><MarkdownRenderer content={opt.text} /></span>
                  </button>
                );
              })}
            </div>

            {isChecked && explanation && (
              <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-xs leading-relaxed mb-6">
                <strong className="text-amber-300 block mb-1"><span className="inline-flex items-center gap-1.5"><HiOutlineLightBulb size={15} /> Объяснение:</span></strong>
                <MarkdownRenderer content={explanation} />
              </div>
            )}

            {checkError && (
              <p className="text-xs text-rose-300 mb-3 text-right">{checkError}</p>
            )}

            <div className="flex justify-end">
              {!isChecked ? (
                <button
                  onClick={handleCheckAnswer}
                  disabled={selectedOptionIds.length === 0 || isChecking}
                  className="px-6 py-3 rounded-xl bg-primary text-bg-main font-bold text-sm hover:bg-secondary transition cursor-pointer disabled:opacity-50"
                >
                  {isChecking ? 'Проверяем…' : 'Проверить ответ'}
                </button>
              ) : (
                <button
                  onClick={handleNextQuestion}
                  className="px-6 py-3 rounded-xl bg-primary text-bg-main font-bold text-sm hover:bg-secondary transition cursor-pointer"
                >
                  {currentIndex + 1 >= questions.length
                    ? 'Завершить тест'
                    : <span className="inline-flex items-center gap-1.5">Следующий вопрос <FiArrowRight size={16} /></span>}
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}