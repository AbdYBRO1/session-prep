import { useEffect, useState } from 'react';
import { FiPlus, FiTrash2, FiCheck, FiX } from 'react-icons/fi';
import { API_BASE_URL } from '../config';
import MarkdownRenderer from './MarkdownRenderer';

const API_URL = `${API_BASE_URL}/api/admin/true-false`;

export default function AdminTrueFalseTab({ token }) {
    const [items, setItems] = useState([]);
    const [text, setText] = useState('');
    const [isTrue, setIsTrue] = useState(true);
    const [explanation, setExplanation] = useState('');
    const [loading, setLoading] = useState(false);

    const [jsonInput, setJsonInput] = useState('');
    const [importing, setImporting] = useState(false);

    const authHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
    };

    const loadQuestions = async () => {
        try {
            const res = await fetch(API_URL, { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) setItems(await res.json());
        } catch (err) {
            console.error('Ошибка загрузки вопросов спринта:', err);
        }
    };

    useEffect(() => {
        loadQuestions();
    }, [token]);

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!text.trim() || loading) return;

        setLoading(true);
        try {
            const res = await fetch(API_URL, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({
                    text: text.trim(),
                    isTrue,
                    explanation: explanation.trim(),
                }),
            });
            const data = await res.json();
            if (res.ok) {
                setItems((prev) => [data, ...prev]);
                setText('');
                setExplanation('');
                setIsTrue(true);
            } else {
                alert(data.error || 'Не удалось добавить вопрос');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Удалить этот вопрос из спринта?')) return;
        const res = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) setItems((prev) => prev.filter((item) => item.id !== id));
    };

    const handleImportJson = async () => {
        if (!jsonInput.trim() || importing) return;

        let parsed;
        try {
            parsed = JSON.parse(jsonInput);
        } catch {
            alert('Ошибка синтаксиса JSON. Проверьте запятые и кавычки.');
            return;
        }

        const questions = Array.isArray(parsed) ? parsed : parsed?.questions;
        if (!Array.isArray(questions) || questions.length === 0) {
            alert('JSON должен быть массивом вопросов [...] или объектом { "questions": [...] }.');
            return;
        }

        setImporting(true);
        try {
            const res = await fetch(`${API_URL}/import`, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({ questions }),
            });
            const data = await res.json();
            if (res.ok) {
                alert(`Импортировано вопросов: ${data.importedCount}`);
                setJsonInput('');
                await loadQuestions();
            } else {
                alert(data.error || 'Ошибка импорта');
            }
        } finally {
            setImporting(false);
        }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => setJsonInput(String(reader.result || ''));
        reader.readAsText(file);
        e.target.value = '';
    };

    return (
        <div className="space-y-6">
            <form
                onSubmit={handleAdd}
                className="bg-surface/80 rounded-2xl p-6 border border-card space-y-4"
            >
                <h3 className="font-bold text-base text-primary">Добавить вопрос для Спринта</h3>

                <textarea
                    rows={3}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={'Утверждение (поддерживает Markdown и код ```cpp ... ```)'}
                    className="w-full p-3 rounded-xl bg-bg-main border border-card focus:border-primary outline-none text-sm"
                />

                <div className="bg-surface/80 rounded-2xl p-6 border border-card space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold text-base text-primary">Импорт из JSON</h3>
                        <label className="text-xs font-bold px-3 py-1.5 rounded-xl bg-card hover:opacity-90 transition cursor-pointer">
                            Загрузить .json
                            <input
                                type="file"
                                accept=".json,application/json"
                                onChange={handleFileUpload}
                                className="hidden"
                            />
                        </label>
                    </div>

                    <textarea
                        rows={5}
                        value={jsonInput}
                        onChange={(e) => setJsonInput(e.target.value)}
                        placeholder='[{"text": "Вопрос с **Markdown**", "isTrue": true, "explanation": "Пояснение"}]'
                        className="w-full p-3 rounded-xl bg-bg-main border border-card focus:border-primary outline-none text-xs font-mono"
                    />

                    <button
                        type="button"
                        onClick={handleImportJson}
                        disabled={!jsonInput.trim() || importing}
                        className="px-5 py-2.5 rounded-xl bg-primary text-bg-main text-xs font-bold hover:bg-secondary transition disabled:opacity-50 cursor-pointer"
                    >
                        {importing ? 'Импортируем…' : 'Импортировать JSON'}
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={() => setIsTrue(true)}
                        className={`px-4 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${isTrue
                            ? 'bg-emerald-600/25 border-emerald-500 text-emerald-200'
                            : 'bg-bg-main border-card opacity-70'
                            }`}
                    >
                        <FiCheck size={14} /> Верно
                    </button>

                    <button
                        type="button"
                        onClick={() => setIsTrue(false)}
                        className={`px-4 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${!isTrue
                            ? 'bg-rose-600/25 border-rose-500 text-rose-200'
                            : 'bg-bg-main border-card opacity-70'
                            }`}
                    >
                        <FiX size={14} /> Неверно
                    </button>
                </div>

                <textarea
                    rows={2}
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    placeholder="Короткое пояснение (покажется студенту, если он ошибётся)"
                    className="w-full p-3 rounded-xl bg-bg-main border border-card focus:border-primary outline-none text-sm"
                />

                <button
                    type="submit"
                    disabled={!text.trim() || loading}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-bg-main text-xs font-bold hover:bg-secondary transition disabled:opacity-50 cursor-pointer"
                >
                    <FiPlus size={15} /> {loading ? 'Сохраняем…' : 'Добавить вопрос'}
                </button>
            </form>

            <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider opacity-70">
                    Всего вопросов в базе: {items.length}
                </div>

                {items.map((item) => (
                    <div
                        key={item.id}
                        className="bg-surface/80 rounded-2xl p-4 border border-card flex items-start justify-between gap-4"
                    >
                        <div className="space-y-2 min-w-0 flex-1">
                            <span
                                className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${item.isTrue
                                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                                    : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                                    }`}
                            >
                                {item.isTrue ? 'Верно' : 'Неверно'}
                            </span>

                            <div className="text-sm">
                                <MarkdownRenderer content={item.text} />
                            </div>

                            {item.explanation && (
                                <div className="text-xs opacity-75 pt-1 border-t border-card/50">
                                    <MarkdownRenderer content={item.explanation} />
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="p-2 rounded-xl bg-rose-950/40 text-rose-300 border border-rose-500/30 hover:bg-rose-950/70 transition cursor-pointer shrink-0"
                            title="Удалить"
                        >
                            <FiTrash2 size={15} />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}