import { useState, useEffect } from 'react';
import { ponyoService } from '../../services/api';
import useTTS from '../../hooks/useTTS';
import VoicePicker from './VoicePicker';
import '../ponyo-studio/AICoachPanel.css';

const TYPES = [
    { id: 'IELTS', emoji: '📝', name: 'IELTS Writing', desc: 'Task 1 & Task 2', subs: ['Task 1 (150 từ)', 'Task 2 (250 từ)'] },
    { id: 'TOEIC', emoji: '📧', name: 'TOEIC Writing', desc: 'Email & Essay', subs: ['Email Reply', 'Short Essay', 'Opinion'] },
    { id: 'TOEFL', emoji: '🎓', name: 'TOEFL Writing', desc: 'Independent & Integrated', subs: ['Independent', 'Integrated'] },
    { id: 'Daily', emoji: '💬', name: 'Daily Conversation', desc: 'Email bạn bè, tin nhắn', subs: ['Email', 'Message', 'Describe your day'] },
    { id: 'Grammar', emoji: '📚', name: 'Grammar Focus', desc: 'Sửa lỗi & viết lại câu', subs: ['Fix errors', 'Rewrite sentences', 'Combine sentences'] },
    { id: 'Free', emoji: '✏️', name: 'Free Writing', desc: 'Viết tự do', subs: ['Free topic'] },
];

// ─── Chart Renderer for Task 1 ───
const CHART_COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899'];

function ChartRenderer({ chartData }) {
    if (!chartData) return null;
    const { type, title, labels, datasets, unit, source } = chartData;

    // Find max value for scaling
    const allValues = (datasets || []).flatMap(d => d.values || []);
    const maxVal = Math.max(...allValues, 1);

    return (
        <div style={{ background: '#fff', border: '2px solid #e5e7eb', borderRadius: 12, padding: 16, marginTop: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#1f2937', marginBottom: 12, textAlign: 'center' }}>{title}</div>

            {/* Bar Chart */}
            {type === 'bar' && (
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 180, padding: '0 8px' }}>
                    {labels?.map((label, i) => (
                        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                            <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', width: '100%', justifyContent: 'center' }}>
                                {datasets?.map((ds, j) => (
                                    <div key={j} style={{
                                        width: datasets.length > 1 ? `${80 / datasets.length}%` : '60%',
                                        height: `${(ds.values[i] / maxVal) * 150}px`,
                                        background: CHART_COLORS[j % CHART_COLORS.length],
                                        borderRadius: '4px 4px 0 0',
                                        position: 'relative',
                                        minHeight: 4,
                                        transition: 'height 0.5s ease',
                                    }}>
                                        <span style={{ position: 'absolute', top: -18, left: '50%', transform: 'translateX(-50%)', fontSize: 10, fontWeight: 600, color: '#374151', whiteSpace: 'nowrap' }}>
                                            {ds.values[i]}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            <span style={{ fontSize: 10, color: '#6b7280', textAlign: 'center', lineHeight: 1.2, maxWidth: 60, overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Line Chart (rendered as connected dots with bars) */}
            {type === 'line' && (
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 180, padding: '0 8px' }}>
                    {labels?.map((label, i) => (
                        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                            <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', width: '100%', justifyContent: 'center' }}>
                                {datasets?.map((ds, j) => (
                                    <div key={j} style={{
                                        width: 12, height: `${(ds.values[i] / maxVal) * 150}px`,
                                        background: `${CHART_COLORS[j % CHART_COLORS.length]}30`,
                                        borderRadius: '4px 4px 0 0',
                                        position: 'relative', minHeight: 4,
                                    }}>
                                        <div style={{
                                            position: 'absolute', top: -4, left: '50%', transform: 'translateX(-50%)',
                                            width: 8, height: 8, borderRadius: '50%',
                                            background: CHART_COLORS[j % CHART_COLORS.length],
                                            border: '2px solid white', boxShadow: `0 0 0 1px ${CHART_COLORS[j % CHART_COLORS.length]}`,
                                        }} />
                                        <span style={{ position: 'absolute', top: -22, left: '50%', transform: 'translateX(-50%)', fontSize: 9, fontWeight: 600, color: '#374151', whiteSpace: 'nowrap' }}>
                                            {ds.values[i]}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            <span style={{ fontSize: 10, color: '#6b7280', textAlign: 'center' }}>{label}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Pie Chart */}
            {type === 'pie' && datasets?.[0] && (() => {
                const values = datasets[0].values;
                const total = values.reduce((a, b) => a + b, 0);
                let cumulative = 0;
                const segments = values.map((v, i) => {
                    const start = cumulative;
                    cumulative += (v / total) * 360;
                    return { start, end: cumulative, color: CHART_COLORS[i % CHART_COLORS.length], value: v, label: labels[i] };
                });
                const conicGradient = segments.map(s => `${s.color} ${s.start}deg ${s.end}deg`).join(', ');
                return (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 20, justifyContent: 'center' }}>
                        <div style={{ width: 140, height: 140, borderRadius: '50%', background: `conic-gradient(${conicGradient})`, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }} />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {segments.map((s, i) => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                                    <div style={{ width: 10, height: 10, borderRadius: 2, background: s.color }} />
                                    <span style={{ color: '#374151' }}>{s.label}: <b>{s.value}{unit === '%' ? '%' : ` ${unit || ''}`}</b></span>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })()}

            {/* Table */}
            {type === 'table' && (
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                        <thead>
                            <tr>
                                <th style={{ padding: '8px 12px', background: '#f3f4f6', borderBottom: '2px solid #e5e7eb', textAlign: 'left', fontWeight: 700, color: '#374151' }}></th>
                                {labels?.map((l, i) => (
                                    <th key={i} style={{ padding: '8px 12px', background: '#f3f4f6', borderBottom: '2px solid #e5e7eb', textAlign: 'center', fontWeight: 700, color: '#374151' }}>{l}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {datasets?.map((ds, j) => (
                                <tr key={j} style={{ background: j % 2 ? '#f9fafb' : 'white' }}>
                                    <td style={{ padding: '8px 12px', fontWeight: 600, color: '#1f2937', borderBottom: '1px solid #e5e7eb' }}>{ds.name}</td>
                                    {ds.values.map((v, k) => (
                                        <td key={k} style={{ padding: '8px 12px', textAlign: 'center', borderBottom: '1px solid #e5e7eb', color: '#374151' }}>{v}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Process diagram */}
            {type === 'process' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 8px' }}>
                    {labels?.map((step, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 28, height: 28, borderRadius: '50%', background: CHART_COLORS[i % CHART_COLORS.length], color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{i + 1}</div>
                            <div style={{ flex: 1, padding: '8px 12px', background: `${CHART_COLORS[i % CHART_COLORS.length]}10`, border: `1px solid ${CHART_COLORS[i % CHART_COLORS.length]}30`, borderRadius: 8, fontSize: 13, color: '#374151' }}>{step}</div>
                            {i < labels.length - 1 && <span style={{ fontSize: 16, color: '#9ca3af' }}>↓</span>}
                        </div>
                    ))}
                </div>
            )}

            {/* Legend for multi-dataset bar/line */}
            {(type === 'bar' || type === 'line') && datasets?.length > 1 && (
                <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>
                    {datasets.map((ds, j) => (
                        <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
                            <div style={{ width: 10, height: 10, borderRadius: 2, background: CHART_COLORS[j % CHART_COLORS.length] }} />
                            <span style={{ color: '#6b7280' }}>{ds.name}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Unit and Source */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 10, color: '#9ca3af' }}>
                {unit && <span>Unit: {unit}</span>}
                {source && <span>Source: {source}</span>}
            </div>
        </div>
    );
}

function WritingMode({ onBack, onClose, userVocabs }) {
    const [selType, setSelType] = useState(null);
    const [selSub, setSelSub] = useState('');
    const [topic, setTopic] = useState('');
    const [useVocab, setUseVocab] = useState(true);
    const [phase, setPhase] = useState('settings'); // settings, writing, feedback
    const [prompt, setPrompt] = useState(null);
    const [essay, setEssay] = useState('');
    const [feedback, setFeedback] = useState(null);
    const [loading, setLoading] = useState(false);
    const [showSample, setShowSample] = useState(false);
    const [showVoicePicker, setShowVoicePicker] = useState(false);
    const [microFeedback, setMicroFeedback] = useState(null);
    const [weakness, setWeakness] = useState(null);

    // TTS — mode-specific voice (separate from speaking)
    const tts = useTTS('writing');

    const getVocab = () => {
        if (!useVocab || userVocabs.length === 0) return [];
        return [...userVocabs].sort(() => 0.5 - Math.random()).slice(0, 6).map(v => v.word);
    };

    const wordCount = essay.trim() ? essay.trim().split(/\s+/).length : 0;

    const generatePrompt = async () => {
        setLoading(true);
        try {
            const res = await ponyoService.getWritingPrompt(selType.id, selSub, topic, getVocab());
            setPrompt(res.data);
            setPhase('writing');
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    // Auto-speak prompt when writing phase starts
    useEffect(() => {
        if (phase === 'writing' && prompt?.prompt) {
            tts.speak(prompt.prompt);
        }
    }, [phase, prompt]); // eslint-disable-line react-hooks/exhaustive-deps

    const submitEssay = async () => {
        if (!essay.trim()) return;
        setLoading(true);
        try {
            const res = await ponyoService.evaluateWriting(prompt.prompt, essay, selType.id, getVocab());
            const data = res.data;
            setFeedback(data);
            setPhase('feedback');

            try {
                await ponyoService.saveFeedback({
                    type: 'writing', examType: selType.id,
                    question: prompt.prompt, userAnswer: essay,
                    feedback: data, ponyoScore: data.ponyoScore || 0, level: data.level || '',
                });
            } catch (saveErr) { console.error('Failed to save feedback:', saveErr); }

            // Fetch micro feedback & weakness (non-blocking)
            ponyoService.getMicroFeedback(essay)
                .then(r => setMicroFeedback(r.data))
                .catch(() => { });
            ponyoService.detectWeakness(prompt.prompt, essay, 'writing')
                .then(r => setWeakness(r.data))
                .catch(() => { });
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const newPrompt = () => { tts.stop(); setPhase('settings'); setPrompt(null); setEssay(''); setFeedback(null); setShowSample(false); setMicroFeedback(null); setWeakness(null); };

    // SETTINGS
    if (phase === 'settings') return (
        <div className="studio-mode-panel wide">
            <div className="mode-header">
                <div className="mode-header-left"><button className="mode-back-btn" onClick={onBack}>←</button><h2>✍️ Writing</h2></div>
                <button className="studio-close-btn" onClick={onClose}>✕</button>
            </div>
            <div className="writing-settings">
                <h2>Chế độ Writing</h2>
                <p>Chọn dạng bài viết phù hợp với mục tiêu</p>

                <div className="conv-setting-group"><label>Dạng bài viết</label></div>
                <div className="writing-type-grid">
                    {TYPES.map(t => (
                        <button key={t.id} className={`writing-type-card ${selType?.id === t.id ? 'selected' : ''}`} onClick={() => { setSelType(t); setSelSub(t.subs[0]); }}>
                            <span className="type-emoji">{t.emoji}</span>
                            <div className="type-info"><h4>{t.name}</h4><p>{t.desc}</p></div>
                        </button>
                    ))}
                </div>

                {selType && selType.subs.length > 1 && (
                    <div className="conv-setting-group">
                        <label>Dạng chi tiết</label>
                        <select value={selSub} onChange={e => setSelSub(e.target.value)}>
                            {selType.subs.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                )}

                <div className="conv-setting-group">
                    <label>Chủ đề (tùy chọn)</label>
                    <input type="text" placeholder="Để trống = AI chọn ngẫu nhiên" value={topic} onChange={e => setTopic(e.target.value)} />
                </div>

                <div className="conv-setting-group">
                    <label className="conv-checkbox">
                        <input type="checkbox" checked={useVocab} onChange={e => setUseVocab(e.target.checked)} />
                        <span>📚 Dùng từ vựng trong bộ từ của tôi ({userVocabs.length} từ)</span>
                    </label>
                </div>

                <button className="studio-btn studio-btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 16, fontSize: 16 }} onClick={generatePrompt} disabled={!selType || loading}>
                    {loading ? '⏳ Đang tạo đề...' : '🚀 Bắt đầu viết'}
                </button>
            </div>
        </div>
    );

    // WRITING
    if (phase === 'writing') return (
        <div className="studio-mode-panel wide">
            <div className="mode-header">
                <div className="mode-header-left"><button className="mode-back-btn" onClick={() => { tts.stop(); setPhase('settings'); }}>←</button><h2>✍️ {selType?.name} — {selSub}</h2></div>
                <div className="mode-header-right">
                    <button className="voice-settings-btn" onClick={() => setShowVoicePicker(true)} title="Chọn giọng đọc">
                        🔊 <span className="voice-name-badge">{tts.voiceConfig.name}</span>
                    </button>
                    <button className="studio-close-btn" onClick={() => { tts.stop(); onClose(); }}>✕</button>
                </div>
            </div>
            <div className="mode-body">
                <div className="writing-prompt-card">
                    <div className="writing-prompt-top">
                        <div className="writing-prompt-label">📝 Đề bài — {prompt?.examLabel || selType?.name}</div>
                        <button
                            className={`speak-btn ${tts.isSpeaking ? 'speaking' : ''}`}
                            onClick={() => tts.speak(prompt?.prompt)}
                            title="Đọc lại đề bài"
                        >
                            🔁
                        </button>
                    </div>
                    <div className="writing-prompt-text">{prompt?.prompt}</div>
                    {prompt?.instructions && <p style={{ fontSize: 13, color: '#065f46', marginTop: 8 }}>{prompt.instructions}</p>}

                    {/* Chart/Table/Graph for Task 1 */}
                    {prompt?.chartData && <ChartRenderer chartData={prompt.chartData} />}

                    {prompt?.suggestedVocab?.length > 0 && (
                        <>
                            <p style={{ fontSize: 12, fontWeight: 700, color: '#065f46', marginTop: 14, marginBottom: 6 }}>Từ vựng gợi ý:</p>
                            <div className="writing-vocab-chips">
                                {prompt.suggestedVocab.map((w, i) => <span key={i} className="writing-vocab-chip">{w}</span>)}
                            </div>
                        </>
                    )}
                </div>
                <textarea className="writing-textarea" placeholder="Viết bài của bạn ở đây..." value={essay} onChange={e => setEssay(e.target.value)} />
                <div className="writing-word-count">
                    {wordCount} {prompt?.wordLimit ? `/ ${prompt.wordLimit.max}` : ''} từ
                </div>
            </div>
            <div className="mode-footer">
                <button className="studio-btn studio-btn-secondary" onClick={() => { tts.stop(); setPhase('settings'); }}>← Đề khác</button>
                <button className="studio-btn studio-btn-primary" onClick={submitEssay} disabled={!essay.trim() || loading}>
                    {loading ? '⏳ Đang chấm...' : '📤 Nộp bài'}
                </button>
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

    // FEEDBACK
    return (
        <div className="studio-mode-panel wide">
            <div className="mode-header">
                <div className="mode-header-left"><h2>📊 Kết quả Writing</h2></div>
                <button className="studio-close-btn" onClick={onClose}>✕</button>
            </div>
            <div className="mode-body">
                <div className="writing-feedback">
                    <div className="writing-score-header">
                        <h3 style={{ margin: 0 }}>📊 Kết quả chấm</h3>
                        <div className="writing-total-score">{feedback?.ponyoScore || 0} <span>/ {feedback?.maxScore || 100}</span></div>
                    </div>
                    {feedback?.level && (
                        <div style={{ textAlign: 'center', marginBottom: 12 }}>
                            <span style={{ fontSize: 14, fontWeight: 700, color: '#6366f1' }}>{feedback.level}</span>
                        </div>
                    )}

                    {feedback?.scores && (
                        <div className="writing-score-bars">
                            {Object.entries(feedback.scores).map(([key, val]) => (
                                <div key={key} className="score-bar-item">
                                    <div className="score-bar-label">{key === 'grammar' ? 'Grammar' : key === 'vocabulary' ? 'Vocabulary' : key === 'coherence' ? 'Coherence' : 'Task Response'}</div>
                                    <div className="score-bar-track"><div className={`score-bar-fill ${key}`} style={{ width: `${(val.score / val.max) * 100}%` }} /></div>
                                    <div className="score-bar-value">{val.score}/{val.max}</div>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="writing-vocab-check">
                        {feedback?.vocabUsed?.map((w, i) => <span key={`u${i}`} className="vocab-used">✅ {w}</span>)}
                        {feedback?.vocabMissed?.map((w, i) => <span key={`m${i}`} className="vocab-missed">❌ {w}</span>)}
                    </div>

                    {feedback?.corrections?.length > 0 && (
                        <div className="writing-corrections">
                            <h4>📝 Sửa lỗi</h4>
                            {feedback.corrections.map((c, i) => (
                                <div key={i} className="correction-item">
                                    <span className="wrong-text">{c.wrong}</span> → <span className="correct-text">{c.correct}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {feedback?.suggestions?.length > 0 && (
                        <div className="speaking-suggestions" style={{ marginBottom: 16 }}>
                            <h4>💡 Gợi ý cải thiện</h4>
                            <ol>{feedback.suggestions.map((s, i) => <li key={i}>{s}</li>)}</ol>
                        </div>
                    )}

                    {feedback?.sampleEssay && (
                        <>
                            <button className="writing-sample-toggle" onClick={() => setShowSample(!showSample)}>📝 {showSample ? 'Ẩn' : 'Xem'} bài mẫu</button>
                            {showSample && <div className="writing-sample-content">{feedback.sampleEssay}</div>}
                        </>
                    )}

                    {/* Coach: Micro Feedback */}
                    {microFeedback && (
                        <div className="coach-inline-card micro-feedback">
                            <h4>💡 Gợi ý nhỏ</h4>
                            <p>{microFeedback.suggestion}</p>
                            {microFeedback.example && (
                                <div className="coach-example">“{microFeedback.example}”</div>
                            )}
                        </div>
                    )}

                    {/* Coach: Weakness Detection */}
                    {weakness && (
                        <div className="coach-inline-card weakness">
                            <h4>🎯 Điểm yếu chính: {weakness.weakness}</h4>
                            <p>{weakness.reason}</p>
                            <p style={{ fontWeight: 600 }}>➡️ {weakness.action}</p>
                        </div>
                    )}
                </div>
            </div>
            <div className="mode-footer">
                <button className="studio-btn studio-btn-secondary" onClick={() => { setPhase('writing'); setFeedback(null); }}>📝 Viết lại</button>
                <button className="studio-btn studio-btn-primary" onClick={newPrompt}>Đề mới →</button>
            </div>
        </div>
    );
}

export default WritingMode;
