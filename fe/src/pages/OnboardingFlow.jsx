import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { onboardingService } from '../services/api';
import mascot from '../assets/mascot.png';
import './OnboardingFlow.css';

const LEVELS = [
    { code: 'A1', label: 'A1 – Beginner', desc: 'Mới bắt đầu, biết rất ít từ', color: '#10b981', emoji: '🌱' },
    { code: 'A2', label: 'A2 – Elementary', desc: 'Biết những từ cơ bản hằng ngày', color: '#3b82f6', emoji: '📖' },
    { code: 'B1', label: 'B1 – Intermediate', desc: 'Có thể giao tiếp thông thường', color: '#8b5cf6', emoji: '💬' },
    { code: 'B2', label: 'B2 – Upper-Intermediate', desc: 'Giao tiếp trôi chảy về nhiều chủ đề', color: '#f59e0b', emoji: '⚡' },
    { code: 'C1', label: 'C1 – Advanced', desc: 'Thành thạo, gần như bản ngữ', color: '#ef4444', emoji: '🔥' },
    { code: 'C2', label: 'C2 – Mastery', desc: 'Hoàn toàn thành thạo như người bản xứ', color: '#ec4899', emoji: '🏆' },
];

const TIME_OPTIONS = [
    { value: 15, label: '15 phút', desc: 'Nhanh & đều', emoji: '⚡' },
    { value: 30, label: '30 phút', desc: 'Cân bằng', emoji: '⏰' },
    { value: 45, label: '45 phút', desc: 'Chuyên sâu', emoji: '📚' },
    { value: 60, label: '60 phút', desc: 'Siêu tập trung', emoji: '🎯' },
];

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => {
    const h = String(i).padStart(2, '0');
    return { value: `${h}:00`, label: `${h}:00` };
});

export default function OnboardingFlow() {
    const { updateUser, user } = useAuth();
    const navigate = useNavigate();

    const [step, setStep] = useState(1);
    const [selectedLevel, setSelectedLevel] = useState('');
    const [dailyTime, setDailyTime] = useState(30);
    const [reminderEnabled, setReminderEnabled] = useState(false);
    const [reminderTime, setReminderTime] = useState('20:00');
    const [loading, setLoading] = useState(false);
    const [plan, setPlan] = useState(null);
    const [analyzeProgress, setAnalyzeProgress] = useState(0);

    const handleNext = () => setStep(s => s + 1);
    const handleBack = () => setStep(s => s - 1);

    const handleSubmit = async () => {
        setLoading(true);
        setStep(3);

        // Simulate AI analysis animation
        let progress = 0;
        const interval = setInterval(() => {
            progress = Math.min(progress + Math.random() * 18, 99);
            setAnalyzeProgress(Math.round(progress));
        }, 180);

        try {
            const res = await onboardingService.save({
                learningLevel: selectedLevel,
                dailyTime,
                reminderEnabled,
                reminderTime: reminderEnabled ? reminderTime : undefined,
            });
            clearInterval(interval);
            setAnalyzeProgress(100);
            setPlan(res.data);
            updateUser(res.data);
        } catch (e) {
            clearInterval(interval);
            console.error('Onboarding error:', e);
        } finally {
            setLoading(false);
        }
    };

    const handleFinish = () => navigate('/');

    const progressPercent = ((step - 1) / 2) * 100;

    return (
        <div className="ob-overlay">
            {/* Background gradient orbs */}
            <div className="ob-orb ob-orb-1" />
            <div className="ob-orb ob-orb-2" />

            <div className="ob-card">
                {/* Header */}
                <div className="ob-header">
                    <img src={mascot} alt="Ponyo" className="ob-mascot" />
                    <div className="ob-header-text">
                        <h1 className="ob-title">Ponyo đang làm quen với bạn</h1>
                        <p className="ob-subtitle">Chỉ 2 bước nhỏ để có lộ trình riêng</p>
                    </div>
                </div>

                {/* Progress bar */}
                {step < 3 && (
                    <div className="ob-progress-bar-wrap">
                        <div className="ob-progress-track">
                            <div className="ob-progress-fill" style={{ width: `${step === 1 ? 33 : 66}%` }} />
                        </div>
                        <span className="ob-progress-label">Bước {step} / 2</span>
                    </div>
                )}

                {/* ===== STEP 1: Level ===== */}
                {step === 1 && (
                    <div className="ob-body ob-fade-in">
                        <h2 className="ob-step-title">🎓 Trình độ tiếng Anh hiện tại của bạn?</h2>
                        <p className="ob-step-desc">Ponyo sẽ đề xuất lộ trình phù hợp nhất dựa trên trình độ này.</p>

                        <div className="ob-level-grid">
                            {LEVELS.map(lvl => (
                                <button
                                    key={lvl.code}
                                    className={`ob-level-card ${selectedLevel === lvl.code ? 'selected' : ''}`}
                                    style={{ '--accent': lvl.color }}
                                    onClick={() => setSelectedLevel(lvl.code)}
                                >
                                    <span className="ob-level-emoji">{lvl.emoji}</span>
                                    <span className="ob-level-label">{lvl.label}</span>
                                    <span className="ob-level-desc">{lvl.desc}</span>
                                    {selectedLevel === lvl.code && <div className="ob-check">✓</div>}
                                </button>
                            ))}
                        </div>

                        <p className="ob-hint">
                            💡 Chưa chắc? Cứ chọn <strong>A1</strong> — Ponyo sẽ điều chỉnh theo tiến trình thực tế của bạn.
                        </p>

                        <div className="ob-actions">
                            <button
                                className="ob-btn-primary"
                                disabled={!selectedLevel}
                                onClick={handleNext}
                            >
                                Tiếp tục →
                            </button>
                        </div>
                    </div>
                )}

                {/* ===== STEP 2: Habits ===== */}
                {step === 2 && (
                    <div className="ob-body ob-fade-in">
                        <h2 className="ob-step-title">⏱️ Thói quen học tập của bạn</h2>
                        <p className="ob-step-desc">Ponyo sẽ tạo nhiệm vụ hàng ngày vừa sức với thời gian bạn có.</p>

                        {/* Time picker */}
                        <div className="ob-section">
                            <h3 className="ob-section-title">📅 Bạn có thể học bao nhiêu phút mỗi ngày?</h3>
                            <div className="ob-time-grid">
                                {TIME_OPTIONS.map(t => (
                                    <button
                                        key={t.value}
                                        className={`ob-time-card ${dailyTime === t.value ? 'selected' : ''}`}
                                        onClick={() => setDailyTime(t.value)}
                                    >
                                        <span className="ob-time-emoji">{t.emoji}</span>
                                        <span className="ob-time-label">{t.label}</span>
                                        <span className="ob-time-desc">{t.desc}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Reminder */}
                        <div className="ob-section">
                            <h3 className="ob-section-title">🔔 Muốn Ponyo nhắc học không?</h3>
                            <div className="ob-reminder-row">
                                <label className="ob-toggle">
                                    <input
                                        type="checkbox"
                                        checked={reminderEnabled}
                                        onChange={e => setReminderEnabled(e.target.checked)}
                                    />
                                    <span className="ob-toggle-slider" />
                                </label>
                                <span className="ob-toggle-label">
                                    {reminderEnabled ? '✅ Bật nhắc nhở' : 'Tắt nhắc nhở'}
                                </span>
                            </div>
                            {reminderEnabled && (
                                <div className="ob-time-picker ob-fade-in">
                                    <label className="ob-time-picker-label">🕒 Giờ học mong muốn</label>
                                    <select
                                        className="ob-select"
                                        value={reminderTime}
                                        onChange={e => setReminderTime(e.target.value)}
                                    >
                                        {HOUR_OPTIONS.map(h => (
                                            <option key={h.value} value={h.value}>{h.label}</option>
                                        ))}
                                    </select>
                                </div>
                            )}
                        </div>

                        <div className="ob-actions">
                            <button className="ob-btn-ghost" onClick={handleBack}>← Quay lại</button>
                            <button className="ob-btn-primary" onClick={handleSubmit}>
                                🧠 Tạo lộ trình của tôi
                            </button>
                        </div>
                    </div>
                )}

                {/* ===== STEP 3: AI Analyzing / Result ===== */}
                {step === 3 && (
                    <div className="ob-body ob-fade-in">
                        {!plan ? (
                            /* Loading state */
                            <div className="ob-analyze">
                                <div className="ob-analyze-mascot">
                                    <img src={mascot} alt="Ponyo thinking" className="ob-mascot-lg ob-bounce" />
                                    <div className="ob-brain-ring" />
                                </div>
                                <h2 className="ob-step-title">🧠 Ponyo đang phân tích...</h2>
                                <p className="ob-step-desc">Đang xây dựng lộ trình cá nhân hóa riêng cho bạn</p>
                                <div className="ob-analyze-bar-wrap">
                                    <div className="ob-analyze-bar">
                                        <div className="ob-analyze-fill" style={{ width: `${analyzeProgress}%` }} />
                                    </div>
                                    <span className="ob-analyze-pct">{analyzeProgress}%</span>
                                </div>
                                <div className="ob-analyze-steps">
                                    {[
                                        { label: 'Đánh giá trình độ', done: analyzeProgress > 20 },
                                        { label: 'Tính toán lộ trình tối ưu', done: analyzeProgress > 50 },
                                        { label: 'Chuẩn bị nhiệm vụ hàng ngày', done: analyzeProgress > 75 },
                                        { label: 'Dự đoán tiến độ', done: analyzeProgress > 90 },
                                    ].map((s, i) => (
                                        <div key={i} className={`ob-analyze-step ${s.done ? 'done' : ''}`}>
                                            <span className="ob-step-dot">{s.done ? '✓' : '○'}</span>
                                            {s.label}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            /* Result state */
                            <div className="ob-result ob-fade-in">
                                <div className="ob-result-header">
                                    <img src={mascot} alt="Ponyo" className="ob-mascot-lg" />
                                    <div>
                                        <h2 className="ob-result-title">🎉 Lộ trình của bạn đã sẵn sàng!</h2>
                                        <p className="ob-result-subtitle">
                                            Ponyo đã phân tích và tạo kế hoạch dành riêng cho <strong>{user?.username}</strong>
                                        </p>
                                    </div>
                                </div>

                                {/* Plan summary cards */}
                                <div className="ob-plan-grid">
                                    <div className="ob-plan-card blue">
                                        <div className="ob-plan-icon">📅</div>
                                        <div className="ob-plan-label">Học mỗi ngày</div>
                                        <div className="ob-plan-value">{plan.dailyTime} phút</div>
                                    </div>
                                    <div className="ob-plan-card green">
                                        <div className="ob-plan-icon">📚</div>
                                        <div className="ob-plan-label">Từ mới / ngày</div>
                                        <div className="ob-plan-value">{plan.personalPlan?.wordsPerDay ?? plan.wordsPerDay ?? '—'} từ</div>
                                    </div>
                                    {(plan.personalPlan?.speaking ?? plan.speaking) && (
                                        <div className="ob-plan-card purple">
                                            <div className="ob-plan-icon">🎙️</div>
                                            <div className="ob-plan-label">Luyện nói</div>
                                            <div className="ob-plan-value">{plan.personalPlan?.speaking ?? plan.speaking}</div>
                                        </div>
                                    )}
                                    {(plan.personalPlan?.writing ?? plan.writing) && (
                                        <div className="ob-plan-card orange">
                                            <div className="ob-plan-icon">✍️</div>
                                            <div className="ob-plan-label">Luyện viết</div>
                                            <div className="ob-plan-value">{plan.personalPlan?.writing ?? plan.writing}</div>
                                        </div>
                                    )}
                                </div>

                                {/* Progress prediction */}
                                {(plan.estimatedLevelUpDays || plan.personalPlan?.estimatedLevelUpDays) && (
                                    <div className="ob-prediction">
                                        <div className="ob-prediction-icon">📈</div>
                                        <div className="ob-prediction-text">
                                            <strong>Dự đoán tiến độ của Ponyo:</strong><br />
                                            Nếu bạn duy trì học <strong>{plan.dailyTime} phút/ngày</strong> và hoàn thành đầy đủ nhiệm vụ,<br />
                                            bạn có thể đạt trình độ <strong>{plan.nextLevel ?? plan.personalPlan?.nextLevel}</strong> trong khoảng{' '}
                                            <strong className="ob-prediction-days">
                                                ~{plan.estimatedLevelUpDays ?? plan.personalPlan?.estimatedLevelUpDays} ngày
                                            </strong>
                                        </div>
                                    </div>
                                )}

                                <button className="ob-btn-primary ob-btn-full" onClick={handleFinish}>
                                    🚀 Bắt đầu học nào!
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
