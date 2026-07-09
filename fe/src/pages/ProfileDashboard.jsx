import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import './ProfileDashboard.css';
import { useAuth } from '../context/AuthContext';
import { dashboardService, friendshipsService, usersService, gamesService } from '../services/api';
import { rankedService } from '../services/rankedApi';
import mascotIdle from '../assets/mascot_idle.png';
import UserProfileModal from '../components/UserProfileModal';

const ProfileDashboard = () => {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const mountedRef = useRef(true);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [activeFriendTab, setActiveFriendTab] = useState('friends');

  const [stats, setStats] = useState({
    streak: 0, totalXP: 0, coins: 0, currentLeague: 'Chưa xác định',
    top3Count: 0, following: 0, followers: 0,
    lessonsCompleted: 0, wordsLearned: 0,
    totalWords: 0, masteredWords: 0, wordsDue: 0
  });

  const [achievements, setAchievements] = useState([]);
  const [gameStats, setGameStats] = useState({ totalGames: 0, byType: {} });
  const [leagueData, setLeagueData] = useState({ tier: null, sub: null, weeklyExp: 0, tierProgress: 0 });
  const [activities, setActivities] = useState([]);
  const [friendsList, setFriendsList] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isLoadingFriends, setIsLoadingFriends] = useState(false);
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);
  const [isLoadingSearch, setIsLoadingSearch] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [actionLoading, setActionLoading] = useState({});
  const [viewingProfile, setViewingProfile] = useState(null);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [friendProfileData, setFriendProfileData] = useState(null);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const loadFriendsData = useCallback(async () => {
    try {
      setIsLoadingFriends(true);
      setIsLoadingRequests(true);

      const [friendsRes, pendingRes] = await Promise.all([
        friendshipsService.getFriends(),
        friendshipsService.getPendingRequests(),
      ]);

      if (!mountedRef.current) return;

      const friendsData = friendsRes.data?.data || [];
      const pendingData = pendingRes.data?.data || [];

      setFriendsList(friendsData);
      setPendingRequests(pendingData);
      setStats(prev => ({ ...prev, following: friendsData.length, followers: friendsData.length }));
    } catch (error) {
      console.error('Error loading friends:', error);
    } finally {
      if (mountedRef.current) {
        setIsLoadingFriends(false);
        setIsLoadingRequests(false);
      }
    }
  }, []);

  const fetchProfileData = useCallback(async () => {
    try {
      const statsRes = await dashboardService.getStats();
      if (!mountedRef.current) return;
      const data = statsRes.data;
      setStats(prev => ({
        ...prev,
        streak: data.currentStreak ?? prev.streak,
        totalXP: data.totalXP ?? prev.totalXP,
        totalWords: data.totalWords ?? prev.totalWords,
        masteredWords: data.masteredWords ?? prev.masteredWords,
        wordsDue: data.wordsDue ?? prev.wordsDue,
        wordsLearned: data.masteredWords ?? prev.wordsLearned,
      }));
    } catch (error) {
      console.error('Error fetching profile data:', error);
    }
  }, []);

  const fetchActivities = useCallback(async () => {
    try {
      const res = await gamesService.getRecentHistory();
      if (!mountedRef.current) return;
      const history = res.data?.data || res.data || [];
      const mapped = history.slice(0, 20).map((item, i) => ({
        id: item.id || `act-${i}`,
        icon: item.gameType === 'flashcard' ? '🃏' : item.gameType === 'quiz' ? '❓' : item.gameType === 'matching' ? '🔗' : item.gameType === 'typing' ? '⌨️' : item.gameType === 'listening' ? '🎧' : item.gameType === 'mixed' ? '🎲' : '📝',
        user: item.gameType || 'Game',
        action: `đạt ${item.score || 0} điểm`,
        time: item.playedAt ? new Date(item.playedAt).toLocaleDateString('vi-VN') : 'Vừa xong',
        cheered: false,
      }));
      setActivities(mapped);
    } catch {
      setActivities([]);
    }
  }, []);

  const computeAchievements = useCallback((currentStats, userData, currentGameStats, currentLeague) => {
    const streak = currentStats.streak || 0;
    const xp = currentStats.totalXP || 0;
    const words = currentStats.wordsLearned || 0;
    const gamesByType = currentGameStats.byType || {};
    const quizzesCompleted = (gamesByType['quiz'] || 0) + (gamesByType['mixed'] || 0);
    const totalGames = currentGameStats.totalGames || 0;
    const twinPuzzles = (gamesByType['matching'] || 0);

    const tier = currentLeague.tier;
    const isTopTier = tier === 'CAO_THU';
    const tierProgress = currentLeague.tierProgress || 0;

    return [
      { id: 1, icon: '🔥', title: 'Lửa Rừng', description: 'Đạt streak 30 ngày', progress: Math.min(100, (streak / 30) * 100), current: Math.min(streak, 30), target: 30, unlocked: streak >= 30 },
      { id: 2, icon: '🎯', title: 'Cao Nhân', description: 'Học 1000 từ vựng', progress: Math.min(100, (words / 1000) * 100), current: Math.min(words, 1000), target: 1000, unlocked: words >= 1000 },
      { id: 3, icon: '👑', title: 'Quán Quân', description: 'Đạt rank Cao Thủ trong giải đấu', progress: isTopTier ? 100 : Math.min(100, tierProgress), current: isTopTier ? 1 : currentLeague.weeklyExp, target: 1000, unlocked: isTopTier, progressLabel: isTopTier ? 'Cao Thủ' : `Hạng ${currentLeague.sub || 'III'} - ${tierProgress}%` },
      { id: 4, icon: '⚡', title: 'Siêu Tốc', description: 'Hoàn thành 100 bài quiz', progress: Math.min(100, (quizzesCompleted / 100) * 100), current: Math.min(quizzesCompleted, 100), target: 100, unlocked: quizzesCompleted >= 100 },
      { id: 5, icon: '📚', title: 'Mọt Sách', description: 'Hoàn thành 50 bài luyện tập', progress: Math.min(100, (totalGames / 50) * 100), current: Math.min(totalGames, 50), target: 50, unlocked: totalGames >= 50 },
      { id: 6, icon: '🤝', title: 'Đồng Đội', description: 'Hoàn thành 10 Twin Puzzles', progress: Math.min(100, (twinPuzzles / 10) * 100), current: Math.min(twinPuzzles, 10), target: 10, unlocked: twinPuzzles >= 10 },
    ];
  }, []);

  const fetchGameStats = useCallback(async () => {
    try {
      const res = await gamesService.getGameStats();
      if (!mountedRef.current) return;
      setGameStats(res.data);
    } catch {
      setGameStats({ totalGames: 0, byType: {} });
    }
  }, []);

  const fetchLeagueData = useCallback(async () => {
    try {
      const res = await rankedService.getMyRank();
      if (!mountedRef.current) return;
      const d = res.data;
      setLeagueData({ tier: d.tier, sub: d.sub, weeklyExp: d.weeklyExp, tierProgress: d.tierProgress });
    } catch {
      setLeagueData({ tier: null, sub: null, weeklyExp: 0, tierProgress: 0 });
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('vocabloop_token') || sessionStorage.getItem('vocabloop_token');
    if (!token) {
      navigate('/', { replace: true });
      return;
    }
    const init = async () => {
      await Promise.all([fetchProfileData(), loadFriendsData(), fetchActivities(), fetchGameStats(), fetchLeagueData()]);
    };
    init();
  }, [fetchProfileData, loadFriendsData, fetchActivities, fetchGameStats, fetchLeagueData, navigate]);

  useEffect(() => {
    setAchievements(computeAchievements(stats, user, gameStats, leagueData));
  }, [stats, user, gameStats, leagueData, computeAchievements]);

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) {
      setSearchError('Vui lòng nhập ID hoặc tên bạn bè');
      return;
    }
    setIsLoadingSearch(true);
    setSearchError('');
    setSearchResults([]);

    try {
      const res = await friendshipsService.searchUsers(searchQuery.trim());
      if (!mountedRef.current) return;
      const data = res.data?.data || [];
      setSearchResults(data);

      if (data.length === 0) {
        const numericQuery = parseInt(searchQuery.trim());
        if (!isNaN(numericQuery) && numericQuery === user?.id) {
          setSearchError(`Bạn không thể tìm kiếm chính mình (ID: ${user.id})`);
        } else {
          setSearchError(
            `Không tìm thấy người dùng với "${searchQuery}". ` +
            `Gợi ý: Tạo tài khoản mới trên máy khác để test kết bạn, ` +
            `hoặc thử tìm với ID của bạn bè (không phải ID của bạn).`
          );
        }
      } else {
        setSearchError('');
      }
    } catch (error) {
      console.error('Search error:', error);
      if (!mountedRef.current) return;
      if (error.response) {
        const status = error.response.status;
        if (status === 401) setSearchError('Phiên đăng nhập hết hạn, vui lòng đăng nhập lại');
        else if (status === 400) setSearchError('Định dạng tìm kiếm không hợp lệ');
        else setSearchError(`Không thể tìm kiếm (Mã lỗi: ${status})`);
      } else if (error.code === 'ERR_NETWORK') {
        setSearchError('Không thể kết nối đến server');
      } else {
        setSearchError('Đã xảy ra lỗi khi tìm kiếm');
      }
    } finally {
      if (mountedRef.current) setIsLoadingSearch(false);
    }
  }, [searchQuery, user?.id]);

  const handleSendRequest = useCallback(async (receiverId) => {
    setActionLoading(prev => ({ ...prev, [`send-${receiverId}`]: true }));
    try {
      const res = await friendshipsService.sendFriendRequest(receiverId);
      if (!mountedRef.current) return;
      if (res.data?.success) {
        setSearchResults(prev => prev.map(u =>
          u.id === receiverId ? { ...u, friendshipStatus: 'pending' } : u
        ));
      } else {
        alert(res.data?.message || 'Không thể gửi lời mời kết bạn');
      }
    } catch (error) {
      console.error('Send request error:', error);
      alert(error.response?.data?.message || 'Lỗi kết nối! Không thể gửi lời mời kết bạn.');
    } finally {
      if (mountedRef.current) {
        setActionLoading(prev => ({ ...prev, [`send-${receiverId}`]: false }));
      }
    }
  }, []);

  const handleAcceptRequest = useCallback(async (friendshipId) => {
    setActionLoading(prev => ({ ...prev, [`accept-${friendshipId}`]: true }));
    try {
      const res = await friendshipsService.acceptFriendRequest(friendshipId);
      if (!mountedRef.current) return;
      if (res.data?.success) {
        setPendingRequests(prev => prev.filter(r => r.friendshipId !== friendshipId));
        await loadFriendsData();
      } else {
        alert(res.data?.message || 'Không thể chấp nhận lời mời');
      }
    } catch (error) {
      console.error('Accept error:', error);
      alert(error.response?.data?.message || 'Lỗi kết nối! Không thể chấp nhận lời mời.');
    } finally {
      if (mountedRef.current) {
        setActionLoading(prev => ({ ...prev, [`accept-${friendshipId}`]: false }));
      }
    }
  }, [loadFriendsData]);

  const handleRejectRequest = useCallback(async (friendshipId) => {
    setActionLoading(prev => ({ ...prev, [`reject-${friendshipId}`]: true }));
    try {
      const res = await friendshipsService.rejectFriendRequest(friendshipId);
      if (!mountedRef.current) return;
      if (res.data?.success) {
        setPendingRequests(prev => prev.filter(r => r.friendshipId !== friendshipId));
      } else {
        alert(res.data?.message || 'Không thể từ chối lời mời');
      }
    } catch (error) {
      console.error('Reject error:', error);
      alert(error.response?.data?.message || 'Lỗi kết nối! Không thể từ chối lời mời.');
    } finally {
      if (mountedRef.current) {
        setActionLoading(prev => ({ ...prev, [`reject-${friendshipId}`]: false }));
      }
    }
  }, []);

  const handleRemoveFriend = useCallback(async (friendId) => {
    if (!confirm('Bạn có chắc muốn xóa bạn này?')) return;
    setActionLoading(prev => ({ ...prev, [`remove-${friendId}`]: true }));
    try {
      const res = await friendshipsService.removeFriend(friendId);
      if (!mountedRef.current) return;
      if (res.data?.success) {
        setFriendsList(prev => prev.filter(f => f.id !== friendId));
        setStats(prev => ({
          ...prev,
          following: Math.max(0, prev.following - 1),
          followers: Math.max(0, prev.followers - 1),
        }));
      } else {
        alert(res.data?.message || 'Không thể xóa bạn bè');
      }
    } catch (error) {
      console.error('Remove friend error:', error);
      alert(error.response?.data?.message || 'Lỗi kết nối! Không thể xóa bạn bè.');
    } finally {
      if (mountedRef.current) {
        setActionLoading(prev => ({ ...prev, [`remove-${friendId}`]: false }));
      }
    }
  }, []);

  const handleViewFriendProfile = useCallback(async (userId) => {
    setViewingProfile(userId);
    setIsProfileLoading(true);
    try {
      const userRes = await usersService.getUser(userId);
      if (!mountedRef.current) return;
      setFriendProfileData(userRes.data);
    } catch (error) {
      console.error('Load profile error:', error);
      alert(error.response?.data?.message || 'Không thể tải thông tin hồ sơ!');
    } finally {
      if (mountedRef.current) setIsProfileLoading(false);
    }
  }, []);

  const handleCheer = useCallback((activityId) => {
    setActivities(prev => prev.map(a =>
      a.id === activityId ? { ...a, cheered: !a.cheered } : a
    ));
  }, []);

  const handleUpdateUser = useCallback(async (updatedData) => {
    try {
      const res = await usersService.updateProfile(user.id, updatedData);
      const savedUser = res.data;
      updateUser(savedUser);
    } catch (error) {
      console.error('Error updating profile:', error);
      alert(error.response?.data?.message || 'Không thể lưu thay đổi');
    }
    setIsEditModalOpen(false);
  }, [user?.id, updateUser]);

  const computeTitles = useCallback((currentStats, currentGameStats, currentLeague, currentAchievements) => {
    const unlockedCount = currentAchievements.filter(a => a.unlocked).length;
    const level = user?.level || 1;
    const totalGames = currentGameStats.totalGames || 0;
    const streak = currentStats.streak || 0;
    const wordsLearned = currentStats.wordsLearned || 0;
    const tier = currentLeague.tier;
    const tierLabel = tier === 'CAO_THU' ? 'Cao Thủ' : tier === 'HUYEN_THOAI' ? 'Huyền Thoại' : tier === 'THE_GIOI' ? 'Thế Giới' : tier === 'CHUYEN_NGHIEP' ? 'Chuyên Nghiệp' : 'Tập Sự';
    const titles = [
      { id: 1, icon: '🌱', name: 'Người Mới', description: 'Bắt đầu hành trình', unlocked: true, condition: 'Khởi đầu' },
      { id: 2, icon: '📖', name: 'Học Viên Chăm Chỉ', description: 'Đạt level 5', unlocked: level >= 5, condition: `Level ${level}/5` },
      { id: 3, icon: '🔥', name: 'Rồng Lửa', description: 'Streak 7 ngày', unlocked: streak >= 7, condition: `${streak}/7 ngày` },
      { id: 4, icon: '⚔️', name: 'Chiến Binh', description: 'Chơi 20 game', unlocked: totalGames >= 20, condition: `${totalGames}/20 game` },
      { id: 5, icon: '🎓', name: 'Học Giả', description: 'Thuộc 500 từ', unlocked: wordsLearned >= 500, condition: `${wordsLearned}/500 từ` },
      { id: 6, icon: '🏅', name: 'Nhà Vô Địch', description: 'Mở khóa 3 thành tích', unlocked: unlockedCount >= 3, condition: `${unlockedCount}/3` },
      { id: 7, icon: '👑', name: 'Huyền Thoại', description: 'Đạt rank Huyền Thoại', unlocked: tier === 'HUYEN_THOAI' || tier === 'CAO_THU', condition: tierLabel },
      { id: 8, icon: '💎', name: 'Bất Diệt', description: 'Mở khóa 6 thành tích', unlocked: unlockedCount >= 6, condition: `${unlockedCount}/6` },
    ];
    return titles;
  }, [user?.level]);

  const getFriendActionButton = useCallback((userResult) => {
    const status = userResult.friendshipStatus;
    const isLoading = actionLoading[`send-${userResult.id}`];

    if (status === 'accepted') {
      return <button className="action-btn accepted" disabled>Bạn bè</button>;
    } else if (status === 'pending') {
      return <button className="action-btn pending" disabled>Đã gửi lời mời</button>;
    }
    return (
      <button
        className="action-btn send-request"
        onClick={() => handleSendRequest(userResult.id)}
        disabled={isLoading}
      >
        {isLoading ? '...' : 'Kết bạn'}
      </button>
    );
  }, [actionLoading, handleSendRequest]);

  return (
    <div className="profile-dashboard">
      <div className="profile-left">
        <motion.div
          className="profile-card"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="profile-avatar-section">
            <div className="avatar-ring-animated">
              <img src={user?.avatar || mascotIdle} alt="Avatar" className="avatar-img" />
              <div className="level-badge-animated">Lv.{user?.level || 1}</div>
            </div>
            <h2 className="profile-name">{user?.username || 'User'}</h2>
            <p className="profile-title">{user?.title || 'Người mới bắt đầu'}</p>
            <p className="profile-joined">
              Tham gia: {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('vi-VN') : 'N/A'}
            </p>
          </div>

          <div className="user-id-card">
            <div className="id-info">
              <span className="id-label">ID:</span>
              <span className="id-value">{user?.friendId || user?.id || 'N/A'}</span>
            </div>
            <button
              className="copy-id-btn"
              onClick={() => {
                navigator.clipboard.writeText(user?.friendId || user?.id?.toString() || '');
              }}
            >
              Copy ID
            </button>
          </div>

          <div className="social-stats">
            <div className="social-stat">
              <span className="stat-number">{stats.following}</span>
              <span className="stat-text">Đang theo dõi</span>
            </div>
            <div className="social-divider"></div>
            <div className="social-stat">
              <span className="stat-number">{stats.followers}</span>
              <span className="stat-text">Người theo dõi</span>
            </div>
          </div>

          <div className="profile-actions">
            <button className="edit-profile-btn" onClick={() => setIsEditModalOpen(true)}>
              Chỉnh sửa hồ sơ
            </button>
          </div>
        </motion.div>

        <motion.div
          className="friends-card"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <h3 className="card-title">Bạn bè ({friendsList.length})</h3>

          <div className="friend-tabs">
            <button
              className={`friend-tab ${activeFriendTab === 'friends' ? 'active' : ''}`}
              onClick={() => setActiveFriendTab('friends')}
            >
              Bạn bè
            </button>
            <button
              className={`friend-tab ${activeFriendTab === 'search' ? 'active' : ''}`}
              onClick={() => setActiveFriendTab('search')}
            >
              Tìm kiếm
            </button>
            <button
              className={`friend-tab ${activeFriendTab === 'requests' ? 'active' : ''}`}
              onClick={() => setActiveFriendTab('requests')}
            >
              Lời mời {pendingRequests.length > 0 && <span className="request-badge">{pendingRequests.length}</span>}
            </button>
          </div>

          {activeFriendTab === 'friends' && (
            <div className="friend-tab-content">
              {isLoadingFriends ? (
                <div className="loading-state">Đang tải bạn bè...</div>
              ) : friendsList.length > 0 ? (
                <div className="friends-list">
                  {friendsList.map(friend => (
                    <div key={friend.id} className="friend-item">
                      <div
                        className="friend-avatar-wrapper"
                        onClick={() => handleViewFriendProfile(friend.id)}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="friend-avatar">
                          {friend.username?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <span className="online-dot offline"></span>
                      </div>
                      <div className="friend-info">
                        <strong>{friend.username}</strong>
                        <span className="friend-status">ID: {friend.friendId || 'N/A'}</span>
                      </div>
                      <button
                        className="remove-friend-btn"
                        onClick={() => handleRemoveFriend(friend.id)}
                        disabled={actionLoading[`remove-${friend.id}`]}
                      >
                        {actionLoading[`remove-${friend.id}`] ? '...' : 'X'}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <p>Chưa có bạn bè</p>
                  <button
                    className="switch-tab-btn"
                    onClick={() => setActiveFriendTab('search')}
                  >
                    Tìm bạn bè ngay
                  </button>
                </div>
              )}
            </div>
          )}

          {activeFriendTab === 'search' && (
            <div className="friend-tab-content">
              <div className="search-box">
                <input
                  type="text"
                  placeholder="Nhập ID hoặc tên bạn bè..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchError('');
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
                <button
                  className="search-btn"
                  onClick={handleSearch}
                  disabled={isLoadingSearch}
                >
                  {isLoadingSearch ? '...' : 'Tìm'}
                </button>
              </div>

              {searchError && <div className="error-message">{searchError}</div>}

              {searchResults.length > 0 && (
                <div className="search-results">
                  {searchResults.map(userResult => (
                    <div key={userResult.id} className="search-result-item">
                      <div
                        className="result-avatar"
                        onClick={() => handleViewFriendProfile(userResult.id)}
                        style={{ cursor: 'pointer' }}
                      >
                        {userResult.username?.charAt(0).toUpperCase() || 'U'}
                      </div>
                      <div className="result-info">
                        <strong>{userResult.username}</strong>
                        <span>ID: {userResult.friendId || userResult.id}</span>
                      </div>
                      {getFriendActionButton(userResult)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeFriendTab === 'requests' && (
            <div className="friend-tab-content">
              {isLoadingRequests ? (
                <div className="loading-state">Đang tải lời mời...</div>
              ) : pendingRequests.length > 0 ? (
                <div className="pending-requests">
                  {pendingRequests.map(request => (
                    <div key={request.friendshipId} className="request-item">
                      <div
                        className="request-avatar"
                        onClick={() => handleViewFriendProfile(request.id)}
                        style={{ cursor: 'pointer' }}
                      >
                        {request.username?.charAt(0).toUpperCase() || 'U'}
                      </div>
                      <div className="request-info">
                        <strong>{request.username || 'Unknown'}</strong>
                        <span>Đã gửi lời mời kết bạn</span>
                      </div>
                      <div className="request-actions">
                        <button
                          className="accept-btn"
                          onClick={() => handleAcceptRequest(request.friendshipId)}
                          disabled={actionLoading[`accept-${request.friendshipId}`]}
                        >
                          {actionLoading[`accept-${request.friendshipId}`] ? '...' : 'C'}
                        </button>
                        <button
                          className="reject-btn"
                          onClick={() => handleRejectRequest(request.friendshipId)}
                          disabled={actionLoading[`reject-${request.friendshipId}`]}
                        >
                          {actionLoading[`reject-${request.friendshipId}`] ? '...' : 'X'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <p>Không có lời mời nào</p>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>

      <div className="profile-right">
        <motion.div
          className="stats-section"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h3 className="section-title">Thống kê học tập</h3>
          <div className="stats-grid">
            <StatCard icon="🔥" value={stats.streak} label="Ngày Streak" color="#f97316" />
            <StatCard icon="⭐" value={stats.totalXP} label="Tổng XP" color="#f59e0b" />
            <StatCard icon="🏆" value={leagueData.tier ? (leagueData.tier === 'CAO_THU' ? 'Cao Thủ' : leagueData.tier === 'HUYEN_THOAI' ? 'Huyền Thoại' : leagueData.tier === 'THE_GIOI' ? 'Thế Giới' : leagueData.tier === 'CHUYEN_NGHIEP' ? 'Chuyên Nghiệp' : 'Tập Sự') : 'Chưa xác định'} label="Giải đấu" color="#8b5cf6" />
            <StatCard icon="🥇" value={gameStats.totalGames} label="Lượt chơi" color="#10b981" />
            <StatCard icon="📚" value={stats.totalWords} label="Từ vựng" color="#06b6d4" />
            <StatCard icon="💎" value={stats.wordsLearned} label="Đã thuộc" color="#ec4899" />
          </div>
        </motion.div>

        <motion.div
          className="titles-section"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
        >
          <h3 className="section-title">Danh hiệu</h3>
          <div className="titles-grid">
            {computeTitles(stats, gameStats, leagueData, achievements).map((t, i) => (
              <motion.div
                key={t.id}
                className={`title-card ${t.unlocked ? 'title-unlocked' : 'title-locked'}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                whileHover={{ y: -4 }}
              >
                <div className="title-icon">{t.unlocked ? t.icon : '🔒'}</div>
                <div className="title-info">
                  <span className="title-name">{t.name}</span>
                  <span className="title-desc">{t.description}</span>
                </div>
                {t.unlocked && <div className="title-active-badge">ĐANG CÓ</div>}
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          className="achievements-section"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <h3 className="section-title">Thành tích</h3>
          <div className="achievements-grid">
            {achievements.map((achievement, index) => (
              <AchievementCard key={achievement.id} {...achievement} index={index} />
            ))}
          </div>
        </motion.div>

        <motion.div
          className="activity-section"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <h3 className="section-title">Hoạt động bạn bè</h3>
          <div className="activity-feed">
            <AnimatePresence>
              {activities.map((activity, index) => (
                <motion.div
                  key={activity.id}
                  className="activity-item"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <span className="activity-icon">{activity.icon}</span>
                  <div className="activity-content">
                    <p><strong>{activity.user}</strong> {activity.action}</p>
                    <span className="activity-time">{activity.time}</span>
                  </div>
                  <button
                    className={`cheer-btn ${activity.cheered ? 'cheered' : ''}`}
                    onClick={() => handleCheer(activity.id)}
                  >
                    {activity.cheered ? '🎉' : '👏'}
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      <UserProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        user={user}
        onUpdate={handleUpdateUser}
      />

      <AnimatePresence>
        {viewingProfile && (
          <motion.div
            className="friend-profile-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setViewingProfile(null)}
          >
            <motion.div
              className="friend-profile-modal"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="close-profile-btn"
                onClick={() => setViewingProfile(null)}
              >
                X
              </button>

              {isProfileLoading ? (
                <div className="profile-loading">
                  <div className="spinner"></div>
                  <p>Đang tải hồ sơ...</p>
                </div>
              ) : friendProfileData ? (
                <div className="friend-profile-content">
                  <div className="friend-profile-header">
                    <div className="friend-profile-avatar">
                      {friendProfileData.username?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <h2>{friendProfileData.username}</h2>
                    <p className="friend-profile-id">ID: {friendProfileData.friendId || friendProfileData.id}</p>
                    <p className="friend-profile-level">Level {friendProfileData.level || 1} - {friendProfileData.learningLevel || 'Chưa xác định'}</p>
                  </div>

                  <div className="friend-profile-stats">
                    <div className="mini-stat">
                      <span className="mini-stat-icon">🔥</span>
                      <span className="mini-stat-value">{friendProfileData.streak || 0}</span>
                      <span className="mini-stat-label">Streak</span>
                    </div>
                    <div className="mini-stat">
                      <span className="mini-stat-icon">⭐</span>
                      <span className="mini-stat-value">{friendProfileData.totalXP || 0}</span>
                      <span className="mini-stat-label">XP</span>
                    </div>
                    <div className="mini-stat">
                      <span className="mini-stat-icon">📚</span>
                      <span className="mini-stat-value">{friendProfileData.wordsLearned || 0}</span>
                      <span className="mini-stat-label">Từ vựng</span>
                    </div>
                  </div>

                  <div className="friend-profile-actions">
                    <button
                      className="invite-arena-btn"
                      onClick={() => {
                        setViewingProfile(null);
                        navigate('/study-together');
                      }}
                    >
                      Mời vào Arena
                    </button>
                    <button
                      className="unfriend-btn"
                      onClick={async () => {
                        await handleRemoveFriend(friendProfileData.id);
                        setViewingProfile(null);
                      }}
                    >
                      Hủy kết bạn
                    </button>
                  </div>
                </div>
              ) : (
                <div className="profile-error">
                  <p>Không thể tải hồ sơ</p>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const StatCard = ({ icon, value, label, color }) => (
  <motion.div
    className="stat-card"
    whileHover={{ y: -5, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}
  >
    <div className="stat-icon" style={{ fontSize: '2.5rem' }}>{icon}</div>
    <div className="stat-value" style={{ color }}>{typeof value === 'number' ? value.toLocaleString() : value}</div>
    <div className="stat-label">{label}</div>
  </motion.div>
);

const AchievementCard = ({ icon, title, description, progress, current, target, unlocked, index, progressLabel }) => (
  <motion.div
    className={`achievement-card ${unlocked ? 'unlocked' : 'locked'}`}
    initial={{ opacity: 0, scale: 0.8 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ delay: index * 0.1 }}
    whileHover={{ y: -6, scale: 1.02 }}
    layout
  >
    <div className="achievement-icon-wrapper">
      <motion.div
        className={`achievement-icon ${unlocked ? 'icon-unlocked' : 'icon-locked'}`}
        animate={unlocked ? {
          scale: [1, 1.15, 1],
          rotate: [0, -5, 5, 0],
        } : {}}
        transition={{ duration: 0.5, ease: 'easeInOut' }}
      >
        {unlocked ? icon : '🔒'}
      </motion.div>
      {unlocked && <motion.div className="achievement-glow"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0.3, 0.7, 0.3] }}
        transition={{ duration: 2, repeat: Infinity }}
      />}
    </div>
    <h4 className="achievement-title">{title}</h4>
    <p className="achievement-description">{description}</p>
    <div className="achievement-progress-track">
      <motion.div
        className="achievement-progress-fill"
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(progress, 100)}%` }}
        transition={{ duration: 0.8, delay: index * 0.1, ease: 'easeOut' }}
      />
    </div>
    <div className="achievement-meta">
      <span className="achievement-count">{progressLabel || `${current}/${target}`}</span>
      {unlocked && (
        <motion.span
          className="unlocked-badge"
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.3, 1] }}
          transition={{ duration: 0.4 }}
        >
          ✓ ĐẠT
        </motion.span>
      )}
    </div>
  </motion.div>
);

export default ProfileDashboard;
