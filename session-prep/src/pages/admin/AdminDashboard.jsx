import { useState, useEffect } from 'react';
import RoseBackground from '../../components/RoseBackground';
import { API_BASE_URL } from '../../config';

import AdminLogin from './AdminLogin';
import AdminHeader from './AdminHeader';
import AdminStudents from './AdminStudents';
import AdminContent from './AdminContent';
import AdminChats from './AdminChats';
import AdminAdmins from './AdminAdmins';
import AdminTrueFalseTab from '../../components/AdminTrueFalseTab';
const API_ADMIN = `${API_BASE_URL}/api/admin`;

export default function AdminDashboard({ subjects, onRefresh }) {
  const [adminToken, setAdminToken] = useState(() => localStorage.getItem('admin_token'));
  const [adminInfo, setAdminInfo] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('admin_info')) || null;
    } catch {
      return null;
    }
  });

  const [mainSection, setMainSection] = useState('content');
  const [adminsList, setAdminsList] = useState([]);
  const [studentsList, setStudentsList] = useState([]);
  const [onlineIds, setOnlineIds] = useState([]);
  const [chatData, setChatData] = useState({ general: [], support: [] });

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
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

  const handleLoginSuccess = async (token, admin) => {
    localStorage.setItem('admin_token', token);
    localStorage.setItem('admin_info', JSON.stringify(admin));
    setAdminToken(token);
    setAdminInfo(admin);
    await onRefresh();
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_info');
    setAdminToken(null);
    setAdminInfo(null);
  };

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

  if (!adminToken) {
    return (
      <AdminLogin
        apiAdmin={API_ADMIN}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  return (
    <div className="relative isolate overflow-x-clip min-h-screen bg-bg-main text-text-main pb-16">
      <RoseBackground photoOpacity="opacity-10" petalCount={5} moteCount={3} />
      <style>{`@media (max-width: 640px) { input, textarea, select { font-size: 16px !important; } }`}</style>

      <AdminHeader
        mainSection={mainSection}
        setMainSection={setMainSection}
        studentsCount={studentsList.length}
        loadStudents={loadStudents}
        loadAdminChats={loadAdminChats}
        loadAdmins={loadAdmins}
        onLogout={handleAdminLogout}
      />

      {mainSection === 'students' && (
        <AdminStudents
          studentsList={studentsList}
          onlineIds={onlineIds}
          loadStudents={loadStudents}
          apiAdmin={API_ADMIN}
          authHeaders={authHeaders}
          handleEditResponse={handleEditResponse}
        />
      )}

      {mainSection === 'content' && (
        <AdminContent
          subjects={subjects}
          onRefresh={onRefresh}
          adminInfo={adminInfo}
          apiAdmin={API_ADMIN}
          authHeaders={authHeaders}
          handleEditResponse={handleEditResponse}
          handleDeleteResponse={handleDeleteResponse}
        />
      )}

      {mainSection === 'messages' && (
        <AdminChats
          chatData={chatData}
          loadAdminChats={loadAdminChats}
          apiAdmin={API_ADMIN}
          authHeaders={authHeaders}
        />
      )}

      {mainSection === 'admins' && (
        <AdminAdmins
          adminsList={adminsList}
          loadAdmins={loadAdmins}
          adminInfo={adminInfo}
          onRefresh={onRefresh}
          apiAdmin={API_ADMIN}
          authHeaders={authHeaders}
        />
      )}

      {mainSection === 'sprint' && (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6">
          <AdminTrueFalseTab token={adminToken} />
        </main>
      )}
    </div>
  );
}