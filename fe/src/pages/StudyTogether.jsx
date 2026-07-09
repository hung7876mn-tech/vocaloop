import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { gameLobbySocket } from '../services/gameLobbySocket';
import { collaborativeSocket } from '../services/collaborativeSocket';
import { friendshipsService, gamesService, API_BASE_URL } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import './StudyTogether.css';

export default function StudyTogether() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('arena');
  
  // Lobby State
  const [lobbyState, setLobbyState] = useState('idle'); // idle, waiting, invited, in_game
  const [currentLobby, setCurrentLobby] = useState(null);
  const [waitingTime, setWaitingTime] = useState(0);
  const [incomingInvite, setIncomingInvite] = useState(null); // { lobbyId, hostId }
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [friendToInvite, setFriendToInvite] = useState(null);
  const currentLobbyRef = useRef(null);

  // Friends Tab State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [friendsList, setFriendsList] = useState([]);
  const [isLoadingSearch, setIsLoadingSearch] = useState(false);
  const [isLoadingFriends, setIsLoadingFriends] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searchValidationError, setSearchValidationError] = useState('');
  const [actionLoading, setActionLoading] = useState({});
  const [friendCount, setFriendCount] = useState(0);

  // Profile Modal State
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  // Stats (from real API)
  const [stats, setStats] = useState({
    gamesPlayed: 0,
    winStreak: 0,
    coinsEarned: 0,
    friendsOnline: 0,
  });

  // Update ref when currentLobby changes
  useEffect(() => {
    currentLobbyRef.current = currentLobby;
  }, [currentLobby]);

  // Connect WebSocket on mount
  useEffect(() => {
    if (user?.id) {
      gameLobbySocket.connect(user.id);
      collaborativeSocket.connect(user.id);
      loadFriendsData();
      loadStats();
    }
  }, [user?.id]);

  // Lobby Event Listeners
  useEffect(() => {
    if (!gameLobbySocket.isConnected()) return;

    // When lobby is created
    const handleLobbyCreated = (data) => {
      setCurrentLobby(data.lobby);
      setLobbyState('waiting');
      // Now invite the friend if we have one stored
      if (friendToInvite) {
        gameLobbySocket.inviteFriend(data.lobby.id, friendToInvite);
        setFriendToInvite(null);
      }
    };

    // When invited to a lobby
    const handleLobbyInvited = (data) => {
      setIncomingInvite(data);
      setInviteModalOpen(true);
    };

    // When invite is accepted
    const handleInviteAccepted = (data) => {
      // Start the game
      if (currentLobbyRef.current) {
        gameLobbySocket.startGame(currentLobbyRef.current.id);
      }
    };

    // When invite is rejected
    const handleInviteRejected = (data) => {
      alert('Your friend rejected the invite!');
      setLobbyState('idle');
      setCurrentLobby(null);
    };

    // When lobby is cancelled
    const handleLobbyCancelled = (data) => {
      setLobbyState('idle');
      setCurrentLobby(null);
    };

    // When game starts
    const handleGameStarted = (data) => {
      navigate(`/study-together/game/${data.sessionId}`, {
        state: {
          sessionId: data.sessionId,
          roomCode: data.roomCode,
          opponent: data.opponent,
          youArePlayer: data.youArePlayer,
        },
      });
    };

    gameLobbySocket.on('lobby_created', handleLobbyCreated);
    gameLobbySocket.on('lobby_invited', handleLobbyInvited);
    gameLobbySocket.on('invite_accepted', handleInviteAccepted);
    gameLobbySocket.on('invite_rejected', handleInviteRejected);
    gameLobbySocket.on('lobby_cancelled', handleLobbyCancelled);
    gameLobbySocket.on('game_started', handleGameStarted);

    return () => {
      gameLobbySocket.off('lobby_created', handleLobbyCreated);
      gameLobbySocket.off('lobby_invited', handleLobbyInvited);
      gameLobbySocket.off('invite_accepted', handleInviteAccepted);
      gameLobbySocket.off('invite_rejected', handleInviteRejected);
      gameLobbySocket.off('lobby_cancelled', handleLobbyCancelled);
      gameLobbySocket.off('game_started', handleGameStarted);
    };
  }, [navigate, friendToInvite]);

  // Waiting Timer
  useEffect(() => {
    let interval;
    if (lobbyState === 'waiting') {
      interval = setInterval(() => setWaitingTime(prev => prev + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [lobbyState]);

  // Load friends data
  const loadFriendsData = async () => {
    try {
      setIsLoadingFriends(true);
      const [friendsRes, countRes] = await Promise.all([
        friendshipsService.getFriends(),
        friendshipsService.getFriendCount(),
      ]);
      setFriendsList(friendsRes.data.data || []);
      setFriendCount(countRes.data.data.count || 0);
    } catch (error) {
      console.error('Failed to load friends:', error);
    } finally {
      setIsLoadingFriends(false);
    }
  };

  // Load stats
  const loadStats = async () => {
    try {
      const [gameStatsRes] = await Promise.all([
        gamesService.getGameStats().catch(() => ({ data: { totalGames: 0 } })),
      ]);
      const totalGames = gameStatsRes.data?.totalGames || 0;
      setStats({
        gamesPlayed: totalGames,
        winStreak: 0,
        coinsEarned: user?.coins || 0,
        friendsOnline: friendCount,
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  // Create Lobby and Invite Friend
  const handleInviteFriend = async (friendId) => {
    if (!user?.learningLevel) {
      alert('Vui lòng hoàn thành onboarding!');
      return;
    }

    // Store friend to invite after lobby creation
    setFriendToInvite(friendId);
    // First create the lobby
    gameLobbySocket.createLobby(user.id);
  };

  // Accept Invite
  const handleAcceptInvite = () => {
    gameLobbySocket.acceptInvite(incomingInvite.lobbyId, user.id);
    setInviteModalOpen(false);
    setIncomingInvite(null);
  };

  // Reject Invite
  const handleRejectInvite = () => {
    gameLobbySocket.rejectInvite(incomingInvite.lobbyId, user.id);
    setInviteModalOpen(false);
    setIncomingInvite(null);
  };

  // Cancel Lobby
  const handleCancelLobby = () => {
    if (currentLobby) {
      gameLobbySocket.cancelLobby(currentLobby.id, user.id);
    }
    setLobbyState('idle');
    setCurrentLobby(null);
    setWaitingTime(0);
  };

  // Search Users
  const handleSearch = async () => {
    setSearchValidationError('');
    setSearchError('');

    if (!searchQuery.trim()) {
      setSearchValidationError('Vui lòng nhập ID hoặc tên bạn bè!');
      return;
    }

    try {
      setIsLoadingSearch(true);
      const response = await friendshipsService.searchUsers(searchQuery.trim());
      setSearchResults(response.data.data || []);
      if (response.data.data.length === 0) {
        setSearchError('Không tìm thấy học viên có tên hoặc ID này trong hệ thống Học chung.');
      }
    } catch (error) {
      console.error('Search failed:', error);
      setSearchError(error.response?.data?.message || 'Kết nối đến máy chủ không gian học chung thất bại, vui lòng thử lại sau!');
    } finally {
      setIsLoadingSearch(false);
    }
  };

  // Send Friend Request
  const handleSendRequest = async (receiverId) => {
    try {
      setActionLoading(prev => ({ ...prev, [receiverId]: true }));
      await friendshipsService.sendFriendRequest(receiverId);
      
      setSearchResults(prev =>
        prev.map(u =>
          u.id === receiverId ? { ...u, friendshipStatus: 'pending' } : u
        )
      );
    } catch (error) {
      alert(error.response?.data?.message || 'Không thể gửi lời mời kết bạn!');
    } finally {
      setActionLoading(prev => ({ ...prev, [receiverId]: false }));
    }
  };

  // Remove Friend
  const handleRemoveFriend = async (friendId) => {
    if (!confirm('Bạn có chắc muốn xóa bạn bè này?')) return;

    try {
      setActionLoading(prev => ({ ...prev, [`remove-${friendId}`]: true }));
      await friendshipsService.removeFriend(friendId);
      await loadFriendsData();
    } catch (error) {
      alert(error.response?.data?.message || 'Không thể xóa bạn bè!');
    } finally {
      setActionLoading(prev => ({ ...prev, [`remove-${friendId}`]: false }));
    }
  };

  // View Profile
  const handleViewProfile = async (userId) => {
    try {
      setIsProfileLoading(true);
      const token = localStorage.getItem('vocabloop_token') || sessionStorage.getItem('vocabloop_token');
      if (!token) {
        alert('Vui lòng đăng nhập lại');
        setIsProfileLoading(false);
        return;
      }

      const response = await fetch(`/users/${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) throw new Error('Failed to fetch profile');
      
      const userData = await response.json();
      setSelectedProfile(userData);
    } catch (error) {
      console.error('Failed to load profile:', error);
      alert('Không thể tải thông tin hồ sơ!');
    } finally {
      setIsProfileLoading(false);
    }
  };

  // Copy Friend ID
  const handleCopyId = async (friendId) => {
    try {
      await navigator.clipboard.writeText(friendId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  // Format time
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get action button for search result
  const getActionButton = (userResult) => {
    const isLoading = actionLoading[userResult.id];
    const status = userResult.friendshipStatus;

    if (isLoading) {
      return (
        <button className="sta-friend-btn sta-btn-loading" disabled>
          <span className="sta-spinner-small"></span>
        </button>
      );
    }

    if (status === 'accepted') {
      return (
        <button className="sta-friend-btn sta-btn-friends" disabled>
          ✓ Bạn bè
        </button>
      );
    }

    if (status === 'pending') {
      return (
        <button className="sta-friend-btn sta-btn-pending" disabled>
          ⏳ Đã gửi
        </button>
      );
    }

    return (
      <button
        className="sta-friend-btn sta-btn-add"
        onClick={() => handleSendRequest(userResult.id)}
      >
        ➕ Kết bạn
      </button>
    );
  };

  return (
    <div className="study-together-arena">
      {/* EPIC HERO SECTION */}
      <motion.div 
        className="sta-hero"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="sta-hero-bg">
          <div className="sta-hero-glow sta-glow-1"></div>
          <div className="sta-hero-glow sta-glow-2"></div>
          <div className="sta-hero-glow sta-glow-3"></div>
        </div>
        
        <div className="sta-hero-content">
          <motion.div
            initial={{ y: -30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6 }}
          >
            <div className="sta-badge">🔥 ĐÔI BẠN CÙNG TIẾN</div>
            <h1>Learning Arena</h1>
            <p className="sta-tagline">
              Hợp tác. Học tập. Chinh phục.
              <br />
              <span className="sta-highlight">Cùng nhau tiến xa hơn!</span>
            </p>
          </motion.div>

          {/* Quick Stats */}
          <motion.div 
            className="sta-stats"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.6 }}
          >
            <div className="sta-stat-item">
              <div className="sta-stat-icon">🎮</div>
              <div className="sta-stat-value">{stats.gamesPlayed}</div>
              <div className="sta-stat-label">Games Played</div>
            </div>
            <div className="sta-stat-item">
              <div className="sta-stat-icon">🔥</div>
              <div className="sta-stat-value">{stats.winStreak}</div>
              <div className="sta-stat-label">Win Streak</div>
            </div>
            <div className="sta-stat-item">
              <div className="sta-stat-icon">🏆</div>
              <div className="sta-stat-value">{stats.coinsEarned}</div>
              <div className="sta-stat-label">Coins Earned</div>
            </div>
            <div className="sta-stat-item">
              <div className="sta-stat-icon">👥</div>
              <div className="sta-stat-value">{friendCount}</div>
              <div className="sta-stat-label">Friends</div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* NAVIGATION TABS */}
      <div className="sta-tabs">
        <button 
          className={`sta-tab ${activeTab === 'arena' ? 'active' : ''}`}
          onClick={() => setActiveTab('arena')}
        >
          <span className="sta-tab-icon">⚡</span>
          <span className="sta-tab-text">Play Arena</span>
        </button>
        <button 
          className={`sta-tab ${activeTab === 'friends' ? 'active' : ''}`}
          onClick={() => setActiveTab('friends')}
        >
          <span className="sta-tab-icon">👥</span>
          <span className="sta-tab-text">Friends</span>
          {friendCount > 0 && <span className="sta-tab-badge">{friendCount}</span>}
        </button>
        <button 
          className={`sta-tab ${activeTab === 'reviews' ? 'active' : ''}`}
          onClick={() => setActiveTab('reviews')}
        >
          <span className="sta-tab-icon">📝</span>
          <span className="sta-tab-text">Reviews</span>
        </button>
      </div>

      {/* CONTENT */}
      <AnimatePresence mode="wait">
        
        {/* ARENA TAB */}
        {activeTab === 'arena' && (
          <motion.div
            key="arena"
            className="sta-content"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            {/* MAIN GAME CARD */}
            <div className="sta-game-showcase">
              <div className="sta-game-card">
                <div className="sta-game-visual">
                  <div className="sta-game-icon">🧩</div>
                  <div className="sta-game-particles">
                    <div className="sta-particle sta-p1"></div>
                    <div className="sta-particle sta-p2"></div>
                    <div className="sta-particle sta-p3"></div>
                    <div className="sta-particle sta-p4"></div>
                  </div>
                </div>
                
                <div className="sta-game-info">
                  <h2>Mảnh Ghép Song Sinh</h2>
                  <p className="sta-game-desc">
                    Hai người chơi. Hai nửa mảnh ghép. 
                    <br />
                    <strong className="sta-game-highlight">Cùng hợp tác để hoàn thành bức tranh!</strong>
                  </p>
                  
                  <div className="sta-game-features">
                    <div className="sta-feature">
                      <span className="sta-feature-icon">🤝</span>
                      <span>Cooperative</span>
                    </div>
                    <div className="sta-feature">
                      <span className="sta-feature-icon">⚡</span>
                      <span>Real-time</span>
                    </div>
                    <div className="sta-feature">
                      <span className="sta-feature-icon">🎁</span>
                      <span>+40 Coins</span>
                    </div>
                  </div>
                </div>

                <div className="sta-game-action">
                  {lobbyState === 'idle' ? (
                    <div className="sta-friends-list-invite">
                      <h3 style={{ color: '#fff', marginBottom: '1rem' }}>Invite a Friend to Play:</h3>
                      {friendsList.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          {friendsList.map(friend => (
                            <div 
                              key={friend.id} 
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '0.75rem',
                                background: 'rgba(255,255,255,0.05)',
                                borderRadius: '0.5rem',
                              }}
                            >
                              <div>
                                <strong style={{ color: '#fff' }}>{friend.username}</strong>
                                <div style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.6)' }}>
                                  {friend.learningLevel || 'Level Unknown'}
                                </div>
                              </div>
                              <button
                                style={{
                                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                  color: '#fff',
                                  padding: '0.5rem 1rem',
                                  border: 'none',
                                  borderRadius: '0.5rem',
                                  cursor: 'pointer',
                                }}
                                onClick={() => handleInviteFriend(friend.id)}
                              >
                                🎮 Invite
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p style={{ color: 'rgba(255,255,255,0.7)' }}>No friends yet! Go to Friends tab to add some!</p>
                      )}
                    </div>
                  ) : (
                    <div className="sta-searching-state">
                      <div className="sta-searching-ring">
                        <div className="sta-ring-1"></div>
                        <div className="sta-ring-2"></div>
                        <div className="sta-ring-3"></div>
                      </div>
                      <h3>Đang chờ bạn của bạn chấp nhận vào trận...</h3>
                      <div className="sta-timer">{formatTime(waitingTime)}</div>
                      <button 
                        className="sta-cancel-search"
                        onClick={handleCancelLobby}
                      >
                        Hủy
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* HOW IT WORKS */}
            <div className="sta-section">
              <h3 className="sta-section-title">Cách Chơi</h3>
              <div className="sta-steps-visual">
                <motion.div className="sta-step-card" whileHover={{ y: -10 }}>
                  <div className="sta-step-number">1</div>
                  <div className="sta-step-icon">🎮</div>
                  <h4>Invite Friend</h4>
                  <p>Mời bạn bè vào phòng chờ</p>
                </motion.div>
                
                <div className="sta-step-connector"></div>
                
                <motion.div className="sta-step-card" whileHover={{ y: -10 }}>
                  <div className="sta-step-number">2</div>
                  <div className="sta-step-icon">🧩</div>
                  <h4>Cùng Giải Đố</h4>
                  <p>Mỗi người 1 nửa, hợp tác ghép hình</p>
                </motion.div>
                
                <div className="sta-step-connector"></div>
                
                <motion.div className="sta-step-card" whileHover={{ y: -10 }}>
                  <div className="sta-step-number">3</div>
                  <div className="sta-step-icon">🎁</div>
                  <h4>Nhận Thưởng</h4>
                  <p>Càng nhanh càng nhiều coins!</p>
                </motion.div>
              </div>
            </div>
          </motion.div>
        )}

        {/* FRIENDS TAB - FULL LOGIC */}
        {activeTab === 'friends' && (
          <motion.div
            key="friends"
            className="sta-content"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="sta-friends-simplified">
              <div className="sta-friends-icon">👥</div>
              <h2>Quản Lý Bạn Bè</h2>
              <p>Tìm kiếm, kết nối và quản lý bạn bè tại trang Hồ sơ cá nhân</p>
              
              <div className="sta-friends-count-card">
                <div className="count-number">{friendCount}</div>
                <div className="count-label">Bạn bè kết nối</div>
              </div>

              <motion.button
                className="sta-go-to-profile-btn"
                onClick={() => navigate('/profile')}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="btn-icon">📋</span>
                <span>
                  <strong>ĐẾN TRANG HỒ SƠ</strong>
                  <span>Quản lý bạn bè, xem lời mời kết bạn</span>
                </span>
              </motion.button>

              <div className="sta-friends-features">
                <div className="feature-item">
                  <span className="feature-icon">🔍</span>
                  <span>Tìm kiếm bạn bè theo ID/Tên</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">📨</span>
                  <span>Xem và duyệt lời mời kết bạn</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">👤</span>
                  <span>Xem hồ sơ bạn bè chi tiết</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">🎮</span>
                  <span>Mời bạn bè vào Arena</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* REVIEWS TAB */}
        {activeTab === 'reviews' && (
          <motion.div
            key="reviews"
            className="sta-content"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="sta-reviews-header">
              <h2>Chợ Sửa Lỗi</h2>
              <p>Đăng bài viết, cộng đồng giúp sửa. Kiếm coins!</p>
              <button
                className="sta-post-btn"
                onClick={() => alert('Tính năng đang phát triển. Bạn có thể dùng Ponyo AI Coach để luyện viết ngay!')}
              >➕ Đăng Bài Mới</button>
            </div>

            <div className="sta-reviews-empty">
              <div className="sta-empty-icon">📝</div>
              <h3>Chưa có bài viết nào</h3>
              <p>Hãy dùng Ponyo AI Coach để luyện viết và sửa lỗi ngay bây giờ!</p>
            </div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* INCOMING INVITE MODAL */}
      <AnimatePresence>
        {inviteModalOpen && incomingInvite && (
          <motion.div
            className="sta-profile-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInviteModalOpen(false)}
          >
            <motion.div
              className="sta-profile-modal"
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2 style={{ color: '#fff', marginBottom: '1rem' }}>🎮 Game Invite!</h2>
              <p style={{ color: 'rgba(255,255,255,0.8)', marginBottom: '2rem' }}>
                Your friend wants to play Mảnh Ghép Song Sinh with you!
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <button
                  style={{
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: '#fff',
                    padding: '0.75rem 2rem',
                    border: 'none',
                    borderRadius: '0.5rem',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: 'bold',
                  }}
                  onClick={handleAcceptInvite}
                >
                  ✓ Accept
                </button>
                <button
                  style={{
                    background: 'rgba(255,255,255,0.1)',
                    color: '#fff',
                    padding: '0.75rem 2rem',
                    border: 'none',
                    borderRadius: '0.5rem',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: 'bold',
                  }}
                  onClick={handleRejectInvite}
                >
                  ✗ Reject
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PROFILE MODAL */}
      <AnimatePresence>
        {selectedProfile && (
          <motion.div
            className="sta-profile-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProfile(null)}
          >
            <motion.div
              className="sta-profile-modal"
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              {isProfileLoading ? (
                <div className="sta-profile-loading">
                  <div className="sta-spinner-large"></div>
                  <p>Đang tải hồ sơ...</p>
                </div>
              ) : (
                <>
                  <button
                    className="sta-profile-close"
                    onClick={() => setSelectedProfile(null)}
                  >
                    ✕
                  </button>

                  <div className="sta-profile-header">
                    <img
                      src={selectedProfile.avatar || '/default-avatar.png'}
                      alt={selectedProfile.username}
                      className="sta-profile-avatar"
                    />
                    <h2>{selectedProfile.username}</h2>
                    <p className="sta-profile-title">{selectedProfile.title || 'Người mới'}</p>
                  </div>

                  <div className="sta-profile-stats">
                    <div className="sta-profile-stat">
                      <div className="sta-profile-stat-value">{selectedProfile.level || 1}</div>
                      <div className="sta-profile-stat-label">Level</div>
                    </div>
                    <div className="sta-profile-stat">
                      <div className="sta-profile-stat-value">{selectedProfile.totalXP || 0}</div>
                      <div className="sta-profile-stat-label">Total XP</div>
                    </div>
                    <div className="sta-profile-stat">
                      <div className="sta-profile-stat-value">{selectedProfile.coins || 0}</div>
                      <div className="sta-profile-stat-label">Coins</div>
                    </div>
                  </div>

                  <div className="sta-profile-details">
                    <div className="sta-profile-detail-row">
                      <span className="sta-detail-label">ID:</span>
                      <span className="sta-detail-value">{selectedProfile.id}</span>
                    </div>
                    <div className="sta-profile-detail-row">
                      <span className="sta-detail-label">Friend ID:</span>
                      <span className="sta-detail-value">{selectedProfile.friendId || 'N/A'}</span>
                      <button
                        className="sta-copy-btn"
                        onClick={() => handleCopyId(selectedProfile.friendId)}
                      >
                        {copiedId ? '✓ Đã sao chép!' : '📋 Copy'}
                      </button>
                    </div>
                    <div className="sta-profile-detail-row">
                      <span className="sta-detail-label">Level học:</span>
                      <span className="sta-detail-value">{selectedProfile.learningLevel || 'Chưa xác định'}</span>
                    </div>
                    <div className="sta-profile-detail-row">
                      <span className="sta-detail-label">Tham gia:</span>
                      <span className="sta-detail-value">
                        {new Date(selectedProfile.createdAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
