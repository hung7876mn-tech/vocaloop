import { useEffect } from 'react';
import './LevelUpModal.css';

function LevelUpModal({ isOpen, onClose, levelInfo }) {
    if (!isOpen || !levelInfo) return null;

    useEffect(() => {
        if (isOpen) {
            // Play victory sound
            const audio = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-winning-chimes-2015.mp3');
            audio.volume = 0.5;
            audio.play().catch(e => console.log('Audio play failed:', e));
        }
    }, [isOpen]);

    return (
        <div className="levelup-overlay" onClick={onClose}>
            <div className="levelup-container" onClick={e => e.stopPropagation()}>
                <div className="levelup-confetti">
                    {Array.from({ length: 50 }).map((_, i) => (
                        <div key={i} className="confetti-piece" style={{
                            left: `${Math.random() * 100}%`,
                            animationDelay: `${Math.random() * 2}s`,
                            backgroundColor: ['#ffd700', '#ff0000', '#00ff00', '#0000ff', '#ff00ff'][Math.floor(Math.random() * 5)]
                        }} />
                    ))}
                </div>

                <div className="levelup-header">
                    <div className="levelup-badge">
                        <span className="levelup-text">LÊN CẤP!</span>
                    </div>
                </div>

                <div className="levelup-content">
                    <div className="level-transition">
                        <div className="level-circle old">
                            {levelInfo.oldLevel}
                        </div>
                        <div className="level-arrow">➜</div>
                        <div className="level-circle new">
                            {levelInfo.newLevel}
                        </div>
                    </div>

                    <h2 className="new-title">
                        {levelInfo.title}
                    </h2>

                    <div className="levelup-rewards">
                        <div className="reward-item">
                            <span className="reward-icon">🪙</span>
                            <span className="reward-text">+{levelInfo.bonusCoins} Coins</span>
                        </div>
                        <div className="reward-item">
                            <span className="reward-icon">🎁</span>
                            <span className="reward-text">Mở khóa nội dung mới</span>
                        </div>
                    </div>

                    <button className="levelup-btn" onClick={onClose}>
                        TUYỆT VỜI!
                    </button>
                </div>
            </div>
        </div>
    );
}

export default LevelUpModal;
