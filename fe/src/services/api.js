import axios from 'axios';

const TOKEN_KEY = 'vocabloop_token';
const USER_KEY = 'vocabloop_user';

function safeGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
}
function safeRemove(key) {
    try { localStorage.removeItem(key); } catch { /* ignored */ }
}
function safeSessionRemove(key) {
    try { sessionStorage.removeItem(key); } catch { /* ignored */ }
}

function getAuthToken() {
    return safeGet(TOKEN_KEY) || (() => { try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; } })();
}

function clearAuthStorage() {
    safeRemove(TOKEN_KEY);
    safeRemove(USER_KEY);
    safeSessionRemove(TOKEN_KEY);
    safeSessionRemove(USER_KEY);
}

export const API_BASE_URL = import.meta.env.DEV
    ? ''  // Use Vite proxy in dev mode (port 5173 → port 3000)
    : (import.meta.env.VITE_API_URL?.trim()?.replace(/\/+$/, '') || 'https://vocabloap.onrender.com');

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000, // 10 second timeout to prevent infinite hanging
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add a request interceptor
api.interceptors.request.use(
    (config) => {
        const token = getAuthToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Auto-logout on 401 (expired JWT token)
// IMPORTANT: Skip auth endpoints — 401 there is normal (wrong password / etc.)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const requestUrl = error.config?.url || '';
        const isAuthRequest = requestUrl.includes('/auth/login')
            || requestUrl.includes('/auth/register')
            || requestUrl.includes('/auth/google');

        if (error.response?.status === 401 && !isAuthRequest) {
            clearAuthStorage();

            if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export const authService = {
    login: (username, password) => api.post('/auth/login', { username, password }),
    googleLogin: (idToken) => api.post('/auth/google', { idToken }),
    getGoogleConfig: () => api.get('/auth/google-config'),
    register: (username, email, password) => api.post('/auth/register', { username, email, password }),
    getProfile: () => api.get('/auth/profile'),
};

export const usersService = {
    getUser: (id) => api.get(`/users/${id}`),
    updateProfile: (id, data) => api.put(`/users/${id}`, data),
    uploadAvatar: (formData) => api.post('/users/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    buyItem: (itemId) => api.post('/users/buy-item', { itemId }),
    markSeenUpdate: (key) => api.post('/users/seen-update', { key }),
};

export const onboardingService = {
    save: (data) => api.post('/users/onboarding', data),
};

export const friendshipsService = {
    // Get all users (for testing / discovery)
    getAllUsers: () => api.get('/friendships/all-users'),

    // Search users by ID or username
    searchUsers: (query) => api.post('/friendships/search', { query }),
    
    // Send friend request
    sendFriendRequest: (receiverId) => api.post('/friendships/request', { receiverId }),
    
    // Accept friend request
    acceptFriendRequest: (friendshipId) => api.post(`/friendships/accept/${friendshipId}`),
    
    // Reject friend request
    rejectFriendRequest: (friendshipId) => api.post(`/friendships/reject/${friendshipId}`),
    
    // Remove/unfriend
    removeFriend: (friendId) => api.delete(`/friendships/${friendId}`),
    
    // Get friends list
    getFriends: () => api.get('/friendships'),
    
    // Get pending requests
    getPendingRequests: () => api.get('/friendships/pending'),
    
    // Get friend count
    getFriendCount: () => api.get('/friendships/count'),
};

export const setsService = {
    getAll: () => api.get('/vocabulary-sets'),
    getById: (id) => api.get(`/vocabulary-sets/${id}`),
    getOne: (id) => api.get(`/vocabulary-sets/${id}`),
    create: (data) => api.post('/vocabulary-sets', data),
    delete: (id) => api.delete(`/vocabulary-sets/${id}`),
    addVocabulary: (setId, vocabData) => api.post(`/vocabulary-sets/${setId}/vocabularies`, vocabData),
};

export const vocabService = {
    getAll: () => api.get('/vocabularies/all'),
    getBySet: (setId) => api.get(`/vocabularies?setId=${setId}`),
    create: (data) => api.post('/vocabularies', data),
    bulkCreate: (data) => api.post('/vocabularies/bulk', data),
    update: (id, data) => api.put(`/vocabularies/${id}`, data),
    delete: (id) => api.delete(`/vocabularies/${id}`),
    toggleMastery: (id) => api.patch(`/vocabularies/${id}/toggle`),

    // Practice tracking only - does NOT affect memory level
    submitPracticeResult: (id, isCorrect) => api.post(`/vocabularies/${id}/practice`, { isCorrect }),
    getLeaderboard: () => api.get('/vocabularies/leaderboard'),

    // SRS Methods
    getSrsStats: (setId) => {
        const params = {};
        if (setId && setId !== 'all') params.setId = setId;
        return api.get('/vocabularies/srs/stats', { params });
    },
    getSrsList: (setId, level, limit) => {
        const params = {};
        if (setId && setId !== 'all') params.setId = setId;
        if (level !== undefined && level !== 'all') params.level = level;
        if (limit) params.limit = limit;
        return api.get('/vocabularies/srs/list', { params });
    },
    getDueWords: (setId, limit) => {
        const params = {};
        if (setId && setId !== 'all') params.setId = setId;
        if (limit) params.limit = limit;
        return api.get('/vocabularies/srs/due-words', { params });
    },

    // Submit SRS review results - ONLY way to update memory levels
    submitSrsReview: (results) => api.post('/vocabularies/srs/submit-review', { results }),

    // Early review (not yet due) - special logic
    getEarlyReviewWords: (setId, limit) => {
        const params = {};
        if (setId && setId !== 'all') params.setId = setId;
        if (limit) params.limit = limit;
        return api.get('/vocabularies/srs/early-review-words', { params });
    },
    submitEarlyReview: (results) => api.post('/vocabularies/srs/submit-early-review', { results }),

    // AI Generation Methods
    aiGenerateByTopic: (topic, count) => api.post('/vocabularies/ai-generate-topic', { topic, count }),
    aiExtractFromReading: (text, highlightedWords) => api.post('/vocabularies/ai-extract-reading', { text, highlightedWords }),

    // Filtered count for Practice page
    getFilteredCount: (setId, mastery) => {
        const params = {};
        if (setId && setId !== 'all') params.setId = setId;
        if (mastery && mastery !== 'all') params.mastery = mastery;
        return api.get('/vocabularies/filtered/count', { params });
    },
};

export const gamesService = {
    getFlashcard: (setId, limit, mastery) => {
        const params = {};
        if (limit) params.limit = limit;
        if (mastery) params.mastery = mastery;
        return api.get(`/games/${setId}/flashcard`, { params });
    },
    getMatching: (setId, mastery) => {
        const params = {};
        if (mastery) params.mastery = mastery;
        return api.get(`/games/${setId}/matching`, { params });
    },
    completeGame: (data) => api.post('/games/complete', data),
    getRecentHistory: () => api.get('/games/history/recent'),
    getGameStats: () => api.get('/games/stats'),
};

export const dashboardService = {
    getStats: () => api.get('/dashboard/stats', {
        params: {
            tzOffsetMinutes: new Date().getTimezoneOffset(),
        }
    }),
};

export const learningPathService = {
    generateVocabulary: (title, count = 100) =>
        api.post('/vocabularies/learning-path/generate', { title, count }),
    addWordsToSet: (words, setId) =>
        api.post('/vocabularies/learning-path/add-to-set', { words, setId })
};

// Ponyo Studio API (increased timeout for AI responses)
const ponyoApi = axios.create({
    baseURL: API_BASE_URL,
    timeout: 60000,
    headers: { 'Content-Type': 'application/json' },
});
ponyoApi.interceptors.request.use((config) => {
    const token = getAuthToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

export const ponyoService = {
    // Speaking
    getSpeakingQuestion: (examType, partNumber, vocabWords) =>
        ponyoApi.post('/ponyo/speaking/question', { examType, partNumber, vocabWords }),

    evaluateSpeaking: (questionOrPayload, answer, examType) => {
        // Backward-compatible signature:
        // - evaluateSpeaking(question, answer, examType)
        // - evaluateSpeaking({ question, answer, examType, mode, transcript, speechMeta })
        if (typeof questionOrPayload === 'object' && questionOrPayload !== null) {
            return ponyoApi.post('/ponyo/speaking/evaluate', questionOrPayload);
        }
        return ponyoApi.post('/ponyo/speaking/evaluate', {
            question: questionOrPayload,
            answer,
            examType,
            mode: 'text',
        });
    },

    // Conversation
    conversationChat: (messagesOrPayload, examType, vocabWords, mode = 'text') => {
        // Backward-compatible signature:
        // - conversationChat(messages, examType, vocabWords)
        // - conversationChat({ messages, examType, vocabWords, mode })
        if (typeof messagesOrPayload === 'object' && messagesOrPayload !== null && !Array.isArray(messagesOrPayload)) {
            return ponyoApi.post('/ponyo/conversation/chat', messagesOrPayload);
        }
        return ponyoApi.post('/ponyo/conversation/chat', {
            messages: messagesOrPayload,
            examType,
            vocabWords,
            mode,
        });
    },

    evaluateConversationSession: (payload) =>
        ponyoApi.post('/ponyo/conversation/evaluate-session', payload),

    // Writing
    getWritingPrompt: (type, subType, topic, vocabWords) =>
        ponyoApi.post('/ponyo/writing/prompt', { type, subType, topic, vocabWords }),

    evaluateWriting: (prompt, essay, type, vocabWords) =>
        ponyoApi.post('/ponyo/writing/evaluate', { prompt, essay, type, vocabWords }),

    // Story
    getStoryChapter: (chapterNumber, previousSummary, choice, vocabWords) =>
        ponyoApi.post('/ponyo/story/chapter', { chapterNumber, previousSummary, choice, vocabWords }),

    // Feedback History
    saveFeedback: (data) => ponyoApi.post('/ponyo/feedback', data),
    getFeedbackHistory: (type) => ponyoApi.get('/ponyo/feedback', { params: type ? { type } : {} }),

    // Coach
    getDailyCoach: () =>
        ponyoApi.get('/ponyo/coach/daily'),
    detectWeakness: (question, answer, type) =>
        ponyoApi.post('/ponyo/coach/weakness', { question, answer, type }),
    getProgressStory: (feedbackHistory) =>
        ponyoApi.post('/ponyo/coach/progress', { feedbackHistory }),
    getLearningRoadmap: (level) =>
        ponyoApi.post('/ponyo/coach/roadmap', { level }),
    getMicroFeedback: (answer) =>
        ponyoApi.post('/ponyo/coach/micro-feedback', { answer }),
};

export default api;

