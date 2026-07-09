import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { gamesService, vocabService } from '../services/api';
import GameResult from '../components/GameResult';
import { playSound } from '../utils/audio';
import { updateComboEffects } from '../utils/comboEffects';
import './FlashcardGame.css';

function FlashcardGame() {
    const { setId } = useParams();
    const [searchParams] = useSearchParams();
    const limit = searchParams.get('limit');
    const mastery = searchParams.get('mastery');
    const navigate = useNavigate();

    const [vocabs, setVocabs] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [loading, setLoading] = useState(true);
    const [gameFinished, setGameFinished] = useState(false);

    // Tracking for result
    const [knownWords, setKnownWords] = useState([]);
    const [unknownWords, setUnknownWords] = useState([]);

    // Combo & Effects State
    const [streak, setStreak] = useState(0);
    const [comboMessage, setComboMessage] = useState(null);
    const [glowLevel, setGlowLevel] = useState(0);

    // Toggle Confirm Modal State
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [isVietnamese, setIsVietnamese] = useState(false); // false: EN -> VN, true: VN -> EN


    useEffect(() => {
        loadGame();
    }, [setId, limit, mastery]);

    const loadGame = async () => {
        try {
            const response = await gamesService.getFlashcard(setId, limit ? Number(limit) : undefined, mastery || undefined);
            const data = response.data;
            setVocabs(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Error loading game:', error);
            setVocabs([]);
        } finally {
            setLoading(false);
        }
    };

    const handleFlip = () => {
        setIsFlipped(!isFlipped);
    };

    const speak = (text) => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        window.speechSynthesis.speak(utterance);
    };

    const updateCombo = (newStreak) => {
        updateComboEffects(newStreak, setGlowLevel, setComboMessage);
    };

    const handleNext = (known) => {
        const currentVocab = vocabs[currentIndex];

        if (known) {
            setKnownWords(prev => [...prev, currentVocab]);
            vocabService.submitPracticeResult(currentVocab.id, true).catch(console.error);

            const newStreak = streak + 1;
            setStreak(newStreak);
            updateCombo(newStreak);
        } else {
            setUnknownWords(prev => [...prev, currentVocab]);
            vocabService.submitPracticeResult(currentVocab.id, false).catch(console.error);

            setStreak(0);
            setGlowLevel(0);
            setComboMessage(null);
            playSound('wrong');
        }

        // Animation delay for smooth transition
        setIsFlipped(false);
        setTimeout(() => {
            if (currentIndex < vocabs.length - 1) {
                setCurrentIndex(prev => prev + 1);
            } else {
                setGameFinished(true);
            }
        }, 200);
    };

    // Manual navigation (skip/back)
    const handleSkip = (direction) => {
        if (direction === 'next') {
            if (currentIndex < vocabs.length - 1) {
                setIsFlipped(false);
                setCurrentIndex(prev => prev + 1);
                // Reset streak on manual skip? Or keep it? keeping it for now, user didn't specify.
                // Usually skip doesn't break streak if not graded, but implies "don't know"?
                // Let's keep streak as is for manual skip to avoid frustration.
            } else {
                setGameFinished(true); // End if trying to skip last one
            }
        } else if (direction === 'prev') {
            if (currentIndex > 0) {
                setIsFlipped(false);
                setCurrentIndex(prev => prev - 1);
            }
        }
    };

    // Keyboard Shortcuts
    // Keyboard Shortcuts
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (gameFinished || loading || vocabs.length === 0) return;

            switch (e.code) {
                case 'Space':
                    e.preventDefault();
                    handleFlip();
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    // User request says "Next" button exists. Linking ArrowRight to Skip Next for nav.
                    handleSkip('next');
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    handleSkip('prev');
                    break;
                case 'KeyS':
                    e.preventDefault();
                    if (vocabs[currentIndex]) speak(vocabs[currentIndex].word);
                    break;
                case 'Digit1':
                case 'Numpad1':
                    e.preventDefault();
                    handleNext(false); // Quên
                    break;
                case 'Digit2':
                case 'Numpad2':
                    e.preventDefault();
                    handleNext(true); // Thuộc
                    break;
                default:
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [currentIndex, isFlipped, gameFinished, loading, vocabs]);


    if (loading) return <div className="game-container">Loading data...</div>;

    if (vocabs.length === 0) return (
        <div className="game-container">
            <div className="empty-state">
                <h2>Không có từ vựng nào</h2>
                <button onClick={() => navigate('/sets')} className="btn-action btn-remember" style={{ marginTop: 20 }}>Quay lại</button>
            </div>
        </div>
    );

    if (gameFinished) {
        return <GameResult correctWords={knownWords} wrongWords={unknownWords} gameType="flashcard" setId={setId} />;
    }

    const currentVocab = vocabs[currentIndex];

    // Guard: currentVocab may be undefined if API returned unexpected format or race condition
    if (!currentVocab) {
        return (
            <div className="game-container">
                <div className="empty-state">
                    <h2>Không có từ vựng nào</h2>
                    <button onClick={() => navigate('/practice')} className="btn-action btn-remember" style={{ marginTop: 20 }}>Quay lại</button>
                </div>
            </div>
        );
    }

    const progress = ((currentIndex + 1) / vocabs.length) * 100;

    // Difficulty logic: Hide specific elements if streak >= 5
    const isHardMode = streak >= 5;

    return (
        <div className="flashcard-game-container">
            {/* Top Bar: Progress Pill with integrated progress bar */}
            {/* Top Bar: Progress Pill with integrated progress bar */}
            <div className="game-top-bar">
                <div className="progress-pill">
                    {/* Left Group */}
                    <div className="pill-left">
                        <div className="score-badge">
                            <span>🔥</span> {streak * 10}
                        </div>
                        <div className="counter-text">
                            {currentIndex + 1} / {vocabs.length}
                        </div>
                    </div>

                    {/* Center Group */}
                    <div className="pill-center">
                        <span className="toggle-text">VN-EN</span>
                        <label className="switch-toggle">
                            <input
                                type="checkbox"
                                checked={isVietnamese}
                                onChange={(e) => {
                                    e.preventDefault(); // Prevent immediate toggle
                                    setShowConfirmModal(true);
                                }}
                            />
                            <span className="slider round"></span>
                        </label>
                    </div>

                    {/* Confirmation Modal */}
                    {showConfirmModal && (
                        <div className="modal-overlay">
                            <div className="confirm-modal">
                                <h3 className="confirm-title">Xác nhận thay đổi chế độ</h3>
                                <p className="confirm-content">
                                    Bạn có muốn chuyển sang chế độ {isVietnamese ? 'Từ → Nghĩa (EN → VN)' : 'Nghĩa → Từ (VN → EN)'}?
                                </p>
                                <div className="confirm-actions">
                                    <button
                                        className="btn-cancel"
                                        onClick={() => setShowConfirmModal(false)}
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        className="btn-confirm"
                                        onClick={() => {
                                            setIsVietnamese(!isVietnamese);
                                            setShowConfirmModal(false);
                                        }}
                                    >
                                        Đồng ý
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Right Group */}
                    <div className="pill-right">
                        <button onClick={() => { setVocabs([]); setCurrentIndex(0); setIsFlipped(false); setGameFinished(false); setKnownWords([]); setUnknownWords([]); setStreak(0); setComboMessage(null); setGlowLevel(0); setShowConfirmModal(false); setLoading(true); loadGame(); }} className="btn-pill-text">↻ Chơi lại</button>
                        <button onClick={() => navigate('/practice')} className="btn-pill-text btn-exit">Thoát</button>
                    </div>

                    {/* Integrated Progress Bar at bottom of pill */}
                    <div className="progress-bar-bg">
                        <div
                            className="progress-bar-fill"
                            style={{ width: `${progress}%` }}
                        ></div>
                    </div>
                </div>
            </div>

            {/* Streak Counter & Message - Positioned below Top Bar */}
            <div className="combo-area-container">
                {streak > 1 && (
                    <div className="combo-badge">
                        <span className="combo-fire-icon">🔥</span> COMBO: {streak}
                    </div>
                )}

                {comboMessage && (
                    <div className="combo-message-container">
                        <div className="combo-message-text">{comboMessage}</div>
                    </div>
                )}
            </div>

            {/* Main Flashcard 3D */}
            <div className={`flashcard-area glow-level-${glowLevel}`} onClick={handleFlip}>
                <div className={`flashcard ${isFlipped ? 'flipped' : ''}`}>
                    {/* Front Face */}
                    <div className="card-face card-front">
                        <div className="card-label">{isVietnamese ? 'NGHĨA TIẾNG VIỆT' : 'TỪ TIẾNG ANH'}</div>

                        <h1 className={`word-display ${isVietnamese ? 'vietnamese-text' : ''}`}>
                            {isVietnamese ? currentVocab.meaning : currentVocab.word}
                        </h1>

                        {!isVietnamese && (
                            <>
                                <div className={`part-of-speech-badge ${isHardMode && !isFlipped ? 'blur-text' : ''}`}>
                                    {currentVocab.type || currentVocab.partOfSpeech || 'noun'}
                                </div>

                                <div className={`phonetic ${isHardMode && !isFlipped ? 'blur-text' : ''}`}>
                                    {currentVocab.pronunciation || '/.../'}
                                </div>
                            </>
                        )}

                        <div className="hint-text">
                            <span>👆</span> Nhấn Space hoặc click để lật
                        </div>
                    </div>

                    {/* Back Face */}
                    <div className="card-face card-back">
                        <div className="card-label">{isVietnamese ? 'TỪ TIẾNG ANH' : 'NGHĨA TIẾNG VIỆT'}</div>

                        <h2 className={`meaning-text ${isVietnamese ? 'english-text' : ''}`}>
                            {isVietnamese ? currentVocab.word : currentVocab.meaning}
                        </h2>

                        {isVietnamese && (
                            <>
                                <div className="part-of-speech-badge" style={{ margin: '10px auto' }}>
                                    {currentVocab.type || currentVocab.partOfSpeech || 'noun'}
                                </div>
                                <div className="phonetic" style={{ marginBottom: '10px' }}>
                                    {currentVocab.pronunciation || '/.../'}
                                </div>
                            </>
                        )}

                        {currentVocab.example && (
                            <div className="example-box">
                                "{currentVocab.example}"
                            </div>
                        )}
                        <div className="hint-text">
                            <span>👆</span> Nhấn Space hoặc click để lật lại
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Controls with Individual Shortcut Hints */}
            <div className="game-controls" style={{ alignItems: 'flex-start' }}>
                {/* Prev */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <button className="btn-nav-arrow" onClick={() => handleSkip('prev')} disabled={currentIndex === 0}>
                        ‹ Trước
                    </button>
                    <span style={{ fontSize: 12, color: '#bdc3c7', fontWeight: 500 }}>Phím ←</span>
                </div>

                {/* Speak */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <button className="btn-icon-circle" onClick={() => speak(currentVocab.word)} title="Phím S">
                        🔊
                    </button>
                    <span style={{ fontSize: 12, color: '#bdc3c7', fontWeight: 500 }}>Phím S</span>
                </div>

                {/* Forgot */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <button className="btn-action btn-forgot" onClick={() => handleNext(false)}>
                        ✕ Quên
                    </button>
                    <span style={{ fontSize: 12, color: '#bdc3c7', fontWeight: 500 }}>Phím 1</span>
                </div>

                {/* Remember */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <button className="btn-action btn-remember" onClick={() => handleNext(true)}>
                        ✓ Thuộc
                    </button>
                    <span style={{ fontSize: 12, color: '#bdc3c7', fontWeight: 500 }}>Phím 2</span>
                </div>

                {/* Next */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <button className="btn-nav-arrow next" onClick={() => handleSkip('next')}>
                        Tiếp ›
                    </button>
                    <span style={{ fontSize: 12, color: '#bdc3c7', fontWeight: 500 }}>Phím →</span>
                </div>
            </div>
        </div>
    );
}

export default FlashcardGame;
