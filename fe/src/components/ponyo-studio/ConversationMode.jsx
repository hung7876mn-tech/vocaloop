import { useEffect, useRef, useState } from 'react';
import { ponyoService } from '../../services/api';
import useTTS from '../../hooks/useTTS';
import useVoiceRecorder from '../../hooks/useVoiceRecorder';

const CRITERIA_LABELS = {
    fluency: 'Fluency',
    vocabulary: 'Vocabulary',
    grammar: 'Grammar',
    pronunciation: 'Pronunciation',
};

function ConversationMode({ onBack, onClose, userVocabs }) {
    const [examType, setExamType] = useState('Không');
    const [starredOnly, setStarredOnly] = useState(false);
    const [conversationMode, setConversationMode] = useState('voice'); // 'voice' | 'text'

    const [started, setStarted] = useState(false);
    const [messages, setMessages] = useState([]);
    const [turns, setTurns] = useState([]);

    const [input, setInput] = useState('');
    const [typing, setTyping] = useState(false);
    const [evaluatingSession, setEvaluatingSession] = useState(false);
    const [sessionResult, setSessionResult] = useState(null);

    const chatRef = useRef(null);

    const tts = useTTS('conversation');
    const recorder = useVoiceRecorder(tts.voiceConfig.lang);

    useEffect(() => {
        if (chatRef.current) {
            chatRef.current.scrollTop = chatRef.current.scrollHeight;
        }
    }, [messages, typing, recorder.isRecording]);

    const getVocab = () => {
        let v = [...userVocabs];
        if (starredOnly) v = v.filter(w => w.isStarred);
        return v.sort(() => 0.5 - Math.random()).slice(0, 5).map(w => w.word);
    };

    const normalizeExamType = () => (examType === 'Không' ? '' : examType);

    const resetLiveSession = () => {
        setMessages([]);
        setTurns([]);
        setInput('');
        setTyping(false);
        setEvaluatingSession(false);
        setSessionResult(null);
        recorder.reset();
        tts.stop();
    };

    const handleClose = () => {
        resetLiveSession();
        setStarted(false);
        onClose();
    };

    const start = async () => {
        setStarted(true);
        resetLiveSession();
        setTyping(true);

        try {
            const res = await ponyoService.conversationChat({
                messages: [{ role: 'user', content: 'Hello! Let us start a conversation.' }],
                examType: normalizeExamType(),
                vocabWords: getVocab(),
                mode: conversationMode,
            });

            const reply = res.data?.reply || 'Hello! How are you today?';
            setMessages([{ role: 'assistant', content: reply }]);

            if (conversationMode === 'voice') {
                tts.speak(reply);
            }
        } catch (e) {
            console.error(e);
            const fallback = 'Hello! How are you today?';
            setMessages([{ role: 'assistant', content: fallback }]);
            if (conversationMode === 'voice') tts.speak(fallback);
        } finally {
            setTyping(false);
        }
    };

    const sendTextTurn = async () => {
        if (conversationMode !== 'text') return;
        if (!input.trim() || typing) return;

        const userMsg = { role: 'user', content: input.trim() };
        const newMsgs = [...messages, userMsg];

        setMessages(newMsgs);
        setInput('');
        setTyping(true);

        try {
            const res = await ponyoService.conversationChat({
                messages: newMsgs,
                examType: normalizeExamType(),
                vocabWords: getVocab(),
                mode: 'text',
            });

            const assistantReply = res.data?.reply || 'Could you tell me a bit more?';
            setMessages(prev => [...prev, { role: 'assistant', content: assistantReply }]);
            setTurns(prev => [...prev, {
                userText: userMsg.content,
                assistantText: assistantReply,
            }]);
        } catch (e) {
            console.error(e);
            setMessages(prev => [...prev, { role: 'assistant', content: 'I missed that. Can you try again?' }]);
        } finally {
            setTyping(false);
        }
    };

    const sendVoiceTurn = async () => {
        if (conversationMode !== 'voice' || typing || recorder.isRecording) return;

        const transcript = recorder.transcript.trim();
        if (!transcript) return;

        const userMsg = { role: 'user', content: transcript };
        const newMsgs = [...messages, userMsg];

        setMessages(newMsgs);
        setTyping(true);

        try {
            const speechMeta = { ...recorder.speechMeta };
            const res = await ponyoService.conversationChat({
                messages: newMsgs,
                examType: normalizeExamType(),
                vocabWords: getVocab(),
                mode: 'voice',
            });

            const assistantReply = res.data?.reply || 'Thanks, could you continue?';
            setMessages(prev => [...prev, { role: 'assistant', content: assistantReply }]);
            setTurns(prev => [...prev, {
                userText: transcript,
                assistantText: assistantReply,
                speechMeta,
            }]);

            tts.speak(assistantReply);
        } catch (e) {
            console.error(e);
            const fallback = 'I did not catch that clearly. Please try one more time.';
            setMessages(prev => [...prev, { role: 'assistant', content: fallback }]);
            tts.speak(fallback);
        } finally {
            setTyping(false);
            recorder.reset();
        }
    };

    const startVoiceRecording = async () => {
        tts.stop();
        await recorder.startRecording();
    };

    const modeLocked = turns.length > 0;
    const canSwitchMode = !modeLocked && !typing && !recorder.isRecording && !evaluatingSession;

    const switchConversationMode = (mode) => {
        if (!canSwitchMode) return;
        if (mode === conversationMode) return;
        setConversationMode(mode);
        setInput('');
        recorder.reset();
        tts.stop();
    };

    const handleKey = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendTextTurn();
        }
    };

    const evaluateSession = async () => {
        if (typing || evaluatingSession) return;

        setEvaluatingSession(true);
        try {
            const res = await ponyoService.evaluateConversationSession({
                mode: conversationMode,
                examType: normalizeExamType(),
                turns,
            });

            const data = res.data || {};
            setSessionResult(data);

            try {
                const userAnswer = turns.map((t, i) => `Turn ${i + 1}: ${t.userText}`).join('\n');
                await ponyoService.saveFeedback({
                    type: 'conversation',
                    examType: normalizeExamType() || 'General',
                    question: 'Conversation Session',
                    userAnswer,
                    feedback: data,
                    ponyoScore: data.ponyoScore || 0,
                    level: data.level || '',
                });
            } catch (saveErr) {
                console.error('Failed to save conversation feedback:', saveErr);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setEvaluatingSession(false);
        }
    };

    const formatBand = (value) => {
        const n = Number(value);
        return Number.isFinite(n) ? n.toFixed(1) : '0.0';
    };

    if (!started) {
        return (
            <div className="studio-mode-panel">
                <div className="mode-header">
                    <div className="mode-header-left">
                        <button className="mode-back-btn" onClick={onBack}>←</button>
                        <h2>Hội thoại</h2>
                    </div>
                    <button className="studio-close-btn" onClick={handleClose}>✕</button>
                </div>

                <div className="conversation-settings">
                    <h2>Thiết lập hội thoại</h2>
                    <p>Bạn sẽ chọn Bắt đầu nói / Nhập trực tiếp trong khung hội thoại.</p>

                    <div className="conv-setting-group">
                        <label>Lọc từ vựng</label>
                        <label className="conv-checkbox">
                            <input
                                type="checkbox"
                                checked={starredOnly}
                                onChange={e => setStarredOnly(e.target.checked)}
                            />
                            <span>Chỉ dùng từ đã đánh dấu sao</span>
                        </label>
                        <p className="conv-hint">Hệ thống ưu tiên dùng các từ này trong hội thoại.</p>
                    </div>

                    <div className="conv-setting-group">
                        <label>Bám theo bài thi</label>
                        <select value={examType} onChange={e => setExamType(e.target.value)}>
                            <option value="Không">Không - Giao tiếp tự do</option>
                            <option value="IELTS">IELTS</option>
                            <option value="TOEIC">TOEIC</option>
                            <option value="TOEFL">TOEFL</option>
                        </select>
                    </div>

                    <div className="mode-note-card" style={{ marginBottom: 20 }}>
                        Voice chấm 4 tiêu chí + Interaction. Text không chấm Pronunciation.
                    </div>

                    <button
                        className="studio-btn studio-btn-accent"
                        style={{ width: '100%', justifyContent: 'center', padding: 14, fontSize: 15 }}
                        onClick={start}
                    >
                        Bắt đầu
                    </button>
                </div>
            </div>
        );
    }

    if (sessionResult) {
        return (
            <div className="studio-mode-panel">
                <div className="mode-header">
                    <div className="mode-header-left">
                        <button
                            className="mode-back-btn"
                            onClick={() => {
                                setSessionResult(null);
                                setStarted(false);
                            }}
                        >
                            ←
                        </button>
                        <h2>Kết quả hội thoại</h2>
                    </div>
                    <button className="studio-close-btn" onClick={handleClose}>✕</button>
                </div>

                <div className="mode-body">
                    <div className="speaking-result-v2">
                        <div className="overall-band-box">
                            <div className="overall-band-value">Band {formatBand(sessionResult.overallBand)}</div>
                            <div className="overall-band-label">Overall Band</div>
                        </div>

                        <div className="criteria-grid">
                            {Object.entries(sessionResult.criteria || {}).map(([key, value]) => (
                                <div className="criteria-card" key={key}>
                                    <div className="criteria-title">{CRITERIA_LABELS[key] || key}</div>
                                    <div className="criteria-band">Band {formatBand(value?.band)}</div>
                                    {value?.feedback && <div className="criteria-feedback">{value.feedback}</div>}
                                </div>
                            ))}
                        </div>

                        {sessionResult.interaction && (
                            <div className="interaction-card">
                                <div className="interaction-title">Interaction Score</div>
                                <div className="interaction-values">
                                    <span>{sessionResult.interaction.score || 0} / 100</span>
                                    <span>Band {formatBand(sessionResult.interaction.band)}</span>
                                </div>
                                {sessionResult.interaction.feedback && (
                                    <div className="interaction-feedback">{sessionResult.interaction.feedback}</div>
                                )}
                            </div>
                        )}

                        {conversationMode === 'text' && (
                            <div className="mode-note-inline">Text mode does not evaluate pronunciation.</div>
                        )}

                        {sessionResult.summary && (
                            <div className="mode-note-card" style={{ marginTop: 12 }}>
                                {sessionResult.summary}
                            </div>
                        )}

                        {Array.isArray(sessionResult.suggestions) && sessionResult.suggestions.length > 0 && (
                            <div className="speaking-suggestions">
                                <h4>Gợi ý cải thiện</h4>
                                <ol>
                                    {sessionResult.suggestions.map((s, idx) => <li key={idx}>{s}</li>)}
                                </ol>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mode-footer">
                    <div className="speaking-counter">{turns.length} lượt người học</div>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <button className="studio-btn studio-btn-secondary" onClick={() => setStarted(false)}>Về cài đặt</button>
                        <button className="studio-btn studio-btn-accent" onClick={start}>Làm session mới</button>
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
                            resetLiveSession();
                            setStarted(false);
                        }}
                    >
                        ←
                    </button>
                    <h2>Hội thoại ({conversationMode === 'voice' ? 'Voice' : 'Text'})</h2>
                </div>

                <div className="mode-header-right">
                    <button
                        className="studio-btn studio-btn-secondary"
                        style={{ padding: '8px 12px' }}
                        onClick={evaluateSession}
                        disabled={typing || evaluatingSession || recorder.isRecording}
                    >
                        {evaluatingSession ? 'Đang chấm...' : 'Kết thúc & chấm'}
                    </button>
                    <button className="studio-close-btn" onClick={handleClose}>✕</button>
                </div>
            </div>

            <div className="conversation-chat">
                <div className="chat-messages" ref={chatRef}>
                    {messages.map((m, i) => (
                        <div key={i} className={`chat-message ${m.role}`}>
                            {m.role === 'assistant' && <div className="chat-sender">Ponyo</div>}
                            {m.content}
                        </div>
                    ))}

                    {typing && (
                        <div className="chat-typing">
                            <div className="chat-typing-dot" />
                            <div className="chat-typing-dot" />
                            <div className="chat-typing-dot" />
                        </div>
                    )}
                </div>

                <div className="conversation-control-panel">
                    <div className="conversation-mode-card">
                        <div className="conversation-mode-card-title">Cách trả lời cho session này</div>
                        <div className="input-mode-switch bottom-mode-switch">
                            <button
                                className={`input-mode-btn ${conversationMode === 'voice' ? 'active' : ''}`}
                                onClick={() => switchConversationMode('voice')}
                                disabled={!canSwitchMode}
                            >
                                Bắt đầu nói
                            </button>
                            <button
                                className={`input-mode-btn ${conversationMode === 'text' ? 'active' : ''}`}
                                onClick={() => switchConversationMode('text')}
                                disabled={!canSwitchMode}
                            >
                                Nhập
                            </button>
                        </div>
                        {modeLocked && (
                            <div className="conversation-mode-lock-note">
                                Session đã khóa mode sau lượt đầu để tránh trộn voice + text.
                            </div>
                        )}
                    </div>

                    {conversationMode === 'text' ? (
                        <div className="chat-input-bar chat-input-bar-soft">
                            <input
                                className="chat-input"
                                placeholder="Nhập tin nhắn..."
                                value={input}
                                onChange={e => setInput(e.target.value)}
                                onKeyDown={handleKey}
                                disabled={typing}
                            />
                            <button className="chat-send-btn" onClick={sendTextTurn} disabled={!input.trim() || typing}>➤</button>
                        </div>
                    ) : (
                        <div className="voice-chat-bar">
                            {!recorder.isSupported ? (
                                <div className="recorder-unsupported">
                                    <span className="recorder-unsupported-text">Ghi âm chỉ hỗ trợ Chrome và Edge.</span>
                                </div>
                            ) : recorder.isRecording ? (
                                <div className="recorder-active">
                                    <div className="recording-indicator">
                                        <span className="recording-dot" />
                                        <span>Đang ghi âm lượt nói</span>
                                    </div>
                                    <span className="recorder-timer">{recorder.formatTime(recorder.timeLeft)}</span>
                                    <button className="recorder-stop-btn" onClick={recorder.stopRecording}>Dừng</button>
                                </div>
                            ) : (
                                <div className="voice-chat-actions">
                                    <button className="recorder-start-btn" onClick={startVoiceRecording}>
                                        Bắt đầu nói
                                    </button>
                                    <button
                                        className="studio-btn studio-btn-accent"
                                        onClick={sendVoiceTurn}
                                        disabled={!recorder.transcript.trim() || typing}
                                    >
                                        Gửi lượt nói
                                    </button>
                                </div>
                            )}

                            {!recorder.isRecording && recorder.transcript && (
                                <div className="voice-capture-ready">
                                    <div>
                                        Đã ghi âm ({recorder.recordingDurationSec || recorder.speechMeta.durationSec}s). Nhấn "Gửi lượt nói" để tiếp tục.
                                    </div>
                                    <button className="studio-btn studio-btn-secondary" onClick={startVoiceRecording}>Ghi lại</button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default ConversationMode;
