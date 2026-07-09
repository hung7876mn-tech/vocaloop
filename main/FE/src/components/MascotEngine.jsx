import { useState, useEffect, useRef, useCallback, useReducer } from 'react';
import { PONYO_MOODS } from '../hooks/usePonyoState';
import PonyoStudio from './PonyoStudio';
import '../styles/MascotEngine.css';

// ─── FSM States ───
const STATES = {
    IDLE: 'idle',
    GUIDING: 'guiding',
    REACTING: 'reacting',
    CELEBRATING: 'celebrating',
    WAITING: 'waiting',
};

// ─── Reducer ───
function mascotReducer(state, action) {
    switch (action.type) {
        case 'SET_STATE':
            return { ...state, fsm: action.fsm };
        case 'SET_MOOD':
            return { ...state, mood: action.mood };
        case 'SET_ANIMATION':
            return { ...state, animation: action.animation };
        case 'SET_SPEECH':
            return { ...state, speech: action.speech, speechVisible: !!action.speech };
        case 'HIDE_SPEECH':
            return { ...state, speechVisible: false };
        case 'SET_POSITION':
            return { ...state, position: action.position };
        case 'SET_SHRUNK':
            return { ...state, shrunk: action.shrunk };
        case 'SET_GUIDING':
            return { ...state, fsm: STATES.GUIDING, guideTarget: action.selector };
        case 'CLEAR_GUIDE':
            return { ...state, fsm: STATES.IDLE, guideTarget: null };
        case 'SET_CONFETTI':
            return { ...state, confettiActive: action.active };
        default:
            return state;
    }
}

const initialState = {
    fsm: STATES.IDLE,
    mood: 'calm',
    animation: '',
    speech: '',
    speechVisible: false,
    position: null,       // null = default bottom-right, or {x, y}
    shrunk: false,
    guideTarget: null,
    confettiActive: false,
};

// ─── Dialogue lines for attention system ───
const ATTENTION_LINES = [
    'Bạn ơi, mình cùng học tiếp nha! 📖',
    'Ponyo vẫn đang chờ bạn đây! 🐟',
    'Thử làm một bài quiz nhé? 🎯',
    'Đừng quên ôn từ vựng hôm nay! 💡',
    'Mình cùng luyện tập thôi nào! 🚀',
];

export default function MascotEngine() {
    const [state, dispatch] = useReducer(mascotReducer, initialState);
    const containerRef = useRef(null);
    const idleTimerRef = useRef(null);
    const speechTimerRef = useRef(null);
    const blinkTimerRef = useRef(null);
    const animTimerRef = useRef(null);
    const [isBlinking, setIsBlinking] = useState(false);
    const [entered, setEntered] = useState(false);
    const [studioOpen, setStudioOpen] = useState(false);

    // ─── Get current sprite ───
    const currentMood = PONYO_MOODS[state.mood] || PONYO_MOODS.calm;

    // ─── Entrance animation ───
    useEffect(() => {
        const timer = setTimeout(() => setEntered(true), 100);
        return () => clearTimeout(timer);
    }, []);

    // ─── Blink system (every 3–5s) ───
    useEffect(() => {
        function scheduleBlink() {
            const delay = 3000 + Math.random() * 2000; // 3–5s
            blinkTimerRef.current = setTimeout(() => {
                setIsBlinking(true);
                setTimeout(() => setIsBlinking(false), 150); // blink duration
                scheduleBlink();
            }, delay);
        }
        scheduleBlink();
        return () => clearTimeout(blinkTimerRef.current);
    }, []);

    // ─── Idle attention system (10s no interaction) ───
    const resetIdleTimer = useCallback(() => {
        clearTimeout(idleTimerRef.current);
        // If we were in waiting state, return to idle
        if (state.fsm === STATES.WAITING) {
            dispatch({ type: 'SET_STATE', fsm: STATES.IDLE });
            dispatch({ type: 'SET_ANIMATION', animation: '' });
        }
        idleTimerRef.current = setTimeout(() => {
            if (state.fsm === STATES.IDLE) {
                dispatch({ type: 'SET_STATE', fsm: STATES.WAITING });
                dispatch({ type: 'SET_ANIMATION', animation: 'mascot-anim-orbit' });
                // Random attention message
                const line = ATTENTION_LINES[Math.floor(Math.random() * ATTENTION_LINES.length)];
                showSpeech(line);
            }
        }, 15000); // 15s of inactivity
    }, [state.fsm]);

    useEffect(() => {
        const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
        events.forEach(e => window.addEventListener(e, resetIdleTimer, { passive: true }));
        resetIdleTimer();
        return () => {
            events.forEach(e => window.removeEventListener(e, resetIdleTimer));
            clearTimeout(idleTimerRef.current);
        };
    }, [resetIdleTimer]);

    // ─── Speech bubble helper ───
    const showSpeech = useCallback((text, duration = 4000) => {
        clearTimeout(speechTimerRef.current);
        dispatch({ type: 'SET_SPEECH', speech: text });
        speechTimerRef.current = setTimeout(() => {
            dispatch({ type: 'HIDE_SPEECH' });
            // Clear text after fade-out transition
            setTimeout(() => dispatch({ type: 'SET_SPEECH', speech: '' }), 400);
        }, duration);
    }, []);

    // ─── Trigger animation with auto-clear ───
    const playAnimation = useCallback((animClass, duration = 800) => {
        clearTimeout(animTimerRef.current);
        dispatch({ type: 'SET_ANIMATION', animation: animClass });
        animTimerRef.current = setTimeout(() => {
            dispatch({ type: 'SET_ANIMATION', animation: '' });
        }, duration);
    }, []);

    // ─── Move to element ───
    const moveTo = useCallback((selector) => {
        try {
            const el = document.querySelector(selector);
            if (!el) return;
            const rect = el.getBoundingClientRect();
            dispatch({
                type: 'SET_POSITION',
                position: {
                    x: rect.left - 100,
                    y: rect.top + rect.height / 2 - 45
                }
            });
        } catch (e) {
            console.warn('[Ponyo] Invalid selector:', selector);
        }
    }, []);

    // ─── Return to default position ───
    const returnHome = useCallback(() => {
        dispatch({ type: 'SET_POSITION', position: null });
    }, []);

    // ─── EMOTION handler ───
    const handleEmotion = useCallback((emotion) => {
        const mood = PONYO_MOODS[emotion] ? emotion : 'calm';
        dispatch({ type: 'SET_MOOD', mood });
        dispatch({ type: 'SET_STATE', fsm: STATES.REACTING });

        // Play appropriate animation
        switch (emotion) {
            case 'happy':
                playAnimation('mascot-anim-bounce', 700);
                break;
            case 'streak':
                playAnimation('mascot-anim-bounce', 700);
                break;
            case 'wrong':
                playAnimation('mascot-anim-shake', 600);
                break;
            case 'battle':
                playAnimation('mascot-anim-pulse', 2000);
                break;
            default:
                break;
        }

        // Return to idle after reaction
        setTimeout(() => {
            dispatch({ type: 'SET_STATE', fsm: STATES.IDLE });
            // Only reset mood back to calm for transient reactions
            if (['happy', 'wrong'].includes(emotion)) {
                setTimeout(() => dispatch({ type: 'SET_MOOD', mood: 'calm' }), 1500);
            }
        }, 2000);
    }, [playAnimation]);

    // ─── CELEBRATE handler ───
    const handleCelebrate = useCallback(() => {
        dispatch({ type: 'SET_STATE', fsm: STATES.CELEBRATING });
        dispatch({ type: 'SET_MOOD', mood: 'happy' });
        playAnimation('mascot-anim-celebrate', 900);
        dispatch({ type: 'SET_CONFETTI', active: true });

        setTimeout(() => {
            dispatch({ type: 'SET_CONFETTI', active: false });
        }, 1200);

        setTimeout(() => {
            dispatch({ type: 'SET_STATE', fsm: STATES.IDLE });
            dispatch({ type: 'SET_MOOD', mood: 'calm' });
        }, 3000);
    }, [playAnimation]);

    // ─── GUIDE handler ───
    const handleGuide = useCallback((selector, text) => {
        dispatch({ type: 'SET_GUIDING', selector });
        moveTo(selector);
        if (text) showSpeech(text, 6000);

        // Listen for click on target to stop guiding
        const checkClick = (e) => {
            try {
                const target = document.querySelector(selector);
                if (target && (target === e.target || target.contains(e.target))) {
                    dispatch({ type: 'CLEAR_GUIDE' });
                    returnHome();
                    dispatch({ type: 'HIDE_SPEECH' });
                    window.removeEventListener('click', checkClick);
                }
            } catch (_) { /* ignore */ }
        };
        window.addEventListener('click', checkClick);

        // Auto-stop guiding after 10s
        setTimeout(() => {
            dispatch({ type: 'CLEAR_GUIDE' });
            returnHome();
            window.removeEventListener('click', checkClick);
        }, 10000);
    }, [moveTo, returnHome, showSpeech]);

    // ─── SHRINK handler ───
    const handleShrink = useCallback(() => {
        dispatch({ type: 'SET_SHRUNK', shrunk: true });
        returnHome();
        showSpeech('Ponyo luôn ở đây nhé! 🐟', 3000);
    }, [returnHome, showSpeech]);

    // ─── EXPAND handler ───
    const handleExpand = useCallback(() => {
        dispatch({ type: 'SET_SHRUNK', shrunk: false });
    }, []);

    // ─── Listen to custom events ───
    useEffect(() => {
        const onEmotion = (e) => handleEmotion(e.detail?.emotion);
        const onSay = (e) => showSpeech(e.detail?.text, e.detail?.duration);
        const onGuide = (e) => handleGuide(e.detail?.selector, e.detail?.text);
        const onCelebrate = () => handleCelebrate();
        const onShrink = () => handleShrink();
        const onExpand = () => handleExpand();

        window.addEventListener('ponyo:emotion', onEmotion);
        window.addEventListener('ponyo:say', onSay);
        window.addEventListener('ponyo:guide', onGuide);
        window.addEventListener('ponyo:celebrate', onCelebrate);
        window.addEventListener('ponyo:shrink', onShrink);
        window.addEventListener('ponyo:expand', onExpand);

        return () => {
            window.removeEventListener('ponyo:emotion', onEmotion);
            window.removeEventListener('ponyo:say', onSay);
            window.removeEventListener('ponyo:guide', onGuide);
            window.removeEventListener('ponyo:celebrate', onCelebrate);
            window.removeEventListener('ponyo:shrink', onShrink);
            window.removeEventListener('ponyo:expand', onExpand);
        };
    }, [handleEmotion, showSpeech, handleGuide, handleCelebrate, handleShrink, handleExpand]);

    // ─── Expose global API: window.Ponyo ───
    useEffect(() => {
        window.Ponyo = {
            say: (text, duration) => {
                window.dispatchEvent(new CustomEvent('ponyo:say', { detail: { text, duration } }));
            },
            emotion: (emotion) => {
                window.dispatchEvent(new CustomEvent('ponyo:emotion', { detail: { emotion } }));
            },
            guide: (selector, text) => {
                window.dispatchEvent(new CustomEvent('ponyo:guide', { detail: { selector, text } }));
            },
            celebrate: () => {
                window.dispatchEvent(new CustomEvent('ponyo:celebrate'));
            },
            shrink: () => {
                window.dispatchEvent(new CustomEvent('ponyo:shrink'));
            },
            expand: () => {
                window.dispatchEvent(new CustomEvent('ponyo:expand'));
            },
        };
        return () => { delete window.Ponyo; };
    }, []);

    // ─── Welcome message on first load (skip if tutorial is active) ───
    useEffect(() => {
        const timer = setTimeout(() => {
            if (!window.__ponyoTutorialActive) {
                showSpeech('Chào bạn! Ponyo sẵn sàng cùng bạn học nè! 🎉', 5000);
            }
        }, 2000);
        return () => clearTimeout(timer);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ─── Build container classes ───
    const containerClasses = [
        'mascot-engine',
        !entered ? 'mascot-entering' : '',
        state.shrunk ? 'mascot-shrunk' : '',
        state.position ? 'mascot-moving' : '',
    ].filter(Boolean).join(' ');

    // ─── Position style ───
    const positionStyle = state.position
        ? {
            left: `${state.position.x}px`,
            top: `${state.position.y}px`,
            right: 'auto',
            bottom: 'auto',
        }
        : {};

    // ─── Sprite classes ───
    const spriteClasses = [
        'mascot-sprite-wrap',
        `mood-${state.mood}`,
        state.animation,
    ].filter(Boolean).join(' ');

    // ─── Click on mascot ───
    const handleMascotClick = () => {
        if (state.shrunk) {
            handleExpand();
            return;
        }
        // Open Ponyo Studio
        playAnimation('mascot-anim-bounce', 600);
        setStudioOpen(true);
    };

    return (
        <div
            ref={containerRef}
            className={containerClasses}
            style={positionStyle}
        >
            {/* Sprite */}
            <div className={spriteClasses} onClick={handleMascotClick}>
                <img
                    src={currentMood.image}
                    alt={`Ponyo - ${state.mood}`}
                    draggable={false}
                />
                {/* Blink overlay */}
                <div className={`mascot-blink-overlay ${isBlinking ? 'blinking' : ''}`} />

                {/* Confetti particles */}
                {state.confettiActive && (
                    <>
                        {[...Array(6)].map((_, i) => (
                            <div key={i} className="mascot-confetti active" />
                        ))}
                    </>
                )}

                {/* Guidance pointing indicator */}
                {state.fsm === STATES.GUIDING && (
                    <div className="mascot-guide-indicator" />
                )}
            </div>

            {/* Speech Bubble */}
            <div className={`mascot-speech-bubble ${state.speechVisible ? 'visible' : ''}`}>
                {state.speech}
            </div>

            {/* Ponyo Studio */}
            <PonyoStudio isOpen={studioOpen} onClose={() => setStudioOpen(false)} />
        </div>
    );
}
