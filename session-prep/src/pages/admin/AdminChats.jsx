import { useState } from 'react';
import { FiMessageCircle, FiEdit2, FiTrash2 } from 'react-icons/fi';

export default function AdminChats({
    chatData,
    loadAdminChats,
    apiAdmin,
    authHeaders,
}) {
    const [selectedChatTarget, setSelectedChatTarget] = useState('GENERAL');
    const [adminReplyText, setAdminReplyText] = useState('');
    const [editingMsgId, setEditingMsgId] = useState(null);
    const [editingMsgText, setEditingMsgText] = useState('');

    const handleAdminSendMessage = async (e) => {
        e.preventDefault();
        if (!adminReplyText.trim()) return;
        const isGeneral = selectedChatTarget === 'GENERAL';
        const res = await fetch(`${apiAdmin}/messages`, {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
                text: adminReplyText.trim(),
                channel: isGeneral ? 'GENERAL' : 'SUPPORT',
                studentId: isGeneral ? null : Number(selectedChatTarget),
            }),
        });
        if (res.ok) {
            setAdminReplyText('');
            await loadAdminChats();
        }
    };

    const handleAdminSaveEdit = async (id) => {
        if (!editingMsgText.trim()) return;
        const res = await fetch(`${apiAdmin}/messages/${id}`, {
            method: 'PUT',
            headers: authHeaders,
            body: JSON.stringify({ text: editingMsgText.trim() }),
        });
        if (res.ok) {
            setEditingMsgId(null);
            setEditingMsgText('');
            await loadAdminChats();
        }
    };

    const handleAdminDeleteMessage = async (id) => {
        const res = await fetch(`${apiAdmin}/messages/${id}`, {
            method: 'DELETE',
            headers: authHeaders,
        });
        if (res.ok) await loadAdminChats();
    };

    const supportThreadsMap = new Map();
    chatData.support.forEach((m) => {
        if (m.student) supportThreadsMap.set(m.student.id, m.student);
    });
    const supportStudents = Array.from(supportThreadsMap.values());

    const activeMessages =
        selectedChatTarget === 'GENERAL'
            ? chatData.general
            : chatData.support.filter((m) => m.studentId === Number(selectedChatTarget));

    return (
        <main className="sp-in max-w-6xl mx-auto px-4 sm:px-6 pt-8 grid grid-cols-1 md:grid-cols-4 gap-6">
            <aside className="md:col-span-1 bg-surface/80 backdrop-blur-sm rounded-2xl p-4 border border-card space-y-2 h-fit max-h-52 overflow-y-auto md:max-h-none md:overflow-visible">
                <p className="text-xs font-bold opacity-70 px-2 mb-2">Каналы</p>
                <button
                    onClick={() => setSelectedChatTarget('GENERAL')}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${selectedChatTarget === 'GENERAL'
                            ? 'bg-primary text-bg-main'
                            : 'bg-bg-main/60 hover:bg-card'
                        }`}
                >
                    <span className="inline-flex items-center gap-1.5">
                        <FiMessageCircle size={14} /> Общий чат ({chatData.general.length})
                    </span>
                </button>

                <p className="text-xs font-bold opacity-70 px-2 pt-3">
                    Личные обращения ({supportStudents.length})
                </p>
                {supportStudents.length === 0 ? (
                    <p className="text-xs opacity-50 px-2">Пока никто не писал в личку</p>
                ) : (
                    supportStudents.map((st) => (
                        <button
                            key={st.id}
                            onClick={() => setSelectedChatTarget(st.id)}
                            className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm transition cursor-pointer ${Number(selectedChatTarget) === st.id
                                    ? 'bg-primary text-bg-main font-bold'
                                    : 'bg-bg-main/60 hover:bg-card'
                                }`}
                        >
                            <div className="truncate">{st.name}</div>
                            <div className="text-[10px] opacity-70 truncate">{st.email}</div>
                        </button>
                    ))
                )}
            </aside>

            <section className="md:col-span-3 bg-surface/80 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-card flex flex-col">
                <div className="flex-1 space-y-3 overflow-y-auto max-h-[50vh] sm:max-h-[55vh] pr-2 mb-4">
                    {activeMessages.length === 0 ? (
                        <p className="text-sm opacity-60 text-center py-12">Сообщений нет</p>
                    ) : (
                        activeMessages.map((msg) => {
                            const isAdmin = msg.senderRole === 'ADMIN';
                            const isEditing = editingMsgId === msg.id;

                            return (
                                <div
                                    key={msg.id}
                                    className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                                >
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs font-bold opacity-75">
                                            {isAdmin ? 'Вы (Админ)' : msg.senderName}
                                        </span>
                                        <span className="text-[10px] opacity-50">
                                            {new Date(msg.createdAt).toLocaleString('ru-RU', {
                                                day: '2-digit',
                                                month: '2-digit',
                                                year: '2-digit',
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </span>

                                        {!isEditing && (
                                            <div className="flex items-center gap-1.5">
                                                {isAdmin && (
                                                    <button
                                                        onClick={() => {
                                                            setEditingMsgId(msg.id);
                                                            setEditingMsgText(msg.text);
                                                        }}
                                                        title="Редактировать"
                                                        className="text-[11px] opacity-60 hover:opacity-100 cursor-pointer"
                                                    >
                                                        <FiEdit2 size={14} />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => handleAdminDeleteMessage(msg.id)}
                                                    title="Удалить сообщение"
                                                    className="text-[11px] opacity-60 hover:opacity-100 cursor-pointer"
                                                >
                                                    <FiTrash2 size={14} />
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {isEditing ? (
                                        <div className="w-full max-w-[88%] sm:max-w-[75%] bg-bg-main p-3 rounded-2xl border border-primary space-y-2">
                                            <input
                                                type="text"
                                                value={editingMsgText}
                                                onChange={(e) => setEditingMsgText(e.target.value)}
                                                className="w-full px-3 py-1.5 rounded-xl bg-surface/80 backdrop-blur-sm border border-card text-sm outline-none focus:border-primary"
                                            />
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingMsgId(null)}
                                                    className="px-3 py-1 rounded-lg text-xs bg-card cursor-pointer"
                                                >
                                                    Отмена
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleAdminSaveEdit(msg.id)}
                                                    className="px-3 py-1 rounded-lg text-xs font-bold bg-primary text-bg-main cursor-pointer"
                                                >
                                                    Сохранить
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div
                                            className={`max-w-[88%] sm:max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${isAdmin
                                                    ? 'bg-primary text-bg-main font-medium'
                                                    : 'bg-bg-main border border-card'
                                                }`}
                                        >
                                            {msg.text}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                <form
                    onSubmit={handleAdminSendMessage}
                    className="flex gap-3 pt-3 border-t border-card"
                >
                    <input
                        type="text"
                        value={adminReplyText}
                        onChange={(e) => setAdminReplyText(e.target.value)}
                        placeholder="Написать ответ от имени администратора..."
                        className="flex-1 px-4 py-2.5 rounded-xl bg-bg-main border border-card focus:border-primary outline-none text-sm"
                    />
                    <button
                        type="submit"
                        className="px-5 py-2.5 rounded-xl bg-primary text-bg-main font-bold text-sm hover:bg-secondary transition cursor-pointer"
                    >
                        Отправить
                    </button>
                </form>
            </section>
        </main>
    );
}