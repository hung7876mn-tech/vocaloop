import api from './api';

export const rankedService = {
  getMyRank: () => api.get('/ranked/me'),
  getWeeklyLeaderboard: () => api.get('/ranked/weekly'),
};

export default rankedService;
