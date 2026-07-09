import { useEffect, useState } from 'react';
import { ponyoService } from '../../services/api';
import useTTS from '../../hooks/useTTS';
import useVoiceRecorder from '../../hooks/useVoiceRecorder';
import VoicePicker from './VoicePicker';

const TOTAL = 10;

const CRITERIA_LABELS = {
    fluencyCoherence: 'Fluency & Coherence',
    lexicalResource: 'Lexical Resource',
    grammar: 'Grammar',
    pronunciation: 'Pronunciation',
};

function SpeakingMode({ onBack, onClose, userVocabs }) {
    const [examType, setExamType] = useState('IELTS');
    const [inputMode, setInputMode] = useState('voice'); // 'voice' | 'text'
    const [question, setQuestion] = useState(null);
    const [textAnswer, setTextAnswer] = useState('');
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [evaluating, setEvaluating] = useState(false);
    const [qIndex, setQIndex] = useState(0);
    const [scores, setScores] = useState([]);
    const [done, setDone] = useState(false);
    const [started, setStarted] = useState(false);
    const [showVoicePicker, setShowVoicePicker] = useState(false);

    const tts = useTTS('speaking');
    const recorder = useVoiceRecorder(tts.voiceConfig.lang);

    const getVocab = (n = 1) =>
        [...userVocabs]
            .sort(() => 0.5 - Math.random())
            .slice(0, n)
            .map(v => v.word);

    const loadQuestion = async () => {
        setLoading(true);
        setResult(null);
        setTextAnswer('');
        recorder.reset();
        try {
            const res = await ponyoService.getSpeakingQuestion(examType, 1, getVocab());
            setQuestion(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (question?.question && started && !loading) {
            tts.speak(question.question);
        }
    }, [question, started, loading]); // eslint-disable-line react-hooks/exhaustive-deps

    const start = () => {
        setStarted(true);
        setDone(false);
        setQIndex(0);
        setScores([]);
        setResult(null);
        setTextAnswer('');
        recorder.reset();
        loadQuestion();
    };

    const switchInputMode = (mode) => {
        if (mode === inputMode) return;
        setInputMode(mode);
        setTextAnswer('');
        setResult(null);
        recorder.reset();
    };

    const handleStartRecording = async () => {
        tts.stop();
        await recorder.startRecording();
    };

    const getSubmitPayload = () => {
        if (!question?.question) return null;

        if (inputMode === 'voice') {
            const transcript = recorder.transcript.trim();
            if (!transcript) return null;
            return {
                question: question.question,
                examType,
                mode: 'voice',
                transcript,
                speechMeta: recorder.speechMeta,
            };
        }

        const answer = textAnswer.trim();
        if (!answer) return null;
        return {
            question: question.question,
            answer,
            examType,
            mode: 'text',
        };
    };

    const submit = async () => {
        const payload = getSubmitPayload();
        if (!payload) return;

        setEvaluating(true);
        try {
            const res = await ponyoService.evaluateSpeaking(payload);
            const data = res.data || {};
            setResult(data);
            setScores(prev => [...prev, data.ponyoScore || 0]);

            const savedAnswer = payload.mode === 'voice'
                ? (data.transcript || payload.transcript || '')
                : (payload.answer || '');

            try {
                await ponyoService.saveFeedback({
                    type: 'speaking',
                    examType,
                    question: question.question,
                    userAnswer: savedAnswer,
                    feedback: data,
                    ponyoScore: data.ponyoScore || 0,
                    level: data.level || '',
                });
            } catch (saveErr) {
                console.error('Failed to save feedback:', saveErr);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setEvaluating(false);
        }
    };

    const next = () => {
        tts.stop();
        recorder.reset();
        setResult(null);
        setTextAnswer('');

        if (qIndex + 1 >= TOTAL) {
            setDone(true);
            return;
        }

        setQIndex(prev => prev + 1);
        loadQuestion();
    };

    const retryCurrentQuestion = () => {
        setResult(null);
        setTextAnswer('');
        recorder.reset();
    };

    const avgScore = scores.length
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : 0;

    const formatBand = (value) => {
        const n = Number(value);
        return Number.isFinite(n) ? n.toFixed(1) : '0.0';
    };

    const canSubmit = inputMode === 'voice'
        ? !recorder.isRecording && !!recorder.transcript.trim()
        : !!textAnswer.trim();

    if (!started) {
        return (
            <div className="studio-mode-panel">
                <div className="mode-header">
                    <div className="mode-header-left">
                        <button className="mode-back-btn" onClick={onBack}>←</button>
                        <h2>Speaking</h2>
                    </div>
                    <button className="studio-close-btn" onClick={onClose}>✕</button>
                </div>

                <div className="mode-body" style={{ padding: '32px 28px' }}>
                    <div className="conv-setting-group" style={{ marginBottom: 18 }}>
                        <label>Dạng bài thi</label>
                        <select value={examType} onChange={(e) => setExamType(e.target.value)}>
                            <option value="IELTS">IELTS Speaking</option>
                            <option value="TOEIC">TOEIC Speaking</option>
                            <option value="TOEFL">TOEFL Speaking</option>
                            <option value="General">Giao tiếp tổng hợp</option>
                        </select>
                    </div>

                    <div className="mode-note-card" style={{ marginBottom: 22 }}>
                        Chọn "Bắt đầu nói" hoặc "Nhập" trực tiếp trong thẻ câu hỏi.
                    </div>

                    <button
                        className="studio-btn studio-btn-warning"
                        style={{ width: '100%', justifyContent: 'center', padding: 14, fontSize: 15 }}
                        onClick={start}
                    >
                        Bắt đầu
                    </button>
                </div>
            </div>
        );
    }

    if (done) {
        return (
            <div className="studio-mode-panel">
                <div className="mode-header">
                    <div className="mode-header-left"><h2>Kết quả</h2></div>
                    <button className="studio-close-btn" onClick={onClose}>✕</button>
                </div>

                <div className="mode-body" style={{ textAlign: 'center', padding: '36px 28px' }}>
                    <h2 style={{ margin: '0 0 12px' }}>Hoàn thành {TOTAL} câu</h2>
                    <div className="overall-band-box" style={{ justifyContent: 'center' }}>
                        <div className="overall-band-value">{avgScore} / 100</div>
                        <div className="overall-band-label">Ponyo Score trung bình</div>
                    </div>

                    <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 24 }}>
                        <button className="studio-btn studio-btn-secondary" onClick={onBack}>Về Studio</button>
                        <button className="studio-btn studio-btn-warning" onClick={start}>Luyện lại</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="studio-mode-panel">
            <div className="mode-header">
                <div className="mode-header-left">
                    <button
                        className="mode-back-btn"
                        onClick={() => {
                            tts.stop();
                            recorder.reset();
                            onBack();
                        }}
                    >
                        ←
                    </button>
                    <h2>Speaking</h2>
                </div>

                <div className="mode-header-right">
                    <button className="voice-settings-btn" onClick={() => setShowVoicePicker(true)} title="Chọn giọng đọc">
                        Voice: <span className="voice-name-badge">{tts.voiceConfig.name}</span>
                    </button>
                    <button
                        className="studio-close-btn"
                        onClick={() => {
                            tts.stop();
                            recorder.reset();
                            onClose();
                        }}
                    >
                        ✕
                    </button>
                </div>
            </div>

            <div className="mode-progress-bar">
                <div className="mode-progress-fill" style={{ width: `${((qIndex + 1) / TOTAL) * 100}%` }} />
            </div>

            <div className="mode-body">
                {loading ? (
                    <div className="studio-loading">
                        <div className="studio-spinner" />
                        <p>Đang tạo câu hỏi...</p>
                    </div>
                ) : question && (
                    <>
                        <div className="speaking-question-card">
                            <div className="speaking-question-top">
                                <div className="speaking-exam-label">{question.examLabel || `${examType} Part 1`}</div>
                                <button
                                    className={`speak-btn ${tts.isSpeaking ? 'speaking' : ''}`}
                                    onClick={() => tts.speak(question.question)}
                                    title="Đọc lại câu hỏi"
                                >
                                    ↻
                                </button>
                            </div>
                            <div className="speaking-question-text">{question.question}</div>
                            {question.vocabHint?.word && (
                                <div className="speaking-vocab-hint">
                                    Gợi ý dùng từ <strong>{question.vocabHint.word}</strong> ({question.vocabHint.type})
                                </div>
                            )}
                        </div>

                        {result ? (
                            <div className="speaking-result-v2">
                                <div className="overall-band-box">
                                    <div className="overall-band-value">Band {formatBand(result.overallBand)}</div>
                                    <div className="overall-band-label">Overall Band</div>
                                </div>

                                <div className="criteria-grid">
                                    {Object.entries(result.criteria || {}).map(([key, value]) => (
                                        <div className="criteria-card" key={key}>
                                            <div className="criteria-title">{CRITERIA_LABELS[key] || key}</div>
                                            <div className="criteria-band">Band {formatBand(value?.band)}</div>
                                            {value?.feedback && <div className="criteria-feedback">{value.feedback}</div>}
                                        </div>
                                    ))}
                                </div>

                                {inputMode === 'voice' && (
                                    <div className="result-transcript-box">
                                        <div className="result-transcript-title">This is what you said:</div>
                                        <div className="result-transcript-text">{result.transcript || recorder.transcript}</div>
                                    </div>
                                )}

                                {inputMode === 'text' && (
                                    <div className="mode-note-inline">
                                        Text mode does not evaluate pronunciation.
                                    </div>
                                )}

                                {Array.isArray(result.suggestions) && result.suggestions.length > 0 && (
                                    <div className="speaking-suggestions">
                                        <h4>Gợi ý cải thiện</h4>
                                        <ol>
                                            {result.suggestions.map((s, idx) => <li key={idx}>{s}</li>)}
                                        </ol>
                                    </div>
                                )}

                                {result.recommendedAnswer && (
                                    <div className="speaking-recommended">
                                        <strong>Sample answer:</strong><br />
                                        {result.recommendedAnswer}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="speaking-answer-section">
                                <div className="input-mode-switch answer-mode-switch">
                                    <button
                                        className={`input-mode-btn ${inputMode === 'voice' ? 'active' : ''}`}
                                        onClick={() => switchInputMode('voice')}
                                        disabled={evaluating || recorder.isRecording}
                                    >
                                        Bắt đầu nói
                                    </button>
                                    <button
                                        className={`input-mode-btn ${inputMode === 'text' ? 'active' : ''}`}
                                        onClick={() => switchInputMode('text')}
                                        disabled={evaluating || recorder.isRecording}
                                    >
                                        Nhập
                                    </button>
                                </div>

                                {inputMode === 'voice' ? (
                                    <div className="voice-mode-panel">
                                        {!recorder.isSupported ? (
                                            <div className="recorder-unsupported" title="Voice recording works in Chrome & Edge">
                                                <span className="recorder-unsupported-text">Ghi âm chỉ hỗ trợ Chrome và Edge.</span>
                                            </div>
                                        ) : recorder.isRecording ? (
                                            <div className="recorder-active">
                                                <div className="recording-indicator">
                                                    <span className="recording-dot" />
                                                    <span>Đang ghi âm</span>
                                                </div>
                                                <span className="recorder-timer">{recorder.formatTime(recorder.timeLeft)}</span>
                                                <button className="recorder-stop-btn" onClick={recorder.stopRecording}>Dừng</button>
                                            </div>
                                        ) : (
                                            <button className="recorder-start-btn" onClick={handleStartRecording}>
                                                Bắt đầu nói
                                            </button>
                                        )}

                                        {!recorder.isRecording && recorder.transcript && (
                                            <div className="voice-capture-ready">
                                                <div>Đã ghi âm xong ({recorder.recordingDurationSec || recorder.speechMeta.durationSec}s).</div>
                                                <button className="studio-btn studio-btn-secondary" onClick={handleStartRecording}>
                                                    Ghi lại
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        <label>Nội dung trả lời</label>
                                        <textarea
                                            className="speaking-textarea"
                                            placeholder="Nhập câu trả lời bằng tiếng Anh..."
                                            value={textAnswer}
                                            onChange={(e) => setTextAnswer(e.target.value)}
                                            disabled={evaluating}
                                        />
                                        <div className="mode-note-inline">
                                            Text mode does not evaluate pronunciation.
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>

            <div className="mode-footer">
                <div className="speaking-counter">Câu hỏi {qIndex + 1} / {TOTAL}</div>
                <div style={{ display: 'flex', gap: 10 }}>
                    {result ? (
                        <>
                            <button className="studio-btn studio-btn-secondary" onClick={retryCurrentQuestion}>Làm lại câu này</button>
                            <button className="studio-btn studio-btn-warning" onClick={next}>
                                {qIndex + 1 >= TOTAL ? 'Xem kết quả' : 'Câu tiếp theo'}
                            </button>
                        </>
                    ) : (
                        <button
                            className="studio-btn studio-btn-warning"
                            onClick={submit}
                            disabled={!canSubmit || evaluating || recorder.isRecording}
                        >
                            {evaluating ? 'Đang chấm...' : 'Nộp bài'}
                        </button>
                    )}
                </div>
            </div>

            {showVoicePicker && (
                <VoicePicker
                    voiceId={tts.voiceId}
                    onSelectVoice={tts.setVoiceId}
                    speed={tts.speed}
                    onChangeSpeed={tts.setSpeed}
                    onPreview={tts.preview}
                    onClose={() => setShowVoicePicker(false)}
                />
            )}
        </div>
    );
}

export default SpeakingMode;
