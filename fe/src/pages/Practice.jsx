import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { setsService, vocabService, gamesService } from '../services/api';
import SRSModal from '../components/SRSModal';
import '../styles/PracticeFilters.css';

const SESSION_TRACK_KEY = 'practice_session_track';

function Practice() {
    const navigate = useNavigate();
    const [vocabularySets, setVocabularySets] = useState([]);
    const [selectedSetId, setSelectedSetId] = useState('all');
    const [masteryFilter, setMasteryFilter] = useState('all');
    const [orderFilter, setOrderFilter] = useState('random');
    const [limitFilter, setLimitFilter] = useState(20);
    const [wordCount, setWordCount] = useState(0);
    const [gameHistory, setGameHistory] = useState([]);
    const [isSRSModalOpen, setIsSRSModalOpen] = useState(false);
    const [sessionFeedback, setSessionFeedback] = useState(null);

    const games = [
        {
            id: 'flashcard',
            name: 'Flashcard',
            description: 'Lật thẻ học từ vựng',
            icon: '☰',
            gradient: 'linear-gradient(135deg, #8b7aeb 0%, #9d8df1 100%)',
            points: '+5',
            energyLabel: 'Nhẹ',
            microFeedback: '✔️ Bạn vừa luyện phản xạ nhận diện',
            path: '/games/all/flashcard'
        },
        {
            id: 'quiz',
            name: 'Trắc nghiệm',
            description: 'Chọn đáp án đúng',
            icon: '✓',
            gradient: 'linear-gradient(135deg, #ffa726 0%, #ffb74d 100%)',
            points: '+10',
            energyLabel: 'Nhanh',
            microFeedback: '✔️ Bạn vừa luyện phản xạ nhận diện',
            path: '/games/all/quiz'
        },
        {
            id: 'matching',
            name: 'Nối từ với nghĩa',
            description: 'Ghép đôi từ và nghĩa',
            icon: '⊞',
            gradient: 'linear-gradient(135deg, #42a5f5 0%, #64b5f6 100%)',
            points: '+15',
            energyLabel: 'Tập trung',
            microFeedback: '✔️ Bạn vừa luyện phản xạ nhận diện',
            path: '/games/all/matching'
        },
        {
            id: 'typing',
            name: 'Gõ từ vựng',
            description: 'Nhập từ để học nghĩa',
            icon: 'T',
            gradient: 'linear-gradient(135deg, #66bb6a 0%, #81c784 100%)',
            points: '+10',
            energyLabel: 'Chủ động',
            microFeedback: '✔️ Bạn vừa luyện khả năng recall',
            path: '/games/all/typing'
        },
        {
            id: 'listening',
            name: 'Nghe viết',
            description: 'Nghe phát âm và viết lại',
            icon: '🎧',
            gradient: 'linear-gradient(135deg, #26c6da 0%, #4dd0e1 100%)',
            points: '+15',
            energyLabel: 'Thử thách',
            microFeedback: '✔️ Bạn vừa luyện khả năng recall',
            path: '/games/all/listening'
        },
        {
            id: 'mixed',
            name: 'Tổng hợp',
            description: 'Kết hợp các nghệ...',
            icon: '✦',
            gradient: 'linear-gradient(135deg, #ec407a 0%, #f48fb1 100%)',
            points: '+20',
            energyLabel: 'Toàn diện',
            microFeedback: '✔️ Bạn vừa luyện phản xạ nhận diện và khả năng recall',
            isHot: true,
            path: '/games/all/mixed'
        }
    ];

    useEffect(() => {
        loadVocabularySets();
        loadGameHistory();
    }, []);

    useEffect(() => {
        loadWordCount();
    }, [selectedSetId, masteryFilter]);

    const loadVocabularySets = async () => {
        try {
            const response = await setsService.getAll();
            setVocabularySets(response.data);
        } catch (error) {
            console.error('Error loading vocabulary sets:', error);
        }
    };

    const loadWordCount = async () => {
        try {
            const response = await vocabService.getFilteredCount(
                selectedSetId,
                masteryFilter
            );
            setWordCount(response.data.count);
        } catch (error) {
            console.error('Error loading word count:', error);
        }
    };

    const loadGameHistory = async () => {
        try {
            const response = await gamesService.getRecentHistory();
            const history = Array.isArray(response.data) ? response.data : [];
            setGameHistory(history);
            detectCompletedSession(history);
        } catch (error) {
            console.error('Error loading game history:', error);
        }
    };

    const detectCompletedSession = (history) => {
        const trackedRaw = sessionStorage.getItem(SESSION_TRACK_KEY);
        if (!trackedRaw) return;

        try {
            const tracked = JSON.parse(trackedRaw);
            const startedAt = new Date(tracked?.startedAt).getTime();
            if (!tracked?.gameId || Number.isNaN(startedAt)) {
                sessionStorage.removeItem(SESSION_TRACK_KEY);
                return;
            }

            const matched = history.find((item) => {
                if (item.gameType !== tracked.gameId) return false;
                const playedAt = new Date(item.playedAt).getTime();
                return !Number.isNaN(playedAt) && playedAt >= (startedAt - 2000);
            });

            if (!matched) return;

            const gameInfo = games.find(g => g.id === tracked.gameId);
            if (!gameInfo) return;

            setSessionFeedback({
                modeName: gameInfo.name,
                microFeedback: gameInfo.microFeedback
            });
            sessionStorage.removeItem(SESSION_TRACK_KEY);
        } catch (error) {
            sessionStorage.removeItem(SESSION_TRACK_KEY);
        }
    };

    const getGamePath = (gameId) => {
        const pathSetId = selectedSetId !== 'all' ? selectedSetId : 'all';
        const params = new URLSearchParams();
        if (masteryFilter !== 'all') params.set('mastery', masteryFilter);
        if (orderFilter) params.set('order', orderFilter);
        if (limitFilter) params.set('limit', limitFilter);

        return `/games/${pathSetId}/${gameId}${params.toString() ? '?' + params.toString() : ''}`;
    };

    const trackSessionStart = (gameId) => {
        const tracked = {
            gameId,
            startedAt: new Date().toISOString(),
            limit: limitFilter
        };
        sessionStorage.setItem(SESSION_TRACK_KEY, JSON.stringify(tracked));
    };

    const formatDate = (date) => {
        const d = new Date(date);
        return `${d.toLocaleDateString('vi-VN')} - ${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
    };

    const sessionWordText = limitFilter === 0 ? `${wordCount} từ` : `${limitFilter} từ`;

    return (
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '30px 20px' }}>
            {/* Header */}
            <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#374151', marginBottom: '24px' }}>
                Game phản xạ
            </h1>



            {/* Filters - New Redesign */}
            <div className="filter-grid">
                {/* 1. Bộ từ vựng */}
                <div className="filter-card">
                    <label className="filter-label">Bộ từ vựng</label>
                    <select
                        className="filter-select"
                        value={selectedSetId}
                        onChange={(e) => setSelectedSetId(e.target.value)}
                    >
                        <option value="all">Tất cả bộ từ</option>
                        {vocabularySets.map(set => (
                            <option key={set.id} value={set.id}>{set.name}</option>
                        ))}
                    </select>
                </div>

                {/* 2. Bộ lọc */}
                <div className="filter-card">
                    <label className="filter-label">Bộ lọc</label>
                    <select
                        className="filter-select"
                        value={masteryFilter}
                        onChange={(e) => setMasteryFilter(e.target.value)}
                    >
                        <option value="all">Tất cả</option>
                        <option value="not-mastered">Chưa thuộc</option>
                        <option value="mastered">Đã thuộc</option>
                    </select>
                </div>

                {/* 3. Thứ tự */}
                <div className="filter-card">
                    <label className="filter-label">Thứ tự</label>
                    <select
                        className="filter-select"
                        value={orderFilter}
                        onChange={(e) => setOrderFilter(e.target.value)}
                    >
                        <option value="random">Ngẫu nhiên</option>
                        <option value="newest">Từ mới → cũ</option>
                        <option value="oldest">Từ cũ → mới</option>
                    </select>
                </div>

                {/* 4. Số lượng */}
                <div className="filter-card">
                    <label className="filter-label">Số lượng</label>
                    <select
                        className="filter-select"
                        value={limitFilter}
                        onChange={(e) => setLimitFilter(Number(e.target.value))}
                    >
                        <option value={5}>5 từ</option>
                        <option value={10}>10 từ</option>
                        <option value={20}>20 từ</option>
                        <option value={50}>50 từ</option>
                        <option value={0}>Tất cả</option>
                    </select>
                </div>
            </div>

            <div className="session-progress-note">
                Phiên luyện này: <strong>{sessionWordText}</strong>
            </div>

            {/* Choose Game Status Bar */}
            <div className="game-status-bar">
                <div className="status-left">
                    <div className="practice-intro">
                        <div className="practice-intro-title">Chọn cách bạn muốn luyện hôm nay</div>
                        <div className="practice-intro-subtitle">Bắt đầu bằng cách phù hợp với bạn</div>
                    </div>
                </div>
                <div className="status-right">
                    <span className="status-badge badge-ready" title="Số từ sẵn sàng ôn tập">
                        ⚡ {wordCount} từ sẵn sàng
                    </span>
                </div>
            </div>

            {/* Game Cards - Horizontal Layout */}
            <div style={{
                display: 'flex',
                gap: '16px',
                marginBottom: '32px',
                overflowX: 'auto',
                paddingBottom: '8px'
            }}>
                {games.map(game => (
                    <Link
                        key={game.id}
                        to={getGamePath(game.id)}
                        onClick={() => trackSessionStart(game.id)}
                        style={{
                            position: 'relative',
                            minWidth: '180px',
                            flex: '1',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '28px 20px',
                            background: game.gradient,
                            border: 'none',
                            borderRadius: '24px',
                            textDecoration: 'none',
                            cursor: 'pointer',
                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                            overflow: 'hidden'
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-6px)';
                            e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.18)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                        }}
                    >
                        {/* HOT Badge */}
                        {game.isHot && (
                            <div style={{
                                position: 'absolute',
                                top: '8px',
                                right: '8px',
                                padding: '4px 10px',
                                background: 'rgba(255, 59, 48, 0.95)',
                                color: 'white',
                                fontSize: '11px',
                                fontWeight: '800',
                                borderRadius: '12px',
                                letterSpacing: '0.5px'
                            }}>
                                HOT 🔥
                            </div>
                        )}
                        <div className="mode-energy-badge">{game.energyLabel}</div>

                        {/* Icon */}
                        <div style={{
                            width: '56px',
                            height: '56px',
                            borderRadius: '16px',
                            background: 'rgba(255, 255, 255, 0.25)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '28px',
                            fontWeight: '700',
                            color: 'white',
                            marginBottom: '12px',
                            border: '2px solid rgba(255, 255, 255, 0.3)'
                        }}>
                            {game.icon}
                        </div>

                        {/* Title */}
                        <h3 style={{
                            fontSize: '16px',
                            fontWeight: '700',
                            color: 'white',
                            marginBottom: '6px',
                            textAlign: 'center',
                            textShadow: '0 1px 3px rgba(0,0,0,0.15)'
                        }}>
                            {game.name}
                        </h3>

                        {/* Description */}
                        <p style={{
                            fontSize: '13px',
                            color: 'rgba(255, 255, 255, 0.85)',
                            margin: '0 0 12px',
                            textAlign: 'center',
                            lineHeight: '1.3'
                        }}>
                            {game.description}
                        </p>

                        {/* Points Badge */}
                        <div style={{
                            padding: '6px 16px',
                            background: 'rgba(255, 255, 255, 0.95)',
                            borderRadius: '20px',
                            fontSize: '13px',
                            fontWeight: '800',
                            color: game.gradient.includes('#8b7aeb') ? '#8b7aeb' :
                                game.gradient.includes('#ffa726') ? '#ffa726' :
                                    game.gradient.includes('#42a5f5') ? '#42a5f5' :
                                        game.gradient.includes('#66bb6a') ? '#66bb6a' :
                                            game.gradient.includes('#26c6da') ? '#26c6da' : '#ec407a',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.12)'
                        }}>
                            {game.points} điểm
                        </div>
                        <div style={{
                            marginTop: '8px',
                            padding: '4px 12px',
                            background: 'rgba(255, 215, 0, 0.25)',
                            borderRadius: '12px',
                            fontSize: '11px',
                            fontWeight: '800',
                            color: '#fff',
                            border: '1px solid rgba(255, 215, 0, 0.5)',
                        }}>
                            🏆 +EXP Đấu Hạng
                        </div>
                    </Link>
                ))}</div>

            {sessionFeedback && (
                <div className="session-feedback-card">
                    <p className="session-feedback-step">Bạn đã luyện xong 1 cách tiếp cận</p>
                    <p className="session-feedback-main">{sessionFeedback.microFeedback}</p>
                    <p className="session-feedback-next">Bạn có thể thử cách luyện khác</p>
                </div>
            )}

            {/* SRS Banner */}
            <div style={{
                background: 'linear-gradient(135deg, #d946ef 0%, #ec4899 50%, #f472b6 100%)',
                padding: '28px 36px',
                borderRadius: '24px',
                margin: '40px 0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '20px',
                boxShadow: '0 8px 24px rgba(217, 70, 239, 0.25)'
            }}>
                <div style={{ flex: 1 }}>
                    <h3 style={{
                        fontSize: '20px',
                        fontWeight: '800',
                        color: 'white',
                        marginBottom: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}>
                        🧠 Ôn lại để nhớ lâu hơn
                    </h3>
                    <p style={{
                        fontSize: '14px',
                        color: 'rgba(255,255,255,0.95)',
                        margin: 0,
                        lineHeight: '1.5'
                    }}>
                        Khi bạn muốn giảm quên, hãy dành một nhịp ôn nhẹ để giữ từ ở lại lâu hơn.
                        <span style={{ display: 'block', marginTop: '6px', fontWeight: '700' }}>🏆 Mỗi từ đúng = +10 EXP Đấu Hạng</span>
                    </p>
                </div>
                <button
                    onClick={() => setIsSRSModalOpen(true)}
                    style={{
                        padding: '14px 32px',
                        background: 'white',
                        color: '#d946ef',
                        border: 'none',
                        borderRadius: '16px',
                        fontSize: '15px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                        whiteSpace: 'nowrap'
                    }}
                    onMouseEnter={(e) => {
                        e.target.style.transform = 'scale(1.05)';
                        e.target.style.boxShadow = '0 6px 16px rgba(0,0,0,0.2)';
                    }}
                    onMouseLeave={(e) => {
                        e.target.style.transform = 'scale(1)';
                        e.target.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                    }}
                >
                    ▶ Mở nhịp ôn nhẹ
                </button>
            </div>

            {/* Practice History */}
            {gameHistory.length > 0 && (
                <div style={{ marginTop: '48px' }}>
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '20px'
                    }}>
                        <h2 style={{
                            fontSize: '20px',
                            fontWeight: '800',
                            color: '#374151',
                            margin: 0,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                        }}>
                            <span style={{ fontSize: '22px' }}>📊</span>
                            Lịch sử đấu
                        </h2>
                        <a href="#" style={{
                            fontSize: '14px',
                            color: '#60a5fa',
                            textDecoration: 'none',
                            fontWeight: '600'
                        }}>
                            Xem thông kê →
                        </a>
                    </div>

                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                    }}>
                        {gameHistory.slice(0, 5).map((history, idx) => {
                            const percentage = history.totalCount > 0
                                ? Math.round((history.correctCount / history.totalCount) * 100)
                                : 0;
                            const gameInfo = games.find(g => g.id === history.gameType) || games[0];
                            const score = history.score || (percentage * 10); // Fallback score calculation

                            return (
                                <div
                                    key={idx}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        padding: '18px 20px',
                                        background: 'white',
                                        border: '2px solid #f3f4f6',
                                        borderRadius: '16px',
                                        gap: '16px',
                                        transition: 'all 0.2s'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.borderColor = '#e5e7eb';
                                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.borderColor = '#f3f4f6';
                                        e.currentTarget.style.boxShadow = 'none';
                                    }}
                                >
                                    {/* Icon */}
                                    <div style={{
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '12px',
                                        background: gameInfo.gradient || '#f3f4f6',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '20px',
                                        fontWeight: '700',
                                        color: 'white',
                                        flexShrink: 0
                                    }}>
                                        {gameInfo.icon}
                                    </div>

                                    {/* Info */}
                                    <div style={{ flex: 1 }}>
                                        <div style={{
                                            fontSize: '15px',
                                            fontWeight: '700',
                                            color: '#374151',
                                            marginBottom: '4px'
                                        }}>
                                            {gameInfo.name}
                                        </div>
                                        <div style={{
                                            fontSize: '12px',
                                            color: '#9ca3af'
                                        }}>
                                            {formatDate(history.playedAt)}
                                        </div>
                                    </div>

                                    {/* Stats */}
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '12px'
                                    }}>
                                        {/* Accuracy */}
                                        <div style={{
                                            fontSize: '14px',
                                            fontWeight: '700',
                                            color: percentage >= 80 ? '#10b981' : percentage >= 50 ? '#f59e0b' : '#ef4444'
                                        }}>
                                            Độ chính xác: {percentage}%
                                        </div>

                                        {/* Score */}
                                        <div style={{
                                            padding: '6px 12px',
                                            background: '#fef3c7',
                                            borderRadius: '12px',
                                            fontSize: '13px',
                                            fontWeight: '700',
                                            color: '#d97706'
                                        }}>
                                            {Math.round(score)} điểm
                                        </div>
                                    </div>

                                    {/* Play Again Button */}
                                    <button
                                        onClick={() => navigate(getGamePath(history.gameType))}
                                        style={{
                                            padding: '10px 20px',
                                            background: gameInfo.gradient || '#e5e7eb',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '12px',
                                            fontSize: '13px',
                                            fontWeight: '700',
                                            cursor: 'pointer',
                                            transition: 'transform 0.2s',
                                            boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                                        }}
                                        onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
                                        onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                                    >
                                        Đấu
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* SRS Modal */}
            <SRSModal
                isOpen={isSRSModalOpen}
                onClose={() => setIsSRSModalOpen(false)}
                vocabularySets={vocabularySets}
            />
        </div>
    );
}

export default Practice;


