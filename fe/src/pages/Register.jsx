import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/api';
import { loadGoogleScript } from '../utils/googleIdentity';
import mascot from '../assets/mascot.png';

const EyeIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);

const EyeOffIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
        <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
);

const GoogleIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="20px" height="20px">
        <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
        <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
        <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z" />
        <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z" />
    </svg>
);

const sanitizeClientId = (value) => String(value || '').trim().replace(/^['"]|['"]$/g, '');

function Register() {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [googleReady, setGoogleReady] = useState(false);
    const [googleClientId, setGoogleClientId] = useState(sanitizeClientId(import.meta.env.VITE_GOOGLE_CLIENT_ID));

    const googleButtonRef = useRef(null);
    const { login } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        let mounted = true;

        if (googleClientId) return () => { mounted = false; };

        const fetchGoogleClientId = async () => {
            try {
                const response = await authService.getGoogleConfig();
                const fallbackClientId = sanitizeClientId(response.data?.clientId);
                if (mounted && fallbackClientId) {
                    setGoogleClientId(fallbackClientId);
                }
            } catch {
                // Keep empty and show guidance only when user clicks the button.
            }
        };

        fetchGoogleClientId();
        return () => { mounted = false; };
    }, [googleClientId]);

    const completeGoogleAuth = useCallback((responseData) => {
        login(responseData.user, responseData.access_token, true);
        if (responseData.user?.isOnboarded === false) {
            navigate('/onboarding');
        } else {
            navigate('/');
        }
    }, [login, navigate]);

    const showGoogleConfigError = useCallback(() => {
        setError('Google chưa được cấu hình. Thêm VITE_GOOGLE_CLIENT_ID (FE) hoặc GOOGLE_CLIENT_ID (BE), rồi khởi động lại server.');
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError('Mật khẩu xác nhận không khớp!');
            return;
        }

        if (password.length < 4) {
            setError('Mật khẩu phải có ít nhất 4 ký tự!');
            return;
        }

        setLoading(true);

        try {
            await authService.register(username.trim(), email.trim(), password);
            navigate('/login');
        } catch (err) {
            setError(err.response?.data?.message || 'Đăng ký thất bại');
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleCredential = useCallback(async (credentialResponse) => {
        if (!credentialResponse?.credential) {
            setError('Không nhận được token từ Google');
            return;
        }

        setError('');
        setGoogleLoading(true);

        try {
            const response = await authService.googleLogin(credentialResponse.credential);
            completeGoogleAuth(response.data);
        } catch (err) {
            setError(err.response?.data?.message || 'Đăng nhập Google thất bại');
        } finally {
            setGoogleLoading(false);
        }
    }, [completeGoogleAuth]);

    useEffect(() => {
        let mounted = true;

        const initGoogleLogin = async () => {
            if (!googleClientId || !googleButtonRef.current) {
                setGoogleReady(false);
                return;
            }

            try {
                await loadGoogleScript();
                if (!mounted || !window.google?.accounts?.id) return;

                window.google.accounts.id.initialize({
                    client_id: googleClientId,
                    callback: handleGoogleCredential,
                    auto_select: false,
                    cancel_on_tap_outside: true,
                });

                googleButtonRef.current.innerHTML = '';
                const buttonWidth = Math.max(240, Math.floor(googleButtonRef.current.offsetWidth || 360));

                window.google.accounts.id.renderButton(googleButtonRef.current, {
                    type: 'standard',
                    theme: 'outline',
                    size: 'large',
                    text: 'continue_with',
                    shape: 'pill',
                    logo_alignment: 'left',
                    width: buttonWidth,
                });

                setGoogleReady(true);
            } catch {
                if (mounted) setGoogleReady(false);
            }
        };

        initGoogleLogin();
        return () => { mounted = false; };
    }, [googleClientId, handleGoogleCredential]);

    const eyeButtonStyle = {
        position: 'absolute',
        right: '12px',
        top: '50%',
        transform: 'translateY(-50%)',
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: '#9ca3af',
        padding: '4px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'color 0.2s ease'
    };

    return (
        <div className="auth-container">
            <div className="auth-bg-shape auth-shape-1"></div>
            <div className="auth-bg-shape auth-shape-2"></div>

            <div className="auth-card">
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                    <img src={mascot} alt="VocabLoop Mascot" style={{ height: '80px', marginBottom: '12px', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.1))' }} />
                    <h1 style={{ color: '#00cd9c', margin: '0', fontSize: '32px', fontWeight: '900', letterSpacing: '-0.5px' }}>VocabLoop</h1>
                </div>
                <h2>Tạo tài khoản</h2>
                <p className="auth-subtitle">Tham gia cộng đồng học tập ngay hôm nay</p>
                {error && <div className="error-message" style={{ background: '#fee2e2', color: '#dc2626', padding: '12px', borderRadius: '12px', marginBottom: '20px', fontSize: '14px', fontWeight: '600' }}>{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Tên đăng nhập</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Tên người dùng"
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Email"
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>Mật khẩu</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Mật khẩu (tối thiểu 4 ký tự)"
                                required
                                style={{ paddingRight: '45px' }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                style={eyeButtonStyle}
                                onMouseEnter={(e) => e.currentTarget.style.color = '#4b5563'}
                                onMouseLeave={(e) => e.currentTarget.style.color = '#9ca3af'}
                                tabIndex={-1}
                                title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                            >
                                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>
                    </div>
                    <div className="form-group">
                        <label>Xác nhận mật khẩu</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Nhập lại mật khẩu"
                                required
                                style={{ paddingRight: '45px' }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                style={eyeButtonStyle}
                                onMouseEnter={(e) => e.currentTarget.style.color = '#4b5563'}
                                onMouseLeave={(e) => e.currentTarget.style.color = '#9ca3af'}
                                tabIndex={-1}
                                title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                            >
                                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }} disabled={loading || googleLoading}>
                        {loading ? 'Đang xử lý...' : 'TẠO TÀI KHOẢN'}
                    </button>
                </form>

                <div className="auth-divider">
                    <span>hoặc</span>
                </div>

                {googleClientId ? (
                    <div style={{ width: '100%' }}>
                        {!googleReady && (
                            <button className="btn-google" type="button" disabled>
                                <GoogleIcon />
                                Tiếp tục với Google
                            </button>
                        )}
                        <div
                            ref={googleButtonRef}
                            style={{
                                width: '100%',
                                minHeight: '44px',
                                display: googleReady ? 'flex' : 'none',
                                justifyContent: 'center'
                            }}
                        />
                        {googleLoading && (
                            <p style={{ marginTop: '10px', fontSize: '13px', color: '#6b7280' }}>
                                Đang đăng nhập với Google...
                            </p>
                        )}
                    </div>
                ) : (
                    <button className="btn-google" type="button" onClick={showGoogleConfigError}>
                        <GoogleIcon />
                        Tiếp tục với Google
                    </button>
                )}

                <div className="auth-link" style={{ marginTop: '24px' }}>
                    <p style={{ color: '#6b7280', fontSize: '15px' }}>Đã có tài khoản? <Link to="/login" style={{ color: '#1cb0f6', fontWeight: '800', textDecoration: 'none' }}>ĐĂNG NHẬP</Link></p>
                </div>
            </div>
        </div>
    );
}

export default Register;
