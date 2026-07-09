import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { vocabService } from '../services/api';
import SRSResult from '../components/SRSResult';
import { playSound } from '../utils/audio';
import { updateComboEffects } from '../utils/comboEffects';

import './QuizGame.css';
import './FlashcardGame.css';

/**
 * SRS Review Component - THE ONLY COMPONENT THAT UPDATES MEMORY LEVELS
 * Games are for practice only and do NOT affect SRS
 * This component loads due words and updates memory levels after review
 */
function SrsReview() {
    const [searchParams] = useSearchParams();
    const setId = searchParams.get('setId');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit'), 10) : undefined;
    const isEarlyReview = searchParams.get('earlyReview') === 'true';
    const navigate = useNavigate();

    const [vocabularies, setVocabularies] = useState([]);
    const [questions, setQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [isAnswered, setIsAnswered] = useState(false);

    const [correctWords, setCorrectWords] = useState([]);
    const [wrongWords, setWrongWords] = useState([]);
    const [gameFinished, setGameFinished] = useState(false);
    const [isSubmittingSRS, setIsSubmittingSRS] = useState(false);

    // Combo & Effects State
    const [streak, setStreak] = useState(0);
    const [comboMessage, setComboMessage] = useState(null);
    const [glowLevel, setGlowLevel] = useState(0);

    useEffect(() => {
        let isMounted = true;
        const load = async () => {
            await loadDueWords();
        };
        load();
        return () => { isMounted = false; };
    }, [setId]);

    const loadDueWords = async () => {
        try {
            let response;
            if (isEarlyReview) {
                response = await vocabService.getEarlyReviewWords(setId || 'all', limit);
            } else {
                response = await vocabService.getDueWords(setId || 'all', limit);
            }
            const words = response.data;

            if (words.length === 0) {
                // Don't block - just show empty state
                setVocabularies([]);
                setLoading(false);
                return;
            }

            setVocabularies(words);
            generateQuestions(words);
        } catch (error) {
            console.error('Error loading words:', error);
            alert('Lỗi khi tải từ vựng!');
        } finally {
            setLoading(false);
        }
    };

    const generateQuestions = (data) => {
        const newQuestions = data.map(item => {
            // Random question type: word-meaning or meaning-word
            const type = Math.random() < 0.5 ? 'word-meaning' : 'meaning-word';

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

    const handleAnswer = async (answer) => {
        if (isAnswered) return;

        const currentQ = questions[currentIndex];
        const isCorrect = answer === currentQ.correctAnswer;

        setSelectedAnswer(answer);
        setIsAnswered(true);

        // Track result for SRS submission
        setResults(prev => [...prev, { id: currentQ.vocab.id, isCorrect }]);

        if (isCorrect) {
            setCorrectWords(prev => [...prev, currentQ.vocab]);
            const newStreak = streak + 1;
            setStreak(newStreak);
            updateComboEffects(newStreak, setGlowLevel, setComboMessage);
        } else {
            setWrongWords(prev => [...prev, currentQ.vocab]);
            setStreak(0);
            setGlowLevel(0);
            setComboMessage(null);
            playSound('wrong');
        }

        // Build finalResults BEFORE setTimeout to avoid stale state capture
        const finalResults = [...results, { id: currentQ.vocab.id, isCorrect }];

        setTimeout(() => {
            if (currentIndex < questions.length - 1) {
                setCurrentIndex(currentIndex + 1);
                setSelectedAnswer(null);
                setIsAnswered(false);
            } else {
                // Submit SRS review results with pre-built payload
                submitSrsResults(finalResults);
            }
        }, 1500);
    };

    const [xpInfo, setXpInfo] = useState(null);

    // ... (existing code)

    const submitSrsResults = async (finalResults) => {
        setIsSubmittingSRS(true);
        try {
            let response;
            if (isEarlyReview) {
                response = await vocabService.submitEarlyReview(finalResults);
            } else {
                response = await vocabService.submitSrsReview(finalResults);
            }
            console.log('SRS Review submitted:', response.data);
            sessionStorage.setItem('srsCoins', response.data.coinsEarned || 0);
            sessionStorage.setItem('srsRankedExp', response.data.rankedExpAwarded || 0);
            sessionStorage.setItem('srsRankedWeek', response.data.rankedWeekKey || '');

            // Store XP info for Level Up celebration
            if (response.data.xpInfo) {
                setXpInfo(response.data.xpInfo);
            }

            setGameFinished(true);
        } catch (error) {
            console.error('Error submitting SRS review:', error);
            alert('Lỗi khi lưu kết quả ôn tập!');
        } finally {
            setIsSubmittingSRS(false);
        }
    };

    if (loading) return <div className="game-container">⏳ Đang tải từ cần ôn tập...</div>;

    if (vocabularies.length === 0) return (
        <div className="game-container">
            <div className="empty-state">
                <h2>🎉 Không có từ nào cần ôn!</h2>
                <p>{isEarlyReview ? 'Tất cả từ đều chưa đến hạn ôn tập.' : 'Bạn đã ôn hết tất cả từ đến hạn. Quay lại sau nhé!'}</p>
                <button onClick={() => navigate('/practice')} className="btn btn-primary" style={{ width: 'auto', marginTop: '16px' }}>Quay lại</button>
            </div>
        </div>
    );

    if (vocabularies.length < 4) return (
        <div className="game-container">
            <div className="empty-state">
                <h2>⚠️ Chưa đủ từ vựng</h2>
                <p>Cần ít nhất <strong>4 từ</strong> để ôn tập. Hiện chỉ có {vocabularies.length} từ {isEarlyReview ? 'có thể ôn sớm' : 'đến hạn'}.</p>
                <button onClick={() => navigate('/practice')} className="btn btn-primary" style={{ width: 'auto', marginTop: '16px' }}>Quay lại</button>
            </div>
        </div>
    );

    if (gameFinished) {
        return <SRSResult correctWords={correctWords} wrongWords={wrongWords} isEarlyReview={isEarlyReview} xpInfo={xpInfo} />;
    }

    if (questions.length === 0) return <div>Đang tạo câu hỏi...</div>;

    const currentQ = questions[currentIndex];
    const progress = ((currentIndex + 1) / questions.length) * 100;

    return (
        <div className="quiz-game-wrapper">
            {/* Header */}
            <div className="quiz-modern-header">
                <div className="quiz-header-left">
                    <span className="quiz-icon">{isEarlyReview ? '💪 ÔN SỚM' : '🔥 ÔN TẬP SRS'}</span>
                    <span className="quiz-progress">Câu {currentIndex + 1} / {questions.length}</span>
                </div>
                <div className="quiz-header-right">
                    <button onClick={() => navigate('/')} className="quiz-btn">Về Trang Chủ</button>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="quiz-timer-bar">
                <div
                    className="quiz-timer-fill"
                    style={{ width: `${progress}%`, background: '#10b981' }}
                ></div>
                <span className="quiz-timer-text">{currentIndex + 1}/{questions.length}</span>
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
                <div className={`quiz-card glow-level-${glowLevel}`}>
                    {/* Current SRS Level Badge */}
                    <div className="quiz-level-badge" style={{ background: '#ef4444' }}>
                        📚 LEVEL {currentQ.vocab.memoryLevel || 0}
                    </div>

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

                    {/* SRS Note */}
                    <div className="quiz-hint" style={{ color: isEarlyReview ? '#10b981' : '#f59e0b' }}>
                        {isEarlyReview
                            ? '💪 Ôn sớm — Đúng: +xu, giữ level | Sai: rớt về Level 0'
                            : '⚡ Đây là ôn tập SRS - Kết quả sẽ ảnh hưởng đến tiến độ ghi nhớ của bạn!'
                        }
                    </div>
                </div>
            </div>

            {/* Submitting overlay */}
            {isSubmittingSRS && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0,0,0,0.7)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '24px',
                    zIndex: 9999
                }}>
                    ⏳ Đang lưu kết quả ôn tập...
                </div>
            )}
        </div>
    );
}

export default SrsReview;
