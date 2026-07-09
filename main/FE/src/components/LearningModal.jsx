import { useEffect, useRef, useState } from 'react';
import './LearningModal.css';

const VocabularyCard = ({ vocab, index, onPlayAudio, style }) => {
    return (
        <div className="word-card" tabIndex="0" style={style}>
            <div className="word-ordinal">{index + 1}</div>

            <div className="card-content">
                <div className="card-header-line">
                    <span className="word-text">{vocab.word}</span>
                    <span className="ipa-text">{vocab.pronunciation && `/${vocab.pronunciation}/`}</span>
                    <span className="pos-tag">{vocab.type || 'NOUN'}</span>

                    <button
                        className="audio-btn-mini"
                        onClick={(e) => {
                            e.stopPropagation();
                            onPlayAudio(vocab.word);
                        }}
                        title="Phát âm"
                    >
                        🔊
                    </button>
                </div>

                <div className="meaning-text">{vocab.meaning}</div>

                {vocab.example && (
                    <div className="example-section">
                        "{vocab.example}"
                    </div>
                )}
            </div>
        </div>
    );
};

const SkeletonCard = () => (
    <div className="skeleton-card">
        <div className="skeleton-circle"></div>
        <div className="skeleton-content">
            <div className="skeleton-word sk-w60"></div>
            <div className="skeleton-line sk-w80"></div>
            <div className="skeleton-line sk-w60"></div>
        </div>
    </div>
);

const LearningModal = ({ isOpen, onClose, set, vocabs, isLoading, origin }) => {
    const [isAnimating, setIsAnimating] = useState(false);
    const panelRef = useRef(null);

    // Lock Body Scroll
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
            setIsAnimating(true);
        } else {
            document.body.style.overflow = 'unset';
            setIsAnimating(false);
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    // Set Transform Origin Dynamic
    useEffect(() => {
        if (isOpen && origin && panelRef.current) {
            // Calculate relative position to set transform-origin
            // We want the modal to expand FROM the clicked card
            // But since the modal is fixed centered, we need to calculate 
            // where the card is relative to the center of the screen
            const windowWidth = window.innerWidth;
            const windowHeight = window.innerHeight;

            // Modal center (approximate, since it's centered by flex)
            const modalCenterX = windowWidth / 2;
            const modalCenterY = windowHeight / 2;

            // Offset from center
            const offsetX = origin.x - modalCenterX;
            const offsetY = origin.y - modalCenterY;

            // Simple hack: Set transform origin to the opposite of the offset
            // + center offset (50% 50%)
            // Actually, for a fixed center element, `transform-origin` needs to be calculated
            // based on the element's own coordinate system.
            // Let's rely on a simpler approach: 
            // Since the modal is centered, 50% 50% is the center of the screen.
            // We want it to start at `origin`. 

            // Re-think: The CSS has `transform: scale(0.8)`. 
            // If we change transform-origin, it creates the "zoom from" effect.
            // 0,0 is top-left of the modal panel.
            // We need to map `origin.x/y` (screen coords) to modal-local coords.

            // Wait, we can't easily know the modal's rect before it renders.
            // Strategy: 
            // 1. Initial Render: opacity 0.
            // 2. Measure Modal.
            // 3. Set Origin.
            // 4. Trigger Animation class.

            // For now, let's try a localized approximation or just center (fallback).
            // Users requested "From the card".

            // Let's use a CSS variable for the origin if possible
            if (panelRef.current) {
                const rect = panelRef.current.getBoundingClientRect();
                // origin.x is relative to viewport
                // rect.left is relative to viewport
                const localX = origin.x - rect.left;
                const localY = origin.y - rect.top;

                panelRef.current.style.transformOrigin = `${localX}px ${localY}px`;
            }
        }
    }, [isOpen, origin]);

    if (!isOpen && !isAnimating) return null;

    const playAudio = (text) => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        window.speechSynthesis.speak(utterance);
    };

    return (
        <div className="learning-modal-overlay" onClick={onClose}>
            <div
                className="learning-modal-panel"
                ref={panelRef}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="learning-header">
                    <div className="header-info">
                        <h2>{set?.name || 'Loading...'}</h2>
                        {set?.wordCount > 0 && (
                            <span className="word-count-badge">{set.wordCount} từ vựng</span>
                        )}
                    </div>
                    <div className="header-actions">
                        <button className="header-action-btn" data-tooltip="Chỉnh sửa">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M18.5 2.50001C18.8978 2.10219 19.4374 1.87869 20 1.87869C20.5626 1.87869 21.1022 2.10219 21.5 2.50001C21.8978 2.89784 22.1213 3.4374 22.1213 4.00001C22.1213 4.56262 21.8978 5.10219 21.5 5.50001L12 15L8 16L9 12L18.5 2.50001Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                        <button className="header-action-btn" data-tooltip="Chia sẻ">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M4 12V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M16 6L12 2L8 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M12 2V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                        <button className="header-action-btn" data-tooltip="Xuất">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M7 10L12 15L17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                        <button className="header-action-btn close-btn" onClick={onClose} data-tooltip="Đóng">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    </div>
                </div>

                <div className="learning-body">
                    {isLoading ? (
                        <>
                            <SkeletonCard />
                            <SkeletonCard />
                            <SkeletonCard />
                            <SkeletonCard />
                        </>
                    ) : vocabs.length > 0 ? (
                        vocabs.map((vocab, index) => (
                            <VocabularyCard
                                key={vocab.id}
                                vocab={vocab}
                                index={index}
                                onPlayAudio={playAudio}
                                style={{ animationDelay: `${index * 0.1}s` }}
                            />
                        ))
                    ) : (
                        <div className="empty-vocab-state">
                            <div>📭</div>
                            <p>Bộ từ này chưa có từ vựng nào.</p>
                            <p>Bấm "Chỉnh sửa" để thêm từ mới nhé!</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LearningModal;
