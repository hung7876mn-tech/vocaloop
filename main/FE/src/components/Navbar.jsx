import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Navbar() {
    const { user, logout } = useAuth();
    const location = useLocation();

    return (
        <nav className="navbar">
            <Link to="/" className="navbar-brand">📚 Học Từ Vựng</Link>
            <div className="navbar-nav">
                <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
                    Trang chủ
                </Link>
                <Link to="/sets" className={`nav-link ${location.pathname.startsWith('/sets') ? 'active' : ''}`}>
                    Bộ từ vựng
                </Link>
                <span style={{ color: '#666' }}>Xin chào, {user?.username}</span>
                <button onClick={logout} className="logout-btn">Đăng xuất</button>
            </div>
        </nav>
    );
}

export default Navbar;
