import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';
import './Sidebar.css';
import UserProfileModal from './UserProfileModal';
import { RANKED_UPDATE_KEY } from './RankedUpdateModal';
import PonyoStudio from './PonyoStudio';
import mascot from '../assets/mascot.png';
import { getPonyoState } from '../hooks/usePonyoState';
import '../styles/Ponyo.css';

// Modern SVG Icons (Lucide Style)
const Icons = {
    Home: () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
    ),
    Book: () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
        </svg>
    ),
    Target: () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <circle cx="12" cy="12" r="6" />
            <circle cx="12" cy="12" r="2" />
        </svg>
    ),
    Trophy: () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
            <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
            <path d="M4 22h16" />
            <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
            <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
            <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
        </svg>
    ),
    Store: () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" />
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
            <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4" />
            <path d="M2 7h20" />
            <path d="M22 7v3a2 2 0 0 1-2 2v0a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12v0a2 2 0 0 1-2-2V7" />
        </svg>
    ),
    List: () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <line x1="3" y1="6" x2="3.01" y2="6" />
            <line x1="3" y1="12" x2="3.01" y2="12" />
            <line x1="3" y1="18" x2="3.01" y2="18" />
        </svg>
    ),
    Shield: () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
    ),
    BarChart: () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
    ),
    Clock: () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
        </svg>
    ),
    Users: () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
    ),
    User: () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
        </svg>
    ),
    Mic: () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="22" />
        </svg>
    ),
};

function Sidebar({ isOpen, isMobile, onClose }) {
    const { user, logout, updateUser } = useAuth();
    const location = useLocation();
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [studioOpen, setStudioOpen] = useState(false);

    // Get context-aware Ponyo state
    const ponyo = getPonyoState({ user });

    const showRankedNew = !localStorage.getItem('ranked_update_v1_seen')
        && !(Array.isArray(user?.seenUpdates) && user.seenUpdates.includes(RANKED_UPDATE_KEY));

    const menuItems = [
        { path: '/', label: 'Trang chủ', Icon: Icons.Home, color: '#0ea5e9' },
        { path: '/vocabularies', label: 'Từ Vựng', Icon: Icons.List, color: '#d946ef' },
        { path: '/sets', label: 'Bộ từ vựng', Icon: Icons.Book, color: '#f59e0b' },
        { path: '/practice', label: 'Luyện tập', Icon: Icons.Target, color: '#8b5cf6' },
        { path: '/ranked', label: 'Đấu Hạng', Icon: Icons.Shield, color: '#ffd700', isNew: showRankedNew },
        { path: '/study-together', label: 'Học Chung', Icon: Icons.Users, color: '#06b6d4', isNew: true },
        { path: '/profile', label: 'Hồ sơ', Icon: Icons.User, color: '#10b981' },
        { path: '/score-table', label: 'Bảng quy đổi', Icon: Icons.BarChart, color: '#ef4444' },
        { path: '/history', label: 'Lịch sử', Icon: Icons.Clock, color: '#f97316' },
        { path: '/shop', label: 'Cửa hàng', Icon: Icons.Store, color: '#10b981' },
    ];

    const handleUpdateUser = (updatedData) => {
        updateUser(updatedData);
        setIsProfileOpen(false);
    };

    // Build sidebar class based on mobile/open state
    const sidebarClass = [
        'sidebar',
        isMobile ? 'sidebar-mobile' : '',
        isMobile && isOpen ? 'sidebar-open' : '',
    ].filter(Boolean).join(' ');

    return (
        <>
            {/* Backdrop overlay for mobile */}
            {isMobile && isOpen && (
                <div className="sidebar-overlay" onClick={onClose} />
            )}

            <aside className={sidebarClass}>
                <Link to="/" style={{ textDecoration: 'none' }}>
                    <div className="brand" style={{ color: '#00cd9c', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <img src={mascot} alt="VocabLoop Mascot" style={{ height: '40px', width: 'auto' }} />
                        <span>VocabLoop</span>
                    </div>
                </Link>

                <nav className="nav-menu">
                    {menuItems.map((item) => {
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`nav-item ${isActive ? 'active' : ''}`}
                                style={{ '--item-color': item.color }}
                            >
                                <span className="icon">
                                    <item.Icon />
                                </span>
                                {item.label}
                                {item.isNew && <span className="studio-badge">NEW</span>}
                            </Link>
                        );
                    })}

                    {/* Ponyo Studio — special button (not a route) */}
                    <button
                        className="nav-item ponyo-studio-nav"
                        style={{ '--item-color': '#f43f5e' }}
                        onClick={() => setStudioOpen(true)}
                    >
                        <span className="icon">
                            <Icons.Mic />
                        </span>
                        Ponyo Studio
                        <span className="studio-badge">AI</span>
                    </button>
                </nav>

                <div
                    className="user-profile"
                    onClick={() => setIsProfileOpen(true)}
                    style={{ cursor: 'pointer', transition: 'background 0.2s' }}
                    title="Chỉnh sửa hồ sơ"
                >
                    <div className="user-info">
                        {/* Ponyo-aware avatar with mood ring + tooltip */}
                        <div className={`ponyo-avatar ${ponyo.animation}`} style={{ position: 'relative' }}>
                            <div className={`avatar ponyo-ring-${ponyo.mood}`} style={{ overflow: 'hidden' }}>
                                <img
                                    src={ponyo.image}
                                    alt={user?.username}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.2)' }}
                                />
                            </div>
                            <div className="ponyo-tooltip">{ponyo.tooltip}</div>
                        </div>
                        <span>{user?.username}</span>
                    </div>
                    <button
                        onClick={(e) => { e.stopPropagation(); logout(); }}
                        className="logout-btn-sidebar"
                    >
                        Đăng xuất
                    </button>
                </div>

                <UserProfileModal
                    isOpen={isProfileOpen}
                    onClose={() => setIsProfileOpen(false)}
                    user={user}
                    onUpdate={handleUpdateUser}
                />

                <PonyoStudio isOpen={studioOpen} onClose={() => setStudioOpen(false)} />
            </aside>
        </>
    );
}

export default Sidebar;
