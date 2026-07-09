import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { vocabService } from '../services/api';
import './PonyoStudio.css';

import SpeakingMode from './ponyo-studio/SpeakingMode';
import ConversationMode from './ponyo-studio/ConversationMode';
import WritingMode from './ponyo-studio/WritingMode';
import StoryMode from './ponyo-studio/StoryMode';

function SkillGlyph({ id }) {
    if (id === 'speaking') {
        return (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="3.5" width="6" height="11" rx="3" />
                <path d="M6 11v1a6 6 0 0 0 12 0v-1" />
                <path d="M12 18v3" />
                <path d="M8.5 21h7" />
            </svg>
        );
    }
    if (id === 'conversation') {
        return (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12a7.5 7.5 0 0 1-7.5 7.5H7l-4 2.5 1.4-4.2A7.5 7.5 0 1 1 21 12Z" />
                <path d="M8.5 10h7" />
                <path d="M8.5 14h5.2" />
            </svg>
        );
    }
    if (id === 'writing') {
        return (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 20h4.5l10-10a2 2 0 0 0-4-4l-10 10V20Z" />
                <path d="M13 7l4 4" />
                <path d="M4 16l4 4" />
            </svg>
        );
    }
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 4.5h11a2 2 0 0 1 2 2V19l-4-2.3L10 19V6.5a2 2 0 0 0-2-2Z" />
            <path d="M5 4.5a2 2 0 0 0-2 2V19l4-2.3L10 19" />
            <path d="M12.5 8.5h3" />
            <path d="M12.5 11.5h3" />
        </svg>
    );
}

function PonyoStudio({ isOpen, onClose }) {
    const [activeMode, setActiveMode] = useState(null);
    const [userVocabs, setUserVocabs] = useState([]);

    useEffect(() => {
        if (isOpen) {
            loadUserVocabs();
            setActiveMode(null);
        }
    }, [isOpen]);

    const loadUserVocabs = async () => {
        try {
            const res = await vocabService.getAll();
            setUserVocabs(res.data || []);
        } catch (e) {
            console.error('Error loading vocabs for Ponyo Studio:', e);
        }
    };

    const handleClose = (e) => {
        if (e) e.stopPropagation();
        setActiveMode(null);
        onClose();
    };

    const handleBack = () => {
        setActiveMode(null);
    };

    const handleOverlayClick = (e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) handleClose();
    };

    if (!isOpen) return null;

    const modes = [
        {
            id: 'speaking',
            title: 'Speaking Practice',
            subtitle: 'Train your speaking. Get AI feedback.',
            color: '#b7791f',
            soft: '#fff6e9',
        },
        {
            id: 'conversation',
            title: 'Real Conversation',
            subtitle: 'Talk with Ponyo naturally.',
            color: '#7357d8',
            soft: '#f5f1ff',
        },
        {
            id: 'writing',
            title: 'Writing Lab',
            subtitle: 'Write & receive detailed corrections.',
            color: '#1f9d74',
            soft: '#edf9f4',
        },
        {
            id: 'story',
            title: 'Story Journey',
            subtitle: 'Learn through interactive stories.',
            color: '#d16959',
            soft: '#fff3ef',
        },
    ];

    if (activeMode === 'speaking') {
        return createPortal(
            <div className="ponyo-studio-overlay" onClick={handleOverlayClick}>
                <SpeakingMode onBack={handleBack} onClose={handleClose} userVocabs={userVocabs} />
            </div>,
            document.body,
        );
    }

    if (activeMode === 'conversation') {
        return createPortal(
            <div className="ponyo-studio-overlay" onClick={handleOverlayClick}>
                <ConversationMode onBack={handleBack} onClose={handleClose} userVocabs={userVocabs} />
            </div>,
            document.body,
        );
    }

    if (activeMode === 'writing') {
        return createPortal(
            <div className="ponyo-studio-overlay" onClick={handleOverlayClick}>
                <WritingMode onBack={handleBack} onClose={handleClose} userVocabs={userVocabs} />
            </div>,
            document.body,
        );
    }

    if (activeMode === 'story') {
        return createPortal(
            <div className="ponyo-studio-overlay" onClick={handleOverlayClick}>
                <StoryMode onBack={handleBack} onClose={handleClose} userVocabs={userVocabs} />
            </div>,
            document.body,
        );
    }

    const masteredCount = userVocabs.filter(v => v.isMastered).length;
    const learningCount = userVocabs.length;

    return createPortal(
        <div className="ponyo-studio-overlay" onClick={handleOverlayClick}>
            <div className="ponyo-studio-hub" onClick={(e) => e.stopPropagation()}>
                <div className="studio-hub-header">
                    <div className="studio-hub-title">
                        <span className="studio-hub-badge" aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M4 9.5 12 5l8 4.5-8 4.5-8-4.5Z" />
                                <path d="M7.5 11.5V16c0 1.7 2 3 4.5 3s4.5-1.3 4.5-3v-4.5" />
                            </svg>
                        </span>
                        <div>
                            <span className="studio-hub-eyebrow">Learning Hub</span>
                            <h2>Learning Progress</h2>
                            <p>Choose how you want to practice today.</p>
                        </div>
                    </div>
                    <button className="studio-close-btn" onClick={handleClose}>✕</button>
                </div>

                <div className="studio-hub-progress">
                    <div className="hub-progress-row">
                        <span>Vocabulary mastered</span>
                        <strong>{masteredCount}</strong>
                    </div>
                    <div className="hub-progress-row">
                        <span>Words learning</span>
                        <strong>{learningCount}</strong>
                    </div>
                </div>

                <div className="studio-hub-divider" />
                <div className="studio-path-heading">Skill paths</div>

                <div className="studio-mode-grid">
                    {modes.map(mode => (
                        <button
                            key={mode.id}
                            className="studio-mode-card"
                            onClick={() => setActiveMode(mode.id)}
                            style={{ '--mode-color': mode.color, '--mode-soft': mode.soft }}
                        >
                            <div className="mode-card-icon" aria-hidden="true">
                                <SkillGlyph id={mode.id} />
                            </div>
                            <div className="mode-card-info">
                                <h3>{mode.title}</h3>
                                <p>{mode.subtitle}</p>
                            </div>
                            <div className="mode-card-arrow">Explore</div>
                        </button>
                    ))}
                </div>
            </div>
        </div>,
        document.body,
    );
}

export default PonyoStudio;
