import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import RoseBackground from '../../components/RoseBackground';
import { FiArrowLeft, FiArrowRight, FiLock, FiEye, FiEyeOff, FiAlertCircle, FiBookOpen, FiUsers, FiMessageCircle, FiEdit2, FiTrash2, FiX, FiAward, FiRefreshCw, FiCheckSquare, FiLogOut } from 'react-icons/fi';
import { FaFire, FaMedal } from 'react-icons/fa';
import { GiRose } from 'react-icons/gi';
import { MdEmail, MdAdminPanelSettings } from "react-icons/md";
import { FiShield, FiUserPlus, FiMail, FiKey, FiInfo, FiUser } from "react-icons/fi";

import { API_BASE_URL } from '../../config';
import MarkdownRenderer from '../../components/MarkdownRenderer';
const API_ADMIN = `${API_BASE_URL}/api/admin`;


function getRankBadge(rank) {
  if (rank === 1) return <FaMedal className="text-amber-300" />;
  if (rank === 2) return <FaMedal className="text-slate-300" />;
  if (rank === 3) return <FaMedal className="text-orange-400" />;
  return `#${rank}`;
}

export default function AdminDashboard({ subjects, onRefresh }) {
  const [adminToken, setAdminToken] = useState(() => localStorage.getItem('admin_token'));
  const [adminInfo, setAdminInfo] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('admin_info')) || null;
    } catch {
      return null;
    }
  });
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // --- СОСТОЯНИЯ ДЛЯ АДМИНИСТРАТОРОВ ---
  const [adminsList, setAdminsList] = useState([]);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [adminFormMsg, setAdminFormMsg] = useState('');

  // Вкладки верхнего уровня: 'content' | 'students' | 'messages'
  const [mainSection, setMainSection] = useState('content');

  // --- СОСТОЯНИЯ ДЛЯ СТУДЕНТОВ ---
  const [studentsList, setStudentsList] = useState([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [editingStudent, setEditingStudent] = useState(null); // объект редактируемого студента
  const [onlineIds, setOnlineIds] = useState([]);
  // --- СОСТОЯНИЯ ДЛЯ УЧЕБНЫХ МАТЕРИАЛОВ ---
  const [activeSubjectId, setActiveSubjectId] = useState(subjects[0]?.id || null);
  const [activeTab, setActiveTab] = useState('blocks');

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

  // --- СОСТОЯНИЯ ДЛЯ ЧАТОВ ---
  const [chatData, setChatData] = useState({ general: [], support: [] });
  const [selectedChatTarget, setSelectedChatTarget] = useState('GENERAL');
  const [adminReplyText, setAdminReplyText] = useState('');
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editingMsgText, setEditingMsgText] = useState('');


  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [importStatus, setImportStatus] = useState('');
  const [isImporting, setIsImporting] = useState(false);



  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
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
      const res = await fetch(`${API_ADMIN}/import-json`, {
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

  const handleEditResponse = async (res, onSuccess, onConflictRefresh) => {
    if (res.ok) {
      await onSuccess();
      return;
    }
    const data = await res.json();
    alert(data.error || 'Ошибка сохранения');
    if (res.status === 409 && onConflictRefresh) {
      await onConflictRefresh();
    }
  };

  const handleDeleteResponse = async (res, onRefreshList) => {
    if (res.ok) {
      await onRefreshList();
      return;
    }
    const data = await res.json().catch(() => ({}));
    alert(data.error || 'Не удалось удалить запись');
    if (res.status === 404) {
      await onRefreshList();
    }
  };

  // Загрузка списка студентов
  const loadStudents = async (tokenToUse = adminToken) => {
    if (!tokenToUse) return;
    try {
      const res = await fetch(`${API_ADMIN}/students`, {
        headers: { Authorization: `Bearer ${tokenToUse}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStudentsList(data);
      } else if (res.status === 401 || res.status === 403) {
        handleAdminLogout();
      }
    } catch (err) {
      console.error('Ошибка загрузки студентов:', err);
    }
  };


  // Кто сейчас онлайн
  const loadOnline = async (tokenToUse = adminToken) => {
    if (!tokenToUse) return;
    try {
      const res = await fetch(`${API_ADMIN}/online`, {
        headers: { Authorization: `Bearer ${tokenToUse}` },
      });
      if (res.ok) {
        const data = await res.json();
        setOnlineIds(data.onlineIds || []);
      }
    } catch (err) {
      console.error('Ошибка загрузки онлайн-статуса:', err);
    }
  };

  const loadAdminChats = async (tokenToUse = adminToken) => {
    if (!tokenToUse) return;
    try {
      const res = await fetch(`${API_ADMIN}/messages`, {
        headers: { Authorization: `Bearer ${tokenToUse}` },
      });
      if (res.ok) {
        const data = await res.json();
        setChatData(data);
      }
    } catch (err) {
      console.error('Ошибка загрузки чатов:', err);
    }
  };

  useEffect(() => {
    if (adminToken) {
      loadStudents(adminToken);
    }
  }, [adminToken]);

  useEffect(() => {
    if (!adminToken) return;
    loadOnline(adminToken);
    const timer = setInterval(() => loadOnline(adminToken), 30000);
    return () => clearInterval(timer);
  }, [adminToken]);

  useEffect(() => {
    if (!adminToken || mainSection !== 'messages') return;
    loadAdminChats(adminToken);
    const timer = setInterval(() => loadAdminChats(adminToken), 4000);
    return () => clearInterval(timer);
  }, [adminToken, mainSection]);

  // --- АВТОРИЗАЦИЯ АДМИНА ---
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_ADMIN}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput.trim(),
          password: passwordInput,
        }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        localStorage.setItem('admin_token', data.token);
        localStorage.setItem('admin_info', JSON.stringify(data.admin));
        setAdminToken(data.token);
        setAdminInfo(data.admin);
        setAuthError('');
        await onRefresh();
      } else {
        setAuthError(data.message || 'Неверный email или пароль');
      }
    } catch {
      setAuthError('Сервер не отвечает. Проверьте подключение.');
    }
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_info');
    setAdminToken(null);
    setAdminInfo(null);
    setEmailInput('');
    setPasswordInput('');
  };

  const loadAdmins = async (tokenToUse = adminToken) => {
    if (!tokenToUse) return;
    try {
      const res = await fetch(`${API_ADMIN}/admins`, {
        headers: { Authorization: `Bearer ${tokenToUse}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAdminsList(data);
      }
    } catch (err) {
      console.error('Ошибка загрузки администраторов:', err);
    }
  };

  //создание и удаление администраторов
  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setAdminFormMsg('');
    if (!newAdminEmail.trim() || !newAdminPassword.trim()) return;

    const res = await fetch(`${API_ADMIN}/admins`, {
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
    const res = await fetch(`${API_ADMIN}/admins/${adm.id}`, {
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

  if (!adminToken) {
    return (
      <div className="relative isolate min-h-screen overflow-hidden bg-bg-main text-text-main flex items-center justify-center p-6">
        <RoseBackground photoOpacity="opacity-30" petalCount={12} moteCount={8} />
        <style>{`@media (max-width: 640px) { input, textarea, select { font-size: 16px !important; } }`}</style>
        <div
          className="sp-in max-w-md w-full bg-surface/80 backdrop-blur-xl rounded-3xl p-8 border border-card"
          style={{ boxShadow: '0 0 80px -20px rgba(212,132,150,0.35), 0 20px 40px -20px rgba(0,0,0,0.6)' }}
        >
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-card text-primary flex items-center justify-center shrink-0">
              <GiRose size={26} />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-bold tracking-tight">Вход для администратора</h1>
              <p className="text-sm opacity-70 mt-1">Закрытая зона управления предметами, тестами, студентами и чатами.</p>
            </div>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <div>
                <label className="block text-sm font-medium opacity-80 mb-1.5">Email администратора</label>
                <div className="relative">
                  <MdEmail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/80 pointer-events-none" size={18} />
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="admin@session.kz"
                    className="w-full pl-11 pr-11 py-3 rounded-xl bg-bg-main/80 border border-card text-sm outline-none transition placeholder:opacity-40 focus:border-primary focus:ring-2 focus:ring-primary/25"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium opacity-80 mb-1.5">Пароль администратора</label>
                <div className="relative">
                  <FiLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/80 pointer-events-none" size={18} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full pl-11 pr-11 py-3 rounded-xl bg-bg-main/80 border border-card text-sm outline-none transition placeholder:opacity-40 focus:border-primary focus:ring-2 focus:ring-primary/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 hover:text-primary transition cursor-pointer"
                  >
                    {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                  </button>
                </div>
              </div>
            </div>

            {authError && (
              <p className="flex items-center gap-2 text-sm text-rose-400 font-medium" role="alert">
                <FiAlertCircle size={16} className="shrink-0" />
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-primary text-bg-main font-bold hover:bg-secondary transition cursor-pointer"
            >
              Войти в панель управления
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-card flex justify-center">
            <Link to="/" className="inline-flex items-center gap-2 text-sm opacity-60 hover:opacity-100 hover:text-primary transition">
              <FiArrowLeft size={15} /> Вернуться в интерфейс студента
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ========================================================
  // ОБРАБОТЧИКИ ДЛЯ СТУДЕНТОВ (Редактирование / Удаление)
  // ========================================================
  const handleSaveStudentEdit = async (e) => {
    e.preventDefault();
    if (!editingStudent) return;

    const res = await fetch(`${API_ADMIN}/students/${editingStudent.id}`, {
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
    const res = await fetch(`${API_ADMIN}/students/${student.id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (res.ok) {
      if (editingStudent?.id === student.id) setEditingStudent(null);
      await loadStudents();
    }
  };

  // ========================================================
  // ОБРАБОТЧИКИ ДЛЯ ПРЕДМЕТОВ, БЛОКОВ И ВОПРОСОВ
  // ========================================================
  const activeSubject = subjects.find((s) => s.id === activeSubjectId) || subjects[0];

  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!newSubjTitle.trim()) return;
    const res = await fetch(`${API_ADMIN}/subjects`, {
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
    const res = await fetch(`${API_ADMIN}/subjects/${editingSubject.id}`, {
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
    await fetch(`${API_ADMIN}/subjects/${id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    await handleDeleteResponse(res, onRefresh);
    if (activeSubjectId === id) setActiveSubjectId(null);
  };

  const handleAddBlock = async (e) => {
    e.preventDefault();
    if (!newBlockTitle.trim() || !activeSubject) return;
    await fetch(`${API_ADMIN}/blocks`, {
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
    const res = await fetch(`${API_ADMIN}/blocks/${editingBlock.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ title: editingBlock.title, updatedAt: editingBlock.updatedAt, }),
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
    await fetch(`${API_ADMIN}/blocks/${blockId}`, {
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
    await fetch(`${API_ADMIN}/block-questions`, {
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
    const res = await fetch(`${API_ADMIN}/block-questions/${editingBlockQuestion.id}`, {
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
    await fetch(`${API_ADMIN}/block-questions/${questionId}`, {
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
    const res = await fetch(`${API_ADMIN}/test-sets`, {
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
    const res = await fetch(`${API_ADMIN}/test-sets/${editingTestSet.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ title: editingTestSet.title, updatedAt: editingTestSet.updatedAt, }),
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
    await fetch(`${API_ADMIN}/test-sets/${id}`, {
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

    await fetch(`${API_ADMIN}/tests`, {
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

    const res = await fetch(`${API_ADMIN}/tests/${editingTestQuestion.id}`, {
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
    await fetch(`${API_ADMIN}/tests/${testId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    await onRefresh();
  };

  // ========================================================
  // ОБРАБОТЧИКИ ДЛЯ ЧАТОВ
  // ========================================================
  const handleAdminSendMessage = async (e) => {
    e.preventDefault();
    if (!adminReplyText.trim()) return;
    const isGeneral = selectedChatTarget === 'GENERAL';
    const res = await fetch(`${API_ADMIN}/messages`, {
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
    const res = await fetch(`${API_ADMIN}/messages/${id}`, {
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
    const res = await fetch(`${API_ADMIN}/messages/${id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (res.ok) await loadAdminChats();
  };

  // Подсчёт общей статистики для вкладки Студенты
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

  // Подсказка под полем импорта: корректен ли вставленный JSON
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

  const onlineSet = new Set(onlineIds);
  const onlineStudents = studentsList.filter((st) => onlineSet.has(st.id));


  return (
    <div className="relative isolate overflow-x-clip min-h-screen bg-bg-main text-text-main pb-16">
      <RoseBackground photoOpacity="opacity-10" petalCount={5} moteCount={3} />
      <style>{`@media (max-width: 640px) { input, textarea, select { font-size: 16px !important; } }`}</style>
      {/* ШАПКА АДМИН-ПАНЕЛИ */}
      <header className="bg-surface/80 backdrop-blur-sm border-b border-card sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="contents lg:flex lg:items-center lg:gap-4">
            <div className="order-1 lg:order-none flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-primary text-bg-main text-xs font-extrabold">
                Admin
              </span>
              <h1 className="font-serif font-bold text-lg">Панель управления</h1>
            </div>

            <div className="order-3 lg:order-none w-full lg:w-auto flex p-1 rounded-xl bg-bg-main border border-card overflow-x-auto">
              <button
                onClick={() => setMainSection('content')}
                className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${mainSection === 'content'
                  ? 'bg-primary text-bg-main'
                  : 'opacity-75 hover:opacity-100'
                  }`}
              >
                <span className="inline-flex items-center gap-1.5"><FiBookOpen size={14} /> Учебные материалы</span>
              </button>
              <button
                onClick={() => {
                  setMainSection('students');
                  loadStudents();
                }}
                className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${mainSection === 'students'
                  ? 'bg-primary text-bg-main'
                  : 'opacity-75 hover:opacity-100'
                  }`}
              >
                <span className="inline-flex items-center gap-1.5"><FiUsers size={14} /> Студенты и рейтинг ({studentsList.length})</span>
              </button>
              <button
                onClick={() => {
                  setMainSection('messages');
                  loadAdminChats();
                }}
                className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${mainSection === 'messages'
                  ? 'bg-primary text-bg-main'
                  : 'opacity-75 hover:opacity-100'
                  }`}
              >
                <span className="inline-flex items-center gap-1.5"><FiMessageCircle size={14} /> Чаты</span>
              </button>
              <button
                onClick={() => {
                  setMainSection('admins');
                  loadAdmins();
                }}
                className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${mainSection === 'admins'
                  ? 'bg-primary text-bg-main'
                  : 'opacity-75 hover:opacity-100'
                  }`}
              >
                <span className="inline-flex items-center gap-1.5"><MdAdminPanelSettings size={14} /> Администраторы</span>
              </button>
            </div>
          </div>

          <div className="order-2 lg:order-none ml-auto flex items-center gap-2 sm:gap-3">
            <Link
              to="/"
              className="text-xs font-bold px-3.5 py-2 rounded-xl bg-card hover:bg-secondary hover:text-bg-main transition"
            >
              <span className="inline-flex items-center gap-1.5">Сайт<span className="hidden sm:inline"> студента</span> <FiArrowRight size={13} /></span>
            </Link>
            <button
              onClick={handleAdminLogout}
              aria-label="Выйти"
              className="text-xs px-3 py-2 rounded-xl border border-card hover:bg-card/50 transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5"><FiLogOut size={13} /><span className="hidden sm:inline"> Выйти</span></span>
            </button>
          </div>
        </div>
      </header>

      {/* ======================================================== */}
      {/* РАЗДЕЛ 1: СТУДЕНТЫ, РЕЙТИНГ, УСПЕВАЕМОСТЬ И УПРАВЛЕНИЕ   */}
      {/* ======================================================== */}
      {mainSection === 'students' && (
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
                  <span className="inline-flex items-center gap-1.5"><FiEdit2 size={16} /> Редактирование студента: {editingStudent.name}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="text-xs px-3 py-1 rounded-lg bg-card cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5"><FiX size={13} /> Закрыть</span>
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
                <h2 className="text-xl font-bold"><span className="inline-flex items-center gap-1.5"><FiAward size={20} /> Рейтинг и успеваемость студентов</span></h2>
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
                  <span className="inline-flex items-center gap-1.5"><FiRefreshCw size={13} /> Обновить</span>
                </button>
              </div>
            </div>

            {filteredStudents.length === 0 ? (
              <p className="text-sm opacity-75">Студенты не найдены.</p>
            ) : (
              <div className="space-y-4">
                {filteredStudents.map((st) => {
                  // Находим реальное место в общем рейтинге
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

                        {/* Последние тесты */}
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

                      {/* Геймфикация + Кнопки управления */}
                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <div className="px-3 py-1.5 rounded-xl bg-surface/80 backdrop-blur-sm border border-card text-xs font-bold">
                          <span className="inline-flex items-center gap-1"><FaFire className="text-primary" size={12} /> {st.streakDays} дн.</span>
                        </div>
                        <div className="px-3.5 py-1.5 rounded-xl bg-primary/20 border border-primary/40 text-xs font-bold text-primary">
                          Ур. {st.level} • {st.xp} XP
                        </div>

                        <button
                          onClick={() => setEditingStudent({ ...st, newPassword: '' })}
                          className="px-3 py-1.5 rounded-xl bg-card hover:bg-primary hover:text-bg-main text-xs font-bold transition cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1.5"><FiEdit2 size={13} /> Изменить</span>
                        </button>
                        <button
                          onClick={() => handleDeleteStudent(st)}
                          className="px-3 py-1.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 hover:bg-rose-600 hover:text-white text-xs font-bold transition cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1.5"><FiTrash2 size={13} /> Удалить</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      )}

      {/* ======================================================== */}
      {/* РАЗДЕЛ 2: УЧЕБНЫЕ МАТЕРИАЛЫ (С РЕДАКТИРОВАНИЕМ)          */}
      {/* ======================================================== */}
      {mainSection === 'content' && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
          {/* ЛЕВАЯ КОЛОНКА: Дисциплины */}
          <aside className="lg:col-span-1 space-y-6">
            <div className="bg-surface/80 backdrop-blur-sm rounded-2xl p-5 border border-card">
              <h2 className="text-xs font-bold tracking-wider opacity-75 mb-3">
                Дисциплины ({subjects.length})
              </h2>

              <div className="space-y-2 mb-5">
                {subjects.map((subj) => {
                  const isSelected = activeSubject?.id === subj.id;
                  const canDelete =
                    adminInfo?.isSuper || !subj.createdBy || subj.createdBy === adminInfo?.email;

                  const selectSubject = () => {
                    setActiveSubjectId(subj.id);
                    setEditingSubject(null);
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

                    {activeSubject.blocks.map((block) => {
                      const form = questionForms[block.id] || { text: '', answer: '' };
                      return (
                        <div
                          key={block.id}
                          className="bg-surface/80 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-card"
                        >
                          {/* Заголовок блока или форма его редактирования */}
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

                          {/* Список вопросов блока */}
                          <div className="space-y-3 mb-5">
                            {block.questions.map((q, idx) =>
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
                                  <div>
                                    <p className="font-semibold text-sm">
                                      {idx + 1}.
                                      <MarkdownRenderer content={q.text} />
                                    </p>
                                    <p className="text-xs opacity-75 mt-1"><MarkdownRenderer content={q.answer} /></p>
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

                        {/* Форма переименования выбранного теста */}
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

                            {/* Список вопросов выбранного теста с возможностью редактирования */}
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
                                      <p className="font-bold text-sm mt-1.5">
                                        {idx + 1}.
                                        <MarkdownRenderer content={t.text} />
                                      </p>
                                      <p className="text-xs text-emerald-400 mt-1">
                                        Верно:{' '}
                                        {t.options
                                          .filter((o) => o.isCorrect)
                                          .map((o, index) => (
                                            <span key={index}>
                                              <MarkdownRenderer content={o.text} />
                                              {index < t.options.filter((o) => o.isCorrect).length - 1 && ', '}
                                            </span>
                                          ))}
                                      </p>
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
      )}

      {/* ======================================================== */}
      {/* РАЗДЕЛ 3: ЧАТЫ СТУДЕНТОВ И ПОДДЕРЖКА                     */}
      {/* ======================================================== */}
      {mainSection === 'messages' &&
        (() => {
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
                  <span className="inline-flex items-center gap-1.5"><FiMessageCircle size={14} /> Общий чат ({chatData.general.length})</span>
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
        })()}
      {/* ======================================================== */}
      {/* РАЗДЕЛ 4: УПРАВЛЕНИЕ АДМИНИСТРАТОРАМИ                    */}
      {/* ======================================================== */}
      {mainSection === 'admins' && (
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
      )}
    </div>
  );
}