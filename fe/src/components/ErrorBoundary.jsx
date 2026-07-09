import { Component } from 'react';

export default class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error('ErrorBoundary caught:', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    height: '100vh', padding: '40px', textAlign: 'center', background: '#0f172a', color: '#e2e8f0'
                }}>
                    <h2 style={{ marginBottom: '12px', color: '#f87171' }}>Đã xảy ra lỗi</h2>
                    <p style={{ marginBottom: '24px', color: '#94a3b8', maxWidth: '480px', fontFamily: 'monospace', fontSize: '13px' }}>
                        {this.state.error?.message || 'Vui lòng thử refresh trang hoặc đăng nhập lại.'}
                    </p>
                    <button onClick={() => {
                        this.setState({ hasError: false, error: null });
                        localStorage.clear();
                        sessionStorage.clear();
                        window.location.href = '/login';
                    }} style={{
                        padding: '10px 28px', borderRadius: '8px', border: 'none',
                        background: '#3b82f6', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: '14px'
                    }}>
                        Quay về trang đăng nhập
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}
