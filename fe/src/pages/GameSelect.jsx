import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { gamesService, vocabService } from '../services/api';
import './GameSelect.css';
import mascotHappy from '../assets/mascot_happy.png';

const GAMES = [
  {
    id: 'flashcard', title: 'Flashcard',
    desc: 'Lật thẻ để học từ vựng và xem ví dụ minh họa.',
    icon: '🃏', color: '#1cb0f6', badge: 'Ôn nhanh',
    bgColor: '#e0f2fe', textColor: '#0284c7',
    xpReward: 30
  },
  {
    id: 'quiz', title: 'Trắc nghiệm',
    desc: 'Chọn đáp án đúng nhanh nhất để ghi điểm cao.',
    icon: '⚡', color: '#ffc800', badge: 'Tăng XP',
    bgColor: '#fef9c3', textColor: '#ca8a04',
    xpReward: 50
  },
  {
    id: 'matching', title: 'Nối từ',
    desc: 'Ghép cặp từ vựng và nghĩa trong thời gian quy định.',
    icon: '🔗', color: '#58cc02', badge: 'Nhớ sâu',
    bgColor: '#dcfce7', textColor: '#16a34a',
    xpReward: 60
  },
  {
    id: 'typing', title: 'Gõ từ',
    desc: 'Luyện kỹ năng viết bằng cách gõ lại từ vựng.',
    icon: '⌨️', color: '#ff4b4b', badge: 'Viết đúng',
    bgColor: '#fee2e2', textColor: '#dc2626',
    xpReward: 40
  },
  {
    id: 'listening', title: 'Nghe chép',
    desc: 'Nghe phát âm và chọn từ đúng.',
    icon: '🎧', color: '#a855f7', badge: 'Luyện nghe',
    bgColor: '#f3e8ff', textColor: '#9333ea',
    xpReward: 45
  },
  {
    id: 'mixed', title: 'Tổng hợp',
    desc: 'Thử thách với tất cả các chế độ chơi ngẫu nhiên.',
    icon: '🔥', color: '#f97316', badge: 'Thử thách',
    bgColor: '#ffedd5', textColor: '#ea580c',
    xpReward: 80
  }
];

const STORAGE_KEY_MISSIONS = 'vocabloop_missions';
const STORAGE_KEY_MISSION_DATE = 'vocabloop_missions_date';

function getTodayMissions() {
  const today = new Date().toDateString();
  const savedDate = localStorage.getItem(STORAGE_KEY_MISSION_DATE);
  const saved = localStorage.getItem(STORAGE_KEY_MISSIONS);

  if (savedDate === today && saved) {
    try { return JSON.parse(saved); } catch { /* fall through */ }
  }

  const daily = [
    { id: 1, text: 'Hoàn thành 1 Flashcard', xp: 50, gameId: 'flashcard', completed: false },
    { id: 2, text: 'Chơi 1 ván Nối từ', xp: 50, gameId: 'matching', completed: false },
    { id: 3, text: 'Ôn tập SRS Review', xp: 100, gameId: 'srs', completed: false },
    { id: 4, text: 'Kiếm 100 XP từ game', xp: 80, gameId: null, completed: false },
  ];
  localStorage.setItem(STORAGE_KEY_MISSION_DATE, today);
  localStorage.setItem(STORAGE_KEY_MISSIONS, JSON.stringify(daily));
  return daily;
}

function saveMissions(missions) {
  localStorage.setItem(STORAGE_KEY_MISSIONS, JSON.stringify(missions));
}

function GameSelect() {
  const { setId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [suggestion, setSuggestion] = useState(null);
  const [missions, setMissions] = useState(getTodayMissions);
  const [srsDueCount, setSrsDueCount] = useState(null);
  const [recentGames, setRecentGames] = useState([]);
  const [totalXPEarned, setTotalXPEarned] = useState(0);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  useEffect(() => {
    const hour = new Date().getHours();
    let suggestId = 'mixed';
    let reason = '🔥 Đang hot';
    let subtext = 'Thử thách tổng hợp';

    if (hour < 10) {
      suggestId = 'flashcard';
      reason = '☀️ Khởi động ngày mới';
      subtext = 'Ôn nhẹ nhàng 5 phút';
    } else if (hour > 20) {
      suggestId = 'listening';
      reason = '🌙 Thư giãn cuối ngày';
      subtext = 'Luyện nghe trước khi ngủ';
    } else {
      suggestId = 'quiz';
      reason = '⚡ Kiếm XP nhanh';
      subtext = 'Đua top ngay!';
    }

    const game = GAMES.find(g => g.id === suggestId);
    setSuggestion({ ...game, reason, subtext });

    const loadStats = async () => {
      try {
        const [srsRes, historyRes] = await Promise.all([
          vocabService.getSrsStats(),
          gamesService.getRecentHistory().catch(() => null),
        ]);
        if (srsRes?.data) {
          setSrsDueCount(srsRes.data.wordsDue ?? srsRes.data.dueCount ?? null);
        }
        if (historyRes?.data) {
          const entries = Array.isArray(historyRes.data) ? historyRes.data : [];
          setRecentGames(entries.slice(0, 5));
          const xpSum = entries.reduce((sum, g) => sum + (g.score || g.xpEarned || 0), 0);
          setTotalXPEarned(xpSum);
        }
      } catch (err) {
        console.warn('Could not load game stats (backend may be offline):', err);
      } finally {
        setIsLoadingStats(false);
      }
    };
    loadStats();
  }, []);

  const handleMissionClick = useCallback((gameId) => {
    setMissions(prev => {
      const updated = prev.map(m =>
        m.gameId === gameId && !m.completed ? { ...m, completed: true } : m
      );
      saveMissions(updated);
      return updated;
    });
  }, []);

  const completedCount = missions.filter(m => m.completed).length;
  const potentialXP = missions.reduce((sum, m) => sum + (m.completed ? 0 : m.xp), 0);
  const earnedXP = missions.filter(m => m.completed).reduce((sum, m) => sum + m.xp, 0);

  return (
    <div className="hub-container">
      <div className="hub-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <button onClick={() => navigate(`/sets`)} className="btn" style={{ background: 'white', color: '#555', border: '2px solid #e5e5e5', padding: '8px 16px' }}>
            ← Trở về
          </button>
          <div>
            <h1 className="hub-title">Trung tâm luyện tập</h1>
            <p className="hub-subtitle">Hôm nay bạn muốn luyện kỹ năng gì?</p>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: '800', color: '#58cc02', fontSize: '18px' }}>
            {user?.coins || 0} 🪙
          </div>
          <div style={{ fontSize: '12px', color: '#777', fontWeight: 'bold' }}>
            Streak: {user?.currentStreak || 0} 🔥
          </div>
        </div>
      </div>

      {suggestion && (
        <div className="suggestion-banner">
          <div className="suggestion-icon">{suggestion.icon}</div>
          <div className="suggestion-content">
            <div className="suggestion-label">{suggestion.reason}</div>
            <div className="suggestion-text">
              Gợi ý: Chơi <span style={{ color: suggestion.color }}>{suggestion.title}</span> - {suggestion.subtext}
            </div>
          </div>
          <Link
            to={`/games/${setId}/${suggestion.id}`}
            className="suggestion-action-btn"
            style={{ background: suggestion.color, boxShadow: `0 4px 0 ${suggestion.textColor}` }}
          >
            Chơi ngay
          </Link>
        </div>
      )}

      {!isLoadingStats && srsDueCount !== null && srsDueCount > 0 && (
        <div className="srs-action-block">
          <div className="srs-info">
            <h3>🧠 SRS Smart Review</h3>
            <div className="srs-stats">
              <span className="srs-stat-item">{srsDueCount} từ cần ôn tập</span>
              {totalXPEarned > 0 && <span className="srs-stat-item">+{totalXPEarned} XP hôm nay</span>}
            </div>
          </div>
          <button onClick={() => navigate('/srs-review')} className="srs-btn">
            <span>Ôn ngay</span>
            <span>👉</span>
          </button>
        </div>
      )}

      <div className="game-grid">
        {GAMES.map(game => (
          <Link
            to={`/games/${setId}/${game.id}`}
            key={game.id}
            className="game-card"
            style={{ '--card-color': game.color }}
            onClick={() => handleMissionClick(game.id)}
          >
            <span
              className="game-badge"
              style={{ '--bg-color': game.bgColor, '--text-color': game.textColor }}
            >
              {game.badge}
            </span>
            <div className="game-icon">{game.icon}</div>
            <h3 className="game-title">{game.title}</h3>
            <p className="game-desc">{game.desc}</p>
            <div className="game-xp-hint" style={{ marginTop: '12px', fontSize: '12px', fontWeight: 700, color: game.color }}>
              +{game.xpReward} XP
            </div>
          </Link>
        ))}
      </div>

      <div className="daily-mission-section">
        <div className="mission-header">
          <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
            🎯 Nhiệm vụ hôm nay
          </h2>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span style={{
              fontSize: '14px', fontWeight: 700,
              color: completedCount > 0 ? '#10b981' : '#64748b',
              background: completedCount > 0 ? '#d1fae5' : '#f1f5f9',
              padding: '4px 12px', borderRadius: '12px'
            }}>
              {completedCount}/{missions.length}
            </span>
            {potentialXP > 0 && (
              <span style={{ fontSize: '14px', fontWeight: 700, color: '#f59e0b', background: '#fef3c7', padding: '4px 12px', borderRadius: '12px' }}>
                +{potentialXP} XP còn lại
              </span>
            )}
          </div>
        </div>
        <div className="mission-list">
          {missions.map(mission => (
            <div key={mission.id} className={`mission-item ${mission.completed ? 'completed' : ''}`}>
              <div className="checkbox-circle">
                {mission.completed && '✓'}
              </div>
              <div className="mission-name">
                {mission.text}
                {mission.completed && <span style={{ marginLeft: '8px', color: '#10b981', fontSize: '12px' }}>✓ +{mission.xp} XP</span>}
              </div>
              {!mission.completed && (
                <div className="mission-reward">+{mission.xp} XP</div>
              )}
            </div>
          ))}
        </div>
        {completedCount === missions.length && (
          <div style={{ marginTop: '16px', padding: '12px', background: '#f0fdf4', borderRadius: '12px', textAlign: 'center', fontWeight: 700, color: '#16a34a' }}>
            🎉 Chúc mừng! Bạn đã hoàn thành tất cả nhiệm vụ hôm nay!
          </div>
        )}
      </div>

      {recentGames.length > 0 && (
        <div className="daily-mission-section" style={{ marginTop: '24px' }}>
          <div className="mission-header">
            <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
              📜 Lịch sử chơi gần đây
            </h2>
          </div>
          <div className="mission-list">
            {recentGames.map((game, i) => (
              <div key={game.id || i} className="mission-item">
                <div style={{ fontSize: '18px' }}>{GAMES.find(g => g.id === game.gameType)?.icon || '🎮'}</div>
                <div className="mission-name">
                  <strong>{game.gameType || 'Game'}</strong>
                  <span style={{ display: 'block', fontSize: '12px', color: '#64748b' }}>
                    {game.playedAt ? new Date(game.playedAt).toLocaleString('vi-VN') : ''}
                  </span>
                </div>
                <div className="mission-reward">+{game.score || game.xpEarned || 0} XP</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mascot-bubble-container">
        <div className="mascot-bubble">
          {srsDueCount > 0
            ? `Đừng quên ôn ${srsDueCount} từ SRS trước khi chơi game nhé! 🧠`
            : 'Hãy chọn một game để bắt đầu luyện tập! 💪'}
        </div>
        <img src={mascotHappy} alt="Ponyo" className="mascot-avatar" />
      </div>
    </div>
  );
}

export default GameSelect;
