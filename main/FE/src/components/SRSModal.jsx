import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { vocabService } from '../services/api';
import SRSSettingsModal from './SRSSettingsModal';
import './SRSModal.css';

function SRSModal({ isOpen, onClose, vocabularySets }) {
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [vocabList, setVocabList] = useState([]);
    const [selectedSet, setSelectedSet] = useState('all');
    const [selectedLevel, setSelectedLevel] = useState('all');
    const [wordLimit, setWordLimit] = useState(20);
    const [loading, setLoading] = useState(true);
    const [showInfo, setShowInfo] = useState(false);
    const [page, setPage] = useState(1);
    const [showSettings, setShowSettings] = useState(false);
    const [gameSettings, setGameSettings] = useState(() => {
        const saved = localStorage.getItem('srsGameSettings');
        return saved ? JSON.parse(saved) : {
            '0-1': 'quiz',
            '1-2': 'quiz',
            '2-3': 'typing',
            '3-4': 'typing',
            '4-5': 'typing'
        };
    });

    useEffect(() => {
        if (isOpen) {
            fetchData();
        }
    }, [isOpen, selectedSet, selectedLevel]);

    const fetchData = async () => {
        setLoading(true);
        try {
            // Fetch SRS stats
            const statsRes = await vocabService.getSrsStats(selectedSet === 'all' ? undefined : selectedSet);
            setStats(statsRes.data);

            // Fetch vocabulary list
            const listRes = await vocabService.getSrsList(
                selectedSet === 'all' ? undefined : selectedSet,
                selectedLevel === 'all' ? undefined : selectedLevel
            );
            setVocabList(listRes.data);
        } catch (error) {
            console.error('Error fetching SRS data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleStartReview = () => {
        // Save settings to localStorage for SRS review to read
        localStorage.setItem('srsGameSettings', JSON.stringify(gameSettings));

        // Navigate to SRS review page
        const params = new URLSearchParams();
        if (selectedSet !== 'all') params.set('setId', selectedSet);
        if (wordLimit) params.set('limit', wordLimit);
        // If no due words, enable early review mode
        if (stats?.dueCount === 0) params.set('earlyReview', 'true');
        navigate(`/srs-review${params.toString() ? '?' + params.toString() : ''}`);
        onClose();
    };

    const handleSaveSettings = (newSettings) => {
        setGameSettings(newSettings);
        localStorage.setItem('srsGameSettings', JSON.stringify(newSettings));
    };

    const getDaysRemaining = (nextReviewDate) => {
        if (!nextReviewDate) return 'Ôn ngay';

        const now = new Date();
        const reviewDate = new Date(nextReviewDate);

        if (reviewDate <= now) return 'Ôn ngay';

        const diffTime = reviewDate - now;
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        const diffHours = Math.floor((diffTime % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

        return `${diffDays} ngày ${diffHours} giờ`;
    };

    const getLevelColor = (level) => {
        const colors = {
            0: '#94a3b8',
            1: '#fb923c',
            2: '#fbbf24',
            3: '#4ade80',
            4: '#3b82f6',
            5: '#a855f7'
        };
        return colors[level] || colors[0];
    };

    if (!isOpen) return null;

    return (
        <div className="srs-modal-overlay" onClick={onClose}>
            <div className="srs-modal" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="srs-header">
                    <div className="srs-header-left">
                        <span className="srs-icon-refresh">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M4 12C4 16.4183 7.58172 20 12 20C14.1502 20 16.1022 19.1517 17.5677 17.75" stroke="#ff4b4b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M20 12C20 7.58172 16.4183 4 12 4C9.84982 4 7.89777 4.84826 6.43229 6.25" stroke="#ff4b4b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M17.5677 17.75V14.75" stroke="#ff4b4b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M17.5677 17.75H14.5677" stroke="#ff4b4b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M6.43229 6.25V9.25" stroke="#ff4b4b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M6.43229 6.25H9.43229" stroke="#ff4b4b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </span>
                        <h2 className="srs-title">Tổng quan SRS</h2>
                        <span className="srs-info-icon" onClick={() => setShowInfo(!showInfo)} title="Thông tin SRS">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1cb0f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10"></circle>
                                <line x1="12" y1="16" x2="12" y2="12"></line>
                                <line x1="12" y1="8" x2="12.01" y2="8"></line>
                            </svg>
                        </span>
                    </div>
                    <div className="srs-header-right">
                        <button className="srs-settings-btn" onClick={() => setShowSettings(true)}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1cb0f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="3"></circle>
                                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                            </svg>
                        </button>
                        <button className="srs-close-btn" onClick={onClose}>✕</button>
                    </div>
                </div>

                {loading ? (
                    <div className="srs-loading">Đang tải...</div>
                ) : (
                    <>
                        {/* Scrollable Content Area */}
                        <div className="srs-scroll-content">
                            {/* Level Distribution Chart */}
                            <div className="srs-chart-section">
                                <h3 className="srs-section-title">PHÂN BỐ TỪ VỰNG THEO CẤP ĐỘ</h3>
                                <div className="srs-chart">
                                    {[0, 1, 2, 3, 4, 5].map(level => {
                                        const count = stats?.distribution?.[level] || 0;
                                        const maxCount = Math.max(...Object.values(stats?.distribution || {}), 1);
                                        const height = (count / maxCount) * 100;

                                        return (
                                            <div key={level} className="chart-bar-wrapper">
                                                <div className="chart-bar-count">{count}</div>
                                                <div className="chart-bar-container">
                                                    <div
                                                        className="chart-bar"
                                                        style={{
                                                            height: `${height}%`,
                                                            background: getLevelColor(level)
                                                        }}
                                                    ></div>
                                                </div>
                                                <div className="chart-bar-label">Lvl {level}</div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Vocabulary Table */}
                            <div className="srs-table-section">
                                <div className="srs-table-header">
                                    <h3 className="srs-section-title">
                                        Danh sách từ đang học ({vocabList.length})
                                    </h3>
                                    <div className="srs-filters">
                                        <select
                                            className="srs-filter-select"
                                            value={selectedSet}
                                            onChange={(e) => { setSelectedSet(e.target.value); setPage(1); }}
                                        >
                                            <option value="all">Tất cả bộ từ</option>
                                            {vocabularySets.map(set => (
                                                <option key={set.id} value={set.id}>{set.name}</option>
                                            ))}
                                        </select>
                                        <select
                                            className="srs-filter-select"
                                            value={selectedLevel}
                                            onChange={(e) => { setSelectedLevel(e.target.value); setPage(1); }}
                                        >
                                            <option value="all">Tất cả Level</option>
                                            {[0, 1, 2, 3, 4, 5].map(level => (
                                                <option key={level} value={level}>Level {level}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="srs-table-container">
                                    <table className="srs-table">
                                        <thead>
                                            <tr>
                                                <th>TỪ VỰNG</th>
                                                <th>NGHĨA</th>
                                                <th>MỨC ĐỘ</th>
                                                <th>ÔN TẬP</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {vocabList.slice((page - 1) * 20, page * 20).map((vocab) => {
                                                const daysText = getDaysRemaining(vocab.nextReviewDate);
                                                const isDue = daysText === 'Ôn ngay';

                                                return (
                                                    <tr key={vocab.id}>
                                                        <td className="vocab-word">{vocab.word}</td>
                                                        <td className="vocab-meaning">{vocab.meaning}</td>
                                                        <td>
                                                            <span
                                                                className="level-badge"
                                                                style={{
                                                                    background: getLevelColor(vocab.memoryLevel || 0),
                                                                    color: 'white'
                                                                }}
                                                            >
                                                                LEVEL {vocab.memoryLevel || 0}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className={`review-badge ${isDue ? 'due' : 'pending'}`}>
                                                                {daysText}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                                {vocabList.length > 20 && (
                                    <div className="srs-pagination">
                                        <button
                                            className="page-btn"
                                            disabled={page === 1}
                                            onClick={() => setPage(p => p - 1)}
                                        >
                                            Previous
                                        </button>
                                        <span className="page-info">
                                            Trang {page} / {Math.ceil(vocabList.length / 20)}
                                        </span>
                                        <button
                                            className="page-btn"
                                            disabled={page * 20 >= vocabList.length}
                                            onClick={() => setPage(p => p + 1)}
                                        >
                                            Next
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Bottom Info Bar */}
                        <div className="srs-bottom-bar">
                            <div className="srs-stats-row">
                                <div className="srs-stat-item">
                                    <span className="stat-icon">{stats?.dueCount > 0 ? '🔥' : '💪'}</span>
                                    {stats?.dueCount > 0 ? (
                                        <>
                                            <span className="stat-label">ĐẾN HẠN:</span>
                                            <span className="stat-value">{stats.dueCount} TỪ</span>
                                        </>
                                    ) : (
                                        <span className="stat-label" style={{ color: '#10b981' }}>
                                            Chưa có từ đến hạn · Bạn có thể ôn trước nếu muốn 💪
                                        </span>
                                    )}
                                </div>
                                <div className="srs-stat-item">
                                    <span className="stat-icon">📚</span>
                                    <span className="stat-label">LEVEL 0:</span>
                                    <span className="stat-value">{stats?.level0Count || 0} TỪ</span>
                                </div>
                                <div className="srs-stat-item">
                                    <span className="stat-label">Tổng:</span>
                                    <span className="stat-value">{stats?.totalSrsWords || 0} từ đã học</span>
                                </div>
                            </div>

                            <div className="srs-action-row">
                                <div className="srs-options">
                                    <label className="srs-option-label">
                                        Ôn theo:
                                        <select
                                            className="srs-filter-select srs-bottom-select"
                                            value={selectedSet}
                                            onChange={(e) => { setSelectedSet(e.target.value); setPage(1); }}
                                        >
                                            <option value="all">Tất cả bộ từ</option>
                                            {vocabularySets.map(set => (
                                                <option key={set.id} value={set.id}>{set.name}</option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="srs-option-label">
                                        Số từ:
                                        <input
                                            type="number"
                                            className="srs-number-input"
                                            value={wordLimit}
                                            onChange={(e) => setWordLimit(Number(e.target.value))}
                                            min="1"
                                            max="100"
                                        />
                                    </label>
                                </div>
                                <button className="srs-start-btn" onClick={handleStartReview}>
                                    {stats?.dueCount > 0
                                        ? `▶ Ôn tập (${wordLimit} từ)`
                                        : `💪 Ôn sớm (${wordLimit} từ)`
                                    }
                                </button>
                            </div>
                        </div>

                        {/* Info Popover */}
                        {showInfo && (
                            <div className="srs-info-popover">
                                <div className="srs-info-header">
                                    <h3>Hệ thống Lặp lại Ngắt quãng (SRS)</h3>
                                    <button className="srs-info-close" onClick={() => setShowInfo(false)}>✕</button>
                                </div>
                                <div className="srs-info-content">
                                    <p className="srs-desc">
                                        <strong>SRS</strong> (Spaced Repetition System) là phương pháp học dựa trên khoa học về trí nhớ, giúp bạn ghi nhớ từ vựng lâu dài bằng cách ôn tập đúng thời điểm sắp quên.
                                    </p>

                                    <div className="srs-info-section">
                                        <h4>📈 Cách hoạt động:</h4>
                                        <ul className="srs-info-list">
                                            <li>• Trả lời đúng → Tăng cấp, ôn lại sau lâu hơn</li>
                                            <li>• Trả lời sai → Reset về Lvl 0, ôn lại ngay</li>
                                        </ul>
                                    </div>

                                    <div className="srs-info-section">
                                        <h4>⏰ Lịch ôn theo cấp độ:</h4>
                                        <ul className="srs-level-list">
                                            <li><span className="lvl-dot lvl0"></span> Lvl 0: Ôn ngay (từ mới/sai)</li>
                                            <li><span className="lvl-dot lvl1"></span> Lvl 1: Sau 1 ngày</li>
                                            <li><span className="lvl-dot lvl2"></span> Lvl 2: Sau 3 ngày</li>
                                            <li><span className="lvl-dot lvl3"></span> Lvl 3: Sau 7 ngày (1 tuần)</li>
                                            <li><span className="lvl-dot lvl4"></span> Lvl 4: Sau 14 ngày (2 tuần)</li>
                                            <li><span className="lvl-dot lvl5"></span> Lvl 5: Sau 30 ngày (đã thuộc!)</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Settings Modal */}
                        <SRSSettingsModal
                            isOpen={showSettings}
                            onClose={() => setShowSettings(false)}
                            settings={gameSettings}
                            onSave={handleSaveSettings}
                        />
                    </>
                )}
            </div>
        </div>
    );
}

export default SRSModal;
