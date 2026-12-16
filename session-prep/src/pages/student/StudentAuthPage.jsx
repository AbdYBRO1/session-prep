import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { GiRose } from 'react-icons/gi';
import {
  FiMail,
  FiLock,
  FiUser,
  FiEye,
  FiEyeOff,
  FiAlertCircle,
  FiLoader,
  FiShield,
} from 'react-icons/fi';
import { API_BASE_URL } from '../../config';
const API_STUDENT = `${API_BASE_URL}/api/student`;

// Поле ввода с иконкой слева (вынесено наружу, чтобы не терять фокус при вводе)
function Field({ label, icon: Icon, right, ...inputProps }) {
  return (
    <div>
      <label className="block text-sm font-medium opacity-80 mb-1.5">{label}</label>
      <div className="relative">
        <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/80 pointer-events-none" size={18} />
        <input
          {...inputProps}
          className="w-full pl-11 pr-11 py-3 rounded-xl bg-bg-main/80 border border-card text-sm outline-none transition placeholder:opacity-40 focus:border-primary focus:ring-2 focus:ring-primary/25"
        />
        {right}
      </div>
    </div>
  );
}

export default function StudentAuthPage({ onLoginSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Лепестки роз: случайные параметры считаются один раз
  const petals = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const dur = 14 + Math.random() * 12;
        return {
          id: i,
          left: Math.random() * 100,
          size: 10 + Math.random() * 14,
          dur,
          delay: -Math.random() * dur,
          drift: Math.random() * 160 - 80,
          op: 0.35 + Math.random() * 0.35,
          tone: i % 3 === 0 ? 'var(--color-secondary, #A66373)' : 'var(--color-primary, #D48496)',
        };
      }),
    []
  );

  // Тёплые светящиеся огоньки, медленно плывущие вверх
  const motes = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const dur = 12 + Math.random() * 14;
        return {
          id: i,
          left: Math.random() * 100,
          size: 3 + Math.random() * 4,
          dur,
          delay: -Math.random() * dur,
          drift: Math.random() * 60 - 30,
        };
      }),
    []
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const endpoint = isRegister ? '/register' : '/login';
    const payload = isRegister ? { name, email, password } : { email, password };

    try {
      const res = await fetch(`${API_STUDENT}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Ошибка авторизации');
      } else {
        // Сохраняем пропуск студента в браузере
        localStorage.setItem('student_token', data.token);
        onLoginSuccess(data.student, data.token);
      }
    } catch {
      setError('Не удалось подключиться к серверу');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (register) => {
    setIsRegister(register);
    setError('');
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg-main text-text-main flex items-center justify-center p-6">
      <style>{`
        @keyframes sp-zoom { from { transform: scale(1.05); } to { transform: scale(1.16); } }
        @keyframes sp-fall {
          0%   { transform: translate3d(0, -10vh, 0) rotate(0deg); opacity: 0; }
          10%  { opacity: var(--op); }
          50%  { transform: translate3d(calc(var(--drift) * -0.6), 55vh, 0) rotate(260deg); }
          100% { transform: translate3d(var(--drift), 112vh, 0) rotate(540deg); opacity: 0; }
        }
        @keyframes sp-rise {
          0%   { transform: translate3d(0, 0, 0); opacity: 0; }
          15%  { opacity: 0.9; }
          100% { transform: translate3d(var(--drift), -105vh, 0); opacity: 0; }
        }
        @keyframes sp-in { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
        @keyframes sp-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
        .sp-zoom  { animation: sp-zoom 32s ease-in-out infinite alternate; }
        .sp-petal { animation: sp-fall var(--dur) linear var(--delay) infinite; border-radius: 150% 0 150% 0; }
        .sp-mote  { animation: sp-rise var(--dur) ease-in-out var(--delay) infinite; }
        .sp-card  { animation: sp-in 0.7s ease-out both; }
        .sp-logo  { animation: sp-float 4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .sp-zoom, .sp-petal, .sp-mote, .sp-card, .sp-logo { animation: none !important; }
          .sp-petal, .sp-mote { display: none; }
        }
      `}</style>

      {/* ФОН: фото розы (положите файл в public/rose.jpg) */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <div
          className="sp-zoom absolute inset-0 bg-cover bg-center opacity-30"
          style={{ backgroundImage: "url('/rose.jpg')" }}
        />
        {/* Виньетка и мягкое свечение в тон палитре */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(24,16,19,0.15) 0%, rgba(24,16,19,0.75) 70%, #181013 100%)',
          }}
        />
        <div
          className="absolute -top-32 -left-24 w-96 h-96 rounded-full blur-3xl opacity-20"
          style={{ background: 'var(--color-primary, #D48496)' }}
        />
        <div
          className="absolute -bottom-32 -right-24 w-96 h-96 rounded-full blur-3xl opacity-15"
          style={{ background: 'var(--color-secondary, #A66373)' }}
        />

        {/* Падающие лепестки */}
        {petals.map((p) => (
          <span
            key={p.id}
            className="sp-petal absolute"
            style={{
              left: `${p.left}%`,
              top: 0,
              width: p.size,
              height: p.size * 0.7,
              background: p.tone,
              '--dur': `${p.dur}s`,
              '--delay': `${p.delay}s`,
              '--drift': `${p.drift}px`,
              '--op': p.op,
              opacity: 0,
            }}
          />
        ))}

        {/* Светящиеся огоньки */}
        {motes.map((m) => (
          <span
            key={m.id}
            className="sp-mote absolute rounded-full"
            style={{
              left: `${m.left}%`,
              bottom: '-3%',
              width: m.size,
              height: m.size,
              background: 'var(--color-primary, #D48496)',
              boxShadow: '0 0 10px 2px rgba(212,132,150,0.55)',
              '--dur': `${m.dur}s`,
              '--delay': `${m.delay}s`,
              '--drift': `${m.drift}px`,
              opacity: 0,
            }}
          />
        ))}
      </div>

      {/* КАРТОЧКА ВХОДА */}
      <div
        className="sp-card relative z-10 max-w-md w-full bg-surface/80 backdrop-blur-xl rounded-3xl p-8 border border-card"
        style={{ boxShadow: '0 0 80px -20px rgba(212,132,150,0.35), 0 20px 40px -20px rgba(0,0,0,0.6)' }}
      >
        <div className="flex items-center gap-4 mb-7">
          <div className="sp-logo w-12 h-12 rounded-2xl bg-primary text-bg-main flex items-center justify-center shrink-0">
            <GiRose size={28} />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-bold tracking-tight leading-none">SessionPrep</h1>
            <p className="text-sm opacity-70 mt-1.5">
              {isRegister ? 'Создайте аккаунт и начните готовиться' : 'Рады видеть вас снова'}
            </p>
          </div>
        </div>

        {/* Переключатель Вход / Регистрация */}
        <div className="flex p-1 rounded-xl bg-bg-main/80 border border-card mb-6">
          <button
            type="button"
            onClick={() => switchMode(false)}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
              !isRegister ? 'bg-primary text-bg-main' : 'opacity-70 hover:opacity-100'
            }`}
          >
            Вход
          </button>
          <button
            type="button"
            onClick={() => switchMode(true)}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
              isRegister ? 'bg-primary text-bg-main' : 'opacity-70 hover:opacity-100'
            }`}
          >
            Регистрация
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <Field
              label="Ваше имя"
              icon={FiUser}
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Алихан"
            />
          )}

          <Field
            label="Email"
            icon={FiMail}
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
          />

          <Field
            label="Пароль"
            icon={FiLock}
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            right={
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 hover:text-primary transition cursor-pointer"
              >
                {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            }
          />

          {error && (
            <p className="flex items-center gap-2 text-sm text-rose-400 font-medium" role="alert">
              <FiAlertCircle className="shrink-0" size={16} />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-primary text-bg-main font-bold hover:bg-secondary transition cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <FiLoader className="animate-spin" size={18} />
                Подождите...
              </>
            ) : isRegister ? (
              'Создать аккаунт'
            ) : (
              'Войти'
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-card flex justify-center">
          <Link
            to="/admin"
            className="flex items-center gap-2 text-sm opacity-60 hover:opacity-100 hover:text-primary transition"
          >
            <FiShield size={15} />
            Вход для администратора
          </Link>
        </div>
      </div>
    </div>
  );
}