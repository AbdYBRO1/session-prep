import { useState } from 'react';
import { FiBookOpen, FiEdit2, FiTrash2, FiX, FiCheckSquare, FiUser, FiSearch, FiChevronRight, FiArrowLeft } from 'react-icons/fi';
import MarkdownRenderer from '../../components/MarkdownRenderer';

export default function AdminContent({
    subjects,
    onRefresh,
    adminInfo,
    apiAdmin,
    authHeaders,
    handleEditResponse,
    handleDeleteResponse,
}) {
    const [activeSubjectId, setActiveSubjectId] = useState(subjects[0]?.id || null);
    const [activeTab, setActiveTab] = useState('blocks');
    const [subjectSearch, setSubjectSearch] = useState('');
    const [openBlockId, setOpenBlockId] = useState(null);
    const [questionSearch, setQuestionSearch] = useState('');

    // Создание и редактирование предмета
    const [newSubjTitle, setNewSubjTitle] = useState('');
    const [newSubjDesc, setNewSubjDesc] = useState('');
    const [editingSubject, setEditingSubject] = useState(null);

    // Создание и редактирование блока
    const [newBlockTitle, setNewBlockTitle] = useState('');
    const [editingBlock, setEditingBlock] = useState(null);

    // Создание и редактирование вопроса в блоке
    const [questionForms, setQuestionForms] = useState({});
    const [editingBlockQuestion, setEditingBlockQuestion] = useState(null);

    // Создание и редактирование наборов тестов (Тест 1, Тест 2...)
    const [newTestSetTitle, setNewTestSetTitle] = useState('');
    const [selectedTestSetId, setSelectedTestSetId] = useState(null);
    const [editingTestSet, setEditingTestSet] = useState(null);

    // Создание и редактирование вопроса внутри теста
    const [testText, setTestText] = useState('');
    const [testExplanation, setTestExplanation] = useState('');
    const [testOptions, setTestOptions] = useState([
        { id: 1, text: '', isCorrect: true },
        { id: 2, text: '', isCorrect: false },
        { id: 3, text: '', isCorrect: false },
        { id: 4, text: '', isCorrect: false },
    ]);
    const [editingTestQuestion, setEditingTestQuestion] = useState(null);

    // ========================================================
    // ОБРАБОТЧИКИ ДЛЯ ПРЕДМЕТОВ, БЛОКОВ И ВОПРОСОВ
    // ========================================================
    const activeSubject = subjects.find((s) => s.id === activeSubjectId) || subjects[0];

    const filteredSubjects = subjects.filter((s) =>
        s.title.toLowerCase().includes(subjectSearch.trim().toLowerCase())
    );
    const openBlock = activeSubject?.blocks.find((b) => b.id === openBlockId);
    const query = questionSearch.trim().toLowerCase();
    const filteredQuestions = (openBlock?.questions || []).filter((q) =>
        `${q.text} ${q.answer}`.toLowerCase().includes(query)
    );

    const handleAddSubject = async (e) => {
        e.preventDefault();
        if (!newSubjTitle.trim()) return;
        const res = await fetch(`${apiAdmin}/subjects`, {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
                title: newSubjTitle.trim(),
                description: newSubjDesc.trim() || 'Учебная дисциплина',
            }),
        });
        if (res.ok) {
            const created = await res.json();
            await onRefresh();
            setActiveSubjectId(created.id);
            setNewSubjTitle('');
            setNewSubjDesc('');
        }
    };

    const handleSaveSubjectEdit = async (e) => {
        e.preventDefault();
        if (!editingSubject?.title?.trim()) return;
        const res = await fetch(`${apiAdmin}/subjects/${editingSubject.id}`, {
            method: 'PUT',
            headers: authHeaders,
            body: JSON.stringify({
                title: editingSubject.title,
                description: editingSubject.description,
                updatedAt: editingSubject.updatedAt,
            }),
        });
        await handleEditResponse(
            res,
            async () => {
                setEditingSubject(null);
                await onRefresh();
            },
            async () => {
                setEditingSubject(null);
                await onRefresh();
            }
        );
    };

    const handleDeleteSubject = async (id) => {
        if (!window.confirm('Удалить дисциплину вместе со всеми блоками и тестами?')) return;
        const res = await fetch(`${apiAdmin}/subjects/${id}`, {
            method: 'DELETE',
            headers: authHeaders,
        });
        await handleDeleteResponse(res, onRefresh);
        if (activeSubjectId === id) setActiveSubjectId(null);
    };

    const handleAddBlock = async (e) => {
        e.preventDefault();
        if (!newBlockTitle.trim() || !activeSubject) return;
        await fetch(`${apiAdmin}/blocks`, {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ subjectId: activeSubject.id, title: newBlockTitle.trim() }),
        });
        await onRefresh();
        setNewBlockTitle('');
    };

    const handleSaveBlockEdit = async (e) => {
        e.preventDefault();
        if (!editingBlock?.title?.trim()) return;
        const res = await fetch(`${apiAdmin}/blocks/${editingBlock.id}`, {
            method: 'PUT',
            headers: authHeaders,
            body: JSON.stringify({ title: editingBlock.title, updatedAt: editingBlock.updatedAt }),
        });
        await handleEditResponse(
            res,
            async () => {
                setEditingBlock(null);
                await onRefresh();
            },
            async () => {
                setEditingBlock(null);
                await onRefresh();
            }
        );
    };

    const handleDeleteBlock = async (blockId) => {
        const res = await fetch(`${apiAdmin}/blocks/${blockId}`, {
            method: 'DELETE',
            headers: authHeaders,
        });
        await handleDeleteResponse(res, onRefresh);
    };

    const updateQuestionForm = (blockId, field, value) => {
        setQuestionForms((prev) => ({
            ...prev,
            [blockId]: { ...(prev[blockId] || { text: '', answer: '' }), [field]: value },
        }));
    };

    const handleAddQuestionToBlock = async (e, blockId) => {
        e.preventDefault();
        const form = questionForms[blockId];
        if (!form?.text?.trim() || !form?.answer?.trim()) return;
        await fetch(`${apiAdmin}/block-questions`, {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ blockId, text: form.text.trim(), answer: form.answer.trim() }),
        });
        await onRefresh();
        setQuestionForms((prev) => ({ ...prev, [blockId]: { text: '', answer: '' } }));
    };

    const handleSaveBlockQuestionEdit = async (e) => {
        e.preventDefault();
        if (!editingBlockQuestion?.text?.trim() || !editingBlockQuestion?.answer?.trim()) return;
        const res = await fetch(`${apiAdmin}/block-questions/${editingBlockQuestion.id}`, {
            method: 'PUT',
            headers: authHeaders,
            body: JSON.stringify({
                text: editingBlockQuestion.text,
                answer: editingBlockQuestion.answer,
                updatedAt: editingBlockQuestion.updatedAt,
            }),
        });
        await handleEditResponse(
            res,
            async () => {
                setEditingBlockQuestion(null);
                await onRefresh();
            },
            async () => {
                setEditingBlockQuestion(null);
                await onRefresh();
            }
        );
    };

    const handleDeleteQuestion = async (questionId) => {
        const res = await fetch(`${apiAdmin}/block-questions/${questionId}`, {
            method: 'DELETE',
            headers: authHeaders,
        });
        await handleDeleteResponse(res, onRefresh);
    };

    // ========================================================
    // ОБРАБОТЧИКИ ДЛЯ НАБОРОВ ТЕСТОВ И ВОПРОСОВ ТЕСТА
    // ========================================================
    const handleAddTestSet = async (e) => {
        e.preventDefault();
        if (!newTestSetTitle.trim() || !activeSubject) return;
        const res = await fetch(`${apiAdmin}/test-sets`, {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ subjectId: activeSubject.id, title: newTestSetTitle.trim() }),
        });
        if (res.ok) {
            const created = await res.json();
            await onRefresh();
            setSelectedTestSetId(created.id);
            setNewTestSetTitle('');
        }
    };

    const handleSaveTestSetEdit = async (e) => {
        e.preventDefault();
        if (!editingTestSet?.title?.trim()) return;
        const res = await fetch(`${apiAdmin}/test-sets/${editingTestSet.id}`, {
            method: 'PUT',
            headers: authHeaders,
            body: JSON.stringify({ title: editingTestSet.title, updatedAt: editingTestSet.updatedAt }),
        });
        await handleEditResponse(
            res,
            async () => {
                setEditingTestSet(null);
                await onRefresh();
            },
            async () => {
                setEditingTestSet(null);
                await onRefresh();
            }
        );
    };

    const handleDeleteTestSet = async (id) => {
        const res = await fetch(`${apiAdmin}/test-sets/${id}`, {
            method: 'DELETE',
            headers: authHeaders,
        });
        await handleDeleteResponse(res, onRefresh);
        if (selectedTestSetId === id) setSelectedTestSetId(null);
    };

    const handleOptionChange = (id, field, value) => {
        setTestOptions((prev) =>
            prev.map((opt) => (opt.id === id ? { ...opt, [field]: value } : opt))
        );
    };

    const handleAddTest = async (e, targetTestSetId) => {
        e.preventDefault();
        if (!testText.trim() || !targetTestSetId) return;
        if (testOptions.some((o) => !o.text.trim())) return;
        const correctCount = testOptions.filter((o) => o.isCorrect).length;
        if (correctCount === 0) return;

        await fetch(`${apiAdmin}/tests`, {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
                testSetId: targetTestSetId,
                text: testText.trim(),
                isMultiple: correctCount > 1,
                explanation: testExplanation.trim(),
                options: testOptions.map((o) => ({ text: o.text.trim(), isCorrect: o.isCorrect })),
            }),
        });

        await onRefresh();
        setTestText('');
        setTestExplanation('');
        setTestOptions([
            { id: 1, text: '', isCorrect: true },
            { id: 2, text: '', isCorrect: false },
            { id: 3, text: '', isCorrect: false },
            { id: 4, text: '', isCorrect: false },
        ]);
    };

    const handleSaveTestQuestionEdit = async (e) => {
        e.preventDefault();
        if (!editingTestQuestion?.text?.trim()) return;
        if (editingTestQuestion.options.some((o) => !o.text.trim())) return;
        const correctCount = editingTestQuestion.options.filter((o) => o.isCorrect).length;
        if (correctCount === 0) return;

        const res = await fetch(`${apiAdmin}/tests/${editingTestQuestion.id}`, {
            method: 'PUT',
            headers: authHeaders,
            body: JSON.stringify({
                text: editingTestQuestion.text,
                isMultiple: correctCount > 1,
                explanation: editingTestQuestion.explanation,
                options: editingTestQuestion.options,
                updatedAt: editingTestQuestion.updatedAt,
            }),
        });

        await handleEditResponse(
            res,
            async () => {
                setEditingTestQuestion(null);
                await onRefresh();
            },
            async () => {
                setEditingTestQuestion(null);
                await onRefresh();
            }
        );
    };

    const handleDeleteTest = async (testId) => {
        await fetch(`${apiAdmin}/tests/${testId}`, {
            method: 'DELETE',
            headers: authHeaders,
        });
        await onRefresh();
    };

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
            {/* ЛЕВАЯ КОЛОНКА: Дисциплины */}
            <aside className="lg:col-span-1 space-y-6">
                <div className="bg-surface/80 backdrop-blur-sm rounded-2xl p-5 border border-card">
                    <h2 className="text-xs font-bold tracking-wider opacity-75 mb-3">
                        Дисциплины ({subjects.length})
                    </h2>
                    <div className="relative mb-3">
                        <FiSearch size={15} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60 pointer-events-none" />
                        <input
                            type="search"
                            value={subjectSearch}
                            onChange={(e) => setSubjectSearch(e.target.value)}
                            placeholder="Поиск предмета"
                            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                        />
                    </div>
                    <div className="space-y-2 mb-5 max-h-[50vh] overflow-y-auto">
                        {filteredSubjects.length === 0 && (
                            <p className="text-xs opacity-60">Предметы не найдены</p>
                        )}
                        {filteredSubjects.map((subj) => {
                            const isSelected = activeSubject?.id === subj.id;
                            const canDelete =
                                adminInfo?.isSuper || !subj.createdBy || subj.createdBy === adminInfo?.email;

                            const selectSubject = () => {
                                setActiveSubjectId(subj.id);
                                setEditingSubject(null);
                                setOpenBlockId(null);
                                setQuestionSearch('');
                            };

                            return (
                                <div
                                    key={subj.id}
                                    className={`rounded-xl border transition ${isSelected
                                        ? 'bg-primary text-bg-main border-primary shadow-sm'
                                        : 'bg-bg-main/60 border-card hover:border-primary/60'
                                        }`}
                                >
                                    {/* Верх: название предмета + кнопки действий */}
                                    <div className="flex items-center gap-1 pl-3.5 pr-1.5 py-1.5 min-h-[48px]">
                                        <button
                                            onClick={selectSubject}
                                            aria-current={isSelected ? 'true' : undefined}
                                            className="text-left flex-1 min-w-0 py-1.5 cursor-pointer"
                                        >
                                            <span className={`block text-sm truncate ${isSelected ? 'font-bold' : 'font-medium'}`}>
                                                {subj.title}
                                            </span>
                                        </button>

                                        <div className="flex items-center shrink-0">
                                            <button
                                                onClick={() => setEditingSubject({ ...subj })}
                                                title="Редактировать предмет"
                                                aria-label="Редактировать предмет"
                                                className={`w-9 h-9 rounded-lg flex items-center justify-center transition cursor-pointer ${isSelected ? 'hover:bg-bg-main/20' : 'opacity-70 hover:opacity-100 hover:bg-card'
                                                    }`}
                                            >
                                                <FiEdit2 size={15} />
                                            </button>

                                            {subjects.length > 1 && canDelete && (
                                                <button
                                                    onClick={() => handleDeleteSubject(subj.id)}
                                                    title="Удалить предмет"
                                                    aria-label="Удалить предмет"
                                                    className={`w-9 h-9 rounded-lg flex items-center justify-center transition cursor-pointer hover:bg-rose-600 hover:text-white ${isSelected ? '' : 'opacity-70 hover:opacity-100'
                                                        }`}
                                                >
                                                    <FiTrash2 size={15} />
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Низ: кто создал (отделён линией) */}
                                    {subj.createdBy && (
                                        <div
                                            onClick={selectSubject}
                                            className={`mx-3.5 mb-2.5 pt-2 border-t flex items-center gap-1.5 text-[11px] cursor-pointer ${isSelected ? 'border-bg-main/25 opacity-80' : 'border-card opacity-65'
                                                }`}
                                        >
                                            <FiUser size={11} className="shrink-0" />
                                            <span className="truncate">Автор: {subj.createdBy}</span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <form onSubmit={handleAddSubject} className="pt-4 border-t border-card space-y-3">
                        <p className="text-xs font-bold">Добавить предмет</p>
                        <input
                            type="text"
                            value={newSubjTitle}
                            onChange={(e) => setNewSubjTitle(e.target.value)}
                            placeholder="Название предмета"
                            className="w-full px-3 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                        />
                        <input
                            type="text"
                            value={newSubjDesc}
                            onChange={(e) => setNewSubjDesc(e.target.value)}
                            placeholder="Краткое описание"
                            className="w-full px-3 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                        />
                        <button
                            type="submit"
                            className="w-full py-2 rounded-xl bg-card hover:bg-primary hover:text-bg-main text-xs font-bold transition cursor-pointer"
                        >
                            + Создать предмет
                        </button>
                    </form>
                </div>
            </aside>

            {/* ПРАВАЯ КОЛОНКА: Редактор выбранного предмета */}
            <main className="sp-in lg:col-span-3">
                {!activeSubject ? (
                    <div className="bg-surface/80 backdrop-blur-sm rounded-2xl p-8 border border-card text-center">
                        Создайте первый предмет слева.
                    </div>
                ) : (
                    <div>
                        {/* Шапка предмета или форма его редактирования */}
                        {editingSubject?.id === activeSubject.id ? (
                            <form
                                onSubmit={handleSaveSubjectEdit}
                                className="bg-surface/80 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border-2 border-primary mb-6 space-y-3"
                            >
                                <p className="text-xs font-bold text-primary">
                                    Редактирование дисциплины
                                </p>
                                <input
                                    type="text"
                                    value={editingSubject.title}
                                    onChange={(e) =>
                                        setEditingSubject({ ...editingSubject, title: e.target.value })
                                    }
                                    className="w-full px-4 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                                />
                                <input
                                    type="text"
                                    value={editingSubject.description}
                                    onChange={(e) =>
                                        setEditingSubject({ ...editingSubject, description: e.target.value })
                                    }
                                    className="w-full px-4 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                                />
                                <div className="flex gap-2">
                                    <button
                                        type="submit"
                                        className="px-4 py-1.5 rounded-xl bg-primary text-bg-main text-xs font-bold cursor-pointer"
                                    >
                                        Сохранить
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setEditingSubject(null)}
                                        className="px-4 py-1.5 rounded-xl bg-card text-xs cursor-pointer"
                                    >
                                        Отмена
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div className="bg-surface/80 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-card mb-6 flex flex-wrap items-center justify-between gap-4">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-xl sm:text-2xl font-bold break-words">{activeSubject.title}</h2>
                                        <button
                                            onClick={() => setEditingSubject({ ...activeSubject })}
                                            className="text-xs px-2.5 py-1 rounded-lg bg-card hover:bg-primary hover:text-bg-main transition cursor-pointer"
                                        >
                                            <span className="inline-flex items-center gap-1.5"><FiEdit2 size={13} /> Изменить</span>
                                        </button>
                                    </div>
                                    <p className="text-xs opacity-75 mt-1">{activeSubject.description}</p>
                                </div>

                                <div className="flex p-1 rounded-xl bg-bg-main border border-card overflow-x-auto max-w-full">
                                    <button
                                        onClick={() => setActiveTab('blocks')}
                                        className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${activeTab === 'blocks'
                                            ? 'bg-primary text-bg-main'
                                            : 'opacity-75 hover:opacity-100'
                                            }`}
                                    >
                                        <span className="inline-flex items-center gap-1.5"><FiBookOpen size={14} /> Блоки и вопросы ({activeSubject.blocks.length})</span>
                                    </button>
                                    <button
                                        onClick={() => setActiveTab('tests')}
                                        className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${activeTab === 'tests'
                                            ? 'bg-primary text-bg-main'
                                            : 'opacity-75 hover:opacity-100'
                                            }`}
                                    >
                                        <span className="inline-flex items-center gap-1.5"><FiCheckSquare size={14} /> Тесты ({activeSubject.testSets?.length || 0})</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* ВКЛАДКА 1: БЛОКИ И ВОПРОСЫ */}
                        {activeTab === 'blocks' && (
                            <div className="space-y-6">
                                {!openBlock && (
                                    <form
                                        onSubmit={handleAddBlock}
                                        className="bg-surface/80 backdrop-blur-sm rounded-2xl p-5 border border-card flex flex-col sm:flex-row gap-3"
                                    >
                                        <input
                                            type="text"
                                            value={newBlockTitle}
                                            onChange={(e) => setNewBlockTitle(e.target.value)}
                                            placeholder="Название нового блока (например: Блок 3: Сетевые протоколы)"
                                            className="flex-1 px-4 py-2.5 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                                        />
                                        <button
                                            type="submit"
                                            className="px-5 py-2.5 rounded-xl bg-primary text-bg-main text-sm font-bold hover:bg-secondary transition cursor-pointer shrink-0"
                                        >
                                            + Добавить блок
                                        </button>
                                    </form>
                                )}
                                {/* Список блоков */}
                                {
                                    !openBlock && (
                                        <div className="space-y-2">
                                            {activeSubject.blocks.length === 0 && (
                                                <p className="text-sm opacity-60">Блоков пока нет</p>
                                            )}
                                            {activeSubject.blocks.map((b) => (
                                                <button
                                                    key={b.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setOpenBlockId(b.id);
                                                        setQuestionSearch('');
                                                    }}
                                                    className="w-full flex items-center justify-between gap-3 p-4 rounded-2xl bg-surface/80 border border-card hover:border-primary text-left transition cursor-pointer"
                                                >
                                                    <span className="font-bold text-primary">{b.title}</span>
                                                    <span className="flex items-center gap-2 text-xs opacity-70 shrink-0">
                                                        {b.questions.length} вопр. <FiChevronRight size={16} />
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    )
                                }

                                {/* Назад и поиск по вопросам */}
                                {
                                    openBlock && (
                                        <div className="space-y-3">
                                            <button
                                                type="button"
                                                onClick={() => setOpenBlockId(null)}
                                                className="inline-flex items-center gap-1.5 text-sm font-bold text-primary cursor-pointer"
                                            >
                                                <FiArrowLeft size={15} /> Все блоки
                                            </button>
                                            <input
                                                type="search"
                                                value={questionSearch}
                                                onChange={(e) => setQuestionSearch(e.target.value)}
                                                placeholder="Поиск по вопросам и ответам"
                                                className="w-full px-4 py-2.5 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                                            />
                                            {filteredQuestions.length === 0 && (
                                                <p className="text-sm opacity-60">Вопросы не найдены</p>
                                            )}
                                        </div>
                                    )
                                }
                                {(openBlock ? [openBlock] : []).map((block) => {
                                    const form = questionForms[block.id] || { text: '', answer: '' };

                                    return (
                                        <div
                                            key={block.id}
                                            className="bg-surface/80 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-card"
                                        >
                                            {editingBlock?.id === block.id ? (
                                                <form
                                                    onSubmit={handleSaveBlockEdit}
                                                    className="flex flex-col sm:flex-row gap-2 pb-3 mb-4 border-b border-card"
                                                >
                                                    <input
                                                        type="text"
                                                        value={editingBlock.title}
                                                        onChange={(e) =>
                                                            setEditingBlock({ ...editingBlock, title: e.target.value })
                                                        }
                                                        className="flex-1 px-3 py-1.5 text-sm rounded-xl bg-bg-main border border-primary outline-none"
                                                    />
                                                    <button
                                                        type="submit"
                                                        className="px-3.5 py-1.5 rounded-xl bg-primary text-bg-main text-xs font-bold cursor-pointer"
                                                    >
                                                        Сохранить
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditingBlock(null)}
                                                        className="px-3 py-1.5 rounded-xl bg-card text-xs cursor-pointer"
                                                    >
                                                        Отмена
                                                    </button>
                                                </form>
                                            ) : (
                                                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-card">
                                                    <h3 className="font-bold text-lg text-primary">{block.title}</h3>
                                                    <div className="flex items-center gap-3">
                                                        <button
                                                            onClick={() => setEditingBlock({ ...block })}
                                                            className="text-xs opacity-75 hover:opacity-100 cursor-pointer"
                                                        >
                                                            <span className="inline-flex items-center gap-1.5"><FiEdit2 size={13} /> Изменить</span>
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteBlock(block.id)}
                                                            className="text-xs text-rose-400 hover:underline cursor-pointer"
                                                        >
                                                            Удалить блок
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            <div className="space-y-3 mb-5">
                                                {filteredQuestions.map((q) =>
                                                    editingBlockQuestion?.id === q.id ? (
                                                        <form
                                                            key={q.id}
                                                            onSubmit={handleSaveBlockQuestionEdit}
                                                            className="p-4 rounded-xl bg-bg-main border border-primary space-y-2.5"
                                                        >
                                                            <input
                                                                type="text"
                                                                value={editingBlockQuestion.text}
                                                                onChange={(e) =>
                                                                    setEditingBlockQuestion({
                                                                        ...editingBlockQuestion,
                                                                        text: e.target.value,
                                                                    })
                                                                }
                                                                className="w-full px-3 py-1.5 text-sm rounded-lg bg-surface/80 backdrop-blur-sm border border-card outline-none"
                                                            />
                                                            <textarea
                                                                rows="2"
                                                                value={editingBlockQuestion.answer}
                                                                onChange={(e) =>
                                                                    setEditingBlockQuestion({
                                                                        ...editingBlockQuestion,
                                                                        answer: e.target.value,
                                                                    })
                                                                }
                                                                className="w-full px-3 py-1.5 text-sm rounded-lg bg-surface/80 backdrop-blur-sm border border-card outline-none"
                                                            />
                                                            <div className="flex gap-2">
                                                                <button
                                                                    type="submit"
                                                                    className="px-3.5 py-1 rounded-lg bg-primary text-bg-main text-xs font-bold cursor-pointer"
                                                                >
                                                                    Сохранить
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setEditingBlockQuestion(null)}
                                                                    className="px-3 py-1 rounded-lg bg-card text-xs cursor-pointer"
                                                                >
                                                                    Отмена
                                                                </button>
                                                            </div>
                                                        </form>
                                                    ) : (
                                                        <div
                                                            key={q.id}
                                                            className="p-4 rounded-xl bg-bg-main/70 border border-card flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4"
                                                        >
                                                            <div className="min-w-0">
                                                                <div className="font-semibold text-sm">
                                                                    {block.questions.indexOf(q) + 1}.
                                                                    <MarkdownRenderer content={q.text} />
                                                                </div>
                                                                <div className="text-xs opacity-75 mt-1">
                                                                    <MarkdownRenderer content={q.answer} />
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-2 shrink-0">
                                                                <button
                                                                    onClick={() => setEditingBlockQuestion({ ...q })}
                                                                    className="text-xs opacity-60 hover:opacity-100 cursor-pointer"
                                                                >
                                                                    <FiEdit2 size={14} />
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDeleteQuestion(q.id)}
                                                                    className="text-xs opacity-60 hover:opacity-100 hover:text-rose-400 cursor-pointer"
                                                                >
                                                                    Удалить
                                                                </button>
                                                            </div>
                                                        </div>
                                                    )
                                                )}
                                            </div>

                                            <form
                                                onSubmit={(e) => handleAddQuestionToBlock(e, block.id)}
                                                className="p-4 rounded-xl bg-card/30 border border-card space-y-3"
                                            >
                                                <p className="text-xs font-bold opacity-75">
                                                    Добавить вопрос в «{block.title}»
                                                </p>
                                                <input
                                                    type="text"
                                                    value={form.text}
                                                    onChange={(e) =>
                                                        updateQuestionForm(block.id, 'text', e.target.value)
                                                    }
                                                    placeholder="Текст вопроса"
                                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                                                />
                                                <textarea
                                                    rows="2"
                                                    value={form.answer}
                                                    onChange={(e) =>
                                                        updateQuestionForm(block.id, 'answer', e.target.value)
                                                    }
                                                    placeholder="Эталонный ответ"
                                                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                                                />
                                                <button
                                                    type="submit"
                                                    className="px-4 py-2 rounded-xl bg-primary text-bg-main text-xs font-bold hover:bg-secondary transition cursor-pointer"
                                                >
                                                    + Сохранить в базу
                                                </button>
                                            </form>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* ВКЛАДКА 2: ТЕСТЫ (Наборы тестов + вопросы) */}
                        {activeTab === 'tests' &&
                            (() => {
                                const testSets = activeSubject.testSets || [];
                                const activeTestSet =
                                    testSets.find((ts) => ts.id === selectedTestSetId) || testSets[0];

                                return (
                                    <div className="space-y-6">
                                        <form
                                            onSubmit={handleAddTestSet}
                                            className="bg-surface/80 backdrop-blur-sm rounded-2xl p-5 border border-card flex flex-col sm:flex-row gap-3"
                                        >
                                            <input
                                                type="text"
                                                value={newTestSetTitle}
                                                onChange={(e) => setNewTestSetTitle(e.target.value)}
                                                placeholder="Название теста (например: Тест 1)"
                                                className="flex-1 px-4 py-2.5 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                                            />
                                            <button
                                                type="submit"
                                                className="px-5 py-2.5 rounded-xl bg-primary text-bg-main text-sm font-bold hover:bg-secondary transition cursor-pointer shrink-0"
                                            >
                                                + Создать тест
                                            </button>
                                        </form>

                                        {testSets.length > 0 && (
                                            <div className="flex flex-wrap gap-2.5">
                                                {testSets.map((ts) => {
                                                    const isSelected = activeTestSet?.id === ts.id;
                                                    return (
                                                        <div
                                                            key={ts.id}
                                                            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm transition ${isSelected
                                                                ? 'bg-primary text-bg-main border-primary font-bold'
                                                                : 'bg-surface/80 backdrop-blur-sm border-card hover:border-primary/60'
                                                                }`}
                                                        >
                                                            <button
                                                                onClick={() => {
                                                                    setSelectedTestSetId(ts.id);
                                                                    setEditingTestSet(null);
                                                                }}
                                                                className="cursor-pointer"
                                                            >
                                                                {ts.title} ({ts.questions.length} вопр.)
                                                            </button>
                                                            <button
                                                                onClick={() => setEditingTestSet({ ...ts })}
                                                                title="Переименовать тест"
                                                                className="text-xs opacity-70 hover:opacity-100 cursor-pointer"
                                                            >
                                                                <FiEdit2 size={14} />
                                                            </button>
                                                            <button
                                                                onClick={() => handleDeleteTestSet(ts.id)}
                                                                title="Удалить тест"
                                                                className="text-xs opacity-70 hover:opacity-100 cursor-pointer"
                                                            >
                                                                <FiX size={14} />
                                                            </button>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {editingTestSet && (
                                            <form
                                                onSubmit={handleSaveTestSetEdit}
                                                className="bg-surface/80 backdrop-blur-sm rounded-2xl p-4 border border-primary flex flex-col sm:flex-row gap-3"
                                            >
                                                <input
                                                    type="text"
                                                    value={editingTestSet.title}
                                                    onChange={(e) =>
                                                        setEditingTestSet({ ...editingTestSet, title: e.target.value })
                                                    }
                                                    className="flex-1 px-3.5 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none"
                                                />
                                                <button
                                                    type="submit"
                                                    className="px-4 py-2 rounded-xl bg-primary text-bg-main text-xs font-bold cursor-pointer"
                                                >
                                                    Сохранить название
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingTestSet(null)}
                                                    className="px-3 py-2 rounded-xl bg-card text-xs cursor-pointer"
                                                >
                                                    Отмена
                                                </button>
                                            </form>
                                        )}

                                        {!activeTestSet ? (
                                            <div className="bg-surface/80 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-card text-sm opacity-75">
                                                Создайте первый тест выше (например, «Тест 1»), чтобы добавлять вопросы.
                                            </div>
                                        ) : (
                                            <>
                                                <form
                                                    onSubmit={(e) => handleAddTest(e, activeTestSet.id)}
                                                    className="bg-surface/80 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-card space-y-4"
                                                >
                                                    <h3 className="font-bold text-lg text-primary">
                                                        Новый вопрос в «{activeTestSet.title}»
                                                    </h3>

                                                    <div>
                                                        <label className="block text-xs font-bold mb-1.5 opacity-80">
                                                            Вопрос теста
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={testText}
                                                            onChange={(e) => setTestText(e.target.value)}
                                                            placeholder="Введите вопрос..."
                                                            className="w-full px-4 py-2.5 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="block text-xs font-bold mb-2 opacity-80">
                                                            4 варианта ответа (отметьте правильные галочкой):
                                                        </label>
                                                        <div className="space-y-2.5">
                                                            {testOptions.map((opt, idx) => (
                                                                <div key={opt.id} className="flex items-center gap-3">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={opt.isCorrect}
                                                                        onChange={(e) =>
                                                                            handleOptionChange(
                                                                                opt.id,
                                                                                'isCorrect',
                                                                                e.target.checked
                                                                            )
                                                                        }
                                                                        className="w-5 h-5 accent-primary cursor-pointer"
                                                                    />
                                                                    <input
                                                                        type="text"
                                                                        value={opt.text}
                                                                        onChange={(e) =>
                                                                            handleOptionChange(opt.id, 'text', e.target.value)
                                                                        }
                                                                        placeholder={`Вариант ответа №${idx + 1}`}
                                                                        className="flex-1 px-3.5 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                                                                    />
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <label className="block text-xs font-bold mb-1.5 opacity-80">
                                                            Объяснение (покажется при неправильном ответе)
                                                        </label>
                                                        <textarea
                                                            rows="2"
                                                            value={testExplanation}
                                                            onChange={(e) => setTestExplanation(e.target.value)}
                                                            placeholder="Почему правильный ответ именно такой..."
                                                            className="w-full px-4 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none focus:border-primary"
                                                        />
                                                    </div>

                                                    <button
                                                        type="submit"
                                                        className="px-6 py-2.5 rounded-xl bg-primary text-bg-main text-sm font-bold hover:bg-secondary transition cursor-pointer"
                                                    >
                                                        + Добавить в «{activeTestSet.title}»
                                                    </button>
                                                </form>

                                                <div className="space-y-3">
                                                    {activeTestSet.questions.map((t, idx) =>
                                                        editingTestQuestion?.id === t.id ? (
                                                            <form
                                                                key={t.id}
                                                                onSubmit={handleSaveTestQuestionEdit}
                                                                className="bg-surface/80 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border-2 border-primary space-y-4"
                                                            >
                                                                <p className="text-xs font-bold text-primary">
                                                                    Редактирование тестового вопроса #{idx + 1}
                                                                </p>
                                                                <input
                                                                    type="text"
                                                                    value={editingTestQuestion.text}
                                                                    onChange={(e) =>
                                                                        setEditingTestQuestion({
                                                                            ...editingTestQuestion,
                                                                            text: e.target.value,
                                                                        })
                                                                    }
                                                                    className="w-full px-4 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none"
                                                                />

                                                                <div className="space-y-2">
                                                                    {editingTestQuestion.options.map((opt, oIdx) => (
                                                                        <div key={oIdx} className="flex items-center gap-3">
                                                                            <input
                                                                                type="checkbox"
                                                                                checked={opt.isCorrect}
                                                                                onChange={(e) => {
                                                                                    const nextOpts = editingTestQuestion.options.map(
                                                                                        (item, i) =>
                                                                                            i === oIdx
                                                                                                ? { ...item, isCorrect: e.target.checked }
                                                                                                : item
                                                                                    );
                                                                                    setEditingTestQuestion({
                                                                                        ...editingTestQuestion,
                                                                                        options: nextOpts,
                                                                                    });
                                                                                }}
                                                                                className="w-5 h-5 accent-primary cursor-pointer"
                                                                            />
                                                                            <input
                                                                                type="text"
                                                                                value={opt.text}
                                                                                onChange={(e) => {
                                                                                    const nextOpts = editingTestQuestion.options.map(
                                                                                        (item, i) =>
                                                                                            i === oIdx
                                                                                                ? { ...item, text: e.target.value }
                                                                                                : item
                                                                                    );
                                                                                    setEditingTestQuestion({
                                                                                        ...editingTestQuestion,
                                                                                        options: nextOpts,
                                                                                    });
                                                                                }}
                                                                                className="flex-1 px-3.5 py-1.5 text-sm rounded-xl bg-bg-main border border-card outline-none"
                                                                            />
                                                                        </div>
                                                                    ))}
                                                                </div>

                                                                <textarea
                                                                    rows="2"
                                                                    value={editingTestQuestion.explanation || ''}
                                                                    onChange={(e) =>
                                                                        setEditingTestQuestion({
                                                                            ...editingTestQuestion,
                                                                            explanation: e.target.value,
                                                                        })
                                                                    }
                                                                    placeholder="Объяснение..."
                                                                    className="w-full px-4 py-2 text-sm rounded-xl bg-bg-main border border-card outline-none"
                                                                />

                                                                <div className="flex gap-2">
                                                                    <button
                                                                        type="submit"
                                                                        className="px-4 py-2 rounded-xl bg-primary text-bg-main text-xs font-bold cursor-pointer"
                                                                    >
                                                                        Сохранить изменения
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setEditingTestQuestion(null)}
                                                                        className="px-4 py-2 rounded-xl bg-card text-xs cursor-pointer"
                                                                    >
                                                                        Отмена
                                                                    </button>
                                                                </div>
                                                            </form>
                                                        ) : (
                                                            <div
                                                                key={t.id}
                                                                className="bg-surface/80 backdrop-blur-sm rounded-2xl p-5 border border-card flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4"
                                                            >
                                                                <div>
                                                                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-card text-primary">
                                                                        {t.isMultiple ? 'Несколько ответов' : 'Один ответ'}
                                                                    </span>
                                                                    <div className="font-bold text-sm mt-1.5">
                                                                        {idx + 1}.
                                                                        <MarkdownRenderer content={t.text} />
                                                                    </div>
                                                                    <div className="text-xs text-emerald-400 mt-1">
                                                                        Верно:{' '}
                                                                        {t.options
                                                                            .filter((o) => o.isCorrect)
                                                                            .map((o, index) => (
                                                                                <span key={index}>
                                                                                    <MarkdownRenderer content={o.text} />
                                                                                    {index < t.options.filter((o) => o.isCorrect).length - 1 && ', '}
                                                                                </span>
                                                                            ))}
                                                                    </div>
                                                                </div>

                                                                <div className="flex items-center gap-3 shrink-0">
                                                                    <button
                                                                        onClick={() =>
                                                                            setEditingTestQuestion({
                                                                                ...t,
                                                                                options: t.options.map((o) => ({ ...o })),
                                                                            })
                                                                        }
                                                                        className="text-xs opacity-75 hover:opacity-100 cursor-pointer"
                                                                    >
                                                                        <span className="inline-flex items-center gap-1.5"><FiEdit2 size={13} /> Изменить</span>
                                                                    </button>
                                                                    <button
                                                                        onClick={() => handleDeleteTest(t.id)}
                                                                        className="text-xs text-rose-400 hover:underline cursor-pointer"
                                                                    >
                                                                        Удалить
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        )
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                );
                            })()}
                    </div>
                )}
            </main>
        </div>
    );
}