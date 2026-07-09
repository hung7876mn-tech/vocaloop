import { Link } from 'react-router-dom';
import mascot from '../assets/mascot.png';

function LandingPage() {
    return (
        <div className="landing-container">
            {/* Header */}
            <header className="landing-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img src={mascot} alt="VocabLoop Mascot" style={{ height: '40px' }} />
                    <span className="brand-logo">VocabLoop</span>
                </div>
                <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                    <Link to="/login" style={{ textDecoration: 'none', color: '#555', fontWeight: 'bold' }}>Đăng nhập</Link>
                    <Link to="/register" className="btn-teal" style={{ padding: '10px 20px', fontSize: '14px' }}>Bắt đầu miễn phí</Link>
                </div>
            </header>

            {/* Hero Section */}
            <section className="hero-section">
                <div className="hero-text">
                    <h1 className="hero-title">
                        Nuôi dưỡng <span style={{ color: '#00cd9c', textDecoration: 'underline', textDecorationColor: '#00cd9c55', textDecorationThickness: '8px' }}>vốn từ vựng</span> mỗi ngày
                    </h1>
                    <p style={{ fontSize: '18px', color: '#555', lineHeight: '1.6', marginBottom: '30px' }}>
                        Phương pháp <strong>Flashcard thông minh</strong> kết hợp <strong>Spaced Repetition</strong> giúp bạn ghi nhớ từ vựng tiếng Anh lâu hơn gấp 3 lần. Hoàn toàn miễn phí.
                    </p>

                    <div className="hero-actions">
                        <Link to="/register" className="btn-teal">
                            Bắt đầu học miễn phí →
                        </Link>
                        <Link to="/login" className="btn-outline">
                            Tôi đã có tài khoản
                        </Link>
                    </div>

                    <div style={{ marginTop: '30px', display: 'flex', gap: '20px', fontSize: '14px', color: '#777' }}>
                        <span>✓ Miễn phí trọn đời</span>
                        <span>✓ Không cần thẻ tín dụng</span>
                        <span>✓ Đăng ký 30 giây</span>
                    </div>
                </div>

                <div className="hero-image">
                    <div className="streak-badge">
                        ⚡ Streak: 45 🔥
                    </div>

                    {/* Background elements */}
                    <div style={{ position: 'absolute', top: '-40px', left: '20px', fontSize: '60px', opacity: 0.2, animation: 'float 4s ease-in-out infinite' }}>❝</div>
                    <div style={{ position: 'absolute', bottom: '40px', right: '-20px', width: '80px', height: '80px', background: '#ffeaa7', borderRadius: '50%', zIndex: 1, opacity: 0.5 }}></div>
                    <div style={{ position: 'absolute', top: '10px', left: '-30px', width: '40px', height: '40px', background: '#ff7675', borderRadius: '50%', zIndex: 1, opacity: 0.5 }}></div>

                    <div className="demo-card">
                        <div style={{ display: 'flex', gap: '5px', marginBottom: '20px' }}>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ff7675' }}></div>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ffeaa7' }}></div>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#55efc4' }}></div>
                        </div>

                        <div style={{ fontSize: '60px', marginBottom: '20px' }}>🎯</div>
                        <h2 style={{ fontSize: '32px', marginBottom: '5px' }}>accomplish</h2>
                        <p style={{ color: '#888', fontStyle: 'italic', marginBottom: '20px' }}>/əˈkʌm.plɪʃ/</p>

                        <div style={{ background: '#f0fdfa', color: '#00cd9c', padding: '10px 20px', borderRadius: '20px', fontWeight: 'bold', display: 'inline-block', marginBottom: '30px' }}>
                            hoàn thành, đạt được
                        </div>

                        <div style={{ display: 'flex', gap: '10px' }}>
                            <div style={{ flex: 1, padding: '12px', borderRadius: '20px', background: '#ffeeee', color: '#555', fontWeight: 'bold' }}>+12 từ hôm nay</div>
                            <div style={{ flex: 1, padding: '12px', borderRadius: '20px', background: '#e0fcf6', color: '#00cd9c', fontWeight: 'bold' }}>Nhớ</div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

export default LandingPage;
