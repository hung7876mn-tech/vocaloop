import React, { useEffect, useState, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { useNavigate } from 'react-router-dom';
import '../styles/SkillBreakdown.css';

const DELAY_GUARD_FALLBACK_LINES = [
    'Chưa đủ dữ liệu để đánh giá mức ảnh hưởng của kỹ năng này.',
    'Hãy luyện tập thêm để hệ thống phân tích chính xác hơn.'
];

const SkillBreakdownModal = ({ isOpen, onClose, stats, plan }) => {
    const navigate = useNavigate();
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setIsVisible(true);
            // Disable scroll on body when modal is open
            document.body.style.overflow = 'hidden';
        } else {
            const timer = setTimeout(() => setIsVisible(false), 400); // 400ms for exit animation
            document.body.style.overflow = '';
            return () => clearTimeout(timer);
        }
    }, [isOpen]);

    const analysis = useMemo(() => {
        if (!stats?.skillAnalysis || !plan) return null;

        const sa = stats.skillAnalysis;

        // Calculate Days Impact for some fun UI elements
        const baseDays = plan.estimatedLevelUpDays || 60;
        const canEstimateDelay = sa?.delayGuard?.canEstimateDelay === true;

        // If weakest is poor score, add penalty days. Max score is 100.
        const penaltyDays = canEstimateDelay && sa.weakest.score < 50 ? Math.round(baseDays * 0.25) : 0;
        const savedDays = sa.strongest.score > 80 ? Math.round(baseDays * 0.15) : 0;

        return {
            nodes: sa.nodes,
            strongest: sa.strongest,
            weakest: sa.weakest,
            baseDays,
            penaltyDays,
            savedDays,
            canEstimateDelay,
            insight: sa.insight,
            bottleneckCause: sa.bottleneckCause,
            actionLink: sa.actionLink,
            actionText: sa.actionText
        };
    }, [stats, plan]);

    if (!isVisible && !isOpen) return null;
    if (!analysis) return null;

    const { nodes, strongest, weakest, penaltyDays, savedDays, canEstimateDelay, insight, bottleneckCause, actionLink, actionText } = analysis;

    const modalContent = (
        <div className={`sb-modal-overlay ${isOpen ? 'active' : 'closing'}`} onClick={onClose}>
            {/* Background elements */}
            <div className="sb-particles">
                {/* Render limited number of CSS particles for performance */}
                {Array.from({ length: 15 }).map((_, i) => (
                    <div key={i} className={`sb-particle particle-${i + 1}`}></div>
                ))}
            </div>

            <div className="sb-neural-overlay"></div>

            <div className="sb-modal-content" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="sb-header">
                    <h2 className="sb-title">🧠 Bản đồ năng lực của bạn</h2>
                    <p className="sb-subtitle" style={{ color: '#8ec5fc' }}>
                        {insight}
                    </p>
                </div>

                {/* Nodes Area (Brain Diagram) */}
                <div className="sb-brain-zone">
                    <div className="sb-center-node">
                        {plan?.level || 'Hiện tại'}
                        <div className="sb-pulse-ring"></div>
                    </div>

                    {nodes.map((node, i) => {
                        const isStrong = node.id === strongest.id;
                        const isWeak = node.id === weakest.id;
                        let positionClass = `sb-node-pos-${i + 1}`;
                        let stateClass = isStrong ? 'node-strong' : (isWeak ? 'node-weak' : 'node-neutral');

                        return (
                            <div key={node.id} className={`sb-skill-node ${positionClass} ${stateClass}`} title={`Điểm: ${Math.round(node.score)}/100, Độ ổn định: Mức ${Math.round(node.consistency * 10)}`}>
                                <div className="sb-node-dot"></div>
                                <div className="sb-node-info">
                                    <span className="sb-node-name">{node.name}</span>
                                    {isStrong && <span className="sb-node-tag tag-strong">Mạnh nhất</span>}
                                    {isWeak && <span className="sb-node-tag tag-weak">Cần chú ý</span>}
                                </div>
                                {/* Connecting line to center (CSS only via pseudo-elements) */}
                                <div className="sb-connector"></div>
                            </div>
                        );
                    })}
                </div>

                {/* Insights Panel */}
                <div className="sb-insights-panel">
                    <div className="sb-insight-card card-positive">
                        <div className="sb-card-icon">⚡</div>
                        <div className="sb-card-content">
                            <h4>{strongest.name} đang tiến bộ mạnh</h4>
                            <p className="sb-diag-text">{strongest.detail}</p>
                            {savedDays > 0 && (
                                <p className="sb-impact-text text-green">
                                    Duy trì phong độ này giúp rút ngắn <strong>{savedDays} ngày</strong> lên {plan?.nextLevel || 'level tiếp theo'}.
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="sb-insight-card card-bottleneck">
                        <div className="sb-card-icon">📉</div>
                        <div className="sb-card-content">
                            <h4>Đang kìm hãm: {weakest.name}</h4>
                            <p className="sb-diag-text">Nguyên nhân: {bottleneckCause}</p>
                            {canEstimateDelay && penaltyDays > 0 && (
                                <p className="sb-impact-text text-orange">
                                    Kỹ năng này đang làm chậm tiến độ lên {plan?.nextLevel || 'level tiếp theo'} khoảng <strong>{penaltyDays} ngày</strong>.
                                </p>
                            )}
                            {!canEstimateDelay && (
                                <p className="sb-impact-text text-orange">
                                    {DELAY_GUARD_FALLBACK_LINES[0]}
                                    <br />
                                    {DELAY_GUARD_FALLBACK_LINES[1]}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="sb-actions">
                    <button
                        className="sb-btn sb-btn-primary"
                        onClick={() => {
                            onClose();
                            setTimeout(() => navigate(actionLink), 300);
                        }}
                    >
                        {actionText}
                    </button>
                    <button className="sb-btn sb-btn-secondary" onClick={onClose}>
                        Quay lại hành trình
                    </button>
                </div>
            </div>
        </div>
    );

    return ReactDOM.createPortal(modalContent, document.body);
};

export default SkillBreakdownModal;
