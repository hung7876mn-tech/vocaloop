import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { gamesService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LevelUpModal from './LevelUpModal';
import RankedExpBadge from './RankedExpBadge';
import { getGamePonyo, triggerPonyoEmotion, triggerPonyoSay, triggerPonyoCelebrate } from '../hooks/usePonyoState';
import './GameResult.css';
import '../styles/Gamification.css';
import '../styles/Ponyo.css';

function GameResult({ correctWords, wrongWords, gameType, setId }) {
    const navigate = useNavigate();
    const { refreshUser } = useAuth();
    const total = correctWords.length + wrongWords.length;
    const percentage = total > 0 ? Math.round((correctWords.length / total) * 100) : 0;

    const [coinResult, setCoinResult] = useState(null);
    const [xpInfo, setXpInfo] = useState(null);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [showCongrats, setShowCongrats] = useState(false);
    const [showLevelUp, setShowLevelUp] = useState(false);

    // Prevent double-save in Strict Mode
    const processedRef = useRef(false);

    useEffect(() => {
        if (!processedRef.current) {
            handleSaveAndComplete();
            processedRef.current = true;

            // Trigger Ponyo mascot reaction
            setTimeout(() => {
                if (percentage >= 80) {
                    triggerPonyoCelebrate();
                    triggerPonyoSay('Xuất sắc quá! Bạn giỏi lắm! 🏆', 5000);
                } else if (percentage >= 50) {
                    triggerPonyoEmotion('happy');
                    triggerPonyoSay('Làm tốt lắm! Cố thêm chút nữa nhé! 💪', 4000);
                } else {
                    triggerPonyoEmotion('wrong');
                    triggerPonyoSay('Đừng nản nhé, mình ôn lại nào! 📖', 4000);
                }
            }, 800);
        }
    }, []);

    const handleSaveAndComplete = async () => {
        setSaving(true);
        try {
            const res = await gamesService.completeGame({
                gameType,
                correctCount: correctWords.length,
                totalCount: total,
            });
            setCoinResult(res.data);
            if (res.data.xpInfo) setXpInfo(res.data.xpInfo);

            setSaved(true);
            await refreshUser();

            // Check for level up
            if (res.data.xpInfo && res.data.xpInfo.levelUp) {
                setTimeout(() => setShowLevelUp(true), 500);
            } else {
                setTimeout(() => setShowCongrats(true), 300);
            }
        } catch (err) {
            console.error('Error completing game:', err);
            setSaved(true);
        } finally {
            setSaving(false);
        }
    };

    // Calculate stroke offset for accuracy ring
    const radius = 36;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;

    const getRingColorClass = (p) => {
        if (p >= 80) return 'excellent';
        if (p >= 50) return 'good';
        return 'poor';
    };

    const speak = (text) => {
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'en-US';
            window.speechSynthesis.speak(utterance);
        }
    };

    if (saving && !saved) {
        return (
            <div className="game-result-overlay">
                <div style={{ textAlign: 'center' }}>
                    <div className="spinner" style={{ margin: '0 auto 20px' }}></div>
                    <h2>Đang lưu kết quả...</h2>
                </div>
            </div>
        );
    }

    return (
        <div className="game-result-overlay">
            <div className="game-result-container">
                {/* === Ponyo Companion === */}
                {(() => {
                    const ponyo = getGamePonyo(percentage);
                    return (
                        <div className={`ponyo-game-result ${ponyo.animation}`}
                            style={{ textAlign: 'center' }}>
                            <img
                                src={ponyo.image}
                                alt={`Ponyo ${ponyo.mood}`}
                                style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.2)' }}
                                title={ponyo.tooltip}
                            />
                        </div>
                    );
                })()}

                {/* === Summary Banner === */}
                <div className="result-summary-banner">
                    <div className="result-accuracy-ring">
                        <svg viewBox="0 0 80 80">
                            <circle className="ring-bg" cx="40" cy="40" r={radius} />
                            <circle
                                className={`ring-fill ${getRingColorClass(percentage)}`}
                                cx="40" cy="40" r={radius}
                                style={{ strokeDasharray: circumference, strokeDashoffset: offset }}
                            />
                        </svg>
                        <div className="result-accuracy-text">{percentage}%</div>
                    </div>

                    <div className="result-summary-info">
                        <div className="result-status">
                            <span className="status-icon">
                                {percentage >= 80 ? '🏆' : percentage >= 50 ? '👍' : '💪'}
                            </span>
                            <span className="status-text">
                                {percentage >= 80 ? 'Tuyệt vời!' : percentage >= 50 ? 'Làm tốt lắm!' : 'Cố gắng lên!'}
                            </span>
                        </div>
                        <div className="result-counts">
                            <span className="correct-count">✓ {correctWords.length} đúng</span>
                            <span className="wrong-count">✕ {wrongWords.length} sai</span>
                        </div>
                    </div>
                </div>

                {/* === Coins & XP Banner === */}
                {coinResult && (
                    <div className="result-coins-banner">
                        <div className="coins-info">
                            <div className="coins-label">TỔNG PHẦN THƯỞNG</div>
                            <div className="coins-breakdown">
                                <span>Hoàn thành: +{coinResult.breakdown.completion}</span>
                                {coinResult.breakdown.perfect > 0 && <span> • Perfect: +{coinResult.breakdown.perfect}</span>}
                                {coinResult.breakdown.perWord > 0 && <span> • Từ đúng: +{coinResult.breakdown.perWord}</span>}
                            </div>
                        </div>
                        <div className="result-coins-badge">
                            <div className="coins-value">+{coinResult.coinsEarned} 🪙</div>
                            {coinResult.xpEarned > 0 && (
                                <div style={{ fontSize: '18px', fontWeight: '800', color: '#7e22ce', marginLeft: '10px' }}>
                                    +{coinResult.xpEarned} XP
                                </div>
                            )}
                        </div>
                        {coinResult.rankedExpAwarded > 0 && (
                            <RankedExpBadge
                                amount={coinResult.rankedExpAwarded}
                                weekKey={coinResult.rankedWeekKey}
                            />
                        )}
                    </div>
                )}

                {/* === Word Lists === */}
                <div className="result-columns">
                    {/* Correct List */}
                    <div className="result-column">
                        <div className="result-column-header">
                            <div className="col-title correct">
                                <span className="col-icon correct">✓</span> ĐÃ THUỘC ({correctWords.length})
                            </div>
                        </div>
                        <div className="result-word-list">
                            {correctWords.length > 0 ? correctWords.map((word, idx) => (
                                <div key={idx} className="result-word-row correct-row">
                                    <div className="check-icon correct">✓</div>
                                    <div>
                                        <div className="word-text">{word.word}</div>
                                        <div className="meaning-text">{word.meaning}</div>
                                    </div>
                                    <button className="speak-btn" onClick={() => speak(word.word)}>🔊</button>
                                </div>
                            )) : (
                                <div className="result-empty-state">
                                    <span className="empty-icon">📝</span>
                                    <span>Chưa có từ nào</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Wrong List */}
                    <div className="result-column">
                        <div className="result-column-header">
                            <div className="col-title wrong">
                                <span className="col-icon wrong">✕</span> CẦN ÔN LẠI ({wrongWords.length})
                            </div>
                        </div>
                        <div className="result-word-list">
                            {wrongWords.length > 0 ? wrongWords.map((word, idx) => (
                                <div key={idx} className="result-word-row wrong-row">
                                    <div className="check-icon" style={{ background: '#ff4b4b' }}>✕</div>
                                    <div>
                                        <div className="word-text">{word.word}</div>
                                        <div className="meaning-text">{word.meaning}</div>
                                    </div>
                                    <button className="speak-btn" onClick={() => speak(word.word)}>🔊</button>
                                </div>
                            )) : (
                                <div className="result-empty-state">
                                    <span style={{ fontSize: '24px' }}>✨</span>
                                    <span>Không có từ sai!</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Ponyo Suggestion - when accuracy < 40% */}
                {percentage < 40 && (
                    <div className="ponyo-suggestion" onClick={() => navigate('/srs-review')}>
                        <img src={getGamePonyo(percentage).image} alt="Ponyo" />
                        <div className="ponyo-suggestion-text">
                            <strong>Mình luyện lại nhé? 💪</strong>
                            <span>Ôn tập SRS để ghi nhớ tốt hơn</span>
                        </div>
                        <span style={{ fontSize: '20px' }}>→</span>
                    </div>
                )}

                {/* Actions */}
                <div className="result-post-save-actions">
                    <button className="btn-post-action" onClick={() => navigate('/practice')}>
                        ← Danh sách game
                    </button>
                    <button className="btn-post-action" onClick={() => window.location.reload()}>
                        ↻ Chơi lại
                    </button>
                    {setId && (
                        <button className="btn-post-action" onClick={() => navigate(`/sets/${setId}`)}>
                            Xem bộ từ
                        </button>
                    )}
                </div>

                {/* === Level Up Modal === */}
                <LevelUpModal
                    isOpen={showLevelUp}
                    onClose={() => {
                        setShowLevelUp(false);
                        setShowCongrats(true);
                    }}
                    levelInfo={xpInfo}
                />

                {/* === Congratulations Popup === */}
                {showCongrats && coinResult && (
                    <div className="congrats-overlay" onClick={() => setShowCongrats(false)}>
                        <div className="congrats-modal" onClick={(e) => e.stopPropagation()}>
                            <div className="congrats-header">
                                <span className="congrats-emoji">🎉</span>
                                <h2 className="congrats-title">Xuất sắc!</h2>
                            </div>
                            <div className="congrats-score">
                                <div className="congrats-accuracy">{percentage}%</div>
                                <div className="congrats-words">{correctWords.length}/{total} từ đúng</div>
                            </div>
                            <div className="congrats-coins-big">
                                <svg className="coins-icon-large" width="72" height="72" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <circle cx="12" cy="12" r="9" fill="#FFD700" stroke="#FFFFFF" strokeWidth="2" />
                                    <path d="M12 7V17M9 9.5H13C14.1046 9.5 15 10.3954 15 11.5C15 12.6046 14.1046 13.5 13 13.5H11C9.89543 13.5 9 14.3954 9 15.5C9 16.6046 9.89543 17.5 11 17.5H15" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
                                </svg>
                                <div className="coins-earned">+{coinResult.coinsEarned} COINS</div>
                            </div>

                            {/* XP Earned Display */}
                            {coinResult.xpEarned > 0 && (
                                <div style={{
                                    background: '#f3e8ff',
                                    color: '#7e22ce',
                                    padding: '6px 16px',
                                    borderRadius: '12px',
                                    fontWeight: '800',
                                    margin: '10px auto',
                                    display: 'inline-block',
                                    border: '1px solid #d8b4fe'
                                }}>
                                    +{coinResult.xpEarned} XP
                                </div>
                            )}

                            {coinResult.rankedExpAwarded > 0 && (
                                <div style={{ margin: '0 20px' }}>
                                    <RankedExpBadge
                                        amount={coinResult.rankedExpAwarded}
                                        weekKey={coinResult.rankedWeekKey}
                                        compact
                                    />
                                </div>
                            )}

                            <div className="congrats-breakdown">
                                <div className="breakdown-item">
                                    <span>Hoàn thành</span>
                                    <span className="breakdown-value">+{coinResult.breakdown.completion}</span>
                                </div>
                                {coinResult.breakdown.perfect > 0 && (
                                    <div className="breakdown-item">
                                        <span>Perfect!</span>
                                        <span className="breakdown-value">+{coinResult.breakdown.perfect}</span>
                                    </div>
                                )}
                                <div className="breakdown-item">
                                    <span>Thuộc mới ({correctWords.length}×10)</span>
                                    <span className="breakdown-value">+{coinResult.breakdown.perWord}</span>
                                </div>
                            </div>
                            <button className="congrats-close-btn" onClick={() => setShowCongrats(false)}>
                                Tiếp tục
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default GameResult;
