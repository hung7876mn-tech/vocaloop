import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardService, ponyoService } from '../services/api';
import AvatarModal from '../components/AvatarModal';
import LearningPathModal from '../components/LearningPathModal';
import PonyoStudio from '../components/PonyoStudio';
import SkillBreakdownModal from '../components/SkillBreakdownModal';

import '../styles/Gamification.css';
import '../styles/Ponyo.css';
import '../components/ponyo-studio/AICoachPanel.css';
import './AICoachPanel.css';
import '../styles/LearningPathJourney.css';
import '../styles/DashboardOverhaul.css';
import TiltWrapper from '../components/TiltWrapper';

function DashboardOutlineIcon({ name, className = '' }) {
    const baseProps = {
        className: `dashboard-outline-icon ${className}`.trim(),
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true
    };

    if (name === 'book') {
        return (
            <svg {...baseProps}>
                <path d="M3 6a3 3 0 0 1 3-3h14v18H6a3 3 0 0 0-3 3z" />
                <path d="M6 3v18" />
            </svg>
        );
    }

    if (name === 'mic') {
        return (
            <svg {...baseProps}>
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5 10v1a7 7 0 0 0 14 0v-1" />
                <path d="M12 18v3" />
                <path d="M8 21h8" />
            </svg>
        );
    }

    if (name === 'pen') {
        return (
            <svg {...baseProps}>
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
        );
    }

    if (name === 'refresh') {
        return (
            <svg {...baseProps}>
                <path d="M20 6v6h-6" />
                <path d="M4 18v-6h6" />
                <path d="M20 12a8 8 0 0 0-14-5.3L4 9" />
                <path d="M4 12a8 8 0 0 0 14 5.3L20 15" />
            </svg>
        );
    }

    if (name === 'alert') {
        return (
            <svg {...baseProps}>
                <path d="M12 3 2.8 19a1 1 0 0 0 .86 1.5h16.68A1 1 0 0 0 21.2 19L12 3Z" />
                <path d="M12 9v5" />
                <circle cx="12" cy="17" r="1" />
            </svg>
        );
    }

    if (name === 'trend') {
        return (
            <svg {...baseProps}>
                <path d="M3 20h18" />
                <path d="M6 15l4-4 3 3 5-6" />
            </svg>
        );
    }

    return null;
}

function Home() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState({
        totalWords: 0,
        masteredWords: 0,
        progressPercent: 0,
        wordsDue: 0,
        masteredDueWords: 0,
        currentStreak: 0,
        totalXP: 0,
        tomorrowDue: 0
    });
    const [loading, setLoading] = useState(true);
    const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
    const [isLearningPathModalOpen, setIsLearningPathModalOpen] = useState(false);
    const [selectedCardTitle, setSelectedCardTitle] = useState('');
    const [activeTab, setActiveTab] = useState('Tất cả');
    const [studioOpen, setStudioOpen] = useState(false);
    const [isSkillBreakdownOpen, setIsSkillBreakdownOpen] = useState(false);

    const location = useLocation();

    useEffect(() => {
        loadDashboardStats();
    }, [location.key]);

    const loadDashboardStats = async () => {
        try {
            const response = await dashboardService.getStats();
            setStats(response.data);
        } catch (error) {
            console.error('Error loading dashboard stats:', error);
        } finally {
            setLoading(false);
        }
    };


    // Use user.currentStreak as fallback if stats hasn't loaded streak correctly
    const effectiveStreak = stats.currentStreak || user?.currentStreak || 0;
    const effectiveHasPracticed = stats.hasPracticedToday ?? false;

    // Calculate streak intensity level for CSS class
    const getStreakLevel = () => {
        const s = effectiveStreak;
        if (s >= 7) return 'streak-level-3';
        if (s >= 3) return 'streak-level-2';
        if (s >= 1) return 'streak-level-1';
        return '';
    };

    // Handle learning path card click
    const handleCardClick = (e, title) => {
        e.preventDefault();
        setSelectedCardTitle(title);
        setIsLearningPathModalOpen(true);
    };

    return (
        <div className={isSkillBreakdownOpen ? 'home-skill-breakdown-active' : ''}>
            <AvatarModal isOpen={isAvatarModalOpen} onClose={() => setIsAvatarModalOpen(false)} />
            <LearningPathModal
                isOpen={isLearningPathModalOpen}
                onClose={() => setIsLearningPathModalOpen(false)}
                cardTitle={selectedCardTitle}
            />
            <PonyoStudio isOpen={studioOpen} onClose={() => setStudioOpen(false)} />
            <SkillBreakdownModal
                isOpen={isSkillBreakdownOpen}
                onClose={() => setIsSkillBreakdownOpen(false)}
                stats={stats}
                plan={user?.personalPlan}
            />

            {/* Dashboard Header Section */}
            <div className="dashboard-header">
                {/* 1. Welcome/Banner Card */}
                <div
                    className="welcome-banner"
                    onClick={() => setIsAvatarModalOpen(true)}
                    style={{ cursor: 'pointer' }}
                    title="Click để đổi ảnh nền"
                >
                    <img
                        src={user?.avatar || "https://i.pinimg.com/originals/95/2c/f3/952cf3c7fbf9370de3eed6afcc888a1e.gif"}
                        alt="User Avatar"
                        style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            zIndex: 1,
                            transition: 'transform 0.5s ease'
                        }}
                    />

                    {/* Modern Gradient Overlay */}
                    <div style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        background: 'linear-gradient(90deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.3) 50%, rgba(0,0,0,0) 100%)',
                        zIndex: 2
                    }}></div>

                    <div className="banner-content" style={{
                        position: 'absolute',
                        zIndex: 3,
                        bottom: '24px',
                        left: '32px',
                        maxWidth: '55%',
                        display: 'flex',
                        alignItems: 'flex-end',
                        gap: '16px'
                    }}>
                        {/* Ponyo Dashboard Avatar */}

                        <div>
                            <h2>
                                Chào, {user?.username}!
                            </h2>
                            <p>
                                {stats.wordsDue > 0 ? `Ponyo phát hiện ${stats.wordsDue} từ sắp rơi khỏi trí nhớ — ôn ngay!` :
                                    (stats.hasPracticedToday ? "Ponyo ghi nhận: Bạn đã hoàn thành mục tiêu hôm nay!" : "Ponyo đã chuẩn bị lộ trình hôm nay cho bạn — bắt đầu thôi!")}
                            </p>
                            {stats.wordsDue > 0 && (
                                <Link
                                    to="/srs-review"
                                    className="banner-btn"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    Ôn tập SRS
                                </Link>
                            )}
                        </div>
                    </div>
                </div>

                {/* 2. Stats Grid (Center) */}
                <div className="stats-center">
                    <div className="mini-stat-card">
                        <div className="stat-num green">{stats.totalWords}</div>
                        <div className="stat-label">Số từ</div>
                    </div>
                    <div className="mini-stat-card" style={{ position: 'relative', overflow: 'hidden' }}>
                        <div className="stat-num yellow">{stats.masteredWords}</div>
                        <div className="stat-label">Đã thuộc</div>
                    </div>
                    <div className="mini-stat-card">
                        <div className="stat-num blue">{Math.round(stats.progressPercent)}%</div>
                        <div className="stat-label">Tiến độ Ponyo</div>
                    </div>
                    <Link to="/srs-review" className={`mini-stat-card words-due-card ${stats.wordsDue > 0 ? 'active' : 'inactive'} ${stats.masteredDueWords > 0 ? 'has-mastered-due' : ''}`}>
                        <div className="words-due-wrapper">
                            <div className="stat-num white">{stats.wordsDue}</div>
                            <div className="stat-label white">Ponyo nhắc ôn</div>
                            {stats.masteredDueWords > 0 && (
                                <div className="words-due-warning">
                                    <span className="warning-icon dashboard-warning-icon">
                                        <DashboardOutlineIcon name="alert" />
                                    </span>
                                    <span>{stats.masteredDueWords} từ đã thuộc</span>
                                    <div className="tooltip">Từ đã thuộc – cần ôn để tránh quên</div>
                                </div>
                            )}
                        </div>
                        <div className="flame-icon dashboard-card-icon">
                            <DashboardOutlineIcon name="refresh" />
                        </div>
                    </Link>
                </div>

                {/* 3. Streak Card (Right) */}
                <div className={`streak-sidebar ${effectiveStreak > 0 ? 'streak-active' : ''} ${getStreakLevel()}`} style={{ position: 'relative' }}>
                    {effectiveStreak >= 3 ? (
                        <div style={{ position: 'absolute', bottom: '5px', right: '5px', fontSize: '10px', opacity: 0.6, fontStyle: 'italic' }}>It's honest work</div>
                    ) : null}
                    <div className="streak-header">
                        <span className={`streak-fire-icon ${effectiveStreak > 0 ? 'animate' : ''}`}>🔥</span>
                        <span>CHUỖI NGÀY HỌC</span>
                    </div>
                    <div className="streak-big-num">
                        {effectiveStreak} <span>ngày</span>
                    </div>
                    <div className="streak-week">
                        {Array.from({ length: 7 }).map((_, i) => {
                            const date = new Date();
                            date.setDate(date.getDate() - (6 - i));

                            const dayName = date.toLocaleDateString('vi-VN', { weekday: 'short' });
                            const formattedDay = dayName === 'CN' ? 'CN' : dayName.replace('Th ', 'T');

                            const daysBack = 6 - i;
                            const streakCount = effectiveStreak;
                            const hasPracticedToday = effectiveHasPracticed;

                            let isActive = false;

                            if (streakCount > 0) {
                                if (hasPracticedToday) {
                                    if (daysBack < streakCount) isActive = true;
                                } else {
                                    if (daysBack >= 1 && daysBack <= streakCount) isActive = true;
                                }
                            }

                            const isToday = i === 6;

                            return (
                                <div key={i} className={`week-day ${isActive ? 'active' : ''} ${isToday ? 'today' : ''}`}>
                                    <div className="day-circle">
                                        {isActive ? <span className="streak-fire-anim">🔥</span> : ''}
                                    </div>
                                    <div className="day-name">{formattedDay}</div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>


            {/* --- AI Coach Panel --- */}
            {user?.personalPlan && (() => {
                const plan = user.personalPlan;

                // Build task list from plan
                const tasks = [];
                if (plan.wordsPerDay) tasks.push({
                    id: 'vocab', label: `Học ${plan.wordsPerDay} từ mới`,
                    done: stats.wordsToday >= plan.wordsPerDay,
                    progress: `${Math.min(stats.wordsToday || 0, plan.wordsPerDay)}/${plan.wordsPerDay}`,
                    link: '/vocabularies'
                });
                if (plan.speaking) tasks.push({
                    id: 'speaking', label: `Luyện nói: ${plan.speaking}`,
                    done: (stats.speakingToday || 0) >= 1,
                    progress: stats.speakingToday ? '✓' : 'Chưa',
                    action: () => setStudioOpen(true)
                });
                if (plan.writing) tasks.push({
                    id: 'writing', label: `Viết: ${plan.writing}`,
                    done: (stats.writingToday || 0) >= 1,
                    progress: stats.writingToday ? '✓' : 'Chưa',
                    action: () => setStudioOpen(true)
                });
                if (plan.srsReviews) tasks.push({
                    id: 'srs', label: `Ôn tập SRS`,
                    done: (stats.srsToday || 0) >= 1,
                    progress: stats.srsToday ? '✓' : 'Chưa',
                    link: '/srs-review'
                });

                const doneCount = tasks.filter(t => t.done).length;
                const progressPct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;
                const firstUndone = tasks.find(t => !t.done);
                const taskHints = {
                    vocab: 'tiến gần mục tiêu hơn',
                    speaking: 'giúp bạn phản xạ tốt hơn',
                    writing: 'giúp diễn đạt tự nhiên hơn',
                    srs: 'giúp nhớ lâu mà không áp lực'
                };
                const taskIcons = {
                    vocab: 'book',
                    speaking: 'mic',
                    writing: 'pen',
                    srs: 'refresh'
                };
                const taskEmojis = {
                    vocab: 'Aa',
                    speaking: '🗣',
                    writing: '✎',
                    srs: '↻'
                };

                // Circular progress SVG
                const circleRadius = 28;
                const circumference = 2 * Math.PI * circleRadius;
                const strokeDashoffset = circumference - (progressPct / 100) * circumference;

                return (
                    <div className="ai-coach-panel">
                        <div className="acp-header-compact">
                            <div className="acp-header-main">
                                <div className="acp-title-compact-wrap">
                                    <div className="acp-title-compact">
                                        {progressPct === 100 ? 'Tuyệt vời! Hoàn thành tất cả!' : 'Hôm nay mình học gì nhỉ?'}
                                        <span className="acp-meta-inline"> · {plan.level} · {plan.dailyTime} phút/ngày</span>
                                    </div>
                                    <div className="acp-companion-note">Ponyo đã chuẩn bị nhẹ nhàng cho bạn hôm nay</div>
                                </div>
                            </div>
                            <div className="acp-circular-progress">
                                <svg width="72" height="72" viewBox="0 0 72 72">
                                    <circle cx="36" cy="36" r={circleRadius} fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="5" />
                                    <circle
                                        cx="36" cy="36" r={circleRadius}
                                        fill="none"
                                        stroke={progressPct === 100 ? 'url(#progressGradientDone)' : 'url(#progressGradient)'}
                                        strokeWidth="5"
                                        strokeLinecap="round"
                                        strokeDasharray={circumference}
                                        strokeDashoffset={strokeDashoffset}
                                        transform="rotate(-90 36 36)"
                                        className="acp-circle-fill"
                                    />
                                    <defs>
                                        <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#93c5fd" />
                                            <stop offset="50%" stopColor="#60a5fa" />
                                            <stop offset="100%" stopColor="#6ee7b7" />
                                        </linearGradient>
                                        <linearGradient id="progressGradientDone" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#86efac" />
                                            <stop offset="100%" stopColor="#34d399" />
                                        </linearGradient>
                                    </defs>
                                    <text x="36" y="36" textAnchor="middle" dominantBaseline="central" className="acp-circle-text">
                                        {progressPct}%
                                    </text>
                                </svg>
                            </div>
                        </div>
                        <div className={`acp-progress-cheer ${progressPct === 100 ? 'cheer-done' : progressPct > 0 ? 'cheer-active' : ''}`}>
                            {progressPct === 100 ? 'Bạn đã chinh phục mọi thử thách hôm nay!' : progressPct > 50 ? 'Gần xong rồi, cố lên nào!' : 'Hành trình hôm nay bắt đầu từ đây!'}
                        </div>

                        <div className="acp-tasks acp-tasks-compact">
                            {tasks.map(task => {
                                const isInProgress = !task.done && String(task.progress).includes('/');
                                const statusLabel = task.done ? 'Tuyệt vời' : isInProgress ? 'Đang tiến hành' : 'Sẵn sàng';
                                const taskTone = task.done ? 'done' : isInProgress ? 'in-progress' : 'ready';
                                const Wrapper = task.link ? Link : 'div';
                                const wrapperProps = task.link
                                    ? { to: task.link }
                                    : { onClick: task.action, style: { cursor: task.action ? 'pointer' : 'default' } };
                                return (
                                    <Wrapper key={task.id} className={`acp-task acp-task-compact ${task.done ? 'done' : ''} tone-${taskTone} task-type-${task.id}`} {...wrapperProps}>
                                        <span className={`acp-task-emoji-icon task-icon-${task.id}`}>
                                            {taskEmojis[task.id] || '📖'}
                                        </span>
                                        <div className="acp-task-copy">
                                            <span className="acp-task-label">{task.label}</span>
                                            <span className="acp-task-subtitle">{taskHints[task.id] || 'đi từng bước nhỏ là được nè'}</span>
                                        </div>
                                        <div className="acp-task-status">
                                            <span className={`acp-task-badge ${task.done ? 'done' : ''} ${isInProgress ? 'in-progress' : ''}`}>{statusLabel}</span>
                                            {isInProgress && <span className="acp-task-progress">{task.progress}</span>}
                                        </div>
                                    </Wrapper>
                                );
                            })}
                        </div>

                        {plan.estimatedLevelUpDays && (
                            <div className="acp-insight acp-insight-inline">
                                <span className="acp-insight-icon">
                                    <DashboardOutlineIcon name="trend" />
                                </span>
                                <p className="acp-insight-text">
                                    Nếu duy trì <strong>{plan.dailyTime} phút/ngày</strong>, bạn có thể đạt{' '}
                                    <strong className="acp-highlight">{plan.nextLevel}</strong> trong khoảng{' '}
                                    <strong className="acp-highlight">~{plan.estimatedLevelUpDays} ngày</strong>
                                </p>
                            </div>
                        )}

                        <div className="acp-actions acp-actions-compact">
                            <Link
                                to={firstUndone?.link || '/practice'}
                                className="acp-btn-primary"
                                onClick={(e) => {
                                    if (firstUndone?.action) {
                                        e.preventDefault();
                                        firstUndone.action();
                                    }
                                }}
                            >
                                {progressPct === 100 ? 'Học thêm nào!' : 'Học luôn chờ gì nữa'}
                            </Link>
                            <button className="acp-link-secondary" onClick={() => setIsSkillBreakdownOpen(true)}>
                                Xem lộ trình chi tiết
                            </button>
                        </div>
                    </div>
                );
            })()}

            <h3 className="section-title" style={{ fontSize: '24px', fontWeight: '800', color: '#111827', marginBottom: '16px' }}>Truy cập nhanh</h3>

            {/* Quick Actions Grid */}
            <div className="quick-actions">
                <TiltWrapper scale={1.05} maxRotation={12} className="qa-card" style={{ padding: 0, border: 'none', background: 'transparent' }}>
                    <Link to="/vocabularies" className="qa-card" style={{ margin: 0, height: '100%' }}>
                        <div className="qa-icon blue">✚</div>
                        <div className="qa-info">
                            <h3>Thêm từ</h3>
                            <p>Ponyo gợi ý từ theo chủ đề</p>
                        </div>
                        <div className="qa-arrow">→</div>
                    </Link>
                </TiltWrapper>

                <TiltWrapper scale={1.05} maxRotation={12} className="qa-card" style={{ padding: 0, border: 'none', background: 'transparent' }}>
                    <Link to="/practice" className="qa-card" style={{ margin: 0, height: '100%' }}>
                        <div className="qa-icon purple">⚡</div>
                        <div className="qa-info">
                            <h3>Luyện tập</h3>
                            <p>Ponyo chọn bài phù hợp</p>
                        </div>
                        <div className="qa-arrow">→</div>
                    </Link>
                </TiltWrapper>

                <TiltWrapper scale={1.05} maxRotation={12} className="qa-card" style={{ padding: 0, border: 'none', background: 'transparent' }}>
                    <Link to="/leaderboard" className="qa-card" style={{ margin: 0, height: '100%' }}>
                        <div className="qa-icon orange">🏆</div>
                        <div className="qa-info">
                            <h3>Xếp hạng</h3>
                            <p>Xem thành tích</p>
                        </div>
                        <div className="qa-arrow">→</div>
                    </Link>
                </TiltWrapper>

                <TiltWrapper scale={1.05} maxRotation={12} className="qa-card ponyo-studio-qa" style={{ padding: 0, border: 'none', background: 'transparent' }}>
                    <button
                        className="qa-card ponyo-studio-qa"
                        onClick={() => setStudioOpen(true)}
                        style={{ margin: 0, width: '100%', height: '100%', cursor: 'pointer', background: 'linear-gradient(135deg, rgba(244,63,94,0.06) 0%, rgba(168,85,247,0.06) 100%)', border: '2px solid rgba(244,63,94,0.15)' }}
                    >
                        <div className="qa-icon" style={{ background: 'linear-gradient(135deg, #f43f5e, #a855f7)', color: 'white' }}>🎙️</div>
                        <div className="qa-info">
                            <h3>Ponyo Studio</h3>
                            <p>Luyện nói & viết với AI Ponyo</p>
                        </div>
                        <div className="qa-arrow" style={{ color: '#f43f5e' }}>→</div>
                    </button>
                </TiltWrapper>
            </div>

            {/* Learning Path (Lộ trình học) — Data-driven rendering */}
            {(() => {
                // Category data config — single source of truth
                const CATEGORIES = [
                    {
                        name: 'THPT', slug: 'thpt', cards: [
                            { title: "📚 100 TỪ VỰNG TRỌNG ĐIỂM 2025 (SGK + COLLOCATION + PHRASAL VERB)", status: 'not-started', progress: 0 },
                            { title: "📚 5 Chủ Đề Từ Vựng Tiếng Anh Chắc Chắn Xuất Hiện Trong Kỳ Thi", status: 'not-started', progress: 0 }
                        ]
                    },
                    {
                        name: 'Sách IELTS', slug: 'sach-ielts', cards: [
                            { title: "📚 100 Vocabulary in Use - Pre-intermediate & Intermediate", status: 'not-started', progress: 0 },
                            { title: "📚 100 Vocabulary In Use - Upper-Intermediate", status: 'not-started', progress: 0 }
                        ]
                    },
                    {
                        name: 'IELTS', slug: 'ielts', cards: [
                            { title: "📚 IELTS theo chủ đề", status: 'not-started', progress: 0 },
                            { title: "📚 IELTS theo kỹ năng trong bài thi", status: 'not-started', progress: 0 }
                        ]
                    },
                    {
                        name: 'TOEIC', slug: 'toeic', cards: [
                            { title: "📚 TOEIC 0-500+", status: 'not-started', progress: 0 },
                            { title: "📚 TOEIC theo kỹ năng trong bài thi", status: 'not-started', progress: 0 }
                        ]
                    }
                ];

                // Reusable card component
                const LearningPathCard = ({ card, categorySlug, index }) => (
                    <div
                        onClick={(e) => handleCardClick(e, card.title)}
                        className={`card learning-path-card category-${categorySlug} status-${card.status}`}
                        style={{ '--learning-path-delay': `${index * 0.06}s` }}
                    >
                        <div className="learning-path-card-head">
                            <div className="learning-path-icon-shell" aria-hidden="true">
                                <span className="learning-path-icon">🧭</span>
                            </div>
                            <div className={`progress-badge ${card.status === 'completed' ? 'badge-completed' :
                                card.status === 'in-progress' ? 'badge-in-progress' : 'badge-new'}`}>
                                {card.status === 'completed' ? '✔ Hoàn thành' :
                                    card.status === 'in-progress' ? '🔄 Đang học' : '🔰 Mới'}
                            </div>
                        </div>

                        <div className="learning-path-card-copy">
                            <h3 className="learning-path-card-title" title={card.title}>{card.title}</h3>
                            <p className="learning-path-card-subtitle">Điểm bắt đầu cho hành trình này</p>
                            <div className="mini-progress-bar">
                                <div className="mini-progress-fill" style={{ width: `${card.progress}%` }}></div>
                            </div>
                        </div>

                        <div className="learning-path-card-footer" aria-hidden="true">
                            <span className="learning-path-card-star">★</span>
                            <span className="learning-path-card-cta">Bắt đầu học</span>
                            <span className="learning-path-card-arrow">→</span>
                        </div>
                    </div>
                );

                // Reusable section component
                const CategorySection = ({ category, marginBottom = '32px' }) => (
                    <div className="learning-path-category" style={{ marginBottom }}>
                        <h4 className="learning-path-category-header">
                            {category.name}
                            <span className="learning-path-category-count">{category.cards.length} lộ trình</span>
                        </h4>
                        <div className="learning-path-category-divider"></div>
                        <div className="card-grid learning-path-grid">
                            {category.cards.map((card, i) => (
                                <LearningPathCard key={i} card={card} categorySlug={category.slug} index={i} />
                            ))}
                        </div>
                    </div>
                );

                const visibleCategories = activeTab === 'Tất cả'
                    ? CATEGORIES
                    : CATEGORIES.filter(c => c.name === activeTab);

                return (
                    <div className="learning-path-journey-section">
                        <div className="learning-path-journey-header">
                            <h3 className="learning-path-journey-title">Lộ trình học do Ponyo đề xuất</h3>
                        </div>
                        <p className="learning-path-journey-subtitle">
                            Dựa trên mục tiêu của bạn, Ponyo gợi ý lộ trình phù hợp nhất
                        </p>
                        <div className="learning-path-filter-row">
                            {['Tất cả', 'THPT', 'Sách IELTS', 'IELTS', 'TOEIC'].map((tab) => (
                                <button key={tab} className={`pill-btn ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>{tab}</button>
                            ))}
                        </div>
                        {visibleCategories.map((cat) => (
                            <CategorySection key={cat.slug} category={cat} marginBottom={activeTab === 'Tất cả' ? '32px' : '18px'} />
                        ))}
                    </div>
                );
            })()}
        </div>
    );
}

export default Home;
