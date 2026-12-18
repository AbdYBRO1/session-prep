import { useState } from 'react';
import { Link } from 'react-router-dom';
import RoseBackground from '../../components/RoseBackground';
import { FiArrowLeft, FiLock, FiEye, FiEyeOff, FiAlertCircle } from 'react-icons/fi';
import { GiRose } from 'react-icons/gi';
import { MdEmail } from 'react-icons/md';


export default function AdminLogin({ apiAdmin, onLoginSuccess }) {
    const [emailInput, setEmailInput] = useState('');
    const [passwordInput, setPasswordInput] = useState('');
    const [authError, setAuthError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const handleAdminLogin = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch(`${apiAdmin}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: emailInput.trim(),
                    password: passwordInput,
                }),
            });
            const data = await res.json();

            if (res.ok && data.success) {
                setAuthError('');
                await onLoginSuccess(data.token, data.admin);
            } else {
                setAuthError(data.message || 'Неверный email или пароль');
            }
        } catch {
            setAuthError('Сервер не отвечает. Проверьте подключение.');
        }
    };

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