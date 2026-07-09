import { useState } from 'react';
import './AICoachOnboarding.css';

// ─── Exam Systems ───
const EXAM_SYSTEMS = [
    { id: 'ielts', icon: '🎯', label: 'IELTS' },
    { id: 'toeic', icon: '📝', label: 'TOEIC' },
    { id: 'cefr', icon: '🌍', label: 'CEFR' },
    { id: 'unknown', icon: '🤷', label: 'Chưa biết' },
];

// ─── Sub-levels per system ───
const SUB_LEVELS = {
    ielts: [
        { id: 'ielts-below4', label: 'Dưới 4.0', icon: '🌱' },
        { id: 'ielts-4-5', label: '4.0 – 5.0', icon: '📗' },
        { id: 'ielts-5.5-6.5', label: '5.5 – 6.5', icon: '📘' },
        { id: 'ielts-7+', label: '7.0+', icon: '🚀' },
    ],
    toeic: [
        { id: 'toeic-below400', label: 'Dưới 400', icon: '🌱' },
        { id: 'toeic-400-600', label: '400 – 600', icon: '📗' },
        { id: 'toeic-600-800', label: '600 – 800', icon: '📘' },
        { id: 'toeic-800+', label: '800+', icon: '🚀' },
    ],
    cefr: [
        { id: 'cefr-a1', label: 'A1', icon: '🌱' },
        { id: 'cefr-a2', label: 'A2', icon: '📗' },
        { id: 'cefr-b1', label: 'B1', icon: '📘' },
        { id: 'cefr-b2', label: 'B2', icon: '📙' },
        { id: 'cefr-c1', label: 'C1', icon: '🚀' },
    ],
};

// ─── Target options per system ───
const TARGETS = {
    ielts: [
        { id: 'target-ielts-5.0', label: 'IELTS 5.0', icon: '📗' },
        { id: 'target-ielts-5.5', label: 'IELTS 5.5', icon: '📘' },
        { id: 'target-ielts-6.0', label: 'IELTS 6.0', icon: '📘' },
        { id: 'target-ielts-6.5', label: 'IELTS 6.5', icon: '🎯' },
        { id: 'target-ielts-7.0', label: 'IELTS 7.0', icon: '🚀' },
        { id: 'target-ielts-7.5+', label: 'IELTS 7.5+', icon: '💎' },
    ],
    toeic: [
        { id: 'target-toeic-500', label: 'TOEIC 500', icon: '📗' },
        { id: 'target-toeic-600', label: 'TOEIC 600', icon: '📘' },
        { id: 'target-toeic-700', label: 'TOEIC 700', icon: '📙' },
        { id: 'target-toeic-800', label: 'TOEIC 800', icon: '🎯' },
        { id: 'target-toeic-900+', label: 'TOEIC 900+', icon: '🚀' },
    ],
    cefr: [
        { id: 'target-cefr-a2', label: 'A2', icon: '📗' },
        { id: 'target-cefr-b1', label: 'B1', icon: '📘' },
        { id: 'target-cefr-b2', label: 'B2', icon: '📙' },
        { id: 'target-cefr-c1', label: 'C1', icon: '🎯' },
        { id: 'target-cefr-c2', label: 'C2', icon: '🚀' },
    ],
    unknown: [
        { id: 'target-communicate', label: 'Giao tiếp tự tin', icon: '💬' },
        { id: 'target-ielts-6.5', label: 'IELTS 6.5', icon: '🎯' },
        { id: 'target-toeic-750', label: 'TOEIC 750', icon: '📝' },
        { id: 'target-cefr-b2', label: 'CEFR B2', icon: '🌍' },
        { id: 'target-foundation', label: 'Xây nền tảng vững', icon: '📚' },
    ],
};

function AICoachOnboarding({ username, onComplete }) {
    const [step, setStep] = useState(1); // 1 = current level, 2 = target
    const [sliding, setSliding] = useState(false);
    const [examSystem, setExamSystem] = useState(''); // ielts | toeic | cefr | unknown
    const [currentLevel, setCurrentLevel] = useState('');
    const [target, setTarget] = useState('');
    const [completing, setCompleting] = useState(false);

    const goToStep = (nextStep) => {
        setSliding(true);
        setTimeout(() => {
            setStep(nextStep);
            setSliding(false);
        }, 250);
    };

    const handleSelectSystem = (systemId) => {
        setExamSystem(systemId);
        setCurrentLevel(''); // reset sub-level when switching system
        if (systemId === 'unknown') {
            // "Chưa biết" — skip sub-level, go straight to target
            setCurrentLevel('unknown');
        }
    };

    const handleNextFromStep1 = () => {
        if (currentLevel) goToStep(2);
    };

    const handleFinish = () => {
        if (!target) return;
        setCompleting(true);

        const data = {
            examSystem,
            currentLevel,
            target,
            createdAt: new Date().toISOString(),
        };
        localStorage.setItem('ponyo_coach_preferences', JSON.stringify(data));

        setTimeout(() => {
            onComplete(data);
        }, 1200);
    };

    // ── Completion Screen ──
    if (completing) {
        return (
            <div className="coach-onboarding">
                <div className="onboarding-complete">
                    <div className="complete-icon">🎉</div>
                    <div className="complete-text">Tuyệt vời!</div>
                    <div className="complete-sub">Ponyo đang tạo lộ trình riêng cho bạn...</div>
                </div>
            </div>
        );
    }

    const subLevels = SUB_LEVELS[examSystem] || [];
    const targetOptions = TARGETS[examSystem] || TARGETS.unknown;

    return (
        <div className="coach-onboarding">
            {/* Step Dots */}
            <div className="onboarding-step-dots">
                <div className={`step-dot ${step === 1 ? 'active' : step > 1 ? 'done' : ''}`} />
                <div className={`step-dot ${step === 2 ? 'active' : ''}`} />
            </div>

            {/* ═══ Step 1: Current Level ═══ */}
            {step === 1 && (
                <div className={`onboarding-slide ${sliding ? 'slide-out' : ''}`}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div className="onboarding-mascot">📍</div>
                        <div className="onboarding-greeting">
                            Chào {username || 'bạn'}! 👋
                        </div>
                        <div className="onboarding-subtitle">
                            Mình là Ponyo — trợ lý học tiếng Anh của bạn.
                            {'\n'}Hiện tại bạn đang ở mức nào?
                        </div>

                        {/* Exam System Selection */}
                        <div className="onboarding-section-label">
                            <span>📋</span> Chọn hệ thống
                        </div>
                        <div className="onboarding-chips compact">
                            {EXAM_SYSTEMS.map(sys => (
                                <div
                                    key={sys.id}
                                    className={`onboarding-chip ${examSystem === sys.id ? 'selected' : ''}`}
                                    onClick={() => handleSelectSystem(sys.id)}
                                >
                                    <span className="chip-icon">{sys.icon}</span>
                                    <span className="chip-label">{sys.label}</span>
                                </div>
                            ))}
                        </div>

                        {/* Sub-level Selection (only if system has sub-levels) */}
                        {examSystem && examSystem !== 'unknown' && subLevels.length > 0 && (
                            <>
                                <div className="onboarding-section-label" style={{ marginTop: '12px' }}>
                                    <span>📊</span> Trình độ hiện tại
                                </div>
                                <div className="onboarding-chips compact">
                                    {subLevels.map(l => (
                                        <div
                                            key={l.id}
                                            className={`onboarding-chip ${currentLevel === l.id ? 'selected' : ''}`}
                                            onClick={() => setCurrentLevel(l.id)}
                                        >
                                            <span className="chip-icon">{l.icon}</span>
                                            <span className="chip-label">{l.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}

                        <div className="onboarding-actions" style={{ marginTop: '16px' }}>
                            <button
                                className="onboarding-next-btn"
                                disabled={!currentLevel}
                                onClick={handleNextFromStep1}
                            >
                                Tiếp theo →
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ═══ Step 2: Target Level ═══ */}
            {step === 2 && (
                <div className={`onboarding-slide ${sliding ? 'slide-out' : ''}`}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div className="onboarding-mascot">🎯</div>
                        <div className="onboarding-greeting">
                            Bạn muốn đạt mức nào?
                        </div>
                        <div className="onboarding-subtitle">
                            Chọn mục tiêu để Ponyo hiểu khoảng cách và tạo lộ trình phù hợp!
                        </div>

                        <div className="onboarding-chips">
                            {targetOptions.map(t => (
                                <div
                                    key={t.id}
                                    className={`onboarding-chip ${target === t.id ? 'selected' : ''}`}
                                    onClick={() => setTarget(t.id)}
                                >
                                    <span className="chip-icon">{t.icon}</span>
                                    <span className="chip-label">{t.label}</span>
                                </div>
                            ))}
                        </div>

                        <div className="onboarding-actions" style={{ marginTop: '16px' }}>
                            <button
                                className="onboarding-next-btn"
                                disabled={!target}
                                onClick={handleFinish}
                            >
                                🚀 Bắt đầu với Ponyo
                            </button>
                            <button
                                className="onboarding-back-btn"
                                onClick={() => goToStep(1)}
                            >
                                ← Quay lại
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default AICoachOnboarding;
