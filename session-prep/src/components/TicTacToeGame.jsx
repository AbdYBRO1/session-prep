import { useState, useEffect, useRef } from 'react';
import {
    FiArrowLeft,
    FiX,
    FiCircle,
    FiCheck,
    FiClock,
    FiAlertCircle,
    FiFrown,
    FiLogOut,
    FiUsers,
} from 'react-icons/fi';
import { FaTrophy, FaHandshake } from 'react-icons/fa';
import { GiCrossedSwords } from 'react-icons/gi';
import { API_BASE_URL } from '../config';

const API_GAMES = `${API_BASE_URL}/api/student/games`;

const WIN_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
];

function getWinLine(board) {
    return WIN_LINES.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]) || null;
}

function Mark({ symbol, size = 44 }) {
    if (symbol === 'X') return <FiX size={size} strokeWidth={3} className="text-primary" />;
    if (symbol === 'O') return <FiCircle size={Math.round(size * 0.8)} strokeWidth={3} className="text-amber-300" />;
    return null;
}

function Avatar({ name }) {
    return (
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary text-bg-main font-extrabold flex items-center justify-center shrink-0">
            {(name || '?').charAt(0).toUpperCase()}
        </div>
    );
}

function PulseDot({ color = 'bg-primary' }) {
    return (
        <span className="relative flex h-2.5 w-2.5">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${color}`} />
            <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${color}`} />
        </span>
    );
}

function PlayerCard({ symbol, player, active, isMe }) {
    return (
        <div
            className={`relative p-3.5 rounded-2xl border text-left flex items-center gap-3 transition ${active ? 'bg-primary/15 border-primary mg-glow' : 'bg-bg-main/70 border-card'
                }`}
        >
            <Avatar name={player.name} />
            <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                    <Mark symbol={symbol} size={14} />
                    {isMe && <span className="text-primary">Вы</span>}
                </div>
                <div className="font-bold text-sm truncate">{player.name}</div>
            </div>
            {active && (
                <span className="absolute top-3 right-3">
                    <PulseDot />
                </span>
            )}
        </div>
    );
}

export default function TicTacToeGame({ token, studentProfile, onRefreshProfile, onActiveChange, onExit }) {
    const [lobby, setLobby] = useState({
        onlinePlayers: [],
        incomingInvites: [],
        outgoingInvites: [],
        activeGame: null,
    });
    const [statusMessage, setStatusMessage] = useState('');
    const wasInGameRef = useRef(false);

    const authHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
    };

    const fetchLobby = async () => {
        try {
            const res = await fetch(`${API_GAMES}/lobby`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
                const data = await res.json();
                setLobby(data);
                if (wasInGameRef.current && !data.activeGame && onRefreshProfile) {
                    onRefreshProfile();
                }
                wasInGameRef.current = Boolean(data.activeGame);
            }
        } catch (err) {
            console.error('Ошибка синхронизации игры:', err);
        }
    };

    useEffect(() => {
        fetchLobby();
        const timer = setInterval(fetchLobby, 1500);
        return () => clearInterval(timer);
    }, [token]);

    const handleSendInvite = async (toStudentId) => {
        setStatusMessage('');
        const res = await fetch(`${API_GAMES}/invite`, {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ toStudentId }),
        });
        const data = await res.json();
        if (!res.ok) {
            setStatusMessage(data.error || 'Не удалось отправить запрос');
        } else {
            await fetchLobby();
        }
    };

    const handleRespondInvite = async (inviteId, accept) => {
        const res = await fetch(`${API_GAMES}/invite/${inviteId}/respond`, {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ accept }),
        });
        if (res.ok) await fetchLobby();
    };

    const handleCellClick = async (index) => {
        const game = lobby.activeGame;
        if (!game || game.winner || game.isDraw || game.board[index] !== null) return;

        const mySymbol = game.playerX.id === studentProfile.id ? 'X' : 'O';
        if (game.turn !== mySymbol) return;

        const res = await fetch(`${API_GAMES}/${game.id}/move`, {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ index }),
        });
        if (res.ok) {
            const updatedGame = await res.json();
            setLobby((prev) => ({ ...prev, activeGame: updatedGame }));
            if ((updatedGame.winner || updatedGame.isDraw) && onRefreshProfile) {
                onRefreshProfile();
            }
        }
    };

    const handleLeaveGame = async () => {
        const game = lobby.activeGame;
        if (!game) return;
        await fetch(`${API_GAMES}/${game.id}/leave`, {
            method: 'POST',
            headers: authHeaders,
        });
        if (onRefreshProfile) onRefreshProfile();
        await fetchLobby();
    };

    const game = lobby.activeGame;
    const mySymbol = game && game.playerX.id === studentProfile?.id ? 'X' : 'O';
    const isFinished = Boolean(game && (game.winner || game.isDraw));
    const isMyTurn = Boolean(game && !isFinished && game.turn === mySymbol);
    const iWon = Boolean(game && game.winner === mySymbol);
    const winLine = game && game.winner ? getWinLine(game.board) : null;


    const handleSurrender = async () => {
        const game = lobby.activeGame;
        if (!game || isFinished) return;
        if (!window.confirm('Вы уверены, что хотите сдаться? Соперник получит +25 XP.')) return;

        const res = await fetch(`${API_GAMES}/${game.id}/surrender`, {
            method: 'POST',
            headers: authHeaders,
        });
        if (res.ok) {
            const updatedGame = await res.json();
            setLobby((prev) => ({ ...prev, activeGame: updatedGame }));
            if (onRefreshProfile) onRefreshProfile();
        }
    };

    // Блокируем шапку в MiniGamesPage, пока партия не завершена
    useEffect(() => {
        if (onActiveChange) {
            onActiveChange(Boolean(game && !isFinished));
        }
    }, [game, isFinished, onActiveChange]);

    // Предупреждение при попытке обновить или закрыть вкладку
    useEffect(() => {
        if (!game || isFinished) return;
        const handleBeforeUnload = (e) => {
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [game, isFinished]);




    if (game) {
        return (
            <div
                className="max-w-md mx-auto bg-surface/80 backdrop-blur-sm rounded-3xl p-7 border-2 border-card text-center space-y-6"
                style={{ boxShadow: '0 0 70px -20px rgba(212,132,150,0.4), 0 20px 40px -20px rgba(0,0,0,0.6)' }}
            >
                <div className="grid grid-cols-2 gap-3">
                    <PlayerCard symbol="X" player={game.playerX} active={game.turn === 'X' && !isFinished} isMe={mySymbol === 'X'} />
                    <PlayerCard symbol="O" player={game.playerO} active={game.turn === 'O' && !isFinished} isMe={mySymbol === 'O'} />
                </div>

                {game.winner ? (
                    <div className={`p-4 rounded-2xl border flex items-center justify-center gap-3 ${iWon ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200' : 'bg-rose-950/60 border-rose-500 text-rose-200'}`}>
                        {iWon ? <FaTrophy size={26} /> : <FiFrown size={26} />}
                        <div className="font-extrabold text-base">
                            {iWon ? 'Вы победили! +25 XP' : `Победил ${game.winnerName}!`}
                        </div>
                    </div>
                ) : game.isDraw ? (
                    <div className="p-4 rounded-2xl bg-amber-950/50 border border-amber-500/50 text-amber-200 flex items-center justify-center gap-3">
                        <FaHandshake size={28} />
                        <div className="font-extrabold text-base">Ничья! Оба получают +5 XP</div>
                    </div>
                ) : (
                    <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold ${isMyTurn ? 'bg-primary/20 text-primary' : 'bg-card/60 opacity-80'}`}>
                        {isMyTurn ? (
                            <>Ваш ход (вы играете за {mySymbol})</>
                        ) : (
                            <><FiClock size={14} /> Ожидаем ход соперника ({game.turn})...</>
                        )}
                    </div>
                )}

                <div className="grid grid-cols-3 gap-3 max-w-[300px] mx-auto">
                    {game.board.map((cell, idx) => {
                        const canPlay = isMyTurn && cell === null;
                        const inWinLine = winLine?.includes(idx);
                        return (
                            <button
                                key={idx}
                                onClick={() => handleCellClick(idx)}
                                disabled={!isMyTurn || cell !== null}
                                className={`group aspect-square rounded-2xl border-2 flex items-center justify-center transition ${inWinLine
                                    ? 'bg-primary/20 border-primary mg-glow'
                                    : cell
                                        ? 'bg-bg-main/80 border-card'
                                        : canPlay
                                            ? 'bg-bg-main/60 border-card hover:border-primary hover:bg-primary/10 cursor-pointer'
                                            : 'bg-bg-main/30 border-card/60'
                                    }`}
                            >
                                {cell ? (
                                    <span className="mg-pop"><Mark symbol={cell} /></span>
                                ) : canPlay ? (
                                    <span className="opacity-0 group-hover:opacity-30 transition"><Mark symbol={mySymbol} /></span>
                                ) : null}
                            </button>
                        );
                    })}
                    {isFinished ? (
                        <button
                            onClick={handleLeaveGame}
                            className="w-full py-3 rounded-xl bg-card hover:bg-primary hover:text-bg-main text-sm font-bold transition cursor-pointer inline-flex items-center justify-center gap-2"
                        >
                            <FiArrowLeft size={16} />
                            Вернуться в лобби
                        </button>
                    ) : (
                        <button
                            onClick={handleSurrender}
                            className="w-full py-3 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/50 text-rose-200 text-sm font-bold transition cursor-pointer inline-flex items-center justify-center gap-2"
                        >
                            <FiLogOut size={16} />
                            Сдаться (соперник получит +25 XP)
                        </button>
                    )}
                </div>

                <button
                    onClick={handleLeaveGame}
                    className="w-full py-3 rounded-xl bg-card hover:bg-primary hover:text-bg-main text-sm font-bold transition cursor-pointer inline-flex items-center justify-center gap-2"
                >
                    {isFinished ? <FiArrowLeft size={16} /> : <FiLogOut size={16} />}
                    {isFinished ? 'Вернуться в лобби' : 'Завершить и выйти в лобби'}
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <button
                    onClick={onExit}
                    className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-1.5 rounded-xl bg-card/60 hover:bg-card transition cursor-pointer"
                >
                    <FiArrowLeft size={15} /> К списку игр
                </button>
                <div className="flex flex-wrap gap-2.5 text-xs font-bold">
                    <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-500/40">
                        <FaTrophy size={12} /> Победа +25 XP
                    </span>
                    <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-950/50 text-amber-200 border border-amber-500/40">
                        <FaHandshake size={14} /> Ничья +5 XP
                    </span>
                </div>
            </div>

            <section>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight">Крестики-нолики</h2>
                <p className="text-sm opacity-75 mt-1.5">Сыграйте с одногруппником и заработайте опыт.</p>
            </section>

            {lobby.incomingInvites.length > 0 && (
                <section className="bg-surface/80 backdrop-blur-sm rounded-3xl p-6 border-2 border-primary mg-glow space-y-3">
                    <h2 className="text-base font-bold text-primary flex items-center gap-2">
                        <GiCrossedSwords size={20} /> Входящие вызовы ({lobby.incomingInvites.length}) <PulseDot />
                    </h2>
                    {lobby.incomingInvites.map((inv) => (
                        <div key={inv.id} className="p-4 rounded-2xl bg-bg-main/80 border border-card flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <Avatar name={inv.fromName} />
                                <div>
                                    <div className="font-bold text-sm">{inv.fromName}</div>
                                    <div className="text-xs opacity-75">приглашает сыграть в Крестики-нолики</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2.5">
                                <button
                                    onClick={() => handleRespondInvite(inv.id, true)}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-bg-main text-sm font-bold hover:bg-secondary transition cursor-pointer"
                                >
                                    <FiCheck size={15} /> Принять
                                </button>
                                <button
                                    onClick={() => handleRespondInvite(inv.id, false)}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-card text-sm font-bold hover:opacity-90 transition cursor-pointer"
                                >
                                    <FiX size={15} /> Отклонить
                                </button>
                            </div>
                        </div>
                    ))}
                </section>
            )}

            <section className="bg-surface/80 backdrop-blur-sm rounded-3xl p-6 border border-card">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    <div>
                        <h2 className="text-xl font-bold">Игроки в сети</h2>
                        <p className="text-xs opacity-75 mt-1">Отправьте вызов любому студенту онлайн.</p>
                    </div>
                    <span className="flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-500/40">
                        <PulseDot color="bg-emerald-400" />
                        Онлайн: {lobby.onlinePlayers.length + 1}
                    </span>
                </div>

                {statusMessage && (
                    <p className="flex items-center gap-2 text-sm text-rose-400 font-semibold mb-4" role="alert">
                        <FiAlertCircle size={16} className="shrink-0" />
                        {statusMessage}
                    </p>
                )}

                {lobby.onlinePlayers.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-bg-main/50 border border-card text-center space-y-2">
                        <FiUsers className="mx-auto text-primary opacity-80" size={34} />
                        <p className="text-sm font-semibold">Сейчас в лобби никого, кроме вас</p>
                        <p className="text-xs opacity-65 max-w-sm mx-auto">
                            Как только другой студент откроет эту игру, он появится здесь.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {lobby.onlinePlayers.map((player) => {
                            const isPending = lobby.outgoingInvites.some((inv) => inv.toId === player.id);
                            return (
                                <div key={player.id} className="p-4 rounded-2xl bg-bg-main/70 border border-card hover:border-primary/50 transition flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <Avatar name={player.name} />
                                        <div className="min-w-0">
                                            <div className="font-bold text-sm truncate">{player.name}</div>
                                            <div className="text-xs opacity-65">Уровень {player.level} • {player.xp} XP</div>
                                        </div>
                                    </div>
                                    {isPending ? (
                                        <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-card text-sm font-bold opacity-75 shrink-0">
                                            <FiClock size={15} /> Ожидание ответа...
                                        </span>
                                    ) : (
                                        <button
                                            onClick={() => handleSendInvite(player.id)}
                                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-bg-main text-sm font-bold hover:bg-secondary transition cursor-pointer shrink-0"
                                        >
                                            <GiCrossedSwords size={16} /> Пригласить
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}