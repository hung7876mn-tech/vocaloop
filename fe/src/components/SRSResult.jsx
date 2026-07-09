import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LevelUpModal from './LevelUpModal';
import RankedExpBadge from './RankedExpBadge';
import './SRSResult.css';

function SRSResult({ correctWords, wrongWords, isEarlyReview = false, xpInfo }) {
    const navigate = useNavigate();
    const { refreshUser } = useAuth();
    const [coinsEarned, setCoinsEarned] = useState(0);
    const [rankedExp, setRankedExp] = useState(0);
    const [rankedWeek, setRankedWeek] = useState('');
    const [saved, setSaved] = useState(false);
    const [showLevelUp, setShowLevelUp] = useState(false);

    const total = correctWords.length + wrongWords.length;
    const correctCount = correctWords.length;
    const wrongCount = wrongWords.length;
    const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    useEffect(() => {
        const coins = parseInt(sessionStorage.getItem('srsCoins') || '0', 10);
        setCoinsEarned(coins);
        setRankedExp(parseInt(sessionStorage.getItem('srsRankedExp') || '0', 10));
        setRankedWeek(sessionStorage.getItem('srsRankedWeek') || '');
        refreshUser();

        // Show Level Up Modal if applicable
        if (xpInfo && xpInfo.levelUp) {
            setTimeout(() => setShowLevelUp(true), 1000); // Small delay for effect
        }
    }, [refreshUser, xpInfo]);

    // Get performance title
    const getTitle = () => {
        if (percentage >= 90) return '🏆 Xuất sắc!';
        if (percentage >= 70) return '🎉 Tốt lắm!';
        if (percentage >= 50) return '💪 Cần cố gắng thêm';
        return '📖 Cần ôn tập';
    };

    // Format review interval
    const getReviewInfo = (word, isCorrect) => {
        const currentLevel = word.memoryLevel || 0;
        if (isCorrect) {
            if (isEarlyReview) {
                // Early review: level stays the same
                return { newLevel: currentLevel, direction: '=', reviewText: 'Giữ nguyên' };
            }
            const newLevel = Math.min(currentLevel + 1, 5);
            const intervals = [0, 1, 3, 7, 14, 30];
            const days = intervals[newLevel] || 0;
            const reviewText = days === 0 ? 'Ôn ngay' : days === 1 ? 'Ôn lại: 1 ngày' : `Ôn lại: ${days} ngày`;
            return { newLevel, direction: '↑', reviewText };
        } else {
            return { newLevel: 0, direction: '↓', reviewText: 'Ôn lại: Ôn ngay' };
        }
    };

    const speak = (text) => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        window.speechSynthesis.speak(utterance);
    };

    const handleSaveAndFinish = () => {
        setSaved(true);
        setTimeout(() => navigate('/'), 500);
    };

    // Calculate coins breakdown
    const correctCoins = correctCount * 5;
    const sessionBonus = 10;

    return (
        <div className="srs-res-page">
            <div className="srs-res-wrap">

                {/* === TOP BANNER === */}
                <div className="srs-res-banner">
                    <div className="srs-res-percent-ring">
                        <svg viewBox="0 0 80 80" width="72" height="72">
                            <circle cx="40" cy="40" r="34" fill="none" stroke="#e5e7eb" strokeWidth="7" />
                            <circle
                                cx="40" cy="40" r="34"
                                fill="none"
                                stroke={percentage >= 70 ? '#22c55e' : percentage >= 50 ? '#f59e0b' : '#ef4444'}
                                strokeWidth="7"
                                strokeLinecap="round"
                                strokeDasharray={2 * Math.PI * 34}
                                strokeDashoffset={2 * Math.PI * 34 * (1 - percentage / 100)}
                                style={{ transform: 'rotate(-90deg)', transformOrigin: 'center', transition: 'stroke-dashoffset 1s ease' }}
                            />
                        </svg>
                        <span className="srs-res-percent-text">{percentage}%</span>
                    </div>
                    <div className="srs-res-banner-info">
                        <h2 className="srs-res-banner-title">{getTitle()}</h2>
                        <p className="srs-res-banner-sub">
                            <span className="srs-res-check">✓</span> {correctCount} đúng
                            &nbsp;&nbsp;
                            <span className="srs-res-cross">✕</span> {wrongCount} sai
                        </p>
                    </div>
                    <div className="srs-res-coins-badge">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="9" fill="#FFD700" stroke="#fff" strokeWidth="2" />
                            <path d="M12 7V17M9 9.5H13C14.1046 9.5 15 10.3954 15 11.5C15 12.6046 14.1046 13.5 13 13.5H11C9.89543 13.5 9 14.3954 9 15.5C9 16.6046 9.89543 17.5 11 17.5H15" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                        ~{coinsEarned} COINS
                    </div>
                </div>

                {rankedExp > 0 && (
                    <RankedExpBadge amount={rankedExp} weekKey={rankedWeek} />
                )}

                {/* Early Review Notice */}
                {isEarlyReview && (
                    <div style={{
                        background: 'linear-gradient(135deg, #ecfdf5, #d1fae5)',
                        border: '1px solid #6ee7b7',
                        borderRadius: '12px',
                        padding: '12px 16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        fontSize: '14px',
                        color: '#065f46'
                    }}>
                        <span style={{ fontSize: '18px' }}>💪</span>
                        <span><strong>Ôn sớm:</strong> Trả lời đúng → giữ nguyên level, +xu. Trả lời sai → rớt về Level 0.</span>
                    </div>
                )}

                {/* === TWO COLUMNS: CORRECT / WRONG === */}
                <div className="srs-res-columns">

                    {/* LEFT: Correct Words */}
                    <div className="srs-res-col srs-res-col-correct">
                        <div className="srs-res-col-header correct">
                            <span className="srs-res-col-icon">✅</span>
                            <span>Trả lời đúng ({correctCount})</span>
                            <span className="srs-res-col-sub">Dùng ← công coin</span>
                        </div>
                        <div className="srs-res-col-body">
                            {correctCount === 0 ? (
                                <div className="srs-res-empty">
                                    <span>😔</span>
                                    <p>Không có từ đúng</p>
                                </div>
                            ) : (
                                <>
                                    <div className="srs-res-table-head">
                                        <span className="srs-res-th-word">TỪ VỰNG</span>
                                        <span className="srs-res-th-meaning">NGHĨA</span>
                                        <span className="srs-res-th-level">CẤP ĐỘ SRS</span>
                                    </div>
                                    <div className="srs-res-word-rows">
                                        {correctWords.map((word, idx) => {
                                            const info = getReviewInfo(word, true);
                                            return (
                                                <div key={idx} className="srs-res-word-row correct">
                                                    <div className="srs-res-word-cell">
                                                        <span className="srs-res-status-dot correct">✓</span>
                                                        <span className="srs-res-word-name">{word.word}</span>
                                                        <button className="srs-res-speak-btn" onClick={() => speak(word.word)}>🔊</button>
                                                    </div>
                                                    <div className="srs-res-meaning-cell">
                                                        {word.meaning}
                                                    </div>
                                                    <div className="srs-res-level-cell">
                                                        <span className="srs-res-lv-badge correct">
                                                            LV.{info.newLevel} {info.direction}
                                                        </span>
                                                        <span className="srs-res-review-text">{info.reviewText}</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* RIGHT: Wrong Words */}
                    <div className="srs-res-col srs-res-col-wrong">
                        <div className="srs-res-col-header wrong">
                            <span className="srs-res-col-icon">❌</span>
                            <span>Trả lời sai ({wrongCount})</span>
                            <span className="srs-res-col-sub">Cần ôn lại</span>
                        </div>
                        <div className="srs-res-col-body">
                            {wrongCount === 0 ? (
                                <div className="srs-res-empty">
                                    <span>🎉</span>
                                    <p>Không có từ sai</p>
                                </div>
                            ) : (
                                <>
                                    <div className="srs-res-table-head">
                                        <span className="srs-res-th-word">TỪ VỰNG</span>
                                        <span className="srs-res-th-meaning">NGHĨA</span>
                                        <span className="srs-res-th-level">CẤP ĐỘ SRS</span>
                                    </div>
                                    <div className="srs-res-word-rows">
                                        {wrongWords.map((word, idx) => {
                                            const info = getReviewInfo(word, false);
                                            return (
                                                <div key={idx} className="srs-res-word-row wrong">
                                                    <div className="srs-res-word-cell">
                                                        <span className="srs-res-word-name">{word.word}</span>
                                                        <button className="srs-res-speak-btn" onClick={() => speak(word.word)}>🔊</button>
                                                    </div>
                                                    <div className="srs-res-meaning-cell">
                                                        {word.meaning}
                                                    </div>
                                                    <div className="srs-res-level-cell">
                                                        <span className="srs-res-lv-badge wrong">
                                                            LV.{info.newLevel} {info.direction}
                                                        </span>
                                                        <span className="srs-res-review-text">{info.reviewText}</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* === COINS BREAKDOWN === */}
                <div className="srs-res-coins-bar">
                    <div className="srs-res-coins-left">
                        <span className="srs-res-coins-emoji">💰</span>
                        <span className="srs-res-coins-label">Dự tính coins</span>
                        <span className="srs-res-coins-detail">
                            Hoàn thành: +{sessionBonus} | Perfect: +{correctCoins} | Thuộc mới: +{coinsEarned}/tổng
                        </span>
                    </div>
                    <div className="srs-res-coins-total">+{coinsEarned}</div>
                </div>

                {/* === SAVE BUTTON === */}
                <div className="srs-res-save-area">
                    <button
                        className={`srs-res-save-btn ${saved ? 'saved' : ''}`}
                        onClick={handleSaveAndFinish}
                        disabled={saved}
                    >
                        ✅ 💾 Lưu & Hoàn thành
                    </button>
                </div>
            </div>

            {/* Level Up Modal */}
            <LevelUpModal
                isOpen={showLevelUp}
                onClose={() => setShowLevelUp(false)}
                levelInfo={xpInfo}
            />
        </div>
    );
}

export default SRSResult;
