import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useEffect } from 'react';
import './TwinPuzzleResult.css';

export default function TwinPuzzleResult() {
  const navigate = useNavigate();
  const location = useLocation();
  const { sessionId } = useParams();

  const {
    coinsEarned,
    opponentCoins,
    yourProgress,
    opponentProgress,
    sharedProgress,
    timeElapsed,
    encouragements,
    hintsUsed,
    teamCombo,
    cooperationBonus,
  } = location.state || {};

  useEffect(() => {
    // Trigger confetti on mount
    confetti({
      particleCount: 200,
      spread: 100,
      startVelocity: 40,
      colors: ['#06b6d4', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444'],
    });

    // Multiple bursts
    setTimeout(() => {
      confetti({
        particleCount: 100,
        angle: 60,
        spread: 80,
        startVelocity: 30,
      });
    }, 300);

    setTimeout(() => {
      confetti({
        particleCount: 100,
        angle: 120,
        spread: 80,
        startVelocity: 30,
      });
    }, 600);
  }, []);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins} phút ${secs} giây`;
  };

  const handlePlayAgain = () => {
    navigate('/study-together');
  };

  const handleGoHome = () => {
    navigate('/');
  };

  return (
    <div className="tpr-page">
      <motion.div
        className="tpr-container"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        {/* Success Header */}
        <div className="tpr-header">
          <motion.div
            className="tpr-trophy"
            animate={{ rotate: [0, 10, -10, 10, 0] }}
            transition={{ duration: 1, repeat: Infinity, repeatDelay: 2 }}
          >
            🏆
          </motion.div>
          <h1>Xuất Sắc!</h1>
          <p>Hoàn thành Mảnh Ghép Song Sinh</p>
        </div>

        {/* Puzzle Merge Animation */}
        <div className="tpr-puzzle-merge">
          <motion.div
            className="tpr-puzzle-half tpr-puzzle-left"
            initial={{ x: -100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <span>🧩</span>
          </motion.div>
          <motion.div
            className="tpr-puzzle-half tpr-puzzle-right"
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <span>🧩</span>
          </motion.div>
        </div>

        {/* Stats Grid */}
        <div className="tpr-stats">
          <motion.div
            className="tpr-stat-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <div className="tpr-stat-icon">💰</div>
            <div className="tpr-stat-value">{coinsEarned}</div>
            <div className="tpr-stat-label">Coins Nhận Được</div>
          </motion.div>

          <motion.div
            className="tpr-stat-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            <div className="tpr-stat-icon">📊</div>
            <div className="tpr-stat-value">{yourProgress}%</div>
            <div className="tpr-stat-label">Tiến Trình Của Bạn</div>
          </motion.div>

          <motion.div
            className="tpr-stat-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65 }}
          >
            <div className="tpr-stat-icon">🤝</div>
            <div className="tpr-stat-value">{sharedProgress}%</div>
            <div className="tpr-stat-label">Tiến Trình Chung</div>
          </motion.div>

          <motion.div
            className="tpr-stat-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
          >
            <div className="tpr-stat-icon">👥</div>
            <div className="tpr-stat-value">{opponentProgress}%</div>
            <div className="tpr-stat-label">Tiến Trình Đối Thủ</div>
          </motion.div>

          <motion.div
            className="tpr-stat-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75 }}
          >
            <div className="tpr-stat-icon">⏱️</div>
            <div className="tpr-stat-value">{formatTime(timeElapsed || 0)}</div>
            <div className="tpr-stat-label">Thời Gian</div>
          </motion.div>

          <motion.div
            className="tpr-stat-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
          >
            <div className="tpr-stat-icon">👏</div>
            <div className="tpr-stat-value">{encouragements || 0}</div>
            <div className="tpr-stat-label">Động Viên</div>
          </motion.div>

          <motion.div
            className="tpr-stat-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85 }}
          >
            <div className="tpr-stat-icon">🔥</div>
            <div className="tpr-stat-value">{teamCombo || 0}x</div>
            <div className="tpr-stat-label">Team Combo</div>
          </motion.div>
        </div>

        {/* Coin Breakdown */}
        <motion.div
          className="tpr-breakdown"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
        >
          <h2>📝 Chi Tiết Phần Thưởng</h2>
          <div className="tpr-breakdown-row">
            <span>Phần thưởng cơ bản</span>
            <span>20 coins</span>
          </div>
          <div className="tpr-breakdown-row">
            <span>Thưởng độ khó</span>
            <span>+{Math.floor(coinsEarned * 0.3)} coins</span>
          </div>
          {(encouragements || 0) > 0 && (
            <div className="tpr-breakdown-row tpr-breakdown-bonus">
              <span>👏 Bonus động viên ({encouragements} lần)</span>
              <span>+{encouragements * 5} coins</span>
            </div>
          )}
          {(hintsUsed || 0) > 0 && (
            <div className="tpr-breakdown-row tpr-breakdown-bonus">
              <span>💡 Bonus hint ({hintsUsed} lần)</span>
              <span>+{hintsUsed * 10} coins</span>
            </div>
          )}
          {(cooperationBonus || 0) > 0 && (
            <div className="tpr-breakdown-row tpr-breakdown-bonus">
              <span>🤝 Bonus hợp tác</span>
              <span>+{cooperationBonus} coins</span>
            </div>
          )}
          <div className="tpr-breakdown-row">
            <span>Đối thủ nhận được</span>
            <span>{opponentCoins || 0} coins</span>
          </div>
          <div className="tpr-breakdown-row tpr-breakdown-total">
            <span>Tổng cộng</span>
            <span>{coinsEarned} coins</span>
          </div>
        </motion.div>

        {/* Actions */}
        <motion.div
          className="tpr-actions"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
        >
          <button className="tpr-btn tpr-btn-primary" onClick={handlePlayAgain}>
            🎮 Chơi Lại
          </button>
          <button className="tpr-btn tpr-btn-secondary" onClick={handleGoHome}>
            🏠 Về Trang Chủ
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
}
