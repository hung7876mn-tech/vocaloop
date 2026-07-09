import { useState, useEffect } from 'react';
import { ponyoService } from '../services/api';
import './PonyoHistory.css';

const LEVEL_COLORS = {
    'Expert': '#10b981', 'Advanced+': '#14b8a6', 'Advanced': '#06b6d4',
    'Strong': '#3b82f6', 'Upper-Int': '#6366f1', 'Competent': '#a855f7',
    'Int+': '#d946ef', 'Intermediate': '#ec4899', 'Developing': '#f43f5e',
    'Basic+': '#f97316', 'Basic': '#fb923c', 'Limited': '#fbbf24',
    'Very Basic': '#facc15', 'Beginner': '#a3a3a3', 'Starter': '#9ca3af',
    'No ability': '#d4d4d4',
};

function PonyoHistory() {
    const [history, setHistory] = useState([]);
    const [filter, setFilter] = useState('');
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(null);

    useEffect(() => {
        loadHistory();
    }, [filter]);

    const loadHistory = async () => {
        setLoading(true);
        try {
            const res = await ponyoService.getFeedbackHistory(filter || undefined);
            setHistory(res.data || []);
        } catch (e) {
            console.error('Error loading history:', e);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateStr) => {
        const d = new Date(dateStr);
        return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    const getTypeEmoji = (type) => type === 'speaking' ? '🎙️' : '✍️';
    const getTypeLabel = (type) => type === 'speaking' ? 'Speaking' : 'Writing';

    if (selected) {
        const fb = selected.feedback || {};
        return (
            <div className="history-page">
                <div className="history-detail">
                    <button className="history-back-btn" onClick={() => setSelected(null)}>← Quay lại</button>
                    <div className="history-detail-header">
                        <span className="detail-type-badge" style={{ background: selected.type === 'speaking' ? '#f59e0b' : '#10b981' }}>
                            {getTypeEmoji(selected.type)} {getTypeLabel(selected.type)}
                        </span>
                        <span className="detail-date">{formatDate(selected.createdAt)}</span>
                    </div>
                    <div className="detail-score-hero">
                        <div className="detail-score-circle" style={{ '--sc': LEVEL_COLORS[selected.level] || '#6366f1' }}>
                            <span className="detail-score-num">{selected.ponyoScore}</span>
                            <span className="detail-score-max">/ 100</span>
                        </div>
                        <span className="detail-level" style={{ color: LEVEL_COLORS[selected.level] || '#6366f1' }}>{selected.level}</span>
                        {selected.examType && <span className="detail-exam">{selected.examType}</span>}
                    </div>

                    <div className="detail-section">
                        <h3>📝 Đề bài / Câu hỏi</h3>
                        <div className="detail-text-box prompt">{selected.question}</div>
                    </div>
                    <div className="detail-section">
                        <h3>✏️ Câu trả lời của bạn</h3>
                        <div className="detail-text-box answer">{selected.userAnswer}</div>
                    </div>

                    {fb.correctedText && (
                        <div className="detail-section">
                            <h3>✅ Câu đã sửa</h3>
                            <div className="detail-text-box corrected">{fb.correctedText}</div>
                        </div>
                    )}

                    {fb.corrections?.length > 0 && (
                        <div className="detail-section">
                            <h3>🔍 Chi tiết sửa lỗi</h3>
                            <div className="detail-corrections">
                                {fb.corrections.map((c, i) => (
                                    <div key={i} className="detail-correction-item">
                                        <span className="wrong">{c.wrong}</span>
                                        <span className="arrow">→</span>
                                        <span className="correct">{c.correct}</span>
                                        {c.explanation && <p className="explanation">{c.explanation}</p>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {fb.suggestions?.length > 0 && (
                        <div className="detail-section">
                            <h3>💡 Gợi ý cải thiện</h3>
                            <ol className="detail-suggestions">{fb.suggestions.map((s, i) => <li key={i}>{s}</li>)}</ol>
                        </div>
                    )}

                    {fb.recommendedAnswer && (
                        <div className="detail-section">
                            <h3>📖 Câu trả lời mẫu</h3>
                            <div className="detail-text-box sample">{fb.recommendedAnswer}</div>
                        </div>
                    )}

                    {fb.sampleEssay && (
                        <div className="detail-section">
                            <h3>📖 Bài mẫu</h3>
                            <div className="detail-text-box sample">{fb.sampleEssay}</div>
                        </div>
                    )}

                    {fb.scores && (
                        <div className="detail-section">
                            <h3>📊 Điểm chi tiết</h3>
                            <div className="detail-score-bars">
                                {Object.entries(fb.scores).map(([key, val]) => (
                                    <div key={key} className="detail-bar-item">
                                        <span className="bar-label">{key}</span>
                                        <div className="bar-track"><div className="bar-fill" style={{ width: `${(val.score / val.max) * 100}%` }} /></div>
                                        <span className="bar-value">{val.score}/{val.max}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="history-page">
            <div className="history-header">
                <div className="history-title">
                    <span className="history-icon">📋</span>
                    <div>
                        <h1>Lịch sử luyện tập</h1>
                        <p>Xem lại các bài Speaking & Writing đã luyện cùng Ponyo AI</p>
                    </div>
                </div>
                <div className="history-filters">
                    <button className={`filter-btn ${filter === '' ? 'active' : ''}`} onClick={() => setFilter('')}>Tất cả</button>
                    <button className={`filter-btn ${filter === 'speaking' ? 'active' : ''}`} onClick={() => setFilter('speaking')}>🎙️ Speaking</button>
                    <button className={`filter-btn ${filter === 'writing' ? 'active' : ''}`} onClick={() => setFilter('writing')}>✍️ Writing</button>
                </div>
            </div>

            {loading ? (
                <div className="history-loading">
                    <div className="history-spinner" />
                    <p>Đang tải lịch sử...</p>
                </div>
            ) : history.length === 0 ? (
                <div className="history-empty">
                    <div className="empty-icon">📭</div>
                    <h3>Chưa có lịch sử</h3>
                    <p>Hãy luyện Speaking hoặc Writing trong Ponyo Studio để có lịch sử ở đây!</p>
                </div>
            ) : (
                <div className="history-list">
                    {history.map(item => (
                        <div key={item.id} className="history-card" onClick={() => setSelected(item)}>
                            <div className="history-card-left">
                                <div className="history-type-icon" style={{ background: item.type === 'speaking' ? '#fef3c7' : '#d1fae5' }}>
                                    {getTypeEmoji(item.type)}
                                </div>
                                <div className="history-card-info">
                                    <div className="history-card-title">{getTypeLabel(item.type)} {item.examType ? `· ${item.examType}` : ''}</div>
                                    <div className="history-card-question">{item.question?.substring(0, 80)}...</div>
                                    <div className="history-card-date">{formatDate(item.createdAt)}</div>
                                </div>
                            </div>
                            <div className="history-card-right">
                                <div className="history-score" style={{ color: LEVEL_COLORS[item.level] || '#6366f1' }}>
                                    {item.ponyoScore}
                                </div>
                                <div className="history-level" style={{ color: LEVEL_COLORS[item.level] || '#6366f1' }}>
                                    {item.level}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default PonyoHistory;
