import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import Vocabularies from './pages/Vocabularies';
import Layout from './components/Layout';


function PrivateRoute({ children }) {
    const { user } = useAuth();
    if (!user) return <Navigate to="/login" />;
    if (user.role !== 'admin') return <Navigate to="/login" />;
    return children;
}

function AppRoutes() {
    const { user } = useAuth();

    return (
        <Routes>
            <Route path="/login" element={user?.role === 'admin' ? <Navigate to="/" /> : <Login />} />
            <Route path="/register" element={user?.role === 'admin' ? <Navigate to="/" /> : <Register />} />
            <Route path="/" element={
                <PrivateRoute>
                    <Layout>
                        <Dashboard />
                    </Layout>
                </PrivateRoute>
            } />
            <Route path="/users" element={
                <PrivateRoute>
                    <Layout>
                        <Users />
                    </Layout>
                </PrivateRoute>
            } />
            <Route path="/vocabularies" element={
                <PrivateRoute>
                    <Layout>
                        <Vocabularies />
                    </Layout>
                </PrivateRoute>
            } />

        </Routes>
    );
}

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <AppRoutes />
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
