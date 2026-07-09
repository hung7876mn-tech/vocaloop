import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { gamesService, vocabService } from '../services/api';
import { playSound } from '../utils/audio';
import GameResult from '../components/GameResult';
import './FlashcardGame.css';
import './ListeningGame.css';

function ListeningGame() {
    const { setId } = useParams();
    const [searchParams] = useSearchParams();
    const limit = searchParams.get('limit');
    const mastery = searchParams.get('mastery');
    const navigate = useNavigate();

    const [questions, setQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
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

    // HUD & UX State
    const [timer, setTimer] = useState(0);
    const [showHint, setShowHint] = useState(false);
    const [showExample, setShowExample] = useState(false);

    useEffect(() => { loadData(); }, [setId, limit, mastery]);

    useEffect(() => {
        if (!loading && questions.length > 0 && !feedback) {
            setTimeout(() => playAudio(), 500);
        }
    }, [currentIndex, loading, questions]);

    // Timer
    useEffect(() => {
        if (!loading && !gameFinished && questions.length > 0) {
            const interval = setInterval(() => setTimer(t => t + 1), 1000);
            return () => clearInterval(interval);
        }
    }, [loading, gameFinished, questions.length]);

    const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

    const loadData = async (reset = false) => {
        if (reset) {
            setCurrentIndex(0); setScore(0); setFeedback(null); setUserInput('');
            setCorrectWords([]); setWrongWords([]); setStreak(0);
            setGlowLevel(0); setComboMessage(null); setTimer(0);
            setGameFinished(false); setShowHint(false); setShowExample(false);
        }
        try {
            const response = await gamesService.getFlashcard(setId, limit ? Number(limit) : undefined, mastery || undefined);
            setQuestions(response.data);
        } catch (error) { console.error('Error:', error); }
        finally { setLoading(false); }
    };

    const playAudio = () => {
        const currentQ = questions[currentIndex];
        if (currentQ && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(currentQ.word);
            utterance.lang = 'en-US';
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

    const handleCheck = async () => {
        if (!userInput.trim()) return;
        const currentQ = questions[currentIndex];
        const isCorrect = userInput.trim().toLowerCase() === currentQ.word.toLowerCase();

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
            playSound('wrong');
        }

        try { await vocabService.submitPracticeResult(currentQ.id, isCorrect); } catch (e) { }

        setTimeout(() => {
            if (currentIndex < questions.length - 1) {
                setCurrentIndex(prev => prev + 1);
                setUserInput(''); setFeedback(null);
                setShowHint(false); setShowExample(false);
                inputRef.current?.focus();
            } else { setGameFinished(true); }
        }, isCorrect ? 1000 : 2000);
    };

    const getHintText = () => {
        const currentQ = questions[currentIndex];
        if (!currentQ) return '';
        const word = currentQ.word;
        const revealed = word[0].toUpperCase();
        const hidden = '_ '.repeat(word.length - 1).trim();
        return `${revealed} ${hidden}  (${word.length} chữ cái)`;
    };

    if (loading) return <div className="game-container">Loading...</div>;
    if (questions.length === 0) return <div className="game-container">Không đủ từ vựng.</div>;
    if (gameFinished) return <GameResult correctWords={correctWords} wrongWords={wrongWords} gameType="listening" setId={setId} />;

    const currentQ = questions[currentIndex];
    const progress = ((currentIndex + 1) / questions.length) * 100;

    return (
        <div className="flashcard-game-container">
            {/* HUD Bar */}
            <div className="lg-hud">
                <div className="lg-hud-left">
                    <span className="lg-step">Câu {currentIndex + 1}/{questions.length}</span>
                </div>
                <div className="lg-hud-center">
                    <div className="lg-progress-bar">
                        <div className="lg-progress-fill" style={{ width: `${progress}%` }}></div>
                    </div>
                </div>
                <div className="lg-hud-right">
                    <span className="lg-timer">⏱ {formatTime(timer)}</span>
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

            {/* Learning Card */}
            <div className={`lg-card glow-level-${glowLevel}`}>
                {/* Audio Button */}
                <button className="lg-audio-btn" onClick={playAudio}>
                    <span className="lg-audio-icon">🔊</span>
                    <span className="lg-audio-label">Nghe</span>
                </button>

                {/* Replay */}
                <button className="lg-replay-btn" onClick={playAudio}>
                    🔄 Nghe lại
                </button>

                {/* Info Tags */}
                <div className="lg-info-row">
                    {currentQ.phonetic && <span className="lg-phonetic">{currentQ.phonetic}</span>}
                    {currentQ.partOfSpeech && <span className="lg-pos-tag">{currentQ.partOfSpeech}</span>}
                </div>

                {/* Input Area */}
                <div className="lg-input-area">
                    <input
                        ref={inputRef}
                        type="text"
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter' && !feedback) handleCheck(); }}
                        placeholder="Gõ từ tiếng Anh bạn nghe được..."
                        disabled={!!feedback}
                        autoFocus
                        className={`lg-input ${feedback === 'correct' ? 'correct' : feedback === 'incorrect' ? 'incorrect' : ''}`}
                    />
                    {feedback === 'incorrect' && (
                        <div className="lg-answer">Đáp án đúng: <strong>{currentQ.word}</strong></div>
                    )}
                </div>

                {/* Hint */}
                {showHint && (
                    <div className="lg-hint">
                        💡 Gợi ý: <strong>{getHintText()}</strong>
                    </div>
                )}

                {/* Example */}
                {showExample && currentQ.example && (
                    <div className="lg-example">
                        📖 "{currentQ.example}"
                    </div>
                )}

                {/* Actions */}
                <div className="lg-actions">
                    <button
                        className="lg-action-btn"
                        onClick={() => setShowExample(!showExample)}
                        disabled={!currentQ.example}
                    >
                        📖 Ví dụ
                    </button>
                    <button
                        className="lg-action-btn"
                        onClick={() => setShowHint(true)}
                        disabled={showHint || !!feedback}
                    >
                        💡 Gợi ý
                    </button>
                    <button
                        className="lg-check-btn"
                        onClick={handleCheck}
                        disabled={!!feedback || !userInput.trim()}
                    >
                        KIỂM TRA
                    </button>
                </div>
            </div>

            {/* Footer */}
            <div className="lg-footer">
                    <button onClick={() => { setLoading(true); loadData(true); }} className="lg-footer-btn">↻ Chơi lại</button>
                <button onClick={() => navigate('/practice')} className="lg-footer-btn">Thoát ✕</button>
            </div>
        </div>
    );
}

export default ListeningGame;
