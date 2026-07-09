import { useState, useEffect } from 'react';
import { ponyoService } from '../../services/api';
import AICoachOnboarding from './AICoachOnboarding';
import './AICoachPanel.css';

const TABS = [
    { id: 'daily', icon: '🧠', label: 'Hôm nay' },
    { id: 'progress', icon: '📈', label: 'Tiến bộ' },
    { id: 'roadmap', icon: '🧭', label: 'Lộ trình' },
];

function AICoachPanel({ onBack, onClose, userVocabs, username }) {
    const [activeTab, setActiveTab] = useState('daily');
    const [dailyCoach, setDailyCoach] = useState(null);
    const [progress, setProgress] = useState(null);
    const [roadmap, setRoadmap] = useState(null);
    const [loading, setLoading] = useState(false);
    const [showOnboarding, setShowOnboarding] = useState(false);
    const [preferences, setPreferences] = useState(null);

    // Check for onboarding on mount
    useEffect(() => {
        const saved = localStorage.getItem('ponyo_coach_preferences');
        if (saved) {
            setPreferences(JSON.parse(saved));
            setShowOnboarding(false);
        } else {
            setShowOnboarding(true);
        }
    }, []);

    // Load data when tab changes
    useEffect(() => {
        if (activeTab === 'daily' && !dailyCoach) loadDaily();
        if (activeTab === 'progress' && !progress) loadProgress();
        if (activeTab === 'roadmap' && !roadmap) loadRoadmap();
    }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

    const loadDaily = async () => {
        setLoading(true);
        try {
            const res = await ponyoService.getDailyCoach();
            setDailyCoach(res.data);
        } catch (e) { console.error('Daily coach error:', e); }
        finally { setLoading(false); }
    };

    const loadProgress = async () => {
        setLoading(true);
        try {
            const histRes = await ponyoService.getFeedbackHistory();
            const history = (histRes.data || []).slice(0, 10).map(f => ({
                ponyoScore: f.ponyoScore,
                level: f.level,
                type: f.type,
                feedback: f.feedback,
            }));
            if (history.length === 0) {
                setProgress({ empty: true });
            } else {
                const res = await ponyoService.getProgressStory(history);
                setProgress(res.data);
            }
        } catch (e) { console.error('Progress error:', e); }
        finally { setLoading(false); }
    };

    const loadRoadmap = async () => {
        setLoading(true);
        try {
            const histRes = await ponyoService.getFeedbackHistory();
            const recent = (histRes.data || []);
            const level = recent[0]?.level || 'Intermediate';

            const res = await ponyoService.getLearningRoadmap(level);
            setRoadmap(res.data);
        } catch (e) { console.error('Roadmap error:', e); }
        finally { setLoading(false); }
    };

    const refresh = () => {
        if (activeTab === 'daily') { setDailyCoach(null); loadDaily(); }
        if (activeTab === 'progress') { setProgress(null); loadProgress(); }
        if (activeTab === 'roadmap') { setRoadmap(null); loadRoadmap(); }
    };

    const handleOnboardingComplete = (data) => {
        setPreferences(data);
        setShowOnboarding(false);
        // Trigger fresh daily coach load with new preferences
        setDailyCoach(null);
    };

    return (
        <div className="studio-mode-panel">
            <div className="mode-header">
                <div className="mode-header-left">
                    <button className="mode-back-btn" onClick={onBack}>←</button>
                    <h2>🧠 AI Coach</h2>
                </div>
                <button className="studio-close-btn" onClick={onClose}>✕</button>
            </div>

            {/* Show Onboarding for new users */}
            {showOnboarding ? (
                <AICoachOnboarding
                    username={username}
                    onComplete={handleOnboardingComplete}
                />
            ) : (
                <>

                    {/* Tab Bar */}
                    <div className="coach-tabs">
                        {TABS.map(tab => (
                            <button
                                key={tab.id}
                                className={`coach-tab ${activeTab === tab.id ? 'active' : ''}`}
                                onClick={() => setActiveTab(tab.id)}
                            >
                                <span>{tab.icon}</span> {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Content */}
                    <div className="coach-content">
                        {loading ? (
                            <div className="coach-loading">
                                <div className="studio-spinner" />
                                <p>Ponyo đang phân tích...</p>
                            </div>
                        ) : (
                            <>
                                {/* ── Daily Coach Tab ── */}
                                {activeTab === 'daily' && dailyCoach && (
                                    <div className="daily-coach-card">
                                        <div className="coach-task">
                                            <div className="coach-task-icon speaking">🎙️</div>
                                            <div className="coach-task-info">
                                                <h4>Nói</h4>
                                                <p>{dailyCoach.speaking}</p>
                                            </div>
                                        </div>
                                        <div className="coach-task">
                                            <div className="coach-task-icon vocabulary">📚</div>
                                            <div className="coach-task-info">
                                                <h4>Từ vựng</h4>
                                                <p>{dailyCoach.vocabulary}</p>
                                            </div>
                                        </div>
                                        <div className="coach-task">
                                            <div className="coach-task-icon writing">✍️</div>
                                            <div className="coach-task-info">
                                                <h4>Viết</h4>
                                                <p>{dailyCoach.writing}</p>
                                            </div>
                                        </div>
                                        {dailyCoach.motivation && (
                                            <div className="coach-motivation">{dailyCoach.motivation}</div>
                                        )}
                                    </div>
                                )}

                                {/* ── Progress Tab ── */}
                                {activeTab === 'progress' && progress && (
                                    progress.empty ? (
                                        <div className="coach-empty">
                                            <div className="empty-icon">📊</div>
                                            <p>Chưa có dữ liệu luyện tập.<br />Hãy thử Speaking hoặc Writing trước!</p>
                                        </div>
                                    ) : (
                                        <div className="progress-card">
                                            <div className="progress-section positive">
                                                <h4>📈 Tiến bộ gần đây</h4>
                                                <p>{progress.progress}</p>
                                            </div>
                                            <div className="progress-section needs-work">
                                                <h4>⚡ Vẫn cần cải thiện</h4>
                                                <p>{progress.needsWork}</p>
                                            </div>
                                            <div className="progress-section next-action">
                                                <h4>🎯 Gợi ý tiếp theo</h4>
                                                <p>{progress.nextAction}</p>
                                            </div>
                                        </div>
                                    )
                                )}

                                {/* ── Roadmap Tab ── */}
                                {activeTab === 'roadmap' && roadmap && (
                                    <div className="roadmap-list">
                                        {(roadmap.days || []).map((day, i) => (
                                            <div key={i} className="roadmap-day">
                                                <div className="roadmap-day-num">{day.day || i + 1}</div>
                                                <div className="roadmap-day-info">
                                                    <h4>{day.topic}</h4>
                                                    <p>{day.instruction}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Refresh Button */}
                                <button className="coach-refresh-btn" onClick={refresh}>
                                    🔄 Tạo lại
                                </button>
                            </>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}

export default AICoachPanel;
