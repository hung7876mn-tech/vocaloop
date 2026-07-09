import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [loading, setLoading] = useState(true); // Prevent flash of login page

    // On mount: restore user from localStorage immediately, then verify with server
    useEffect(() => {
        const init = async () => {
            if (token) {
                // 1. Restore from localStorage instantly (fast UI)
                const userData = localStorage.getItem('user');
                if (userData) {
                    try {
                        setUser(JSON.parse(userData));
                    } catch {
                        localStorage.removeItem('user');
                    }
                }

                // 2. Verify token with server (async, updates in background)
                try {
                    const res = await authService.getProfile();
                    const updatedUser = res.data;
                    setUser(updatedUser);
                    localStorage.setItem('user', JSON.stringify(updatedUser));
                } catch (error) {
                    console.error('Error refreshing user:', error);
                    if (error.response?.status === 401) {
                        // Token expired — clear auth but don't lose data perception
                        setUser(null);
                        setToken(null);
                        localStorage.removeItem('token');
                        localStorage.removeItem('user');
                    }
                    // For other errors (network, 500), keep the cached user
                }
            }
            setLoading(false);
        };
        init();
    }, []); // Only run once on mount, not on every token change

    const login = (userData, accessToken) => {
        setUser(userData);
        setToken(accessToken);
        localStorage.setItem('token', accessToken);
        localStorage.setItem('user', JSON.stringify(userData));
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    };

    const refreshUser = async () => {
        if (!token) return;
        try {
            const res = await authService.getProfile();
            const updatedUser = res.data;
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
        } catch (error) {
            console.error('Error refreshing user:', error);
            // Don't auto-logout here — let the user stay logged in with cached data
        }
    };

    const updateUser = (userData) => {
        setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));
    };

    return (
        <AuthContext.Provider value={{ user, token, loading, login, logout, refreshUser, updateUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export function useAuth() {
    return useContext(AuthContext);
}

