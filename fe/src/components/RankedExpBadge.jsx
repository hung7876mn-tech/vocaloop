import { Link } from 'react-router-dom';
import './RankedExpBadge.css';

function RankedExpBadge({ amount, weekKey, compact = false }) {
    if (!amount || amount <= 0) return null;

    return (
        <div className={`ranked-exp-badge${compact ? ' compact' : ''}`}>
            <span className="ranked-exp-icon">🏆</span>
            <span className="ranked-exp-text">
                +{amount} EXP Đấu Hạng
                {weekKey && !compact && <span className="ranked-exp-week"> · {weekKey}</span>}
            </span>
            {!compact && (
                <Link to="/ranked" className="ranked-exp-link">Xem hạng →</Link>
            )}
        </div>
    );
}

export default RankedExpBadge;
