import { useState } from 'react';
import { FiEdit2, FiX, FiAward, FiRefreshCw, FiTrash2 } from 'react-icons/fi';
import { FaFire, FaMedal } from 'react-icons/fa';

function getRankBadge(rank) {
    if (rank === 1) return <FaMedal className="text-amber-300" />;
    if (rank === 2) return <FaMedal className="text-slate-300" />;
    if (rank === 3) return <FaMedal className="text-orange-400" />;
    return `#${rank}`;
}

export default function AdminStudents({
    studentsList,
    onlineIds,
    loadStudents,
    apiAdmin,
    authHeaders,
    handleEditResponse,
}) {
    const [studentSearch, setStudentSearch] = useState('');
    const [editingStudent, setEditingStudent] = useState(null);

    const handleSaveStudentEdit = async (e) => {
        e.preventDefault();
        if (!editingStudent) return;

        const res = await fetch(`${apiAdmin}/students/${editingStudent.id}`, {
            method: 'PUT',
            headers: authHeaders,
            body: JSON.stringify({
                name: editingStudent.name,
                email: editingStudent.email,
                xp: editingStudent.xp,
                level: editingStudent.level,
                streakDays: editingStudent.streakDays,
                newPassword: editingStudent.newPassword || undefined,
                updatedAt: editingStudent.updatedAt,
            }),
        });

        await handleEditResponse(
            res,
            async () => {
                setEditingStudent(null);
                await loadStudents();
            },
            async () => {
                setEditingStudent(null);
                await loadStudents();
            }
        );
    };

    const handleDeleteStudent = async (student) => {
        if (!window.confirm(`Удалить студента «${student.name}» (${student.email}) и всю его статистику?`)) {
            return;
        }
        const res = await fetch(`${apiAdmin}/students/${student.id}`, {
            method: 'DELETE',
            headers: authHeaders,
        });
        if (res.ok) {
            if (editingStudent?.id === student.id) setEditingStudent(null);
            await loadStudents();
        }
    };

    const totalTestsPassed = studentsList.reduce((acc, s) => acc + s.testResults.length, 0);
    const allCorrect = studentsList.reduce(
        (acc, s) => acc + s.testResults.reduce((sum, r) => sum + r.correctCount, 0),
        0
    );
    const allWrong = studentsList.reduce(
        (acc, s) => acc + s.testResults.reduce((sum, r) => sum + r.wrongCount, 0),
        0
    );
    const globalAccuracy =
        allCorrect + allWrong > 0 ? Math.round((allCorrect / (allCorrect + allWrong)) * 100) : 0;

    const filteredStudents = studentsList.filter(
        (st) =>
            st.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
            st.email.toLowerCase().includes(studentSearch.toLowerCase())
    );

    const onlineSet = new Set(onlineIds);
    const onlineStudents = studentsList.filter((st) => onlineSet.has(st.id));

    return (
        <main className="sp-in max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
            {/* Сводные карточки аналитики */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-surface/80 backdrop-blur-sm rounded-2xl p-5 border border-card">
                    <span className="text-xs font-bold opacity-65">Всего студентов</span>
                    <div className="text-3xl font-extrabold text-primary mt-1">
                        {studentsList.length}
                    </div>
                </div>
                <div className="bg-surface/80 backdrop-blur-sm rounded-2xl p-5 border border-card">
                    <span className="text-xs font-bold opacity-65">Пройдено тестов</span>
                    <div className="text-3xl font-extrabold mt-1">{totalTestsPassed}</div>
                </div>
                <div className="bg-surface/80 backdrop-blur-sm rounded-2xl p-5 border border-card">
                    <span className="text-xs font-bold opacity-65">
                        Средняя точность по системе
                    </span>
                    <div className="text-3xl font-extrabold text-emerald-400 mt-1">
                        {globalAccuracy}%
                    </div>
                </div>
            </div>

            {/* Модальное / верхнее окно редактирования студента */}
            {editingStudent && (
                <form
                    onSubmit={handleSaveStudentEdit}
                    className="bg-surface/80 backdrop-blur-sm rounded-3xl p-4 sm:p-6 border-2 border-primary shadow-xl space-y-4"
                >
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-primary">
                            <span className="inline-flex items-center gap-1.5">
                                <FiEdit2 size={16} /> Редактирование студента: {editingStudent.name}
                            </span>
                        </h3>
                        <button
                            type="button"
                            onClick={() => setEditingStudent(null)}
                            className="text-xs px-3 py-1 rounded-lg bg-card cursor-pointer"
                        >
                            <span className="inline-flex items-center gap-1.5">
                                <FiX size={13} /> Закрыть
                            </span>
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-bold opacity-75 mb-1">Имя</label>
                            <input
                                type="text"
                                required
                                value={editingStudent.name}
                                onChange={(e) =>
                                    setEditingStudent({ ...editingStudent, name: e.target.value })
                                }
                                className="w-full px-3.5 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold opacity-75 mb-1">Email</label>
                            <input
                                type="email"
                                required
                                value={editingStudent.email}
                                onChange={(e) =>
                                    setEditingStudent({ ...editingStudent, email: e.target.value })
                                }
                                className="w-full px-3.5 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold opacity-75 mb-1">
                                Новый пароль (необязательно)
                            </label>
                            <input
                                type="text"
                                value={editingStudent.newPassword || ''}
                                onChange={(e) =>
                                    setEditingStudent({ ...editingStudent, newPassword: e.target.value })
                                }
                                placeholder="Минимум 4 символа"
                                className="w-full px-3.5 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold opacity-75 mb-1">Опыт (XP)</label>
                            <input
                                type="number"
                                value={editingStudent.xp}
                                onChange={(e) =>
                                    setEditingStudent({ ...editingStudent, xp: Number(e.target.value) })
                                }
                                className="w-full px-3.5 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold opacity-75 mb-1">Уровень</label>
                            <input
                                type="number"
                                min="1"
                                value={editingStudent.level}
                                onChange={(e) =>
                                    setEditingStudent({ ...editingStudent, level: Number(e.target.value) })
                                }
                                className="w-full px-3.5 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold opacity-75 mb-1">
                                Ударный режим (дней)
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={editingStudent.streakDays}
                                onChange={(e) =>
                                    setEditingStudent({
                                        ...editingStudent,
                                        streakDays: Number(e.target.value),
                                    })
                                }
                                className="w-full px-3.5 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => setEditingStudent(null)}
                            className="px-4 py-2 rounded-xl bg-card text-xs font-bold cursor-pointer"
                        >
                            Отмена
                        </button>
                        <button
                            type="submit"
                            className="px-6 py-2 rounded-xl bg-primary text-bg-main text-xs font-bold hover:bg-secondary cursor-pointer"
                        >
                            Сохранить изменения
                        </button>
                    </div>
                </form>
            )}

            {/* Таблица / Рейтинг студентов */}
            <div className="bg-surface/80 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-card">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <div>
                        <h2 className="text-xl font-bold">
                            <span className="inline-flex items-center gap-1.5">
                                <FiAward size={20} /> Рейтинг и успеваемость студентов
                            </span>
                        </h2>
                        <p className="text-xs opacity-75 mt-1">
                            Отсортировано по опыту (XP). Вы можете редактировать профиль или удалить аккаунт.
                        </p>
                        <p className="text-xs mt-2 flex flex-wrap items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            <span className="font-bold text-emerald-400">
                                Онлайн сейчас: {onlineStudents.length}
                            </span>
                            {onlineStudents.length > 0 && (
                                <span className="opacity-70">
                                    — {onlineStudents.slice(0, 5).map((s) => s.name).join(', ')}
                                    {onlineStudents.length > 5 ? ` и ещё ${onlineStudents.length - 5}` : ''}
                                </span>
                            )}
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <input
                            type="text"
                            value={studentSearch}
                            onChange={(e) => setStudentSearch(e.target.value)}
                            placeholder="Поиск по имени или email..."
                            className="px-4 py-2 rounded-xl bg-bg-main border border-card text-xs outline-none focus:border-primary"
                        />
                        <button
                            onClick={() => loadStudents()}
                            className="px-4 py-2 rounded-xl bg-card hover:bg-secondary hover:text-bg-main text-xs font-bold transition cursor-pointer"
                        >
                            <span className="inline-flex items-center gap-1.5">
                                <FiRefreshCw size={13} /> Обновить
                            </span>
                        </button>
                    </div>
                </div>

                {filteredStudents.length === 0 ? (
                    <p className="text-sm opacity-75">Студенты не найдены.</p>
                ) : (
                    <div className="space-y-4">
                        {filteredStudents.map((st) => {
                            const globalRank = studentsList.findIndex((item) => item.id === st.id) + 1;
                            const stCorrect = st.testResults.reduce((s, r) => s + r.correctCount, 0);
                            const stWrong = st.testResults.reduce((s, r) => s + r.wrongCount, 0);
                            const stAccuracy =
                                stCorrect + stWrong > 0
                                    ? Math.round((stCorrect / (stCorrect + stWrong)) * 100)
                                    : 0;

                            return (
                                <div
                                    key={st.id}
                                    className="p-5 rounded-2xl bg-bg-main/70 border border-card flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                                >
                                    <div className="space-y-2">
                                        <div className="flex flex-wrap items-center gap-3">
                                            <span className="w-8 h-8 rounded-xl bg-card text-primary font-extrabold text-sm flex items-center justify-center">
                                                {getRankBadge(globalRank)}
                                            </span>
                                            <h3 className="font-bold text-base inline-flex items-center gap-2">
                                                {onlineSet.has(st.id) && (
                                                    <span title="Сейчас онлайн" className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                                                )}
                                                {st.name}
                                            </h3>
                                            <span className="text-xs opacity-60">{st.email}</span>
                                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-surface/80 backdrop-blur-sm border border-card">
                                                Точность: <strong className="text-emerald-400">{stAccuracy}%</strong> (
                                                {st.testResults.length} тест.)
                                            </span>
                                        </div>

                                        {st.testResults.length > 0 ? (
                                            <div className="flex flex-wrap gap-2 pl-11">
                                                {st.testResults.slice(0, 5).map((tr) => (
                                                    <span
                                                        key={tr.id}
                                                        className="text-xs px-2.5 py-1 rounded-lg bg-surface/80 backdrop-blur-sm border border-card"
                                                    >
                                                        {tr.subject?.title}:{' '}
                                                        <strong className="text-emerald-400">{tr.correctCount}</strong> /{' '}
                                                        <strong className="text-rose-400">{tr.wrongCount}</strong>
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-xs opacity-50 pl-11">Тесты ещё не проходил</p>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                                        <div className="px-3 py-1.5 rounded-xl bg-surface/80 backdrop-blur-sm border border-card text-xs font-bold">
                                            <span className="inline-flex items-center gap-1">
                                                <FaFire className="text-primary" size={12} /> {st.streakDays} дн.
                                            </span>
                                        </div>
                                        <div className="px-3.5 py-1.5 rounded-xl bg-primary/20 border border-primary/40 text-xs font-bold text-primary">
                                            Ур. {st.level} • {st.xp} XP
                                        </div>

                                        <button
                                            onClick={() => setEditingStudent({ ...st, newPassword: '' })}
                                            className="px-3 py-1.5 rounded-xl bg-card hover:bg-primary hover:text-bg-main text-xs font-bold transition cursor-pointer"
                                        >
                                            <span className="inline-flex items-center gap-1.5">
                                                <FiEdit2 size={13} /> Изменить
                                            </span>
                                        </button>
                                        <button
                                            onClick={() => handleDeleteStudent(st)}
                                            className="px-3 py-1.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 hover:bg-rose-600 hover:text-white text-xs font-bold transition cursor-pointer"
                                        >
                                            <span className="inline-flex items-center gap-1.5">
                                                <FiTrash2 size={13} /> Удалить
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </main>
    );
}