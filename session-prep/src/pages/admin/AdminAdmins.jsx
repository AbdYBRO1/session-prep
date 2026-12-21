import { useState } from 'react';
import { FiShield, FiUserPlus, FiMail, FiKey, FiInfo, FiUser, FiTrash2 } from 'react-icons/fi';

export default function AdminAdmins({
  adminsList,
  loadAdmins,
  adminInfo,
  onRefresh,
  apiAdmin,
  authHeaders,
}) {
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [adminFormMsg, setAdminFormMsg] = useState('');

  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [importStatus, setImportStatus] = useState('');
  const [isImporting, setIsImporting] = useState(false);

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setAdminFormMsg('');
    if (!newAdminEmail.trim() || !newAdminPassword.trim()) return;

    const res = await fetch(`${apiAdmin}/admins`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: newAdminName.trim(),
        email: newAdminEmail.trim(),
        password: newAdminPassword.trim(),
      }),
    });
    const data = await res.json();

    if (res.ok) {
      setNewAdminEmail('');
      setNewAdminPassword('');
      setAdminFormMsg('✅ Новый администратор добавлен');
      await loadAdmins();
    } else {
      setAdminFormMsg(`❌ ${data.error || 'Ошибка создания'}`);
    }
  };

  const handleDeleteAdmin = async (adm) => {
    if (!window.confirm(`Удалить администратора ${adm.email}?`)) return;
    const res = await fetch(`${apiAdmin}/admins/${adm.id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    const data = await res.json();
    if (res.ok) {
      await loadAdmins();
    } else {
      alert(data.error || 'Не удалось удалить администратора');
    }
  };

  const handleImportJson = async (e) => {
    e.preventDefault();
    setImportStatus('');

    let parsed;
    try {
      parsed = JSON.parse(importJsonText);
    } catch {
      setImportStatus('❌ Ошибка синтаксиса JSON. Проверьте, что скопировали весь код без лишнего текста.');
      return;
    }

    setIsImporting(true);
    try {
      const res = await fetch(`${apiAdmin}/import-json`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(parsed),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        const { createdSubjects, createdBlocks, createdTestSets } = data.summary;
        setImportStatus(
          `✅ Импорт завершён! Добавлено: предметов — ${createdSubjects}, блоков — ${createdBlocks}, тестов — ${createdTestSets}.`
        );
        setImportJsonText('');
        await onRefresh();
      } else {
        setImportStatus(`❌ ${data.error || 'Не удалось выполнить импорт'}`);
      }
    } catch {
      setImportStatus('❌ Ошибка соединения с сервером.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // чтобы можно было выбрать тот же файл снова
    if (!file) return;
    try {
      setImportJsonText(await file.text());
      setImportStatus(`📄 Файл «${file.name}» загружен. Проверьте и нажмите «Загрузить в базу».`);
    } catch {
      setImportStatus('❌ Не удалось прочитать файл.');
    }
  };

  const importCheck = (() => {
    if (!importJsonText.trim()) return null;
    try {
      const parsed = JSON.parse(importJsonText);
      const count = Array.isArray(parsed?.subjects) ? parsed.subjects.length : 0;
      return count > 0
        ? { ok: true, text: `JSON корректен · предметов: ${count}` }
        : { ok: false, text: 'В JSON нет массива "subjects"' };
    } catch {
      return { ok: false, text: 'Ошибка в JSON — проверьте скобки и запятые' };
    }
  })();

  return (
    <main className="sp-in max-w-4xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
      {/* Форма добавления нового администратора */}
      <form
        onSubmit={handleCreateAdmin}
        className="bg-surface/80 backdrop-blur-sm rounded-3xl p-4 sm:p-6 border border-card space-y-5"
        style={{ boxShadow: '0 0 60px -25px rgba(212,132,150,0.35)' }}
      >
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-card text-primary flex items-center justify-center shrink-0">
            <FiShield size={22} />
          </div>
          <div>
            <h2 className="font-serif text-xl font-bold tracking-tight">Добавить администратора</h2>
            <p className="text-sm opacity-70 mt-1">
              Новый администратор получит полный доступ к управлению курсами, тестами и студентами.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium opacity-80 mb-1.5">Имя</label>
            <div className="relative">
              <FiUser
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/80 pointer-events-none"
                size={18}
              />
              <input
                type="text"
                required
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                placeholder="Имя администратора"
                className="w-full pl-11 pr-4 py-3 text-sm rounded-xl bg-bg-main/80 border border-card outline-none transition placeholder:opacity-40 focus:border-primary focus:ring-2 focus:ring-primary/25"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium opacity-80 mb-1.5">Email</label>
            <div className="relative">
              <FiMail
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/80 pointer-events-none"
                size={18}
              />
              <input
                type="email"
                required
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="new.admin@session.kz"
                className="w-full pl-11 pr-4 py-3 text-sm rounded-xl bg-bg-main/80 border border-card outline-none transition placeholder:opacity-40 focus:border-primary focus:ring-2 focus:ring-primary/25"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium opacity-80 mb-1.5">
              Пароль (минимум 4 символа)
            </label>
            <div className="relative">
              <FiKey
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/80 pointer-events-none"
                size={18}
              />
              <input
                type="text"
                required
                minLength={4}
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                placeholder="Придумайте пароль"
                className="w-full pl-11 pr-4 py-3 text-sm rounded-xl bg-bg-main/80 border border-card outline-none transition placeholder:opacity-40 focus:border-primary focus:ring-2 focus:ring-primary/25"
              />
            </div>
          </div>
        </div>

        {adminFormMsg && (
          <p className="flex items-center gap-2 text-sm font-semibold text-primary" role="status">
            <FiInfo size={16} className="shrink-0" />
            {adminFormMsg}
          </p>
        )}

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-bg-main text-sm font-bold hover:bg-secondary transition cursor-pointer"
        >
          <FiUserPlus size={17} /> Создать администратора
        </button>
      </form>

      {/* Кнопка открытия/закрытия окна импорта */}
      <div className="flex justify-end mb-4">
        <button
          type="button"
          onClick={() => {
            setIsImportOpen((prev) => !prev);
            setImportStatus('');
          }}
          className="px-4 py-2 rounded-xl bg-card border border-primary/40 text-primary hover:bg-primary hover:text-bg-main text-xs font-bold transition cursor-pointer"
        >
          {isImportOpen ? '✕ Закрыть импорт JSON' : '📥 Импорт из JSON'}
        </button>
      </div>

      {/* Раскрывающийся блок вставки JSON */}
      {isImportOpen && (
        <form
          onSubmit={handleImportJson}
          className="bg-surface rounded-2xl p-5 border-2 border-primary/40 mb-6 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold">📥 Быстрый импорт предметов и тестов (JSON)</h3>
            <span className="text-[11px] opacity-65">Автор запишется автоматически ({adminInfo?.email})</span>
          </div>

          <textarea
            rows={12}
            required
            spellCheck={false}
            value={importJsonText}
            onChange={(e) => setImportJsonText(e.target.value)}
            placeholder={'{\n  "subjects": [\n    {\n      "title": "Название предмета",\n      "blocks": [ ... ],\n      "testSets": [ ... ]\n    }\n  ]\n}'}
            className="w-full min-h-48 max-h-[60vh] resize-y p-4 rounded-2xl bg-bg-main/80 border-2 border-dashed border-card focus:border-solid focus:border-primary focus:bg-bg-main outline-none font-mono text-xs leading-relaxed text-text-main placeholder:text-text-main/30 transition"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            {importCheck ? (
              <span className={importCheck.ok ? 'text-emerald-400' : 'text-rose-300'}>
                {importCheck.ok ? '✓' : '✕'} {importCheck.text}
              </span>
            ) : (
              <span className="opacity-50">Вставьте JSON целиком</span>
            )}
            <span className="opacity-50">{importJsonText.length} симв.</span>
          </div>

          {importStatus && <p className="text-xs font-semibold">{importStatus}</p>}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={isImporting}
              className="px-5 py-2.5 rounded-xl bg-primary text-bg-main text-xs font-bold hover:bg-secondary transition disabled:opacity-50 cursor-pointer"
            >
              {isImporting ? 'Загрузка в базу...' : 'Загрузить в базу'}
            </button>

            <label className="px-5 py-2.5 rounded-xl bg-card border border-primary/40 text-primary text-xs font-bold hover:bg-primary hover:text-bg-main focus-within:ring-2 focus-within:ring-primary transition cursor-pointer">
              📂 Импорт из файла
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="sr-only"
              />
            </label>

            {importJsonText && (
              <button
                type="button"
                onClick={() => setImportJsonText('')}
                className="text-xs opacity-70 hover:opacity-100 cursor-pointer"
              >
                Очистить
              </button>
            )}
          </div>
        </form>
      )}

      {/* Список действующих администраторов */}
      <div className="bg-surface/80 backdrop-blur-sm rounded-3xl p-4 sm:p-6 border border-card">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h3 className="text-lg font-bold">Действующие администраторы</h3>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-card text-primary">
            {adminsList.length}
          </span>
        </div>

        <div className="space-y-3">
          {adminsList.map((adm) => {
            const isMe = adminInfo?.id === adm.id;
            return (
              <div
                key={adm.id}
                className={`p-4 rounded-2xl border flex items-center justify-between gap-4 transition ${isMe
                    ? 'bg-primary/10 border-primary/50'
                    : 'bg-bg-main/70 border-card hover:border-primary/40'
                  }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary text-bg-main flex items-center justify-center shrink-0">
                    <FiShield size={19} />
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-sm flex flex-wrap items-center gap-2">
                      <span className="truncate">{adm.email}</span>
                      {adm.isSuper && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          Главный админ
                        </span>
                      )}
                      {isMe && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/40">
                          Это вы
                        </span>
                      )}
                    </div>
                    <div className="text-xs opacity-60 mt-0.5">ID: {adm.id}</div>
                  </div>
                </div>

                {!isMe && adminInfo?.isSuper && (
                  <button
                    onClick={() => handleDeleteAdmin(adm)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 hover:bg-rose-600 hover:text-white text-xs font-bold transition cursor-pointer shrink-0"
                  >
                    <FiTrash2 size={14} /> Удалить
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}