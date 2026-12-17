import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import StudentHome from './pages/student/StudentHome';
import QuestionsPage from './pages/student/QuestionsPage';
import CardsPage from './pages/student/CardsPage';
import TestsPage from './pages/student/TestsPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import StudentAuthPage from './pages/student/StudentAuthPage';
import StudentProfilePage from './pages/student/StudentProfilePage';
import LeaderboardPage from './pages/student/LeaderboardPage';
import StudentChatPage from './pages/student/StudentChatPage';
import MiniGamesPage from './pages/student/MiniGamesPage';
import { API_BASE_URL } from './config';

const API_URL = `${API_BASE_URL}/api`;

function App() {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [loading, setLoading] = useState(true);


  const [studentToken, setStudentToken] = useState(() => localStorage.getItem('student_token'));
  const [studentProfile, setStudentProfile] = useState(null);

  const loadSubjects = async () => {
    try {
      // Если вошёл админ — берём полные данные (с правильными ответами), иначе публичные
      const adminToken = localStorage.getItem('admin_token');
      let res = adminToken
        ? await fetch(`${API_URL}/admin/subjects`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        })
        : null;
      if (!res || !res.ok) {
        res = await fetch(`${API_URL}/subjects`);
      }
      const data = await res.json();

      if (res.ok && Array.isArray(data)) {
        setSubjects(data);
        if (data.length > 0 && !selectedSubjectId) {
          setSelectedSubjectId(data[0].id);
        }
      } else {
        console.error('Сервер вернул ошибку:', data);
        setSubjects([]);
      }
    } catch (err) {
      console.error('Ошибка загрузки предметов:', err);
      setSubjects([]);
    }
  };

  const loadStudentProfile = async (token) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/student/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStudentProfile(data);
      } else {
        // Если токен устарел — выходим
        localStorage.removeItem('student_token');
        setStudentToken(null);
      }
    } catch (err) {
      console.error('Ошибка загрузки профиля студента:', err);
    }
  };

  useEffect(() => {
    Promise.all([loadSubjects(), loadStudentProfile(studentToken)]).finally(() =>
      setLoading(false)
    );
  }, [studentToken]);

  const handleStudentLogout = () => {
    localStorage.removeItem('student_token');
    setStudentToken(null);
    setStudentProfile(null);
  };


  const addXp = async (amount) => {
    if (!studentToken) return;
    try {
      const res = await fetch(`${API_URL}/student/xp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
        body: JSON.stringify({ amount }),
      });

      if (!res.ok) return;
      const updated = await res.json();
      setStudentProfile((prev) => ({
        ...prev,
        xp: updated.xp,
        level: updated.level,
        streakDays: updated.streakDays,
      }));
    } catch (err) {
      console.error('Ошибка начисления XP:', err);
    }
  };

  const saveTestResult = async (subjectId, correctCount, wrongCount) => {
    if (!studentToken) return;
    try {
      const res = await fetch(`${API_URL}/student/test-results`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
        body: JSON.stringify({ subjectId, correctCount, wrongCount }),
      });
      const saved = await res.json();
      setStudentProfile((prev) => ({
        ...prev,
        testResults: [saved, ...(prev.testResults || [])],
      }));
    } catch (err) {
      console.error('Ошибка сохранения результата теста:', err);
    }
  };

  // Раз в минуту сообщаем серверу, что студент на сайте (чтобы админ видел «онлайн»)
  const studentId = studentProfile?.id;
  useEffect(() => {
    if (!studentToken || !studentId) return;
    const ping = () => {
      if (document.visibilityState !== 'visible') return;
      fetch(`${API_URL}/student/ping`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${studentToken}` },
      }).catch(() => { });
    };
    ping();
    const timer = setInterval(ping, 60000);
    document.addEventListener('visibilitychange', ping);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', ping);
    };
  }, [studentToken, studentId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-main text-text-main flex items-center justify-center">
        <p className="text-lg font-bold text-primary">Загрузка базы данных...</p>
      </div>
    );
  }

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId) || subjects[0];

  const stats = {
    xp: studentProfile?.xp || 0,
    level: studentProfile?.level || 1,
    streak: studentProfile?.streakDays || 1,
  };

  const renderStudentRoute = (component) => {
    if (!studentToken || !studentProfile) {
      return (
        <StudentAuthPage
          onLoginSuccess={(student, token) => {
            setStudentToken(token);
            setStudentProfile(student);
          }}
        />
      );
    }
    return component;
  };



  return (
    <BrowserRouter>
      <Routes>
        {/* Главная страница студента */}
        <Route
          path="/"
          element={renderStudentRoute(
            selectedSubject ? (
              <StudentHome
                subjects={subjects}
                selectedSubject={selectedSubject}
                onSelectSubject={(subj) => setSelectedSubjectId(subj.id)}
                stats={stats}
                studentName={studentProfile?.name}
                testResults={studentProfile?.testResults || []}
                token={studentToken}
                onLogout={handleStudentLogout}
              />
            ) : (
              <div className="min-h-screen bg-bg-main text-text-main flex items-center justify-center">
                <p>Предметы не найдены. Добавьте первый предмет в /admin</p>
              </div>
            )
          )}
        />

        {/* Заглушки для следующих модулей, которые мы сделаем по очереди */}
        <Route
          path="/questions"
          element={renderStudentRoute(
            <QuestionsPage subject={selectedSubject} stats={stats} onAddXp={addXp} />
          )}
        />
        <Route
          path="/cards"
          element={renderStudentRoute(
            <CardsPage subject={selectedSubject} stats={stats} onAddXp={addXp} />
          )}
        />
        <Route
          path="/tests"
          element={renderStudentRoute(
            <TestsPage
              token={studentToken}
              subject={selectedSubject}
              stats={stats}
              onAddXp={addXp}
              onSaveTestResult={saveTestResult}
            />
          )}
        />

        {/* Отдельная ветка админа */}
        <Route
          path="/admin/*"
          element={<AdminDashboard subjects={subjects} onRefresh={loadSubjects} />}
        />

        <Route
          path="/profile"
          element={renderStudentRoute(
            <StudentProfilePage
              profile={studentProfile}
              token={studentToken}
              onProfileUpdated={(updated) =>
                setStudentProfile((prev) => ({ ...prev, ...updated }))
              }
              onLogout={handleStudentLogout}
            />
          )}
        />

        <Route
          path="/leaderboard"
          element={renderStudentRoute(<LeaderboardPage token={studentToken} />)}
        />

        <Route
          path="/chat"
          element={renderStudentRoute(
            <StudentChatPage token={studentToken} studentId={studentProfile?.id} />
          )}
        />

        <Route
          path="/games"
          element={renderStudentRoute(
            <MiniGamesPage
              token={studentToken}
              studentProfile={studentProfile}
              onRefreshProfile={() => loadStudentProfile(studentToken)}
            />
          )}
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
