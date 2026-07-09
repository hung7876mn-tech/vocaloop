import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usersService } from '../services/api';
import './RankedUpdateModal.css';

export const RANKED_UPDATE_KEY = 'ranked_v1';
const LOCAL_SEEN_KEY = 'ranked_update_v1_seen';

const FEATURES = [
    { icon: '🏆', title: 'Xếp hạng tuần', desc: 'Cạnh tranh với người học khác mỗi tuần' },
    { icon: '⚔️', title: '5 cấp bậc', desc: 'Tập Sự → Chuyên Nghiệp → Thế Giới → Huyền Thoại → Cao Thủ' },
    { icon: '✨', title: 'Cộng EXP tự động', desc: 'Chơi game & ôn SRS để leo hạng' },
    { icon: '📅', title: 'Reset Chủ Nhật', desc: 'Bảng xếp hạng làm mới mỗi tuần — ai cũng có cơ hội!' },
];

function RankedUpdateModal() {
    const { user, refreshUser } = useAuth();
    const navigate = useNavigate();
    const [visible, setVisible] = useState(false);
    const [closing, setClosing] = useState(false);

    useEffect(() => {
        if (!user?.isOnboarded) return;
        if (localStorage.getItem(LOCAL_SEEN_KEY)) return;
        if (Array.isArray(user.seenUpdates) && user.seenUpdates.includes(RANKED_UPDATE_KEY)) return;
        setVisible(true);
    }, [user]);

    const dismiss = async (goToRanked = false) => {
        setClosing(true);
        localStorage.setItem(LOCAL_SEEN_KEY, '1');
        try {
            await usersService.markSeenUpdate(RANKED_UPDATE_KEY);
            await refreshUser();
        } catch (e) {
            console.warn('Could not save seen update:', e);
        }
        setTimeout(() => {
            setVisible(false);
            if (goToRanked) navigate('/ranked');
        }, 250);
    };

    if (!visible) return null;

    return (
        <div className={`ranked-update-overlay${closing ? ' closing' : ''}`} onClick={() => dismiss(false)}>
            <div className="ranked-update-modal" onClick={(e) => e.stopPropagation()}>
                <div className="ranked-update-hero">
                    <div className="ranked-update-glow" />
                    <span className="ranked-update-badge">CẬP NHẬT MỚI</span>
                    <div className="ranked-update-icon">🏆</div>
                    <h2>Đấu Hạng đã có mặt!</h2>
                    <p>Thi đua, leo rank và khẳng định đẳng cấp của bạn</p>
                </div>

                <div className="ranked-update-body">
                    <ul className="ranked-update-features">
                        {FEATURES.map((f) => (
                            <li key={f.title}>
                                <span className="feature-icon">{f.icon}</span>
                                <div>
                                    <strong>{f.title}</strong>
                                    <span>{f.desc}</span>
                                </div>
                            </li>
                        ))}
                    </ul>

                    <div className="ranked-update-actions">
                        <button type="button" className="ranked-update-primary" onClick={() => dismiss(true)}>
                            Khám phá Đấu Hạng
                        </button>
                        <button type="button" className="ranked-update-secondary" onClick={() => dismiss(false)}>
                            Để sau
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default RankedUpdateModal;
