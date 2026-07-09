import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Layout({ children }) {
    const { user, logout } = useAuth();
    const location = useLocation();

    return (
        <div className="admin-layout">
            <aside className="sidebar">
                <div className="sidebar-brand">🔐 Admin Panel</div>
                <ul className="sidebar-menu">
                    <li>
                        <Link to="/" className={location.pathname === '/' ? 'active' : ''}>
                            <span>📊</span> Dashboard
                        </Link>
                    </li>
                    <li>
                        <Link to="/users" className={location.pathname === '/users' ? 'active' : ''}>
                            <span>👥</span> Người dùng
                        </Link>
                    </li>
                    <li>
                        <Link to="/vocabularies" className={location.pathname === '/vocabularies' ? 'active' : ''}>
                            <span>📚</span> Từ vựng
                        </Link>
                    </li>
                </ul>
            </aside>
            <main className="main-content">
                <div className="header">
                    <h1>
                        {location.pathname === '/' ? 'Dashboard' :
                            location.pathname === '/users' ? 'Quản lý Người dùng' :
                                location.pathname === '/vocabularies' ? 'Quản lý Từ vựng' : 'Admin'}
                    </h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <span>👤 {user?.username}</span>
                        <button onClick={logout} className="logout-btn">Đăng xuất</button>
                    </div>
                </div>
                {children}
            </main>
        </div>
    );
}

export default Layout;
