import { BrowserRouter, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { lazy, Suspense, useState, useEffect, useCallback } from 'react';
import ErrorBoundary from './components/ErrorBoundary';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import MascotEngine from './components/MascotEngine';
import TutorialFlow from './components/TutorialFlow';
import RankedUpdateModal from './components/RankedUpdateModal';

// Lazy load all page components for faster initial loading
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Home = lazy(() => import('./pages/Home'));
const VocabularySets = lazy(() => import('./pages/VocabularySets'));
const VocabularyDetail = lazy(() => import('./pages/VocabularyDetail'));
const GameSelect = lazy(() => import('./pages/GameSelect'));
const FlashcardGame = lazy(() => import('./pages/FlashcardGame'));
const MatchingGame = lazy(() => import('./pages/MatchingGame'));
const Practice = lazy(() => import('./pages/Practice'));
const QuizGame = lazy(() => import('./pages/QuizGame'));
const TypingGame = lazy(() => import('./pages/TypingGame'));
const ListeningGame = lazy(() => import('./pages/ListeningGame'));
const MixedGame = lazy(() => import('./pages/MixedGame'));
const LandingPage = lazy(() => import('./pages/LandingPage'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const ScoreConversion = lazy(() => import('./pages/ScoreConversion'));
const PonyoHistory = lazy(() => import('./pages/PonyoHistory'));
const Shop = lazy(() => import('./pages/Shop'));
const Vocabularies = lazy(() => import('./pages/Vocabularies'));
const SrsReview = lazy(() => import('./pages/SrsReview'));
const OnboardingFlow = lazy(() => import('./pages/OnboardingFlow'));
const RankedMode = lazy(() => import('./pages/RankedMode'));
const StudyTogether = lazy(() => import('./pages/StudyTogether'));
const TwinPuzzleGame = lazy(() => import('./pages/TwinPuzzleGame'));
const TwinPuzzleResult = lazy(() => import('./pages/TwinPuzzleResult'));
const ProfileDashboard = lazy(() => import('./pages/ProfileDashboard'));

// Loading spinner shown while lazy components are loading
function PageLoader() {
    return (
        <div className="fade-in"
            style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '60vh',
                flexDirection: 'column',
                gap: '16px'
            }}>
            <div className="spinner" />
            <span style={{ color: '#94a3b8', fontWeight: 700, fontSize: '14px' }}>
                Đang tải...
            </span>
        </div>
    );
}

function PrivateRoute({ children }) {
    const { user, loading } = useAuth();
    const location = useLocation();
    if (loading) return <PageLoader />;
    if (!user) return <Navigate to="/login" />;
    // Redirect un-onboarded users to onboarding (except the onboarding route itself)
    if (!user.isOnboarded && location.pathname !== '/onboarding') {
        return <Navigate to="/onboarding" replace />;
    }
    return children;
}

// Custom hook for responsive sidebar
function useSidebar() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const location = useLocation();

    // Detect mobile/tablet
    useEffect(() => {
        const mql = window.matchMedia('(max-width: 1024px)');
        const handleChange = (e) => {
            setIsMobile(e.matches);
            if (!e.matches) setSidebarOpen(false); // Reset when going to desktop
        };
        setIsMobile(mql.matches);
        mql.addEventListener('change', handleChange);
        return () => mql.removeEventListener('change', handleChange);
    }, []);

    // Close sidebar on route change (mobile only)
    useEffect(() => {
        if (isMobile) setSidebarOpen(false);
    }, [location.pathname, isMobile]);

    // Lock body scroll when sidebar overlay is open
    useEffect(() => {
        if (isMobile && sidebarOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => { document.body.style.overflow = ''; };
    }, [isMobile, sidebarOpen]);

    const toggleSidebar = useCallback(() => setSidebarOpen(prev => !prev), []);
    const closeSidebar = useCallback(() => setSidebarOpen(false), []);

    return { sidebarOpen, isMobile, toggleSidebar, closeSidebar };
}

function AppRoutes() {
    const { user, loading } = useAuth();
    const { sidebarOpen, isMobile, toggleSidebar, closeSidebar } = useSidebar();

    if (loading) return <PageLoader />;

    return (
        <div className={user ? "app-layout" : ""}>
            {user && user.isOnboarded && (
                <Sidebar
                    isOpen={sidebarOpen}
                    isMobile={isMobile}
                    onClose={closeSidebar}
                />
            )}
            {user && user.isOnboarded && <MascotEngine />}
            {user && user.isOnboarded && <TutorialFlow />}
            {user && user.isOnboarded && <RankedUpdateModal />}
            <div className={user ? "main-container" : ""}>
                {user && (
                    <Header
                        isMobile={isMobile}
                        onMenuToggle={toggleSidebar}
                    />
                )}
                <div className={user ? "main-content" : ""}>
                    <Suspense fallback={<PageLoader />}>
                        <Routes>
                            {/* Public Routes */}
                            <Route path="/" element={user ? (
                                user.isOnboarded === false
                                    ? <Navigate to="/onboarding" replace />
                                    : <Home />
                            ) : <LandingPage />} />
                            <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
                            <Route path="/register" element={user ? <Navigate to="/" /> : <Register />} />

                            {/* Onboarding — only for logged-in + not-onboarded users */}
                            <Route path="/onboarding" element={
                                user
                                    ? (user.isOnboarded ? <Navigate to="/" replace /> : <OnboardingFlow />)
                                    : <Navigate to="/login" replace />
                            } />
                            <Route path="/sets" element={<PrivateRoute><VocabularySets /></PrivateRoute>} />
                            <Route path="/sets/:id" element={<PrivateRoute><VocabularyDetail /></PrivateRoute>} />
                            <Route path="/vocabularies" element={<PrivateRoute><Vocabularies /></PrivateRoute>} />
                            <Route path="/games/:setId" element={<PrivateRoute><GameSelect /></PrivateRoute>} />
                            <Route path="/games/:setId/flashcard" element={<PrivateRoute><FlashcardGame /></PrivateRoute>} />
                            <Route path="/games/:setId/matching" element={<PrivateRoute><MatchingGame /></PrivateRoute>} />
                            <Route path="/games/:setId/quiz" element={<PrivateRoute><QuizGame /></PrivateRoute>} />
                            <Route path="/games/:setId/typing" element={<PrivateRoute><TypingGame /></PrivateRoute>} />
                            <Route path="/games/:setId/listening" element={<PrivateRoute><ListeningGame /></PrivateRoute>} />
                            <Route path="/games/:setId/mixed" element={<PrivateRoute><MixedGame /></PrivateRoute>} />
                            <Route path="/practice" element={<PrivateRoute><Practice /></PrivateRoute>} />
                            <Route path="/srs-review" element={<PrivateRoute><SrsReview /></PrivateRoute>} />
                            <Route path="/leaderboard" element={<PrivateRoute><Leaderboard /></PrivateRoute>} />
                            <Route path="/score-table" element={<PrivateRoute><ScoreConversion /></PrivateRoute>} />
                            <Route path="/history" element={<PrivateRoute><PonyoHistory /></PrivateRoute>} />
                            <Route path="/shop" element={<PrivateRoute><Shop /></PrivateRoute>} />
                            <Route path="/ranked" element={<PrivateRoute><RankedMode /></PrivateRoute>} />
                            <Route path="/study-together" element={<PrivateRoute><StudyTogether /></PrivateRoute>} />
                            <Route path="/study-together/game/:sessionId" element={<PrivateRoute><TwinPuzzleGame /></PrivateRoute>} />
                            <Route path="/study-together/result/:sessionId" element={<PrivateRoute><TwinPuzzleResult /></PrivateRoute>} />
                            <Route path="/profile" element={<PrivateRoute><ProfileDashboard /></PrivateRoute>} />
                        </Routes>
                    </Suspense>
                </div>
            </div>

            {/* Mobile Bottom Navigation */}
            {user && isMobile && <MobileBottomNav />}
        </div>
    );
}

// Bottom navigation bar for mobile
function MobileBottomNav() {
    const location = useLocation();
    const tabs = [
        { path: '/', icon: '🏠', label: 'Trang chủ' },
        { path: '/ranked', icon: '🏆', label: 'Đấu Hạng' },
        { path: '/practice', icon: '🎯', label: 'Luyện tập' },
        { path: '/shop', icon: '🏪', label: 'Cửa hàng' },
    ];

    return (
        <nav className="mobile-bottom-nav">
            {tabs.map(tab => (
                <Link
                    key={tab.path}
                    to={tab.path}
                    className={`bottom-nav-item ${location.pathname === tab.path ? 'active' : ''}`}
                >
                    <span className="bottom-nav-icon">{tab.icon}</span>
                    <span className="bottom-nav-label">{tab.label}</span>
                </Link>
            ))}
        </nav>
    );
}


function App() {
    return (
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <AuthProvider>
                <ErrorBoundary>
                    <AppRoutes />
                </ErrorBoundary>
                <Analytics />
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
