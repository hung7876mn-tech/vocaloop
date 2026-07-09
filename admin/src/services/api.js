import axios from 'axios';

const API_URL = import.meta.env.DEV
    ? ''  // Use Vite proxy in dev mode (port 5500 → port 3000)
    : (import.meta.env.VITE_API_URL?.trim()?.replace(/\/+$/, '') || '');

const api = axios.create({
    baseURL: API_URL,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('admin_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Auth
export const authService = {
    login: (username, password) => api.post('/auth/login', { username, password }),
    register: (username, email, password, role = 'user') => api.post('/auth/register', { username, email, password, role }),
};

// Users
export const usersService = {
    getAll: () => api.get('/users'),
    getOne: (id) => api.get(`/users/${id}`),
    update: (id, data) => api.put(`/users/${id}`, data),
    delete: (id) => api.delete(`/users/${id}`),
    getPaginated: (page = 1, limit = 10, search = '') =>
        api.get(`/users/admin/paginated?page=${page}&limit=${limit}&search=${search}`),
    getAdminStats: () => api.get('/users/admin/stats'),
};

// Vocabulary Sets
export const vocabSetsService = {
    getAllAdmin: (page = 1, limit = 10, search = '') =>
        api.get(`/vocabulary-sets/admin/all?page=${page}&limit=${limit}&search=${search}`),
    getAdminStats: () => api.get('/vocabulary-sets/admin/stats'),
    getById: (id) => api.get(`/vocabulary-sets/${id}`),
    create: (data) => api.post('/vocabulary-sets', data),
    update: (id, data) => api.put(`/vocabulary-sets/${id}`, data),
    delete: (id) => api.delete(`/vocabulary-sets/${id}`),
};

export default api;
