import { useState, useRef } from 'react';
import { ponyoService } from '../../services/api';

function StoryMode({ onBack, onClose, userVocabs }) {
    const [chapter, setChapter] = useState(1);
    const [story, setStory] = useState(null);
    const [summary, setSummary] = useState('');
    const [loading, setLoading] = useState(false);
    const [popup, setPopup] = useState(null);
    const [quizAnswers, setQuizAnswers] = useState({});
    const [quizDone, setQuizDone] = useState(false);
    const popupRef = useRef(null);

    const getVocab = () => [...userVocabs].sort(() => 0.5 - Math.random()).slice(0, 6).map(v => ({ word: v.word, meaning: v.meaning || v.word }));

    const loadChapter = async (choice = '') => {
        setLoading(true); setQuizAnswers({}); setQuizDone(false); setPopup(null);
        try {
            const res = await ponyoService.getStoryChapter(chapter, summary, choice, getVocab());
            setStory(res.data);
            if (res.data.summary) setSummary(prev => prev + ' ' + res.data.summary);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const start = () => loadChapter();

    const nextChapter = (choiceText) => {
        setChapter(p => p + 1);
        loadChapter(choiceText);
    };

    const handleVocabClick = (word, e) => {
        const rect = e.target.getBoundingClientRect();
        const vh = story?.vocabHighlights?.find(v => v.word.toLowerCase() === word.toLowerCase());
        setPopup({ word, meaning: vh?.meaning || '', pronunciation: vh?.pronunciation || '', top: rect.bottom + 8, left: rect.left });
    };

    const answerQuiz = (qi, oi) => {
        if (quizAnswers[qi] !== undefined) return;
        setQuizAnswers(p => ({ ...p, [qi]: oi }));
        const all = { ...quizAnswers, [qi]: oi };
        if (Object.keys(all).length === (story?.quiz?.length || 0)) setQuizDone(true);
    };

    const renderStoryText = (text) => {
        if (!text) return null;
        const parts = text.split(/【([^】]+)】/g);
        return parts.map((part, i) => {
            if (i % 2 === 1) {
                return <span key={i} className="story-vocab-word" onClick={(e) => handleVocabClick(part, e)}>{part}</span>;
            }
            return <span key={i}>{part}</span>;
        });
    };

    const quizCorrect = story?.quiz ? Object.entries(quizAnswers).filter(([qi, oi]) => oi === story.quiz[qi].correctIndex).length : 0;

    // Start screen
    if (!story && !loading) return (
        <div className="studio-mode-panel">
            <div className="mode-header">
                <div className="mode-header-left"><button className="mode-back-btn" onClick={onBack}>←</button><h2>📖 Story Mode</h2></div>
                <button className="studio-close-btn" onClick={onClose}>✕</button>
            </div>
            <div className="mode-body" style={{ textAlign: 'center', padding: '40px 28px' }}>
                <div style={{ fontSize: 56, marginBottom: 16 }}>📖</div>
                <h2 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 800 }}>Truyện Phiêu Lưu Vô Tận</h2>
                <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 8 }}>Học từ vựng qua câu chuyện do AI viết riêng cho bạn</p>
                <div style={{ background: '#fffbeb', borderRadius: 14, padding: 16, margin: '20px 0 28px', textAlign: 'left' }}>
                    <p style={{ margin: 0, fontSize: 13, color: '#92400e' }}>🎯 Mỗi chapter sẽ dùng <strong>5-6 từ vựng</strong> từ bộ từ của bạn (in đậm, click để xem nghĩa). Cuối chapter có <strong>mini quiz</strong> và lựa chọn hướng đi!</p>
                </div>
                <button className="studio-btn studio-btn-warning" style={{ width: '100%', justifyContent: 'center', padding: 16, fontSize: 16 }} onClick={start}>📖 Bắt đầu câu chuyện</button>
            </div>
        </div>
    );

    return (
        <div className="studio-mode-panel">
            <div className="mode-header">
                <div className="mode-header-left"><button className="mode-back-btn" onClick={onBack}>←</button><h2>📖 Chapter {chapter}</h2></div>
                <button className="studio-close-btn" onClick={onClose}>✕</button>
            </div>
            <div className="mode-body">
                {loading ? (
                    <div className="studio-loading"><div className="studio-spinner" /><p>Ponyo đang viết chapter {chapter}...</p></div>
                ) : story && (
                    <>
                        {/* Chapter content */}
                        <div className="story-content">
                            <div className="story-chapter-title">📖 {story.title || `Chapter ${chapter}`}</div>
                            <div className="story-text">{renderStoryText(story.content)}</div>
                            <p style={{ fontSize: 12, color: '#d97706', marginTop: 14 }}>💡 Click từ in đậm để xem nghĩa</p>
                        </div>

                        {/* Vocab popup */}
                        {popup && (
                            <div className="story-vocab-popup" style={{ top: popup.top, left: popup.left }} ref={popupRef} onClick={() => setPopup(null)}>
                                <div className="popup-word">{popup.word}</div>
                                {popup.pronunciation && <div className="popup-pronunciation">/{popup.pronunciation}/</div>}
                                <div className="popup-meaning">{popup.meaning}</div>
                            </div>
                        )}

                        {/* Quiz */}
                        {story.quiz?.length > 0 && (
                            <div className="story-quiz">
                                <h3>📝 Mini Quiz ({quizCorrect}/{story.quiz.length} đúng)</h3>
                                {story.quiz.map((q, qi) => (
                                    <div key={qi} className="quiz-question">
                                        <p>{q.question}</p>
                                        <div className="quiz-options">
                                            {q.options.map((opt, oi) => {
                                                let cls = 'quiz-option';
                                                if (quizAnswers[qi] !== undefined) {
                                                    cls += ' answered';
                                                    if (oi === q.correctIndex) cls += ' correct';
                                                    else if (oi === quizAnswers[qi]) cls += ' wrong';
                                                }
                                                return <button key={oi} className={cls} onClick={() => answerQuiz(qi, oi)}>{opt}</button>;
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Choices */}
                        {quizDone && story.choices?.length > 0 && (
                            <>
                                <h3 style={{ fontSize: 16, fontWeight: 700, color: '#111827', marginBottom: 12 }}>🔀 Chọn hướng đi:</h3>
                                <div className="story-choices">
                                    {story.choices.map((c, i) => (
                                        <button key={i} className="story-choice-btn" onClick={() => nextChapter(c.text)}>
                                            <span className="story-choice-emoji">{c.emoji}</span>
                                            {c.text}
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

export default StoryMode;
