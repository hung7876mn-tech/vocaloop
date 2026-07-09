import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './GameSelect.css';
import mascotHappy from '../assets/mascot_happy.png';

// Game Configuration
const GAMES = [
    {
        id: 'flashcard',
        title: 'Flashcard',
        desc: 'Lật thẻ để học từ vựng và xem ví dụ minh họa.',
        icon: '🃏',
        color: '#1cb0f6',
        badge: 'Ôn nhanh',
        bgColor: '#e0f2fe',
        textColor: '#0284c7'
    },
    {
        id: 'quiz',
        title: 'Trắc nghiệm',
        desc: 'Chọn đáp án đúng nhanh nhất để ghi điểm cao.',
        icon: '⚡',
        color: '#ffc800',
        badge: 'Tăng XP',
        bgColor: '#fef9c3',
        textColor: '#ca8a04'
    },
    {
        id: 'matching',
        title: 'Nối từ',
        desc: 'Ghép cặp từ vựng và nghĩa trong thời gian quy định.',
        icon: '🔗',
        color: '#58cc02',
        badge: 'Nhớ sâu',
        bgColor: '#dcfce7',
        textColor: '#16a34a'
    },
    {
        id: 'typing',
        title: 'Gõ từ',
        desc: 'Luyện kỹ năng viết bằng cách gõ lại từ vựng.',
        icon: '⌨️',
        color: '#ff4b4b',
        badge: 'Viết đúng',
        bgColor: '#fee2e2',
        textColor: '#dc2626'
    },
    {
        id: 'listening',
        title: 'Nghe chép',
        desc: 'Nghe phát âm và chọn từ đúng.',
        icon: '🎧',
        color: '#a855f7',
        badge: 'Luyện nghe',
        bgColor: '#f3e8ff',
        textColor: '#9333ea'
    },
    {
        id: 'mixed',
        title: 'Tổng hợp',
        desc: 'Thử thách với tất cả các chế độ chơi ngẫu nhiên.',
        icon: '🔥',
        color: '#f97316',
        badge: 'Thử thách',
        bgColor: '#ffedd5',
        textColor: '#ea580c'
    }
];

// Mock Daily Missions (Since backend support is pending)
const INITIAL_MISSIONS = [
    { id: 1, text: 'Hoàn thành 1 Flashcard', xp: 50, completed: false, gameId: 'flashcard' },
    { id: 2, text: 'Chơi 1 ván Nối từ', xp: 50, completed: false, gameId: 'matching' },
    { id: 3, text: 'Ôn tập SRS Review', xp: 100, completed: false, gameId: 'srs' }
];

function GameSelect() {
    const { setId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [suggestion, setSuggestion] = useState(null);
    const [missions, setMissions] = useState(INITIAL_MISSIONS);

    // AI Logic Simulation
    useEffect(() => {
        // Randomly suggest a game based on simple heuristics (simulated)
        const hour = new Date().getHours();
        let suggestId = 'mixed';
        let reason = '🔥 Đang hot';
        let subtext = 'Thử thách tổng hợp';

        if (hour < 10) {
            suggestId = 'flashcard';
            reason = '☀️ Khởi động ngày mới';
            subtext = 'Ôn nhẹ nhàng 5 phút';
        } else if (hour > 20) {
            suggestId = 'listening';
            reason = '🌙 Thư giãn cuối ngày';
            subtext = 'Luyện nghe trước khi ngủ';
        } else {
            suggestId = 'quiz';
            reason = '⚡ Kiếm XP nhanh';
            subtext = 'Đua top ngay!';
        }

        const game = GAMES.find(g => g.id === suggestId);
        setSuggestion({
            ...game,
            reason,
            subtext
        });
    }, []);

    const handleMissionClick = (gameId) => {
        // Optimistic update for demo purposes
        setMissions(prev => prev.map(m =>
            m.gameId === gameId ? { ...m, completed: true } : m
        ));
    };

    return (
        <div className="hub-container">
            {/* --- HEADER --- */}
            <div className="hub-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <button onClick={() => navigate(`/sets`)} className="btn" style={{ background: 'white', color: '#555', border: '2px solid #e5e5e5', padding: '8px 16px' }}>
                        ← Trở về
                    </button>
                    <div>
                        <h1 className="hub-title">
                            Trung tâm luyện tập
                        </h1>
                        <p className="hub-subtitle">Hôm nay bạn muốn luyện kỹ năng gì?</p>
                    </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: '800', color: '#58cc02', fontSize: '18px' }}>
                        {user?.coins || 0} 🪙
                    </div>
                    <div style={{ fontSize: '12px', color: '#777', fontWeight: 'bold' }}>
                        Streak: {user?.streak || 0} 🔥
                    </div>
                </div>
            </div>

            {/* --- AI SUGGESTION --- */}
            {suggestion && (
                <div className="suggestion-banner">
                    <div className="suggestion-icon">{suggestion.icon}</div>
                    <div className="suggestion-content">
                        <div className="suggestion-label">{suggestion.reason}</div>
                        <div className="suggestion-text">
                            Gợi ý: Chơi <span style={{ color: suggestion.color }}>{suggestion.title}</span> - {suggestion.subtext}
                        </div>
                    </div>
                    <Link
                        to={`/games/${setId}/${suggestion.id}`}
                        className="suggestion-action-btn"
                        style={{ background: suggestion.color, boxShadow: `0 4px 0 ${suggestion.textColor}` }}
                    >
                        Chơi ngay
                    </Link>
                </div>
            )}

            {/* --- SRS ACTION BLOCK --- */}
            <div className="srs-action-block">
                <div className="srs-info">
                    <h3>🧠 SRS Smart Review</h3>
                    <div className="srs-stats">
                        <span className="srs-stat-item">12 từ sắp quên</span>
                        <span className="srs-stat-item">5 từ cần ôn gấp</span>
                    </div>
                </div>
                <button
                    onClick={() => navigate('/srs-review')}
                    className="srs-btn"
                >
                    <span>Ôn ngay</span>
                    <span>👉</span>
                </button>
            </div>

            {/* --- GAME GRID --- */}
            <div className="game-grid">
                {GAMES.map(game => (
                    <Link
                        to={`/games/${setId}/${game.id}`}
                        key={game.id}
                        className="game-card"
                        style={{ '--card-color': game.color }}
                        onClick={() => handleMissionClick(game.id)}
                    >
                        <span
                            className="game-badge"
                            style={{
                                '--bg-color': game.bgColor,
                                '--text-color': game.textColor
                            }}
                        >
                            {game.badge}
                        </span>
                        <div className="game-icon">{game.icon}</div>
                        <h3 className="game-title">{game.title}</h3>
                        <p className="game-desc">{game.desc}</p>
                    </Link>
                ))}
            </div>

            {/* --- DAILY MISSIONS --- */}
            <div className="daily-mission-section">
                <div className="mission-header">
                    <h2 style={{ fontSize: '20px', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                        🎯 Nhiệm vụ hôm nay
                    </h2>
                    <span style={{ fontSize: '14px', color: '#10b981', fontWeight: '700', background: '#d1fae5', padding: '4px 12px', borderRadius: '12px' }}>
                        +150 XP tiềm năng
                    </span>
                </div>
                <div className="mission-list">
                    {missions.map(mission => (
                        <div key={mission.id} className={`mission-item ${mission.completed ? 'completed' : ''}`}>
                            <div className="checkbox-circle">
                                {mission.completed && '✓'}
                            </div>
                            <div className="mission-name">
                                {mission.text}
                            </div>
                            <div className="mission-reward">
                                +{mission.xp} XP
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* --- MASCOT BUBBLE --- */}
            <div className="mascot-bubble-container">
                <div className="mascot-bubble">
                    Đừng quên ôn SRS trước khi chơi game nhé! 🧠
                </div>
                <img src={mascotHappy} alt="Ponyo" className="mascot-avatar" />
            </div>
        </div>
    );
}

export default GameSelect;
