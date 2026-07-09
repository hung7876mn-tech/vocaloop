import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardService } from '../services/api';
import '../styles/TutorialFlow.css';

/**
 * Ponyo Onboarding Tutorial Flow — v2 (Guided Tour)
 * 
 * Key changes from v1:
 *   - NO skip button, NO click-outside advance
 *   - Only the "Tiếp theo" button advances
 *   - Sidebar steps navigate to the REAL page
 *   - Last step bug fixed (Ponyo stays visible)
 *   - Navigates back to "/" before final goodbye
 */

// ─── Helper: is this a sidebar nav target? ───
const isSidebarSelector = (sel) => {
    if (!sel) return false;
    return sel.includes('nav-item') || sel.includes('.nav-');
};

// ─── Tutorial Steps Definition ───
const TUTORIAL_STEPS = [
    // Scene 1 — Welcome
    {
        id: 'awakening',
        scene: 1,
        page: '/',
        target: null,
        speech: 'Chào bạn! Mình là Ponyo 🐟\nMình sẽ đưa bạn đi tham quan VocabLoop nhé!',
        emotion: 'happy',
        action: 'bounce',
    },
    // Scene 2 — Step 1: Background/Avatar (on Home)
    {
        id: 'background',
        scene: 2,
        page: '/',
        target: '.welcome-banner',
        speech: 'Bạn có thể đổi ảnh nền hoặc GIF bằng cách nhấn vào đây!',
        emotion: 'calm',
        spotlightPadding: 8,
    },
    // Scene 2 — Step 2: Learning Path (on Home)
    {
        id: 'learning-path',
        scene: 2,
        page: '/',
        target: '.learning-path-card',
        speech: 'Đây là Lộ trình học!\nChọn card để bắt đầu học từ vựng nhé! 📚',
        emotion: 'calm',
        spotlightPadding: 8,
    },
    // Scene 2 — Step 3: SRS Cards (on Home)
    {
        id: 'srs',
        scene: 2,
        page: '/',
        target: '.words-due-card',
        speech: 'Hệ thống SRS sẽ tự nhắc bạn ôn lại từ 🧠\n✔ Đúng → lên cấp → ôn lâu hơn\n❌ Sai → quay về → ôn ngay',
        emotion: 'calm',
        spotlightPadding: 8,
    },
    // Scene 2 — Step 4: Navigate to Vocabulary page
    {
        id: 'vocabulary',
        scene: 2,
        page: '/vocabularies',
        target: '.main-content',
        sidebarHighlight: 'a.nav-item[href="/vocabularies"]',
        speech: 'Đây là trang Từ Vựng! 📝\nBạn có thể thêm từ bằng AI hoặc nhập thủ công!',
        emotion: 'calm',
        spotlightPadding: 12,
    },
    // Scene 2 — Step 5: Navigate to Sets page
    {
        id: 'vocab-sets',
        scene: 2,
        page: '/sets',
        target: '.main-content',
        sidebarHighlight: 'a.nav-item[href="/sets"]',
        speech: 'Đây là nơi bạn quản lý các nhóm từ! 📦\nTạo bộ từ riêng theo chủ đề bạn muốn!',
        emotion: 'calm',
        spotlightPadding: 12,
    },
    // Scene 2 — Step 6: Navigate to Practice page
    {
        id: 'practice',
        scene: 2,
        page: '/practice',
        target: '.main-content',
        sidebarHighlight: 'a.nav-item[href="/practice"]',
        speech: 'Trang Luyện tập có 6 game thú vị! 🎮\nHoàn thành game sẽ nhận thưởng và kinh nghiệm!',
        emotion: 'streak',
        spotlightPadding: 12,
    },
    // Scene 2 — Step 7: Navigate to Score Table
    {
        id: 'score-table',
        scene: 2,
        page: '/score-table',
        target: '.main-content',
        sidebarHighlight: 'a.nav-item[href="/score-table"]',
        speech: 'Bảng quy đổi điểm 📊\nXem Ponyo Score quy đổi sang IELTS, TOEIC, TOEFL!',
        emotion: 'calm',
        spotlightPadding: 12,
    },
    // Scene 2 — Step 8: Navigate to History
    {
        id: 'history',
        scene: 2,
        page: '/history',
        target: '.main-content',
        sidebarHighlight: 'a.nav-item[href="/history"]',
        speech: 'Lịch sử luyện tập của bạn ở đây! 📜\nXem lại các bài Speaking & Writing đã làm!',
        emotion: 'calm',
        spotlightPadding: 12,
    },
    // Scene 2 — Step 9: Navigate to Shop
    {
        id: 'shop',
        scene: 2,
        page: '/shop',
        target: '.main-content',
        sidebarHighlight: 'a.nav-item[href="/shop"]',
        speech: 'Cửa hàng! 🛍️\nChọn GIF yêu thích hoặc trang bị vật phẩm hỗ trợ!',
        emotion: 'happy',
        spotlightPadding: 12,
    },
    // Scene 2 — Step 10: Speaking & Writing (Ponyo Studio)
    {
        id: 'ponyo-studio',
        scene: 2,
        page: '/',
        target: '.ponyo-studio-nav',
        sidebarHighlight: '.ponyo-studio-nav',
        speech: 'Đây là Ponyo Studio! 🎙️✍️\nTrong đó có Speaking ảo, Writing ảo — AI chấm điểm và gợi ý cho bạn!',
        emotion: 'happy',
        spotlightPadding: 8,
    },
    // Scene 3 — First Action (back on Home)
    {
        id: 'first-action',
        scene: 3,
        page: '/',
        target: '.learning-path-card',
        speech: 'Giờ bạn đã sẵn sàng rồi! 🚀\nNhấn vào card để bắt đầu học nhé!',
        emotion: 'happy',
        spotlightPadding: 8,
        action: 'bounce',
    },
    // Scene 4 — Goodbye
    {
        id: 'goodbye',
        scene: 4,
        page: '/',
        target: null,
        speech: 'Bạn làm tốt lắm! 🎉\nMình sẽ luôn ở đây khi bạn cần!',
        emotion: 'streak',
        action: 'celebrate',
    },
];

// Per-user storage key — each account tracks independently
const getStorageKey = (userId) => `ponyo_tutorial_completed_${userId}`;

export default function TutorialFlow() {
    const { user } = useAuth();
    const [active, setActive] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [spotlightRect, setSpotlightRect] = useState(null);
    const [speechPos, setSpeechPos] = useState(null);
    const [exiting, setExiting] = useState(false);
    const [showBubbles, setShowBubbles] = useState(false);
    const [pageReady, setPageReady] = useState(false);
    const prevSidebarRef = useRef(null);
    const navigate = useNavigate();
    const location = useLocation();

    const totalSteps = TUTORIAL_STEPS.length;
    const progress = ((currentStep + 1) / totalSteps) * 100;

    // ─── Scroll locking ───
    useEffect(() => {
        if (active && !exiting) {
            document.body.style.overflow = 'hidden';
            document.documentElement.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
            document.documentElement.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
            document.documentElement.style.overflow = '';
        };
    }, [active, exiting]);

    // ─── Check if tutorial should start (NEW accounts only + ONBOARDED only) ───
    useEffect(() => {
        const userId = user?.id || user?._id;
        if (!userId) return;

        // Extra safety check: only run if user is onboarded
        if (user.isOnboarded === false) return;

        const storageKey = getStorageKey(userId);
        const alreadyCompleted = localStorage.getItem(storageKey);
        if (alreadyCompleted) return;

        let cancelled = false;
        const checkNewUser = async () => {
            try {
                const res = await dashboardService.getStats();
                const stats = res.data;
                if (stats.totalWords > 0) {
                    localStorage.setItem(storageKey, 'existing');
                    return;
                }
            } catch (err) {
                console.warn('[Ponyo Tutorial] Could not fetch stats:', err);
                return;
            }

            if (cancelled) return;

            // Navigate to home first, then start tutorial after page renders
            if (location.pathname !== '/') {
                navigate('/');
                // Wait for page transition to complete
                setTimeout(() => {
                    if (!cancelled) {
                        setActive(true);
                        window.__ponyoTutorialActive = true;
                    }
                }, 1500); // Reduced from 2500ms
            } else {
                // Already on home, start tutorial after brief delay
                setTimeout(() => {
                    if (!cancelled) {
                        setActive(true);
                        window.__ponyoTutorialActive = true;
                    }
                }, 1000); // Reduced from 2500ms
            }
        };

        checkNewUser();
        return () => { cancelled = true; };
    }, [user?.id, user?._id, user?.isOnboarded]); // eslint-disable-line react-hooks/exhaustive-deps

    // ─── Handle page navigation for the current step ───
    useEffect(() => {
        if (!active || exiting) return;

        const stepData = TUTORIAL_STEPS[currentStep];
        if (!stepData) return;

        // If we need to navigate to a different page
        if (stepData.page && location.pathname !== stepData.page) {
            setPageReady(false);
            setSpotlightRect(null);
            setSpeechPos(null);
            navigate(stepData.page);
            return;
        }

        // Page is correct — wait for DOM to render, then execute
        setPageReady(false);
        const renderTimer = setTimeout(() => {
            setPageReady(true);
        }, 500); // Reduced from 800ms for faster response

        return () => clearTimeout(renderTimer);
    }, [active, currentStep, location.pathname, exiting]); // eslint-disable-line react-hooks/exhaustive-deps

    // ─── Execute step when page is ready ───
    useEffect(() => {
        if (!active || exiting || !pageReady) return;

        const stepData = TUTORIAL_STEPS[currentStep];
        if (!stepData) return;

        executeStep(stepData);
    }, [pageReady]); // eslint-disable-line react-hooks/exhaustive-deps

    // ─── Execute a step ───
    const executeStep = useCallback((stepData) => {
        // Clean up previous sidebar highlight
        if (prevSidebarRef.current) {
            const prevEl = document.querySelector(prevSidebarRef.current);
            if (prevEl) prevEl.classList.remove('tutorial-highlight');
            prevSidebarRef.current = null;
        }

        // Highlight sidebar item if specified
        if (stepData.sidebarHighlight) {
            const sidebarEl = document.querySelector(stepData.sidebarHighlight);
            if (sidebarEl) {
                sidebarEl.classList.add('tutorial-highlight');
                prevSidebarRef.current = stepData.sidebarHighlight;
            }
        }

        // Update spotlight
        if (stepData.target) {
            const el = document.querySelector(stepData.target);
            if (el) {
                const rect = el.getBoundingClientRect();
                const padding = stepData.spotlightPadding || 8;
                const sRect = {
                    top: rect.top - padding,
                    left: rect.left - padding,
                    width: rect.width + padding * 2,
                    height: rect.height + padding * 2,
                };
                setSpotlightRect(sRect);

                // Add highlight class to target
                el.classList.add('tutorial-highlight');

                // Determine speech bubble position
                const isSidebar = isSidebarSelector(stepData.target) || rect.left < 200;
                if (isSidebar) {
                    setSpeechPos({
                        top: rect.top + rect.height / 2,
                        left: rect.right + padding + 16,
                        side: 'right',
                    });
                } else {
                    // Position above or below depending on space
                    const hasSpaceAbove = rect.top > 200;
                    if (hasSpaceAbove) {
                        setSpeechPos({
                            top: rect.top - padding - 12,
                            left: rect.left + rect.width / 2,
                            side: 'above',
                        });
                    } else {
                        setSpeechPos({
                            top: rect.bottom + padding + 12,
                            left: rect.left + rect.width / 2,
                            side: 'below',
                        });
                    }
                }

                // Auto-scroll to element
                setTimeout(() => {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 100);

                // Ponyo speech
                if (window.Ponyo && stepData.speech) {
                    window.Ponyo.say(stepData.speech, 30000);
                }
            } else {
                // Target not found — show floating speech
                setSpotlightRect(null);
                setSpeechPos(null);
                if (window.Ponyo && stepData.speech) {
                    window.Ponyo.say(stepData.speech, 30000);
                }
            }
        } else {
            // No target — floating/centered speech
            setSpotlightRect(null);
            setSpeechPos(null);
            if (window.Ponyo && stepData.speech) {
                window.Ponyo.say(stepData.speech, 30000);
            }
        }

        // Set emotion
        if (stepData.emotion && window.Ponyo) {
            window.Ponyo.emotion(stepData.emotion);
        }

        // Play special action
        if (stepData.action === 'celebrate' && window.Ponyo) {
            setTimeout(() => window.Ponyo.celebrate(), 500);
        }
    }, []);

    // ─── Cleanup highlight from a step ───
    const cleanupStep = useCallback((stepIndex) => {
        const prevStep = TUTORIAL_STEPS[stepIndex];
        if (prevStep?.target) {
            const el = document.querySelector(prevStep.target);
            if (el) el.classList.remove('tutorial-highlight');
        }
        if (prevStep?.sidebarHighlight) {
            const el = document.querySelector(prevStep.sidebarHighlight);
            if (el) el.classList.remove('tutorial-highlight');
        }
    }, []);

    // ─── Next step (ONLY way to advance) ───
    const goNext = useCallback(() => {
        cleanupStep(currentStep);

        if (currentStep >= totalSteps - 1) {
            completeTutorial();
            return;
        }

        setCurrentStep(prev => prev + 1);
    }, [currentStep, totalSteps, cleanupStep]);

    // ─── Complete tutorial ───
    const completeTutorial = useCallback(() => {
        setExiting(true);
        setShowBubbles(true);
        setSpotlightRect(null);
        setSpeechPos(null);

        // Clean up last sidebar highlight
        if (prevSidebarRef.current) {
            const el = document.querySelector(prevSidebarRef.current);
            if (el) el.classList.remove('tutorial-highlight');
            prevSidebarRef.current = null;
        }

        // Navigate back to home
        navigate('/');

        // Ponyo goodbye
        if (window.Ponyo) {
            window.Ponyo.say('Mình sẽ luôn ở đây khi bạn cần! 🐟', 4000);
            window.Ponyo.emotion('happy');
        }

        // Mark as completed
        const userId = user?.id || user?._id;
        if (userId) {
            localStorage.setItem(getStorageKey(userId), 'true');
        }
        window.__ponyoTutorialActive = false;

        // Remove tutorial after animation
        setTimeout(() => {
            setActive(false);
            setExiting(false);
            setShowBubbles(false);
            setCurrentStep(0);
        }, 3000);
    }, [user, navigate]);

    // ─── Don't render if not active ───
    if (!active) return null;

    const currentStepData = TUTORIAL_STEPS[currentStep];

    return (
        <>
            {/* Dark overlay — blocks ALL clicks */}
            <div
                className={`tutorial-overlay ${!exiting ? 'active' : ''} ${exiting ? 'tutorial-exiting' : 'tutorial-entering'}`}
                onClick={(e) => e.stopPropagation()}
            />

            {/* Spotlight on target element */}
            {spotlightRect && !exiting && (
                <div
                    className="tutorial-spotlight"
                    style={{
                        top: `${spotlightRect.top}px`,
                        left: `${spotlightRect.left}px`,
                        width: `${spotlightRect.width}px`,
                        height: `${spotlightRect.height}px`,
                    }}
                />
            )}

            {/* Speech bubble — positioned near target */}
            {speechPos && currentStepData?.speech && !exiting && (
                <div
                    className={`tutorial-speech-bubble tutorial-speech-${speechPos.side}`}
                    style={speechPos.side === 'right' ? {
                        top: `${speechPos.top}px`,
                        left: `${speechPos.left}px`,
                        transform: 'translateY(-50%)',
                    } : speechPos.side === 'below' ? {
                        top: `${speechPos.top}px`,
                        left: `${speechPos.left}px`,
                        transform: 'translateX(-50%)',
                    } : {
                        top: `${speechPos.top}px`,
                        left: `${speechPos.left}px`,
                        transform: 'translate(-50%, -100%)',
                    }}
                >
                    {currentStepData.speech}
                </div>
            )}

            {/* Centered speech for steps without target */}
            {!speechPos && currentStepData?.speech && !exiting && (
                <div className="tutorial-speech-bubble tutorial-speech-center">
                    {currentStepData.speech}
                </div>
            )}

            {/* Progress bar */}
            {!exiting && (
                <div className="tutorial-progress">
                    <div className="tutorial-progress-fill" style={{ width: `${progress}%` }} />
                </div>
            )}

            {/* Controls — ONLY "Tiếp theo" button, no skip */}
            {!exiting && (
                <div className="tutorial-controls">
                    <span className="tutorial-step-badge">
                        {currentStep + 1} / {totalSteps}
                    </span>
                    <button className="tutorial-next-btn" onClick={goNext}>
                        {currentStep >= totalSteps - 1 ? 'Hoàn thành ✨' : 'Tiếp theo →'}
                    </button>
                </div>
            )}

            {/* Celebration bubbles */}
            {showBubbles && (
                <div className="tutorial-bubbles">
                    {[...Array(8)].map((_, i) => (
                        <div key={i} className="tutorial-bubble" />
                    ))}
                </div>
            )}
        </>
    );
}
