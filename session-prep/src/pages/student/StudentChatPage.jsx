import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import RoseBackground from '../../components/RoseBackground';
import { FiArrowLeft, FiMessageCircle, FiShield, FiSend, FiEdit2, FiTrash2 } from 'react-icons/fi';

import { API_BASE_URL } from '../../config';
const API_STUDENT = `${API_BASE_URL}/api/student`;

export default function StudentChatPage({ token, studentId }) {
  const [activeChannel, setActiveChannel] = useState('GENERAL');
  const [messages, setMessages] = useState({ general: [], support: [] });
  const [textInput, setTextInput] = useState('');
  const [sending, setSending] = useState(false);

  // Состояния для редактирования сообщения
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');

  const bottomRef = useRef(null);

  const loadMessages = async () => {
    try {
      const res = await fetch(`${API_STUDENT}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (err) {
      console.error('Ошибка обновления чата:', err);
    }
  };

  useEffect(() => {
    loadMessages();
    const timer = setInterval(loadMessages, 4000);
    return () => clearInterval(timer);
  }, [token]);

  const currentList =
    activeChannel === 'GENERAL' ? messages.general : messages.support;

  useEffect(() => {
    if (!editingId) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [currentList.length, activeChannel, editingId]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!textInput.trim() || sending) return;
    setSending(true);

    try {
      const res = await fetch(`${API_STUDENT}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          text: textInput.trim(),
          channel: activeChannel,
        }),
      });
      if (res.ok) {
        setTextInput('');
        await loadMessages();
      }
    } finally {
      setSending(false);
    }
  };

  // Начать редактирование
  const startEditing = (msg) => {
    setEditingId(msg.id);
    setEditText(msg.text);
  };

  // Сохранить изменённый текст
  const handleSaveEdit = async (id) => {
    if (!editText.trim()) return;
    const res = await fetch(`${API_STUDENT}/messages/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text: editText.trim() }),
    });
    if (res.ok) {
      setEditingId(null);
      setEditText('');
      await loadMessages();
    }
  };

  // Удалить сообщение
  const handleDelete = async (id) => {
    const res = await fetch(`${API_STUDENT}/messages/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadMessages();
    }
  };

  return (
    <div className="relative isolate min-h-screen bg-bg-main text-text-main flex flex-col">
<RoseBackground photoOpacity="opacity-15" petalCount={7} moteCount={4} />
      {/* Шапка */}
      <header className="bg-surface/90 backdrop-blur-sm border-b border-card sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-1.5 rounded-xl bg-card/60 hover:bg-card transition"
          >
            <FiArrowLeft size={15} /> На главную
          </Link>

          <div className="flex p-1 rounded-xl bg-bg-main border border-card">
            <button
              onClick={() => {
                setActiveChannel('GENERAL');
                setEditingId(null);
              }}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeChannel === 'GENERAL'
                  ? 'bg-primary text-bg-main'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              <span className="inline-flex items-center gap-1.5"><FiMessageCircle size={14} /> Общий чат ({messages.general.length})</span>
            </button>
            <button
              onClick={() => {
                setActiveChannel('SUPPORT');
                setEditingId(null);
              }}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeChannel === 'SUPPORT'
                  ? 'bg-primary text-bg-main'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              <span className="inline-flex items-center gap-1.5"><FiShield size={14} /> Чат с Админом ({messages.support.length})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Область сообщений */}
      <main className="sp-in flex-1 max-w-4xl w-full mx-auto px-6 py-6 flex flex-col">
        <div className="mb-3 text-xs opacity-70">
          {activeChannel === 'GENERAL'
            ? 'Общая комната: обсуждайте билеты, делитесь шпаргалками и помогайте одногруппникам.'
            : 'Приватный диалог: ваши сообщения видит только администратор.'}
        </div>

        <div className="flex-1 bg-surface/80 backdrop-blur-sm rounded-3xl p-5 border border-card overflow-y-auto space-y-3 max-h-[62vh]">
          {currentList.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-sm opacity-60">
              Сообщений пока нет. Напишите первым!
            </div>
          ) : (
            currentList.map((msg) => {
              const isAdmin = msg.senderRole === 'ADMIN';
              const isMine = !isAdmin && msg.studentId === studentId;
              const isEditing = editingId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-2 mb-1 px-1">
                    <span
                      className={`text-xs font-bold ${
                        isAdmin ? 'text-amber-300' : 'text-primary'
                      }`}
                    >
                      {isAdmin ? <span className="inline-flex items-center gap-1"><FiShield size={11} /> {msg.senderName} (Админ)</span> : msg.senderName}
                    </span>
                    <span className="text-[10px] opacity-50">
                      {new Date(msg.createdAt).toLocaleTimeString('ru-RU', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>

                    {/* Кнопки управления для своих сообщений */}
                    {isMine && !isEditing && (
                      <div className="flex items-center gap-1.5 ml-1">
                        <button
                          onClick={() => startEditing(msg)}
                          title="Изменить"
                          className="text-[11px] opacity-60 hover:opacity-100 cursor-pointer"
                        >
                          <FiEdit2 size={13} />
                        </button>
                        <button
                          onClick={() => handleDelete(msg.id)}
                          title="Удалить"
                          className="text-[11px] opacity-60 hover:opacity-100 cursor-pointer"
                        >
                          <FiTrash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="w-full max-w-[80%] bg-bg-main p-3 rounded-2xl border border-primary space-y-2">
                      <input
                        type="text"
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl bg-surface/80 backdrop-blur-sm border border-card text-sm outline-none focus:border-primary"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1 rounded-lg text-xs bg-card hover:opacity-90 cursor-pointer"
                        >
                          Отмена
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(msg.id)}
                          className="px-3 py-1 rounded-lg text-xs font-bold bg-primary text-bg-main cursor-pointer"
                        >
                          Сохранить
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                        isMine
                          ? 'bg-primary text-bg-main font-medium rounded-br-sm'
                          : isAdmin
                          ? 'bg-amber-950/60 border border-amber-500/40 text-amber-100 rounded-bl-sm'
                          : 'bg-bg-main border border-card rounded-bl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                  )}
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Форма отправки */}
        <form onSubmit={handleSend} className="mt-4 flex gap-3">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={
              activeChannel === 'GENERAL'
                ? 'Написать в общий чат...'
                : 'Задать вопрос администратору...'
            }
            className="flex-1 px-4 py-3 rounded-2xl bg-surface/80 backdrop-blur-sm border border-card focus:border-primary outline-none text-sm"
          />
          <button
            type="submit"
            disabled={sending || !textInput.trim()}
            className="px-6 py-3 rounded-2xl bg-primary text-bg-main font-bold text-sm hover:bg-secondary transition cursor-pointer disabled:opacity-50"
          >
            <span className="inline-flex items-center gap-2"><FiSend size={16} /> Отправить</span>
          </button>
        </form>
      </main>
    </div>
  );
}