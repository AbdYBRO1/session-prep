import { Link } from 'react-router-dom';
import { FiArrowRight, FiBookOpen, FiZap, FiUsers, FiMessageCircle, FiLogOut } from 'react-icons/fi';
import { MdAdminPanelSettings } from 'react-icons/md';

export default function AdminHeader({
    mainSection,
    setMainSection,
    studentsCount,
    loadStudents,
    loadAdminChats,
    loadAdmins,
    onLogout,
}) {
    return (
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
                            <span className="inline-flex items-center gap-1.5">
                                <FiBookOpen size={14} /> Учебные материалы
                            </span>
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
                            <span className="inline-flex items-center gap-1.5">
                                <FiUsers size={14} /> Студенты и рейтинг ({studentsCount})
                            </span>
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
                            <span className="inline-flex items-center gap-1.5">
                                <FiMessageCircle size={14} /> Чаты
                            </span>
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
                            <span className="inline-flex items-center gap-1.5">
                                <MdAdminPanelSettings size={14} /> Администраторы
                            </span>
                        </button>
                        <button
                            onClick={() => setMainSection('sprint')}
                            className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${mainSection === 'sprint'
                                ? 'bg-primary text-bg-main'
                                : 'opacity-75 hover:opacity-100'
                                }`}
                        >
                            <span className="inline-flex items-center gap-1.5">
                                <FiZap size={14} /> Спринт
                            </span>
                        </button>
                    </div>
                </div>

                <div className="order-2 lg:order-none ml-auto flex items-center gap-2 sm:gap-3">
                    <Link
                        to="/"
                        className="text-xs font-bold px-3.5 py-2 rounded-xl bg-card hover:bg-secondary hover:text-bg-main transition"
                    >
                        <span className="inline-flex items-center gap-1.5">
                            Сайт<span className="hidden sm:inline"> студента</span> <FiArrowRight size={13} />
                        </span>
                    </Link>
                    <button
                        onClick={onLogout}
                        aria-label="Выйти"
                        className="text-xs px-3 py-2 rounded-xl border border-card hover:bg-card/50 transition cursor-pointer"
                    >
                        <span className="inline-flex items-center gap-1.5">
                            <FiLogOut size={13} />
                            <span className="hidden sm:inline"> Выйти</span>
                        </span>
                    </button>
                </div>
            </div>
        </header>
    );
}