import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getPonyoState } from '../hooks/usePonyoState';
import '../styles/Ponyo.css';

function Header({ isMobile, onMenuToggle }) {
    const { user } = useAuth();
    const [isXpHovered, setIsXpHovered] = useState(false);
    const ponyo = getPonyoState({ user });

    return (
        <header className="main-header">
            <div className="header-left">
                {/* Hamburger button for mobile/tablet */}
                {isMobile && (
                    <button
                        className="hamburger-btn"
                        onClick={onMenuToggle}
                        aria-label="Mở menu"
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                            <line x1="3" y1="6" x2="21" y2="6" />
                            <line x1="3" y1="12" x2="21" y2="12" />
                            <line x1="3" y1="18" x2="21" y2="18" />
                        </svg>
                    </button>
                )}
            </div>
            <div className="header-right">
                <style>
                    {`
                    @keyframes gentle-fire {
                        0% { transform: scale(1); filter: drop-shadow(0 0 2px rgba(255, 165, 0, 0.3)); }
                        50% { transform: scale(1.1); filter: drop-shadow(0 0 8px rgba(255, 69, 0, 0.6)); }
                        100% { transform: scale(1); filter: drop-shadow(0 0 2px rgba(255, 165, 0, 0.3)); }
                    }
                    .streak-container:hover .streak-tooltip {
                        opacity: 1;
                        visibility: visible;
                        transform: translateX(-50%) translateY(0);
                    }
                    `}
                </style>
                <div className="header-stat streak-container" style={{ position: 'relative', cursor: 'pointer' }}>
                    <div className="stat-icon-wrapper" style={{ display: 'flex', alignItems: 'center', animation: 'gentle-fire 3s infinite ease-in-out' }}>
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M13.5 3.14322C13.5 3.14322 13.8407 8.04755 18.0682 11.7226C21.4921 14.6309 20.8407 20.0163 16.5165 21.6705C15.2861 22.1448 13.9113 22.1263 12.6957 21.6212L12.5204 21.5479C11.3976 21.0768 10.149 20.9419 8.9418 21.1611C5.74828 21.7456 2.80902 18.7891 3.51862 15.6026C4.05359 13.2081 6.09673 11.4583 8.52985 11.2334L8.76188 11.2117C9.89736 11.1068 10.7497 10.1192 10.6865 8.98064C10.6094 7.6166 10.3346 4.96574 13.5 3.14322Z" fill="#ff9600" />
                            <path d="M12.4419 12.0197C12.4419 12.0197 12.5696 13.8588 14.1549 15.2369C15.4389 16.3276 15.1946 18.347 13.573 18.9674C13.1116 19.1453 12.5961 19.1383 12.1402 18.9489L12.0745 18.9214C11.6534 18.7447 11.1852 18.6942 10.7325 18.7764C9.53494 18.9956 8.43272 17.8869 8.69882 16.6919C8.89943 15.794 9.66561 15.1379 10.578 15.0535L10.665 15.0454C11.0908 15.006 11.4105 14.6357 11.3868 14.2087C11.3579 13.6972 11.2548 12.7032 12.4419 12.0197Z" fill="#ffd700" />
                        </svg>
                    </div>
                    <span className="stat-value" style={{ color: '#ff9600', marginLeft: '4px' }}>{user?.currentStreak || 0}</span>

                    {/* Tooltip - hidden on mobile since no hover */}
                    {!isMobile && (
                        <div className="streak-tooltip" style={{
                            position: 'absolute',
                            top: '120%',
                            left: '50%',
                            transform: 'translateX(-50%) translateY(10px)',
                            background: '#3c3c3c',
                            color: 'white',
                            padding: '12px 16px',
                            borderRadius: '12px',
                            fontSize: '14px',
                            fontWeight: 'bold',
                            whiteSpace: 'nowrap',
                            boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
                            zIndex: 100,
                            opacity: 0,
                            visibility: 'hidden',
                            transition: 'all 0.2s cubic-bezier(0.18, 0.89, 0.32, 1.28)',
                        }}>
                            <div style={{
                                position: 'absolute',
                                top: '-6px',
                                left: '50%',
                                transform: 'translateX(-50%)',
                                width: 0,
                                height: 0,
                                borderLeft: '6px solid transparent',
                                borderRight: '6px solid transparent',
                                borderBottom: '6px solid #3c3c3c'
                            }}></div>
                            Hoàn thành 1 game bất kỳ để lên streak 🎮
                        </div>
                    )}
                </div>

                {/* XP Bar */}
                {user && (
                    (() => {
                        const totalXP = user.totalXP || 0;
                        const level = Math.floor(Math.sqrt(totalXP / 100)) || 1;
                        const nextLevelXP = Math.pow(level + 1, 2) * 100;
                        const currentLevelBaseXP = Math.pow(level, 2) * 100;
                        const progress = Math.min(100, Math.max(0, ((totalXP - currentLevelBaseXP) / (nextLevelXP - currentLevelBaseXP)) * 100));

                        return (
                            <div
                                className="header-stat xp-container"
                                onMouseEnter={() => setIsXpHovered(true)}
                                onMouseLeave={() => setIsXpHovered(false)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: isMobile ? '4px' : '8px',
                                    background: '#f0f2f5',
                                    padding: isMobile ? '4px 8px 4px 4px' : '4px 12px 4px 6px',
                                    borderRadius: '16px',
                                    marginRight: isMobile ? '4px' : '12px',
                                    border: '2px solid #e5e7eb',
                                    cursor: 'pointer',
                                    position: 'relative',
                                    transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)',
                                    transform: isXpHovered && !isMobile ? 'translateY(-2px)' : 'translateY(0)',
                                    boxShadow: isXpHovered && !isMobile ? '0 6px 16px rgba(0,0,0,0.1)' : 'none',
                                    zIndex: 50
                                }}
                            >
                                {/* Level Circle */}
                                <div style={{
                                    background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                                    color: 'white',
                                    width: isMobile ? '24px' : '28px',
                                    height: isMobile ? '24px' : '28px',
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 'bold',
                                    fontSize: isMobile ? '12px' : '14px',
                                    boxShadow: '0 2px 4px rgba(99, 102, 241, 0.3)'
                                }}>
                                    {level}
                                </div>

                                {/* XP Bar Info - hidden on very small mobile */}
                                {!isMobile && (
                                    <div style={{ width: '80px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '2px', fontWeight: 'bold', color: '#6b7280' }}>
                                            <span>LV.{level}</span>
                                            <span>{Math.round(progress)}%</span>
                                        </div>
                                        <div style={{ width: '100%', height: '6px', background: '#e5e7eb', borderRadius: '3px', overflow: 'hidden' }}>
                                            <div style={{
                                                width: `${progress}%`,
                                                height: '100%',
                                                background: 'linear-gradient(90deg, #6366f1, #a855f7)',
                                                borderRadius: '3px',
                                                transition: 'width 0.5s ease-out'
                                            }}></div>
                                        </div>
                                    </div>
                                )}

                                {/* Refined Tooltip - desktop only */}
                                {!isMobile && (
                                    <div className="xp-tooltip" style={{
                                        position: 'absolute',
                                        top: 'calc(100% + 14px)',
                                        right: '-10px',
                                        width: '240px',
                                        background: 'rgba(255, 255, 255, 0.98)',
                                        backdropFilter: 'blur(12px)',
                                        color: '#1f2937',
                                        padding: '16px',
                                        borderRadius: '16px',
                                        fontSize: '13px',
                                        fontWeight: '500',
                                        boxShadow: '0 20px 40px -5px rgba(0, 0, 0, 0.15), 0 10px 20px -5px rgba(0, 0, 0, 0.08)',
                                        border: '1px solid rgba(229, 231, 235, 1)',
                                        zIndex: 9999,
                                        opacity: isXpHovered ? 1 : 0,
                                        visibility: isXpHovered ? 'visible' : 'hidden',
                                        transform: isXpHovered ? 'translateY(0)' : 'translateY(10px)',
                                        transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                                        textAlign: 'left',
                                        pointerEvents: 'none'
                                    }}>
                                        {/* Triangle pointer */}
                                        <div style={{
                                            position: 'absolute',
                                            top: '-6px',
                                            right: '40px',
                                            width: '12px',
                                            height: '12px',
                                            background: 'rgba(255, 255, 255, 0.98)',
                                            borderLeft: '1px solid rgba(229, 231, 235, 1)',
                                            borderTop: '1px solid rgba(229, 231, 235, 1)',
                                            transform: 'rotate(45deg)',
                                            zIndex: 10000
                                        }}></div>

                                        {/* Header Section */}
                                        <div style={{ marginBottom: '12px', paddingBottom: '8px', borderBottom: '1px solid #f3f4f6', textAlign: 'center' }}>
                                            <div style={{ fontSize: '15px', fontWeight: '700', color: '#111827', marginBottom: '2px' }}>
                                                {user.title || 'Người mới'} (Cấp {level})
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#6b7280' }}>
                                                {totalXP} / {nextLevelXP} XP để lên cấp
                                            </div>
                                        </div>

                                        {/* Earning Info */}
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#9ca3af', fontWeight: '700' }}>
                                                Cách kiếm XP
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <div style={{ width: '24px', height: '24px', background: '#ecfdf5', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>📝</div>
                                                    <span>Ôn tập SRS</span>
                                                </div>
                                                <b style={{ color: '#10b981' }}>+10 XP</b>
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <div style={{ width: '24px', height: '24px', background: '#eff6ff', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>🎮</div>
                                                    <span>Chơi Game</span>
                                                </div>
                                                <b style={{ color: '#3b82f6' }}>+2 XP</b>
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <div style={{ width: '24px', height: '24px', background: '#fff7ed', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>🔥</div>
                                                    <span>Chuỗi ngày</span>
                                                </div>
                                                <b style={{ color: '#f97316' }}>+50 XP</b>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })()
                )}

                <div className="header-stat coins">
                    <div className="coin-bubble" style={{
                        padding: '6px 16px',
                        background: 'linear-gradient(135deg, #FFC800 0%, #FF9600 100%)',
                        border: 'none',
                        borderBottom: '4px solid #cc7a00',
                        borderRadius: '16px',
                        boxShadow: '0 4px 10px rgba(255, 150, 0, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        transition: 'transform 0.1s'
                    }}
                        onMouseDown={(e) => e.currentTarget.style.transform = 'translateY(2px)'}
                        onMouseUp={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="12" cy="12" r="9" fill="#FFD700" stroke="#FFFFFF" strokeWidth="2" />
                            <path d="M12 7V17M9 9.5H13C14.1046 9.5 15 10.3954 15 11.5C15 12.6046 14.1046 13.5 13 13.5H11C9.89543 13.5 9 14.3954 9 15.5C9 16.6046 9.89543 17.5 11 17.5H15" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                        <span className="coin-value" style={{ color: 'white', fontWeight: '800', fontSize: '16px', textShadow: '0 1px 2px rgba(0,0,0,0.1)' }}>{user?.coins || 0}</span>
                    </div>
                </div>
                <div className="header-user">
                    <div className={`ponyo-avatar ${ponyo.animation}`} style={{ position: 'relative', display: 'inline-flex' }}>
                        <div className={`header-avatar ponyo-ring-${ponyo.mood}`} style={{ overflow: 'hidden' }}>
                            <img
                                src={ponyo.image}
                                alt={user?.username}
                                style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.2)' }}
                            />
                        </div>
                        <div className="ponyo-tooltip">{ponyo.tooltip}</div>
                    </div>
                    {!isMobile && <span className="header-username">{user?.username}</span>}
                </div>
            </div>
        </header>
    );
}

export default Header;
