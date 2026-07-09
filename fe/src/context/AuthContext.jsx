import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext(null);

const TOKEN_KEY = 'vocabloop_token';
const USER_KEY = 'vocabloop_user';
const REMEMBER_KEY = 'vocabloop_remember';

function safeGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
}
function safeSet(key, val) {
    try { localStorage.setItem(key, val); } catch { /* ignored */ }
}
function safeRemove(key) {
    try { localStorage.removeItem(key); } catch { /* ignored */ }
}
function safeGetSession(key) {
    try { return sessionStorage.getItem(key); } catch { return null; }
}
function safeSetSession(key, val) {
    try { sessionStorage.setItem(key, val); } catch { /* ignored */ }
}
function safeRemoveSession(key) {
    try { sessionStorage.removeItem(key); } catch { /* ignored */ }
}

function getStorage(remember) {
    if (remember === undefined) {
        remember = safeGet(REMEMBER_KEY) === 'true';
    }
    return remember ? localStorage : sessionStorage;
}

function getStorageItem(key, remember) {
    try {
        const storage = getStorage(remember);
        return storage.getItem(key);
    } catch { return null; }
}

function setStorageItem(key, val, remember) {
    try {
        const storage = getStorage(remember);
        storage.setItem(key, val);
    } catch { /* ignored */ }
}

export function AuthProvider({ children }) {
    const rememberLogin = safeGet(REMEMBER_KEY) === 'true';
    const initialToken = safeGet(TOKEN_KEY) || safeGetSession(TOKEN_KEY);

    const [user, setUser] = useState(null);
    const [token, setToken] = useState(initialToken);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const init = async () => {
            if (initialToken) {
                const userData = safeGet(USER_KEY) || safeGetSession(USER_KEY);
                if (userData) {
                    try {
                        setUser(JSON.parse(userData));
                    } catch {
                        safeRemove(USER_KEY);
                        safeRemoveSession(USER_KEY);
                    }
                }

                try {
                    const res = await authService.getProfile();
                    const updatedUser = res.data;
                    setUser(updatedUser);
                    setStorageItem(USER_KEY, JSON.stringify(updatedUser), rememberLogin);
                } catch (error) {
                    console.warn('Auth refresh failed; clearing cached session', error);
                    logout();
                }
            }
            setLoading(false);
        };
        init();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const login = (userData, accessToken, remember = true) => {
        const storage = remember ? localStorage : sessionStorage;
        const other = remember ? sessionStorage : localStorage;

        setUser(userData);
        setToken(accessToken);
        try {
            storage.setItem(TOKEN_KEY, accessToken);
            storage.setItem(USER_KEY, JSON.stringify(userData));
            safeSet(REMEMBER_KEY, String(remember));
            other.removeItem(TOKEN_KEY);
            other.removeItem(USER_KEY);
        } catch { /* ignored */ }
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        safeRemove(TOKEN_KEY);
        safeRemove(USER_KEY);
        safeRemove(REMEMBER_KEY);
        safeRemoveSession(TOKEN_KEY);
        safeRemoveSession(USER_KEY);
    };

    const refreshUser = async () => {
        if (!token) return;
        try {
            const res = await authService.getProfile();
            const updatedUser = res.data;
            setUser(updatedUser);
            try { getStorage(rememberLogin).setItem(USER_KEY, JSON.stringify(updatedUser)); } catch { /* ignored */ }
        } catch (error) {
            console.error('Error refreshing user:', error);
        }
    };

    const updateUser = (userData) => {
        setUser(userData);
        try { getStorage(rememberLogin).setItem(USER_KEY, JSON.stringify(userData)); } catch { /* ignored */ }
    };

    return (
        <AuthContext.Provider value={{ user, token, loading, login, logout, refreshUser, updateUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
