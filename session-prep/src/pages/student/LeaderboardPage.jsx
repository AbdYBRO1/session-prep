import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import RoseBackground from '../../components/RoseBackground';
import { FiArrowLeft, FiAward, FiUser, FiMapPin, FiLoader, FiAlertCircle } from 'react-icons/fi';
import { FaFire, FaMedal, FaCrown } from 'react-icons/fa';

import { API_BASE_URL } from '../../config';
const API_STUDENT = `${API_BASE_URL}/api/student`;

// Медали для первой тройки
function getRankBadge(rank) {
    if (rank === 1) return <FaMedal className="text-amber-300" />;
    if (rank === 2) return <FaMedal className="text-slate-300" />;
    if (rank === 3) return <FaMedal className="text-orange-400" />;
    return `#${rank}`;
}

export default function LeaderboardPage({ token }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    

    useEffect(() => {
        const fetchLeaderboard = async () => {
            try {
                const res = await fetch(`${API_STUDENT}/leaderboard`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!res.ok) {
                    setError('Не удалось загрузить таблицу лидеров');
                } else {
                    const json = await res.json();
                    setData(json);
                }
            } catch {
                setError('Ошибка соединения с сервером');
            } finally {
                setLoading(false);
            }
        };

        fetchLeaderboard();
    }, [token]);

    if (loading) {
        return (
            <div className="relative isolate min-h-screen bg-bg-main text-text-main flex items-center justify-center">
<RoseBackground photoOpacity="opacity-15" petalCount={7} moteCount={4} />
                <p className="flex items-center gap-2 text-primary font-bold"><FiLoader className="animate-spin" size={18} />Загрузка рейтинга...</p>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="relative isolate min-h-screen bg-bg-main text-text-main flex flex-col items-center justify-center gap-4">
<RoseBackground photoOpacity="opacity-15" petalCount={7} moteCount={4} />
                <p className="flex items-center gap-2 text-rose-400 font-semibold"><FiAlertCircle size={18} />{error}</p>
                <Link to="/" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-card text-sm font-bold">
                    <FiArrowLeft size={15} /> На главную
                </Link>
            </div>
        );
    }

    const { top30, myEntry, xpToNextRank, totalStudents } = data;

    return (
        <div className="relative isolate min-h-screen bg-bg-main text-text-main pb-16">
<RoseBackground photoOpacity="opacity-15" petalCount={7} moteCount={4} />
            {/* Шапка */}
            <header className="bg-surface/80 backdrop-blur-sm border-b border-card sticky top-0 z-10">
                <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-1.5 rounded-xl bg-card/60 hover:bg-card transition"
                    >
                        <FiArrowLeft size={15} /> На главную
                    </Link>

                    <h1 className="font-serif font-bold text-lg"><span className="inline-flex items-center gap-2"><FiAward className="text-primary" size={20} /> Рейтинг студентов</span></h1>

                    <Link
                        to="/profile"
                        className="text-xs font-bold px-3.5 py-1.5 rounded-xl bg-primary text-bg-main hover:bg-secondary transition"
                    >
                        <span className="inline-flex items-center gap-1.5"><FiUser size={13} /> Мой профиль</span>
                    </Link>
                </div>
            </header>

            <main className="sp-in max-w-4xl mx-auto px-6 pt-8 space-y-8">
                {/* БЛОК 1: ТОП-30 СТУДЕНТОВ */}
                <section className="bg-surface/80 backdrop-blur-sm rounded-3xl p-6 border-2 border-card shadow-lg">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                        <div>
                            <h2 className="text-xl font-bold">Топ-30 лучших студентов</h2>
                            <p className="text-xs opacity-70 mt-0.5">
                                Всего участников в системе: {totalStudents}
                            </p>
                        </div>
                        <span className="text-xs font-bold px-3 py-1 rounded-full bg-card text-primary">
                            Сортировка по XP
                        </span>
                    </div>

                    {top30.length === 0 ? (
                        <p className="text-sm opacity-70">Рейтинг пока пуст.</p>
                    ) : (
                        <div className="space-y-2.5">
                            {top30.map((student) => {
                                const isMe = myEntry && student.id === myEntry.id;
                                const isTop3 = student.rank <= 3;

                                return (
                                    <div
                                        key={student.id}
                                        className={`flex items-center justify-between gap-4 p-3.5 rounded-2xl border transition ${isMe
                                                ? 'bg-primary/15 border-primary shadow-sm'
                                                : isTop3
                                                    ? 'bg-bg-main/90 border-card'
                                                    : 'bg-bg-main/50 border-card/70'
                                            }`}
                                    >
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            {/* Номер места / медаль */}
                                            <div
                                                className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 ${isTop3
                                                        ? 'bg-card text-lg'
                                                        : 'bg-surface/80 backdrop-blur-sm border border-card opacity-85'
                                                    }`}
                                            >
                                                {getRankBadge(student.rank)}
                                            </div>

                                            {/* Имя и уровень */}
                                            <div className="truncate">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-sm truncate">
                                                        {student.name}
                                                    </span>
                                                    {isMe && (
                                                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-primary text-bg-main">
                                                            Вы
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-xs opacity-65">
                                                    Уровень {student.level}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Опыт и серия */}
                                        <div className="flex items-center gap-3 shrink-0">
                                            <span className="hidden sm:inline-block text-xs px-2.5 py-1 rounded-lg bg-surface/80 backdrop-blur-sm border border-card opacity-85">
                                                <span className="inline-flex items-center gap-1"><FaFire className="text-primary" size={12} /> {student.streakDays} дн.</span>
                                            </span>
                                            <span className="text-sm font-extrabold text-primary min-w-[72px] text-right">
                                                {student.xp} XP
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* БЛОК 2: МЕСТО ТЕКУЩЕГО СТУДЕНТА В РЕЙТИНГЕ */}
                {myEntry && (
                    <section className="bg-surface/80 backdrop-blur-sm rounded-3xl p-6 border-2 border-primary/70 shadow-lg">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-extrabold tracking-wider text-primary">
                                <span className="inline-flex items-center gap-1.5"><FiMapPin size={14} /> Ваша позиция в общем рейтинге</span>
                            </span>
                            {myEntry.rank > 1 ? (
                                <span className="text-xs opacity-80">
                                    До #{myEntry.rank - 1} места: <strong>+{xpToNextRank} XP</strong>
                                </span>
                            ) : (
                                <span className="text-xs font-bold text-emerald-400">
                                    <span className="inline-flex items-center gap-1.5"><FaCrown size={13} /> Вы на 1-м месте!</span>
                                </span>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-bg-main border border-card">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-primary text-bg-main font-extrabold text-lg flex items-center justify-center shrink-0">
                                    #{myEntry.rank}
                                </div>
                                <div>
                                    <div className="font-bold text-base">
                                        {myEntry.name}{' '}
                                        <span className="text-xs font-normal opacity-65">
                                            (из {totalStudents} студ.)
                                        </span>
                                    </div>
                                    <div className="text-xs opacity-75 mt-0.5">
                                        Уровень {myEntry.level} • Ударный режим: 🔥 {myEntry.streakDays} дн.
                                    </div>
                                </div>
                            </div>

                            <div className="text-xl font-extrabold text-primary">
                                {myEntry.xp} XP
                            </div>
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
}