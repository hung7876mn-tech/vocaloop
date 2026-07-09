import { useState } from 'react';
import { VOICE_GROUPS, SPEED_OPTIONS, getSampleText } from '../../utils/voiceConfig';

/**
 * Voice picker panel for selecting TTS voice and speed.
 * Groups by accent, has preview button and speed control.
 */
export default function VoicePicker({ voiceId, onSelectVoice, speed, onChangeSpeed, onPreview, onClose }) {
    const [previewingId, setPreviewingId] = useState(null);

    const handlePreview = (v) => {
        setPreviewingId(v.id);
        onPreview(v.id, getSampleText(v.name));
        setTimeout(() => setPreviewingId(null), 3000);
    };

    return (
        <div className="voice-picker-overlay" onClick={onClose}>
            <div className="voice-picker" onClick={e => e.stopPropagation()}>
                <div className="voice-picker-header">
                    <h3>🔊 Chọn giọng đọc</h3>
                    <button className="voice-picker-close" onClick={onClose}>✕</button>
                </div>

                <div className="voice-picker-body">
                    {VOICE_GROUPS.map(group => (
                        <div key={group.accent} className="voice-group">
                            <div className="voice-group-label">
                                <span className="voice-group-flag">{group.flag}</span>
                                Accent {group.accent}
                            </div>
                            <table className="voice-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Tên</th>
                                        <th>Giới tính</th>
                                        <th>Nghe thử</th>
                                        <th>Chọn</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {group.voices.map((v, i) => (
                                        <tr key={v.id} className={voiceId === v.id ? 'voice-row-selected' : ''}>
                                            <td className="voice-num">{i + 1}</td>
                                            <td className="voice-name">{v.name}</td>
                                            <td className="voice-gender">
                                                {v.gender === 'female' ? '👩 Nữ' : '👨 Nam'}
                                            </td>
                                            <td>
                                                <button
                                                    className={`voice-preview-btn ${previewingId === v.id ? 'previewing' : ''}`}
                                                    onClick={() => handlePreview(v)}
                                                    title="Nghe thử"
                                                >
                                                    {previewingId === v.id ? '🔊' : '▶️'}
                                                </button>
                                            </td>
                                            <td>
                                                <button
                                                    className={`voice-select-btn ${voiceId === v.id ? 'selected' : ''}`}
                                                    onClick={() => onSelectVoice(v.id)}
                                                >
                                                    {voiceId === v.id ? '✅' : '○'}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ))}
                </div>

                {/* Speed control */}
                <div className="voice-speed-section">
                    <span className="voice-speed-label">⚡ Tốc độ đọc:</span>
                    <div className="voice-speed-options">
                        {SPEED_OPTIONS.map(opt => (
                            <button
                                key={opt.value}
                                className={`voice-speed-btn ${speed === opt.value ? 'active' : ''}`}
                                onClick={() => onChangeSpeed(opt.value)}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
