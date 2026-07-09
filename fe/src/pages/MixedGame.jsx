import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { gamesService, vocabService } from '../services/api';
import { playSound } from '../utils/audio';
import GameResult from '../components/GameResult';
import './FlashcardGame.css';
import './MixedGame.css';

const QUESTION_TYPES = ['quiz', 'reverse', 'typing', 'listening'];
const TYPE_LABELS = {
    quiz: { icon: '🎯', label: 'Trắc nghiệm', cls: 'quiz' },
    reverse: { icon: '🔄', label: 'Nghĩa → Từ', cls: 'reverse' },
    typing: { icon: '✍️', label: 'Chép chính tả', cls: 'typing' },
    listening: { icon: '🎧', label: 'Nghe & viết', cls: 'listening' },
};

function MixedGame() {
    const { setId } = useParams();
    const [searchParams] = useSearchParams();
    const limit = searchParams.get('limit');
    const mastery = searchParams.get('mastery');
    const navigate = useNavigate();

    const [questions, setQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [userInput, setUserInput] = useState('');
    const [feedback, setFeedback] = useState(null);
    const [score, setScore] = useState(0);
    const [loading, setLoading] = useState(true);
    const inputRef = useRef(null);

    const [correctWords, setCorrectWords] = useState([]);
    const [wrongWords, setWrongWords] = useState([]);
    const [gameFinished, setGameFinished] = useState(false);

    // Combo & Effects State
    const [streak, setStreak] = useState(0);
    const [comboMessage, setComboMessage] = useState(null);
    const [glowLevel, setGlowLevel] = useState(0);

    // HUD State
    const [timer, setTimer] = useState(0);
    const [lives, setLives] = useState(5);

    useEffect(() => { loadData(); }, [setId, limit, mastery]);

    // Timer
    useEffect(() => {
        if (!loading && !gameFinished && questions.length > 0) {
            const interval = setInterval(() => setTimer(t => t + 1), 1000);
            return () => clearInterval(interval);
        }
    }, [loading, gameFinished, questions.length]);

    // Auto-focus input for typing/listening questions
    useEffect(() => {
        if (questions.length > 0 && !feedback) {
            const currentQ = questions[currentIndex];
            if (currentQ && (currentQ.type === 'typing' || currentQ.type === 'listening')) {
                setTimeout(() => inputRef.current?.focus(), 100);
            }
            if (currentQ && currentQ.type === 'listening') {
                setTimeout(() => playAudio(currentQ.word), 400);
            }
        }
    }, [currentIndex, questions, feedback]);

    const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

    const loadData = async (reset = false) => {
        if (reset) {
            setCurrentIndex(0); setSelectedAnswer(null); setUserInput('');
            setFeedback(null); setScore(0); setCorrectWords([]);
            setWrongWords([]); setStreak(0); setGlowLevel(0);
            setComboMessage(null); setTimer(0); setLives(5);
            setGameFinished(false);
        }
        try {
            const response = await gamesService.getFlashcard(setId, limit ? Number(limit) : undefined, mastery || undefined);
            prepareQuestions(response.data);
        } catch (error) { console.error('Error:', error); }
        finally { setLoading(false); }
    };

    const prepareQuestions = (data) => {
        if (!data || data.length === 0) { setQuestions([]); return; }

        // Read SRS settings from localStorage
        const savedSettings = localStorage.getItem('srsGameSettings');
        const settings = savedSettings ? JSON.parse(savedSettings) : null;

        const getLevelRange = (level) => {
            if (level <= 1) return '0-1';
            if (level === 2) return '1-2';
            if (level === 3) return '2-3';
            if (level === 4) return '3-4';
            return '4-5';
        };

        // Determine which types we can use
        const canQuiz = data.length >= 4; // Need 4+ for quiz options

        const newQuestions = data.map((item, idx) => {
            // Determine question type
            let type;
            if (settings) {
                const levelRange = getLevelRange(item.memoryLevel || 0);
                const settingType = settings[levelRange] || 'quiz';
                type = settingType;
            } else {
                // No settings: randomly pick from all types
                const availableTypes = canQuiz
                    ? QUESTION_TYPES
                    : QUESTION_TYPES.filter(t => t !== 'quiz' && t !== 'reverse');
                type = availableTypes[idx % availableTypes.length];
                // Shuffle it a bit
                if (Math.random() > 0.5 && availableTypes.length > 1) {
                    type = availableTypes[Math.floor(Math.random() * availableTypes.length)];
                }
            }

            // For quiz types, check if we have enough data
            if ((type === 'quiz' || type === 'reverse') && !canQuiz) {
                type = Math.random() > 0.5 ? 'typing' : 'listening';
            }

            // Build question based on type
            if (type === 'quiz') {
                const others = data.filter(w => w.id !== item.id).sort(() => 0.5 - Math.random());
                const options = [...others.slice(0, 3).map(w => w.meaning), item.meaning].sort(() => 0.5 - Math.random());
                return { ...item, type, options, correctAnswer: item.meaning, questionText: item.word, instruction: 'Chọn nghĩa đúng' };
            }
            if (type === 'reverse') {
                const others = data.filter(w => w.id !== item.id).sort(() => 0.5 - Math.random());
                const options = [...others.slice(0, 3).map(w => w.word), item.word].sort(() => 0.5 - Math.random());
                return { ...item, type, options, correctAnswer: item.word, questionText: item.meaning, instruction: 'Chọn từ tiếng Anh đúng' };
            }
            // typing & listening share same answer mechanism
            return { ...item, type };
        });

        setQuestions(newQuestions);
    };

    const playAudio = (word) => {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(word);
            utterance.lang = 'en-US';
            utterance.rate = 0.9;
            window.speechSynthesis.speak(utterance);
        }
    };

    const updateComboEffects = (newStreak) => {
        if (newStreak >= 10) {
            playSound('combo10');
            setGlowLevel(4);
            setComboMessage("👑 HỦY DIỆT!");
        } else if (newStreak >= 7) {
            playSound('combo5');
            setGlowLevel(3);
            setComboMessage("⚡ PHI THƯỜNG!");
        } else if (newStreak >= 5) {
            playSound('combo5');
            setGlowLevel(2);
            setComboMessage("🔥 XUẤT SẮC!");
        } else if (newStreak >= 3) {
            playSound('combo3');
            setGlowLevel(1);
            setComboMessage(newStreak === 3 ? "💪 RẤT TỐT!" : "💪");
        } else if (newStreak > 0) {
            playSound('correct');
            setGlowLevel(0);
            setComboMessage(newStreak === 1 ? "👍 Tốt" : "👍");
        } else {
            setGlowLevel(0);
            setComboMessage(null);
        }
        if (newStreak > 0) {
            setTimeout(() => setComboMessage(null), 1500);
        }
    };

    const handleQuizAnswer = async (answer) => {
        if (feedback) return;
        const currentQ = questions[currentIndex];
        const isCorrect = answer === currentQ.correctAnswer;
        setSelectedAnswer(answer);
        processAnswer(isCorrect, currentQ);
    };

    const handleTypingAnswer = async () => {
        if (feedback || !userInput.trim()) return;
        const currentQ = questions[currentIndex];
        const isCorrect = userInput.trim().toLowerCase() === currentQ.word.toLowerCase();
        processAnswer(isCorrect, currentQ);
    };

    const processAnswer = async (isCorrect, currentQ) => {
        setFeedback(isCorrect ? 'correct' : 'incorrect');

        if (isCorrect) {
            setScore(prev => prev + 1);
            setCorrectWords(prev => [...prev, currentQ]);
            const newStreak = streak + 1;
            setStreak(newStreak);
            updateComboEffects(newStreak);
        } else {
            setWrongWords(prev => [...prev, currentQ]);
            setStreak(0);
            setGlowLevel(0);
            setComboMessage(null);
            setLives(l => Math.max(0, l - 1));
            playSound('wrong');
        }

        try { await vocabService.submitPracticeResult(currentQ.id, isCorrect); } catch (e) { }

        setTimeout(() => {
            if (currentIndex < questions.length - 1) {
                setCurrentIndex(prev => prev + 1);
                setSelectedAnswer(null);
                setUserInput('');
                setFeedback(null);
            } else {
                setGameFinished(true);
            }
        }, isCorrect ? 1200 : 2000);
    };

    // --- RENDER HELPERS ---

    const renderQuizCard = (currentQ) => (
        <>
            <div className="mx-question-text">{currentQ.questionText}</div>
            {currentQ.phonetic && (
                <div className="mx-info-row">
                    <span className="mx-phonetic">{currentQ.phonetic}</span>
                    {currentQ.partOfSpeech && <span className="mx-pos-tag">{currentQ.partOfSpeech}</span>}
                </div>
            )}
            <div className="mx-question-sub">{currentQ.instruction}</div>
            <div className="mx-options">
                {currentQ.options.map((option, idx) => {
                    let cls = 'mx-option';
                    if (feedback) {
                        if (option === currentQ.correctAnswer) cls += ' correct';
                        else if (option === selectedAnswer) cls += ' wrong';
                        else cls += ' dimmed';
                    }
                    return (
                        <button key={idx} className={cls} onClick={() => handleQuizAnswer(option)} disabled={!!feedback}>
                            <span className="mx-option-num">{idx + 1}</span>
                            <span>{option}</span>
                        </button>
                    );
                })}
            </div>
        </>
    );

    const renderTypingCard = (currentQ) => (
        <>
            <div className="mx-prompt">
                <span className="mx-prompt-label">Nghĩa</span>
                <span className="mx-prompt-text">{currentQ.meaning}</span>
            </div>
            {currentQ.phonetic && (
                <div className="mx-info-row">
                    <span className="mx-phonetic">{currentQ.phonetic}</span>
                    {currentQ.partOfSpeech && <span className="mx-pos-tag">{currentQ.partOfSpeech}</span>}
                </div>
            )}
            <div className="mx-input-group">
                <input
                    ref={inputRef}
                    type="text"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !feedback) handleTypingAnswer(); }}
                    placeholder="Gõ từ tiếng Anh..."
                    disabled={!!feedback}
                    autoFocus
                    className={`mx-input ${feedback === 'correct' ? 'correct' : feedback === 'incorrect' ? 'incorrect' : ''}`}
                />
                {feedback === 'incorrect' && (
                    <div className="mx-answer-reveal">Đáp án đúng: <strong>{currentQ.word}</strong></div>
                )}
            </div>
            <button className="mx-check-btn" onClick={handleTypingAnswer} disabled={!!feedback || !userInput.trim()}>
                KIỂM TRA
            </button>
        </>
    );

    const renderListeningCard = (currentQ) => (
        <>
            <button className="mx-audio-btn" onClick={() => playAudio(currentQ.word)}>
                <span>🔊</span>
                <span className="mx-audio-label">NGHE</span>
            </button>
            {currentQ.phonetic && (
                <div className="mx-info-row">
                    <span className="mx-phonetic">{currentQ.phonetic}</span>
                    {currentQ.partOfSpeech && <span className="mx-pos-tag">{currentQ.partOfSpeech}</span>}
                </div>
            )}
            <div className="mx-input-group">
                <input
                    ref={inputRef}
                    type="text"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !feedback) handleTypingAnswer(); }}
                    placeholder="Nghe và gõ lại từ..."
                    disabled={!!feedback}
                    autoFocus
                    className={`mx-input ${feedback === 'correct' ? 'correct' : feedback === 'incorrect' ? 'incorrect' : ''}`}
                />
                {feedback === 'incorrect' && (
                    <div className="mx-answer-reveal">Đáp án đúng: <strong>{currentQ.word}</strong></div>
                )}
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button className="mx-footer-btn" onClick={() => playAudio(currentQ.word)} style={{ fontSize: '13px' }}>🔄 Nghe lại</button>
                <button className="mx-check-btn" onClick={handleTypingAnswer} disabled={!!feedback || !userInput.trim()}>
                    KIỂM TRA
                </button>
            </div>
        </>
    );

    const renderQuestion = () => {
        const currentQ = questions[currentIndex];
        const typeInfo = TYPE_LABELS[currentQ.type] || TYPE_LABELS.quiz;

        return (
            <div className={`mx-card glow-level-${glowLevel}`}>
                <span className={`mx-type-badge ${typeInfo.cls}`}>
                    {typeInfo.icon} {typeInfo.label}
                </span>

                {currentQ.type === 'quiz' && renderQuizCard(currentQ)}
                {currentQ.type === 'reverse' && renderQuizCard(currentQ)}
                {currentQ.type === 'typing' && renderTypingCard(currentQ)}
                {currentQ.type === 'listening' && renderListeningCard(currentQ)}
            </div>
        );
    };

    // --- EARLY RETURNS ---

    if (loading) return <div className="game-container"><p style={{ textAlign: 'center', color: '#64748b', paddingTop: '40px' }}>Đang tải...</p></div>;
    if (questions.length === 0) return <div className="game-container"><p style={{ textAlign: 'center', color: '#64748b', paddingTop: '40px' }}>Không đủ từ vựng.</p></div>;
    if (gameFinished) return <GameResult correctWords={correctWords} wrongWords={wrongWords} gameType="combined" setId={setId} />;

    const progress = ((currentIndex + 1) / questions.length) * 100;

    return (
        <div className="flashcard-game-container">
            {/* HUD */}
            <div className="mx-hud">
                <div className="mx-hud-left">
                    <div className="mx-score-badge">⭐ {score}</div>
                    <span className="mx-step">Câu {currentIndex + 1}/{questions.length}</span>
                </div>
                <div className="mx-hud-center">
                    <div className="mx-progress-bar">
                        <div className="mx-progress-fill" style={{ width: `${progress}%` }}></div>
                    </div>
                </div>
                <div className="mx-hud-right">
                    <div className="mx-lives">
                        {[...Array(5)].map((_, i) => (
                            <span key={i} className={`mx-heart ${i < lives ? 'active' : 'lost'}`}>❤️</span>
                        ))}
                    </div>
                    <span className="mx-timer">⏱ {formatTime(timer)}</span>
                </div>
            </div>

            {/* Combo Area */}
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

            {/* Question Card */}
            {renderQuestion()}

            {/* Footer */}
            <div className="mx-footer">
                    <button onClick={() => { setLoading(true); loadData(true); }} className="mx-footer-btn">↻ Chơi lại</button>
                <button onClick={() => navigate('/practice')} className="mx-footer-btn">Thoát ✕</button>
            </div>
        </div>
    );
}

export default MixedGame;
