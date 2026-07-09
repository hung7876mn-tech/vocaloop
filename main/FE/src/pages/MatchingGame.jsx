import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { gamesService, vocabService } from '../services/api';
import { playSound } from '../utils/audio';
import { updateComboEffects } from '../utils/comboEffects';
import GameResult from '../components/GameResult';
import './FlashcardGame.css';
import './MatchingGame.css';

function MatchingGame() {
    const { setId } = useParams();
    const [searchParams] = useSearchParams();
    const mastery = searchParams.get('mastery');
    const navigate = useNavigate();

    const [words, setWords] = useState([]);
    const [meanings, setMeanings] = useState([]);
    const [allVocabs, setAllVocabs] = useState([]);
    const [selectedWord, setSelectedWord] = useState(null);
    const [selectedMeaning, setSelectedMeaning] = useState(null);
    const [matchedPairs, setMatchedPairs] = useState([]);
    const [wrongPair, setWrongPair] = useState(null);
    const [loading, setLoading] = useState(true);
    const [score, setScore] = useState(0);
    const [attempts, setAttempts] = useState(0);

    const [wrongWordIds, setWrongWordIds] = useState(new Set());
    const [gameFinished, setGameFinished] = useState(false);

    // Combo & Effects State
    const [streak, setStreak] = useState(0);
    const [comboMessage, setComboMessage] = useState(null);
    const [glowLevel, setGlowLevel] = useState(0);

    // HUD State
    const [timer, setTimer] = useState(0);
    const [lives, setLives] = useState(3);

    useEffect(() => { loadGame(); }, [setId, mastery]);

    // Timer
    useEffect(() => {
        if (!loading && !gameFinished && words.length >= 4) {
            const interval = setInterval(() => setTimer(t => t + 1), 1000);
            return () => clearInterval(interval);
        }
    }, [loading, gameFinished, words.length]);

    const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

    const loadGame = async () => {
        try {
            const [matchingRes, vocabRes] = await Promise.all([
                gamesService.getMatching(setId, mastery || undefined),
                gamesService.getFlashcard(setId, undefined, mastery || undefined)
            ]);
            setWords(matchingRes.data.words);
            setMeanings(matchingRes.data.meanings);
            setAllVocabs(vocabRes.data);
            setMatchedPairs([]); setSelectedWord(null); setSelectedMeaning(null);
            setGameFinished(false); setWrongWordIds(new Set()); setScore(0); setAttempts(0);
        } catch (error) { console.error('Error:', error); }
        finally { setLoading(false); }
    };

    const handleWordClick = (word) => {
        if (matchedPairs.includes(word.id)) return;
        setSelectedWord(word); setWrongPair(null);
        if (selectedMeaning) checkMatch(word, selectedMeaning);
    };

    const handleMeaningClick = (meaning) => {
        if (matchedPairs.includes(meaning.id)) return;
        setSelectedMeaning(meaning); setWrongPair(null);
        if (selectedWord) checkMatch(selectedWord, meaning);
    };

    const updateCombo = (newStreak) => {
        updateComboEffects(newStreak, setGlowLevel, setComboMessage);
    };

    const checkMatch = async (word, meaning) => {
        setAttempts(attempts + 1);

        if (word.id === meaning.id) {
            const newMatchedPairs = [...matchedPairs, word.id];
            setMatchedPairs(newMatchedPairs);
            setScore(score + 1);
            setSelectedWord(null); setSelectedMeaning(null);

            const newStreak = streak + 1;
            setStreak(newStreak);
            updateCombo(newStreak);

            vocabService.submitPracticeResult(word.id, true).catch(e => console.error(e));

            if (newMatchedPairs.length === words.length) {
                setGameFinished(true);
            }
        } else {
            setWrongPair({ wordId: word.id, meaningId: meaning.id });
            setWrongWordIds(prev => new Set(prev).add(word.id));
            setStreak(0);
            setGlowLevel(0);
            setComboMessage(null);
            setLives(l => Math.max(0, l - 1));
            playSound('wrong');
            vocabService.submitPracticeResult(word.id, false).catch(e => console.error(e));
            setTimeout(() => { setSelectedWord(null); setSelectedMeaning(null); setWrongPair(null); }, 500);
        }
    };

    const getCardClass = (item, type) => {
        let classes = 'mg-card';
        if (matchedPairs.includes(item.id)) return classes + ' mg-card-matched';
        if (type === 'word' && selectedWord?.id === item.id) classes += ' mg-card-selected';
        if (type === 'meaning' && selectedMeaning?.id === item.id) classes += ' mg-card-selected';
        if (wrongPair) {
            if (type === 'word' && wrongPair.wordId === item.id) classes += ' mg-card-wrong';
            if (type === 'meaning' && wrongPair.meaningId === item.id) classes += ' mg-card-wrong';
        }
        return classes;
    };

    const resetGame = () => {
        setLoading(true);
        setMatchedPairs([]); setSelectedWord(null); setSelectedMeaning(null);
        setGameFinished(false); setWrongWordIds(new Set()); setScore(0); setAttempts(0);
        setStreak(0); setComboMessage(null); setGlowLevel(0); setWrongPair(null);
        setTimer(0); setLives(3);
        loadGame();
    };

    if (loading) return <div className="game-container"><p style={{ color: 'white', textAlign: 'center' }}>Đang tải...</p></div>;
    if (words.length === 0) return (
        <div className="game-container">
            <div className="empty-state">
                <h2>Chưa có từ vựng</h2>
                <p>Hãy thêm từ vựng vào bộ này trước khi học</p>
                <button onClick={() => navigate(`/sets/${setId}`)} className="btn btn-primary" style={{ width: 'auto' }}>Thêm từ vựng</button>
            </div>
        </div>
    );
    if (words.length < 4) return (
        <div className="game-container">
            <div className="empty-state">
                <h2>⚠️ Chưa đủ từ vựng</h2>
                <p>Cần ít nhất <strong>4 từ vựng</strong> để chơi nối từ. Hiện chỉ có {words.length} từ.</p>
                <button onClick={() => navigate(`/sets/${setId}`)} className="btn btn-primary" style={{ width: 'auto', marginTop: '16px' }}>Thêm từ vựng</button>
            </div>
        </div>
    );

    if (gameFinished) {
        const correctList = allVocabs.filter(v => !wrongWordIds.has(v.id));
        const wrongList = allVocabs.filter(v => wrongWordIds.has(v.id));
        return <GameResult correctWords={correctList} wrongWords={wrongList} gameType="matching" setId={setId} />;
    }

    const progress = (matchedPairs.length / words.length) * 100;

    return (
        <div className="flashcard-game-container">
            {/* HUD Bar */}
            <div className="mg-hud">
                <div className="mg-hud-left">
                    <div className="mg-timer">⏱ {formatTime(timer)}</div>
                </div>
                <div className="mg-hud-center">
                    <div className="mg-progress-bar">
                        <div className="mg-progress-fill" style={{ width: `${progress}%` }}></div>
                    </div>
                    <span className="mg-progress-text">{matchedPairs.length}/{words.length}</span>
                </div>
                <div className="mg-hud-right">
                    <div className="mg-lives">
                        {[...Array(3)].map((_, i) => (
                            <span key={i} className={`mg-heart ${i < lives ? 'active' : 'lost'}`}>❤️</span>
                        ))}
                    </div>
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

            {/* Dual Column Matching Board */}
            <div className={`mg-board glow-level-${glowLevel}`}>
                <div className="mg-column">
                    <div className="mg-column-header">
                        <span className="mg-column-icon">🇬🇧</span>
                        <span>English</span>
                    </div>
                    {words.map(word => (
                        <div key={word.id} className={getCardClass(word, 'word')} onClick={() => handleWordClick(word)}>
                            <span className="mg-card-text">{word.word}</span>
                            {matchedPairs.includes(word.id) && <span className="mg-card-check">✓</span>}
                        </div>
                    ))}
                </div>

                <div className="mg-divider">
                    <div className="mg-divider-line"></div>
                    <div className="mg-divider-icon">⟷</div>
                    <div className="mg-divider-line"></div>
                </div>

                <div className="mg-column">
                    <div className="mg-column-header">
                        <span className="mg-column-icon">🇻🇳</span>
                        <span>Nghĩa</span>
                    </div>
                    {meanings.map(meaning => (
                        <div key={meaning.id} className={getCardClass(meaning, 'meaning')} onClick={() => handleMeaningClick(meaning)}>
                            <span className="mg-card-text">{meaning.meaning}</span>
                            {matchedPairs.includes(meaning.id) && <span className="mg-card-check">✓</span>}
                        </div>
                    ))}
                </div>
            </div>

            {/* Footer */}
            <div className="mg-footer">
                <button onClick={resetGame} className="mg-btn-secondary">↻ Chơi lại</button>
                <div className="mg-score">
                    Chính xác: {score}/{attempts > 0 ? attempts : '—'}
                </div>
                <button onClick={() => navigate('/practice')} className="mg-btn-secondary">Thoát ✕</button>
            </div>

            <p className="mg-instruction">Chọn một từ tiếng Anh → sau đó chọn nghĩa tương ứng</p>
        </div>
    );
}

export default MatchingGame;
