import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { gamesService, vocabService } from '../services/api';
import GameResult from '../components/GameResult';
import { playSound } from '../utils/audio';
import { updateComboEffects } from '../utils/comboEffects';
import './QuizGame.css';
import './FlashcardGame.css';
import '../styles/Gamification.css';

function QuizGame() {
    const { setId } = useParams();
    const [searchParams] = useSearchParams();
    const limit = searchParams.get('limit');
    const mastery = searchParams.get('mastery');
    const navigate = useNavigate();

    const [questions, setQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [score, setScore] = useState(0);
    const [loading, setLoading] = useState(true);
    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [isAnswered, setIsAnswered] = useState(false);

    const [correctWords, setCorrectWords] = useState([]);
    const [wrongWords, setWrongWords] = useState([]);
    const [gameFinished, setGameFinished] = useState(false);

    // Combo & Effects State
    const [streak, setStreak] = useState(0);
    const [comboMessage, setComboMessage] = useState(null);
    const [glowLevel, setGlowLevel] = useState(0);

    // Quiz Mode
    const [quizMode, setQuizMode] = useState(null);
    const [rawData, setRawData] = useState([]);

    // Timer State
    const [timeLeft, setTimeLeft] = useState(30);
    const timerRef = useRef(null);
    const beepIntervalRef = useRef(null);

    useEffect(() => { loadData(); }, [setId, limit, mastery]);

    // Countdown Timer Effect
    useEffect(() => {
        if (!quizMode || isAnswered || gameFinished) return;

        // Reset timer for new question
        setTimeLeft(30);
        if (timerRef.current) clearInterval(timerRef.current);
        if (beepIntervalRef.current) clearInterval(beepIntervalRef.current);

        // Start countdown
        timerRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timerRef.current);
                    if (beepIntervalRef.current) clearInterval(beepIntervalRef.current);
                    handleTimeout();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        // Start beeping at 10 seconds
        const beepTimeout = setTimeout(() => {
            beepIntervalRef.current = setInterval(() => {
                playBeep();
            }, 1000);
        }, 20000);

        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
            if (beepIntervalRef.current) clearInterval(beepIntervalRef.current);
            clearTimeout(beepTimeout);
        };
    }, [currentIndex, quizMode, isAnswered, gameFinished]);

    // Play beep with increasing volume
    const playBeep = () => {
        const audio = new Audio();
        audio.src = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZjTgIF2W47OihUQ0PUqXj8LdjHQU2jtT+qVse';
        audio.volume = timeLeft <= 3 ? 1.0 : (timeLeft <= 5 ? 0.8 : 0.5);
        audio.play().catch(() => { });
    };

    // Pronounce word
    const pronounceWord = (word) => {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(word);
            utterance.lang = 'en-US';
            utterance.rate = 0.85;
            window.speechSynthesis.speak(utterance);
        }
    };

    // Handle timeout
    const handleTimeout = () => {
        if (isAnswered) return;
        const currentQ = questions[currentIndex];
        setIsAnswered(true);
        setWrongWords(prev => [...prev, currentQ.vocab]);
        setStreak(0);
        setGlowLevel(0);
        playSound('wrong');

        vocabService.submitPracticeResult(currentQ.vocab.id, false).catch(() => { });

        setTimeout(() => {
            if (currentIndex < questions.length - 1) {
                setCurrentIndex(currentIndex + 1);
                setSelectedAnswer(null);
                setIsAnswered(false);
            } else {
                setGameFinished(true);
            }
        }, 1500);
    };

    const loadData = async () => {
        try {
            const response = await gamesService.getFlashcard(setId, limit ? Number(limit) : undefined, mastery || undefined);
            setRawData(response.data);
        } catch (error) {
            console.error('Error loading data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSelectMode = (mode) => {
        setQuizMode(mode);
        generateQuestions(rawData, mode);
    };

    const generateQuestions = (data, mode) => {
        const newQuestions = data.map(item => {
            let type = mode;
            if (mode === 'mixed') {
                type = Math.random() < 0.5 ? 'word-meaning' : 'meaning-word';
            }

            const otherWords = data.filter(w => w.id !== item.id);
            const shuffledOthers = [...otherWords].sort(() => 0.5 - Math.random());

            let questionText, options, correctAnswer, instruction;

            if (type === 'word-meaning') {
                questionText = item.word;
                correctAnswer = item.meaning;
                const wrongAnswers = shuffledOthers.slice(0, 3).map(w => w.meaning);
                options = [...wrongAnswers, correctAnswer].sort(() => 0.5 - Math.random());
                instruction = "Chọn nghĩa đúng của từ trên";
            } else {
                questionText = item.meaning;
                correctAnswer = item.word;
                const wrongAnswers = shuffledOthers.slice(0, 3).map(w => w.word);
                options = [...wrongAnswers, correctAnswer].sort(() => 0.5 - Math.random());
                instruction = "Chọn từ tiếng Anh đúng";
            }

            return { vocab: item, options, questionText, correctAnswer, instruction, type };
        });
        setQuestions(newQuestions);
    };

    const updateCombo = (newStreak) => {
        updateComboEffects(newStreak, setGlowLevel, setComboMessage);
    };

    const handleAnswer = async (answer) => {
        if (isAnswered) return;

        // Stop timers
        if (timerRef.current) clearInterval(timerRef.current);
        if (beepIntervalRef.current) clearInterval(beepIntervalRef.current);

        const currentQ = questions[currentIndex];
        const isCorrect = answer === currentQ.correctAnswer;

        setSelectedAnswer(answer);
        setIsAnswered(true);

        // Pronounce word
        pronounceWord(currentQ.vocab.word);

        if (isCorrect) {
            setScore(score + 1);
            setCorrectWords(prev => [...prev, currentQ.vocab]);
            const newStreak = streak + 1;
            setStreak(newStreak);
            updateCombo(newStreak);
        } else {
            setWrongWords(prev => [...prev, currentQ.vocab]);
            setStreak(0);
            setGlowLevel(0);
            setComboMessage(null);
            playSound('wrong');
        }

        try { await vocabService.submitPracticeResult(currentQ.vocab.id, isCorrect); } catch (e) { }

        setTimeout(() => {
            if (currentIndex < questions.length - 1) {
                setCurrentIndex(currentIndex + 1);
                setSelectedAnswer(null);
                setIsAnswered(false);
            } else {
                setGameFinished(true);
            }
        }, 1500);
    };

    if (loading) return <div className="game-container">Loading...</div>;
    if (rawData.length === 0) return <div className="game-container">Không có từ vựng nào.</div>;
    if (rawData.length < 4) return (
        <div className="game-container">
            <div className="empty-state">
                <h2>⚠️ Chưa đủ từ vựng</h2>
                <p>Bạn cần ít nhất <strong>4 từ vựng</strong> để chơi trắc nghiệm. Hiện tại chỉ có {rawData.length} từ.</p>
                <button onClick={() => navigate(`/sets/${setId}`)} className="btn btn-primary" style={{ width: 'auto', marginTop: '16px' }}>Thêm từ vựng</button>
            </div>
        </div>
    );

    if (!quizMode) {
        return (
            <div className="quiz-mode-modal-overlay">
                <div className="quiz-mode-modal">
                    <button className="modal-close-btn" onClick={() => navigate('/practice')}>✕</button>
                    <h2 className="quiz-mode-title">Chọn chế độ Quiz</h2>
                    <div className="mode-options">
                        <div className="mode-card word-meaning" onClick={() => handleSelectMode('word-meaning')}>
                            <div className="mode-label">Từ → Nghĩa</div>
                            <div className="mode-desc">Nhìn từ tiếng Anh, chọn nghĩa đúng</div>
                        </div>
                        <div className="mode-card meaning-word" onClick={() => handleSelectMode('meaning-word')}>
                            <div className="mode-label">Nghĩa → Từ</div>
                            <div className="mode-desc">Nhìn nghĩa tiếng Việt, chọn từ đúng</div>
                        </div>
                        <div className="mode-card mixed" onClick={() => handleSelectMode('mixed')}>
                            <div className="mode-label">Hỗn hợp</div>
                            <div className="mode-desc">Ngẫu nhiên cả hai chế độ</div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (gameFinished) return <GameResult correctWords={correctWords} wrongWords={wrongWords} gameType="quiz" setId={setId} />;
    if (questions.length === 0) return <div>Generating questions...</div>;

    const currentQ = questions[currentIndex];
    const timeProgress = (timeLeft / 30) * 100;
    const isWarning = timeLeft <= 10;
    const isShaking = timeLeft <= 3;

    // Timer color
    let timerColor = '#4ade80';
    if (timeLeft <= 10 && timeLeft > 5) timerColor = '#fb923c';
    else if (timeLeft <= 5) timerColor = '#ef4444';

    return (
        <div className="quiz-game-wrapper">
            {/* Header */}
            <div className="quiz-modern-header">
                <div className="quiz-header-left">
                    <span className="quiz-icon">🎯 TRẮC NGHIỆM</span>
                    <span className="quiz-progress">Câu {currentIndex + 1} / {questions.length}</span>
                </div>
                <div className="quiz-header-right">
                    <button onClick={() => { setQuizMode(null); setRawData([]); setQuestions([]); setCurrentIndex(0); setScore(0); setCorrectWords([]); setWrongWords([]); setGameFinished(false); setStreak(0); setComboMessage(null); setGlowLevel(0); setSelectedAnswer(null); setIsAnswered(false); setLoading(true); loadData(); }} className="quiz-btn">↻ Chơi lại</button>
                    <button onClick={() => navigate('/practice')} className="quiz-btn">Thoát</button>
                </div>
            </div>

            {/* Timer Bar */}
            <div className="quiz-timer-bar">
                <div
                    className={`quiz-timer-fill ${isWarning ? 'warning' : ''}`}
                    style={{ width: `${timeProgress}%`, background: timerColor }}
                ></div>
                <span className={`quiz-timer-text ${isWarning ? 'warning-text' : ''}`}>{timeLeft}s</span>
            </div>

            {/* Combo Display */}
            {streak > 1 && (
                <div className="quiz-combo">
                    🔥 COMBO: {streak}
                </div>
            )}
            {comboMessage && (
                <div className="quiz-combo-message">{comboMessage}</div>
            )}

            {/* Question Card */}
            <div className="quiz-card-wrapper">
                <div className={`quiz-card ${isShaking ? 'shake' : ''} glow-level-${glowLevel}`}>
                    {/* SRS Level Badge */}
                    {currentQ.vocab.memoryLevel > 0 && (
                        <div className="quiz-level-badge">
                            LEVEL {currentQ.vocab.memoryLevel}
                        </div>
                    )}

                    {/* Word */}
                    <div className="quiz-word">{currentQ.questionText}</div>

                    {/* Type & Pronunciation */}
                    {currentQ.vocab.type && (
                        <div className="quiz-meta">
                            {currentQ.vocab.type.toUpperCase()} • /{currentQ.vocab.pronunciation || currentQ.vocab.word}/
                        </div>
                    )}

                    {/* Instruction */}
                    <div className="quiz-instruction">{currentQ.instruction}</div>

                    {/* Options */}
                    <div className="quiz-options">
                        {currentQ.options.map((option, idx) => {
                            let className = 'quiz-option-btn';
                            if (isAnswered) {
                                if (option === currentQ.correctAnswer) className += ' correct';
                                else if (option === selectedAnswer) className += ' wrong';
                                else className += ' disabled';
                            }

                            return (
                                <button
                                    key={idx}
                                    className={className}
                                    onClick={() => handleAnswer(option)}
                                    disabled={isAnswered}
                                >
                                    <span className="option-num">{idx + 1}</span>
                                    <span className="option-text">{option}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Hint */}
                    <div className="quiz-hint">💡 Hãy đọc kỹ từ 1-2 lần để ghi nhớ tốt hơn</div>
                </div>
            </div>
        </div>
    );
}

export default QuizGame;
