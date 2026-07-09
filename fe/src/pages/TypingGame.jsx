import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { gamesService, vocabService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import RankedExpBadge from '../components/RankedExpBadge';
import './TypingGame.css';

const MAX_LIVES = 5;
const ROUND_TIME_SECONDS = 30;
const AUTO_NEXT_DELAY_MS = 800;

function TypingGame() {
    const { setId } = useParams();
    const [searchParams] = useSearchParams();
    const limit = searchParams.get('limit');
    const mastery = searchParams.get('mastery');
    const navigate = useNavigate();
    const { refreshUser } = useAuth();

    const [questions, setQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [userInput, setUserInput] = useState('');
    const [answerState, setAnswerState] = useState('idle');
    const [feedbackMessage, setFeedbackMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const inputRef = useRef(null);
    const transitionTimeoutRef = useRef(null);
    const resolvingRef = useRef(false);

    const [correctWords, setCorrectWords] = useState([]);
    const [wrongWords, setWrongWords] = useState([]);
    const [resolvedCount, setResolvedCount] = useState(0);
    const [lives, setLives] = useState(MAX_LIVES);
    const [timeLeft, setTimeLeft] = useState(ROUND_TIME_SECONDS);
    const [sessionEnded, setSessionEnded] = useState(false);
    const [endReason, setEndReason] = useState('');
    const [savingResult, setSavingResult] = useState(false);
    const [resultSaved, setResultSaved] = useState(false);
    const [resultSummary, setResultSummary] = useState(null);

    useEffect(() => { loadData(); }, [setId, limit, mastery]);

    useEffect(() => {
        return () => {
            if (transitionTimeoutRef.current) {
                clearTimeout(transitionTimeoutRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (loading || questions.length === 0 || sessionEnded || answerState !== 'idle') return;

        setTimeLeft(ROUND_TIME_SECONDS);
        const startedAt = Date.now();
        const timer = setInterval(() => {
            const elapsed = (Date.now() - startedAt) / 1000;
            const remaining = Math.max(0, ROUND_TIME_SECONDS - elapsed);
            setTimeLeft(remaining);

            if (remaining <= 0) {
                clearInterval(timer);
                resolveAttempt('timeout');
            }
        }, 100);

        return () => clearInterval(timer);
    }, [currentIndex, loading, questions.length, sessionEnded, answerState]);

    useEffect(() => {
        if (answerState === 'idle' && !sessionEnded) {
            inputRef.current?.focus();
        }
    }, [currentIndex, answerState, sessionEnded]);

    useEffect(() => {
        if (!sessionEnded || resultSaved || resolvedCount <= 0) return;

        const saveResult = async () => {
            setSavingResult(true);
            try {
                const response = await gamesService.completeGame({
                    gameType: 'typing',
                    correctCount: correctWords.length,
                    totalCount: resolvedCount,
                });
                setResultSummary(response.data || null);
                await refreshUser();
            } catch (error) {
                console.error('Error completing typing session:', error);
            } finally {
                setSavingResult(false);
                setResultSaved(true);
            }
        };

        saveResult();
    }, [sessionEnded, resultSaved, resolvedCount, correctWords.length, refreshUser]);

    const loadData = async () => {
        setLoading(true);
        try {
            const response = await gamesService.getFlashcard(setId, limit ? Number(limit) : undefined, mastery || undefined);
            const data = Array.isArray(response.data) ? response.data : [];
            setQuestions(data);
            resetSessionState();
        } catch (error) { console.error('Error:', error); }
        finally { setLoading(false); }
    };

    const resetSessionState = () => {
        resolvingRef.current = false;
        setCurrentIndex(0);
        setUserInput('');
        setAnswerState('idle');
        setFeedbackMessage('');
        setCorrectWords([]);
        setWrongWords([]);
        setResolvedCount(0);
        setLives(MAX_LIVES);
        setTimeLeft(ROUND_TIME_SECONDS);
        setSessionEnded(false);
        setEndReason('');
        setSavingResult(false);
        setResultSaved(false);
        setResultSummary(null);
    };

    const finishSession = (reason) => {
        setSessionEnded(true);
        setEndReason(reason);
        setAnswerState('locked');
        setFeedbackMessage('');
    };

    const resolveAttempt = async (status, providedInput = userInput) => {
        if (answerState !== 'idle' || sessionEnded || questions.length === 0 || resolvingRef.current) return;
        resolvingRef.current = true;

        const currentQ = questions[currentIndex];
        const typedAnswer = String(providedInput || '').trim().toLowerCase();
        const isCorrect = status === 'correct'
            ? true
            : status === 'incorrect'
                ? false
                : typedAnswer.length > 0 && typedAnswer === String(currentQ.word || '').toLowerCase();
        const finalStatus = status === 'timeout'
            ? 'timeout'
            : isCorrect ? 'correct' : 'incorrect';

        setAnswerState(finalStatus);

        if (finalStatus === 'correct') {
            setCorrectWords(prev => [...prev, currentQ]);
            setFeedbackMessage('✔️ Chính xác');
        } else {
            setWrongWords(prev => [...prev, currentQ]);
            setFeedbackMessage(
                finalStatus === 'timeout'
                    ? '⏱ Bạn đã bỏ lỡ'
                    : `✖️ Đáp án: ${currentQ.word}`
            );
        }

        const nextResolvedCount = resolvedCount + 1;
        setResolvedCount(nextResolvedCount);

        const nextLives = finalStatus === 'correct' ? lives : Math.max(0, lives - 1);
        if (finalStatus !== 'correct') {
            setLives(nextLives);
        }

        vocabService.submitPracticeResult(currentQ.id, finalStatus === 'correct').catch(() => { });

        if (transitionTimeoutRef.current) {
            clearTimeout(transitionTimeoutRef.current);
        }

        transitionTimeoutRef.current = setTimeout(() => {
            if (nextLives <= 0) {
                finishSession('out_of_lives');
                return;
            }

            if (currentIndex >= questions.length - 1) {
                finishSession('completed_all');
                return;
            }

            setCurrentIndex(prev => prev + 1);
            setUserInput('');
            setFeedbackMessage('');
            setAnswerState('idle');
            resolvingRef.current = false;
        }, AUTO_NEXT_DELAY_MS);
    };

    const handleCheck = async () => {
        if (!userInput.trim()) return;
        const currentQ = questions[currentIndex];
        const isCorrect = userInput.trim().toLowerCase() === String(currentQ.word || '').toLowerCase();
        resolveAttempt(isCorrect ? 'correct' : 'incorrect', userInput);
    };

    const handleRestart = async () => {
        if (transitionTimeoutRef.current) {
            clearTimeout(transitionTimeoutRef.current);
        }
        await loadData();
    };

    if (loading) return <div className="typing-loading-state">Đang tải phiên luyện...</div>;
    if (questions.length === 0) return <div className="typing-loading-state">Không đủ từ vựng.</div>;

    const currentQ = questions[currentIndex];
    const timerPercent = (timeLeft / ROUND_TIME_SECONDS) * 100;
    const timerToneClass = timerPercent <= 25 ? 'low' : timerPercent <= 50 ? 'mid' : 'high';

    if (sessionEnded) {
        return (
            <div className="typing-session-end-wrap">
                <div className="typing-session-end-card">
                    <h1>Phiên luyện kết thúc</h1>
                    <p>Bạn đã hoàn thành <strong>{resolvedCount}</strong> từ</p>
                    <p className="typing-end-note">
                        {endReason === 'out_of_lives'
                            ? 'Bạn có thể bắt đầu lại với nhịp nhẹ hơn.'
                            : 'Bạn đã đi trọn nhịp phiên luyện này.'}
                    </p>

                    <div className="typing-end-stats">
                        <span>✔️ Đúng: {correctWords.length}</span>
                        <span>✖️ Cần ôn: {wrongWords.length}</span>
                    </div>

                    {savingResult && <div className="typing-saving-result">Đang lưu kết quả phiên...</div>}
                    {!savingResult && resultSaved && resultSummary?.coinsEarned > 0 && (
                        <div className="typing-reward-note">+{resultSummary.coinsEarned} coins</div>
                    )}
                    {!savingResult && resultSaved && resultSummary?.rankedExpAwarded > 0 && (
                        <RankedExpBadge
                            amount={resultSummary.rankedExpAwarded}
                            weekKey={resultSummary.rankedWeekKey}
                            compact
                        />
                    )}

                    <div className="typing-end-actions">
                        <button className="typing-btn typing-btn-primary" onClick={handleRestart}>
                            Luyện lại
                        </button>
                        <button className="typing-btn typing-btn-secondary" onClick={() => navigate('/practice')}>
                            Chọn mode khác
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="typing-session-wrap">
            <div className="typing-session-shell">
                <div className="typing-session-top">
                    <span className="typing-progress-label">Từ {currentIndex + 1} / {questions.length}</span>
                    <div className={`typing-lives ${lives === 1 ? 'low-life' : ''}`} aria-label={`Số mạng còn lại: ${lives}`}>
                        {Array.from({ length: MAX_LIVES }).map((_, index) => (
                            <span
                                key={index}
                                className={`life-heart ${index < lives ? 'alive' : 'lost'}`}
                            >
                                {index < lives ? '❤' : '♡'}
                            </span>
                        ))}
                    </div>
                </div>
                <div className="typing-time-track">
                    <div className={`typing-time-fill ${timerToneClass}`} style={{ width: `${timerPercent}%` }}></div>
                </div>
            </div>

            <div key={currentIndex} className="typing-round-body typing-fade-in">
                <div className="typing-word-card">
                    <span className="typing-word-label">Nghĩa</span>
                    <h1>{currentQ.meaning}</h1>
                </div>

                <div className="typing-input-card">
                    <input
                        ref={inputRef}
                        type="text"
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && answerState === 'idle') {
                                handleCheck();
                            }
                        }}
                        placeholder="Gõ từ tiếng Anh..."
                        disabled={answerState !== 'idle'}
                        className={`typing-input typing-input-${answerState}`}
                    />

                    <button
                        onClick={handleCheck}
                        disabled={answerState !== 'idle' || !userInput.trim()}
                        className="typing-check-btn"
                    >
                        Kiểm tra
                    </button>

                    {feedbackMessage && (
                        <div className={`typing-feedback typing-feedback-${answerState}`}>
                            {feedbackMessage}
                        </div>
                    )}
                </div>
            </div>

            <div className="typing-session-footer">
                <button onClick={handleRestart} className="typing-btn typing-btn-secondary">Làm mới phiên</button>
                <button onClick={() => navigate('/practice')} className="typing-btn typing-btn-ghost">Thoát</button>
            </div>
        </div>
    );
}

export default TypingGame;
