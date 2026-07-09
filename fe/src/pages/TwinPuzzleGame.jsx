import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { collaborativeSocket } from '../services/collaborativeSocket';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import './TwinPuzzleGame.css';

export default function TwinPuzzleGame() {
  const { sessionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answer, setAnswer] = useState('');
  const [progress, setProgress] = useState(0);
  const [opponentProgress, setOpponentProgress] = useState(0);
  const [sharedProgress, setSharedProgress] = useState(0); // TIẾN TRÌNH CHIA SẺ
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [gameStarted, setGameStarted] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [showResult, setShowResult] = useState(null);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [gameComplete, setGameComplete] = useState(false);
  const [coinsEarned, setCoinsEarned] = useState(0);
  
  // NEW: Hợp tác features
  const [helpRequests, setHelpRequests] = useState([]);
  const [encouragements, setEncouragements] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [comboStreak, setComboStreak] = useState(0);
  const [teamCombo, setTeamCombo] = useState(0);

  // Puzzle merge state
  const [yourPieceUnlocked, setYourPieceUnlocked] = useState(false);
  const [opponentPieceUnlocked, setOpponentPieceUnlocked] = useState(false);
  const [showMergeButton, setShowMergeButton] = useState(false);
  const [helpNotification, setHelpNotification] = useState(null);

  // Refs for socket handler closures (avoids stale closures in socket callbacks)
  const progressRef = useRef(progress);
  const opponentProgressRef = useRef(opponentProgress);
  const sharedProgressRef = useRef(sharedProgress);
  const encouragementsRef = useRef(encouragements);
  const hintsUsedRef = useRef(hintsUsed);
  const teamComboRef = useRef(teamCombo);
  const timeElapsedRef = useRef(timeElapsed);

  // Sync refs with state
  progressRef.current = progress;
  opponentProgressRef.current = opponentProgress;
  sharedProgressRef.current = sharedProgress;
  encouragementsRef.current = encouragements;
  hintsUsedRef.current = hintsUsed;
  teamComboRef.current = teamCombo;
  timeElapsedRef.current = timeElapsed;

  const chatEndRef = useRef(null);
  const timerRef = useRef(null);

  const { opponent, youArePlayer } = location.state || {};

  // Countdown before game starts
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0 && !gameStarted) {
      setGameStarted(true);
    }
  }, [countdown, gameStarted]);

  // Timer
  useEffect(() => {
    if (gameStarted && !gameComplete) {
      timerRef.current = setInterval(() => {
        setTimeElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [gameStarted, gameComplete]);

  // Listen for game events
  useEffect(() => {
    if (!collaborativeSocket.isConnected()) return;

    collaborativeSocket.on('game_start', (data) => {
      setQuestions(data.questions);
    });

    collaborativeSocket.on('answer_result', (data) => {
      setShowResult(data);
      if (data.correct) {
        setProgress(data.progress);
        setComboStreak(prev => prev + 1);
        
        // Mở khóa nửa mảnh ghép khi đạt 100%
        if (data.progress >= 100) {
          setYourPieceUnlocked(true);
        }
        
        // Tính shared progress (trung bình của 2 người)
        const newShared = Math.round((data.progress + opponentProgressRef.current) / 2);
        setSharedProgress(newShared);
        
        // Team combo khi cả 2 đều đúng liên tiếp
        if (data.progress > 0 && opponentProgressRef.current > 0) {
          setTeamCombo(prev => prev + 1);
        }
      } else {
        setComboStreak(0);
      }
      setTimeout(() => setShowResult(null), 1500);
    });

    collaborativeSocket.on('opponent_progress', (data) => {
      setOpponentProgress(data.progress);
      
      // Mở khóa nửa mảnh ghép của đối thủ khi đạt 100%
      if (data.progress >= 100) {
        setOpponentPieceUnlocked(true);
      }
      
      // Update shared progress
      const newShared = Math.round((progressRef.current + data.progress) / 2);
      setSharedProgress(newShared);
      
      // Nếu đối thủ đúng, tăng team combo
      if (data.progress > opponentProgressRef.current) {
        setTeamCombo(prev => prev + 1);
      }
    });
    
    // NEW: Nhận được encouragement từ đối thủ
    collaborativeSocket.on('encouragement_received', () => {
      setEncouragements(prev => prev + 1);
      // Hiệu ứng động viên
      confetti({
        particleCount: 30,
        spread: 50,
        colors: ['#fbbf24', '#f59e0b', '#fcd34d'],
      });
    });
    
    // NEW: Nhận được hint từ đối thủ
    collaborativeSocket.on('hint_received', (data) => {
      setHelpRequests(prev => [...prev, { type: 'hint', from: data.from, hint: data.hint }]);
    });
    
    // NEW: Shared milestone
    collaborativeSocket.on('shared_milestone', (data) => {
      confetti({
        particleCount: 100,
        spread: 70,
        colors: ['#06b6d4', '#8b5cf6', '#10b981', '#fbbf24'],
      });
    });

    collaborativeSocket.on('help_requested', () => {
      setHelpNotification('Đối thủ cần giúp đỡ! Gửi hint ngay!');
      setTimeout(() => setHelpNotification(null), 5000);
    });

    collaborativeSocket.on('both_completed', () => {
      setShowMergeButton(true);
    });

    collaborativeSocket.on('receive_chat', (data) => {
      setChatMessages((prev) => [...prev, data]);
    });

    collaborativeSocket.on('game_complete', (data) => {
      setGameComplete(true);
      setCoinsEarned(data.coinsEarned);
      
      // Bonus cho cooperation
      const e = encouragementsRef.current;
      const h = hintsUsedRef.current;
      const cooperationBonus = e * 5 + h * 10;
      setCoinsEarned(prev => prev + cooperationBonus);
      
      confetti({
        particleCount: 150,
        spread: 70,
        startVelocity: 30,
        colors: ['#06b6d4', '#8b5cf6', '#f59e0b', '#10b981'],
      });
      setTimeout(() => {
        navigate(`/study-together/result/${data.sessionId}`, {
          state: {
            coinsEarned: data.coinsEarned + cooperationBonus,
            opponentCoins: data.opponentCoins,
            yourProgress: data.yourProgress,
            opponentProgress: data.opponentProgress,
            sharedProgress: sharedProgressRef.current,
            timeElapsed: timeElapsedRef.current,
            encouragements: e,
            hintsUsed: h,
            teamCombo: teamComboRef.current,
            cooperationBonus,
          },
        });
      }, 2000);
    });

    collaborativeSocket.on('opponent_abandoned', () => {
      alert('Đối thủ đã rời đi! Trò chơi kết thúc.');
      navigate('/study-together');
    });

    return () => {
      collaborativeSocket.off('game_start');
      collaborativeSocket.off('answer_result');
      collaborativeSocket.off('opponent_progress');
      collaborativeSocket.off('receive_chat');
      collaborativeSocket.off('game_complete');
      collaborativeSocket.off('opponent_abandoned');
      collaborativeSocket.off('encouragement_received');
      collaborativeSocket.off('hint_received');
      collaborativeSocket.off('shared_milestone');
      collaborativeSocket.off('help_requested');
      collaborativeSocket.off('both_completed');
    };
  }, [navigate]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSubmitAnswer = () => {
    if (!answer.trim()) return;

    const question = questions[currentQuestion];
    collaborativeSocket.submitAnswer(
      parseInt(sessionId),
      question.id,
      answer,
      user.id,
    );

    setAnswer('');

    // Move to next question after delay
    setTimeout(() => {
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion((prev) => prev + 1);
      }
    }, 1500);
  };

  const handleSendChat = () => {
    if (!chatInput.trim()) return;

    collaborativeSocket.sendChatMessage(
      parseInt(sessionId),
      user.id,
      chatInput,
    );

    setChatMessages((prev) => [
      ...prev,
      { senderId: user.id, message: chatInput, timestamp: new Date() },
    ]);
    setChatInput('');
  };
  
  // NEW: Gửi encouragement cho đối thủ
  const handleSendEncouragement = () => {
    collaborativeSocket.sendEncouragement(parseInt(sessionId), user.id);
    confetti({
      particleCount: 20,
      spread: 40,
      colors: ['#fbbf24', '#f59e0b'],
    });
  };
  
  // NEW: Gửi hint cho đối thủ
  const handleSendHint = (hint) => {
    collaborativeSocket.sendHint(parseInt(sessionId), user.id, hint);
    setHintsUsed(prev => prev + 1);
  };
  
  // NEW: Yêu cầu giúp đỡ
  const handleRequestHelp = () => {
    collaborativeSocket.requestHelp(parseInt(sessionId), user.id);
  };

  const handleMergePuzzle = () => {
    collaborativeSocket.mergePuzzle(parseInt(sessionId), user.id);
    setShowMergeButton(false);
  };

  const handleAbandon = () => {
    if (confirm('Bạn có chắc muốn rời đi? Bạn sẽ không nhận được coin!')) {
      collaborativeSocket.abandonGame(parseInt(sessionId), user.id);
      navigate('/study-together');
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Countdown screen
  if (countdown > 0) {
    return (
      <div className="tpg-countdown">
        <motion.div
          className="tpg-countdown-number"
          key={countdown}
          initial={{ scale: 2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
        >
          {countdown}
        </motion.div>
      </div>
    );
  }

  if (!gameStarted || questions.length === 0) {
    return (
      <div className="tpg-loading">
        <div className="tpg-spinner"></div>
        <p>Đang chuẩn bị câu hỏi...</p>
      </div>
    );
  }

  const question = questions[currentQuestion];

  return (
    <div className="tpg-page">
      {/* Header */}
      <div className="tpg-header">
        <div className="tpg-header-left">
          <span className="tpg-room-code">Room: {location.state?.roomCode}</span>
          <span className="tpg-timer">⏱️ {formatTime(timeElapsed)}</span>
        </div>
        <div className="tpg-header-center">
          <h2>🧩 Đôi Bạn Cùng Tiến</h2>
          {teamCombo > 2 && (
            <span className="tpg-team-combo">🔥 Team Combo x{teamCombo}!</span>
          )}
        </div>
        <div className="tpg-header-right">
          <button className="tpg-encourage-btn" onClick={handleSendEncouragement} title="Động viên đối thủ">
            👏
          </button>
          <button className="tpg-abandon-btn" onClick={handleAbandon}>
            Rời đi
          </button>
        </div>
      </div>

      {/* Help notification */}
      <AnimatePresence>
        {helpNotification && (
          <motion.div
            className="tpg-help-notification"
            initial={{ opacity: 0, y: -40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
          >
            {helpNotification}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Puzzle Merge UI */}
      {(yourPieceUnlocked || opponentPieceUnlocked || showMergeButton) && (
        <div className="tpg-puzzle-section">
          <div className="tpg-puzzle-container">
            <div className={`tpg-puzzle-piece tpg-puzzle-left ${yourPieceUnlocked ? 'tpg-puzzle-unlocked' : 'tpg-puzzle-locked'}`}>
              <div className="tpg-puzzle-label">Mảnh của bạn</div>
              <div className="tpg-puzzle-icon">
                {yourPieceUnlocked ? '🧩' : '🔒'}
              </div>
              {yourPieceUnlocked && <div className="tpg-puzzle-check">✅</div>}
            </div>
            <div className="tpg-puzzle-merge">
              {showMergeButton ? (
                <motion.button
                  className="tpg-merge-btn"
                  onClick={handleMergePuzzle}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                >
                  🧩 Hợp nhất!
                </motion.button>
              ) : (
                <span className="tpg-puzzle-plus">+</span>
              )}
            </div>
            <div className={`tpg-puzzle-piece tpg-puzzle-right ${opponentPieceUnlocked ? 'tpg-puzzle-unlocked' : 'tpg-puzzle-locked'}`}>
              <div className="tpg-puzzle-label">Mảnh đối thủ</div>
              <div className="tpg-puzzle-icon">
                {opponentPieceUnlocked ? '🧩' : '🔒'}
              </div>
              {opponentPieceUnlocked && <div className="tpg-puzzle-check">✅</div>}
            </div>
          </div>
        </div>
      )}

      {/* Main Game Area */}
      <div className="tpg-game-area">
        <div className="tpg-main">
          {/* Progress Bars */}
          <div className="tpg-progress-section">
            {/* NEW: Shared Progress Bar */}
            <div className="tpg-shared-progress">
              <div className="tpg-shared-label">
                <span>🤝 Tiến trình chia sẻ</span>
                <span className="tpg-shared-percent">{sharedProgress}%</span>
              </div>
              <div className="tpg-shared-bar">
                <div
                  className="tpg-shared-fill"
                  style={{ width: `${sharedProgress}%` }}
                ></div>
              </div>
              {sharedProgress > 0 && sharedProgress % 25 === 0 && (
                <div className="tpg-milestone">🎉 Cột mốc chia sẻ!</div>
              )}
            </div>
            
            <div className="tpg-progress-item">
              <span className="tpg-progress-label">Bạn</span>
              <div className="tpg-progress-bar">
                <div
                  className="tpg-progress-fill tpg-progress-fill-you"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <span className="tpg-progress-value">{progress}%</span>
            </div>
            <div className="tpg-progress-item">
              <span className="tpg-progress-label">
                {opponent?.username || 'Đối thủ'}
              </span>
              <div className="tpg-progress-bar">
                <div
                  className="tpg-progress-fill tpg-progress-fill-opponent"
                  style={{ width: `${opponentProgress}%` }}
                ></div>
              </div>
              <span className="tpg-progress-value">{opponentProgress}%</span>
            </div>
          </div>

          {/* Question */}
          <motion.div
            className="tpg-question-card"
            key={currentQuestion}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
          >
            <div className="tpg-question-header">
              <span className="tpg-question-number">
                Câu {currentQuestion + 1}/{questions.length}
              </span>
              <span className="tpg-question-type">{question.questionType}</span>
            </div>

            <div className="tpg-question-text">{question.questionText}</div>

            <div className="tpg-answer-section">
              <input
                type="text"
                className="tpg-answer-input"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSubmitAnswer()}
                placeholder="Nhập câu trả lời..."
                disabled={showResult !== null}
              />
              <button
                className="tpg-submit-btn"
                onClick={handleSubmitAnswer}
                disabled={!answer.trim() || showResult !== null}
              >
                Gửi
              </button>
            </div>

            {/* Result Feedback */}
            <AnimatePresence>
              {showResult && (
                <motion.div
                  className={`tpg-result ${showResult.correct ? 'tpg-result-correct' : 'tpg-result-wrong'}`}
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  {showResult.correct ? '✅ Chính xác!' : '❌ Sai rồi!'}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Chat Sidebar */}
        <div className="tpg-chat-sidebar">
          <div className="tpg-chat-header">
            <h3>💬 Chat (English only)</h3>
          </div>
          <div className="tpg-chat-messages">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`tpg-chat-msg ${msg.senderId === user.id ? 'tpg-chat-msg-you' : 'tpg-chat-msg-opponent'}`}
              >
                <div className="tpg-chat-msg-text">{msg.message}</div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <div className="tpg-chat-input">
            <input
              type="text"
              className="tpg-chat-input-field"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendChat()}
              placeholder="Type in English..."
            />
            <button className="tpg-chat-send-btn" onClick={handleSendChat}>
              Gửi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
