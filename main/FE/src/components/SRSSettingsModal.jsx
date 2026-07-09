import { useState } from 'react';
import './SRSSettingsModal.css';

const DEFAULT_SETTINGS = {
    '0-1': 'quiz',
    '1-2': 'quiz',
    '2-3': 'typing',
    '3-4': 'typing',
    '4-5': 'typing'
};

function SRSSettingsModal({ isOpen, onClose, settings, onSave }) {
    const [localSettings, setLocalSettings] = useState(settings || DEFAULT_SETTINGS);

    const handleChange = (levelRange, gameType) => {
        setLocalSettings(prev => ({
            ...prev,
            [levelRange]: gameType
        }));
    };

    const handleReset = () => {
        setLocalSettings(DEFAULT_SETTINGS);
    };

    const handleSave = () => {
        onSave(localSettings);
        onClose();
    };

    if (!isOpen) return null;

    const levelRanges = [
        { key: '0-1', label: '0→1', locked: false },
        { key: '1-2', label: '1→2', locked: false },
        { key: '2-3', label: '2→3', locked: false },
        { key: '3-4', label: '3→4', locked: true },
        { key: '4-5', label: '4→5', locked: true }
    ];

    const getGameTypeOptions = (locked) => {
        if (locked) {
            return [
                { value: 'typing', label: 'Gõ', icon: '⌨️' },
                { value: 'listening', label: 'Nghe', icon: '🔊' }
            ];
        }
        return [
            { value: 'quiz', label: 'Quiz', icon: '📝' },
            { value: 'typing', label: 'Gõ', icon: '⌨️' },
            { value: 'listening', label: 'Nghe', icon: '🔊' }
        ];
    };

    return (
        <div className="settings-modal-overlay" onClick={onClose}>
            <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="settings-header">
                    <h2 className="settings-title">⚙️ Cài đặt Game theo Level</h2>
                    <button className="settings-close-btn" onClick={onClose}>✕</button>
                </div>

                {/* Body */}
                <div className="settings-body">
                    {levelRanges.map(({ key, label, locked }) => (
                        <div key={key} className="settings-row">
                            <div className="settings-level-label">
                                {locked && <span className="lock-icon">🔒</span>}
                                <span className="level-text">{label}</span>
                            </div>
                            <div className="settings-game-options">
                                {getGameTypeOptions(locked).map(({ value, label: optLabel, icon }) => (
                                    <label key={value} className="game-option">
                                        <input
                                            type="radio"
                                            name={`level-${key}`}
                                            value={value}
                                            checked={localSettings[key] === value}
                                            onChange={() => handleChange(key, value)}
                                        />
                                        <span className="radio-custom"></span>
                                        <span className="option-icon">{icon}</span>
                                        <span className="option-label">{optLabel}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    ))}

                    {/* Note */}
                    <div className="settings-note">
                        💡 Level 3-4: tắt gợi ý, chỉ Gõ/Nghe
                    </div>
                </div>

                {/* Footer */}
                <div className="settings-footer">
                    <button className="btn-reset" onClick={handleReset}>
                        Mặc định
                    </button>
                    <button className="btn-save" onClick={handleSave}>
                        Xong
                    </button>
                </div>
            </div>
        </div>
    );
}

export default SRSSettingsModal;
