import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { rankedService } from '../services/rankedApi';
import './RankedMode.css';

/* ─── SVG Icons ─── */
function TierIcon({ tier, className = '' }) {
  const icons = {
    TAP_SU: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
        <line x1="16" y1="8" x2="2" y2="22" />
        <line x1="17.5" y1="15" x2="9" y2="15" />
      </svg>
    ),
    CHUYEN_NGHIEP: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
    THE_GIOI: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
    HUYEN_THOAI: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
    CAO_THU: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 7v14" />
        <path d="M21 7v14" />
        <path d="M3 7l9-4 9 4" />
        <path d="M3 7l9 5 9-5" />
        <path d="M12 22V12" />
      </svg>
    ),
  };
  return <span className={`tier-svg-icon ${className}`}>{icons[tier] || icons.TAP_SU}</span>;
}

function TrophyIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}

function LightningIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function CrownIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
    </svg>
  );
}

function MedalIcon({ place, className = '' }) {
  const colors = {
    1: '#ffd700',
    2: '#94a3b8',
    3: '#f97316',
  };
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={colors[place] || '#94a3b8'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="9" r="7" fill={colors[place] || '#94a3b8'} fillOpacity="0.15" />
      <path d="M9 16v5" />
      <path d="M15 16v5" />
      <path d="M8 21h8" />
      <text x="12" y="12" textAnchor="middle" dominantBaseline="central" fill={colors[place] || '#94a3b8'} stroke="none" fontSize="9" fontWeight="900">{place}</text>
    </svg>
  );
}

/* ─── Rank Config ─── */
const TIERS = [
  { id: 'TAP_SU',         label: 'Tập Sự',        color: '#8888aa', glow: 'rgba(136, 136, 170, 0.5)',  minExp: 0,    gradient: 'linear-gradient(135deg, #a0a0a0 0%, #7a7a9a 100%)' },
  { id: 'CHUYEN_NGHIEP', label: 'Chuyên Nghiệp', color: '#4488ff', glow: 'rgba(68, 136, 255, 0.55)',   minExp: 100,  gradient: 'linear-gradient(135deg, #4488ff 0%, #74b9ff 100%)' },
  { id: 'THE_GIOI',      label: 'Thế Giới',      color: '#aa66ff', glow: 'rgba(170, 102, 255, 0.55)',  minExp: 300,  gradient: 'linear-gradient(135deg, #aa66ff 0%, #cf9fff 100%)' },
  { id: 'HUYEN_THOAI',   label: 'Huyền Thoại',   color: '#ff8c00', glow: 'rgba(255, 140, 0, 0.6)',     minExp: 600,  gradient: 'linear-gradient(135deg, #ff8c00 0%, #ffb347 100%)' },
  { id: 'CAO_THU',       label: 'Cao Thủ',       color: '#ffd700', glow: 'rgba(255, 215, 0, 0.65)',    minExp: 1000, gradient: 'linear-gradient(135deg, #ffd700 0%, #ffec8b 100%)' },
];

function getTierIndex(tierId) {
  return TIERS.findIndex(t => t.id === tierId);
}

function getTier(tierId) {
  return TIERS.find(t => t.id === tierId) || TIERS[0];
}

function formatExp(n) {
  if (n == null) return '0';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}

function getMotivationText(myRank, top) {
  if (!myRank || !top.length) return 'Hãy luyện tập để bắt đầu hành trình!';
  const myExp = myRank.weeklyExp || 0;
  const nextPlayer = top.find(p => p.weeklyExp > myExp);
  if (!nextPlayer) return 'Bạn đang dẫn đầu! Giữ vững phong độ nhé! 🔥';
  const gap = nextPlayer.weeklyExp - myExp;
  return `Còn ${formatExp(gap)} EXP nữa là vượt ${nextPlayer.username}! 💪`;
}

function useAnimatedNumber(target, duration = 1200) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let start = null;
    const from = 0;
    const to = target ?? 0;
    if (to === 0) {
      setValue(0);
      return;
    }

    const step = (timestamp) => {
      if (!start) start = timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 4);
      setValue(Math.floor(from + (to - from) * ease));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration]);

  return value;
}

/* ═══════════════════════════════════════════════════
   RANKED MODE — Professional Redesign
   ═══════════════════════════════════════════════════ */
function RankedMode() {
  const { user } = useAuth();
  const [myRank, setMyRank] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meRes, lbRes] = await Promise.all([
        rankedService.getMyRank(),
        rankedService.getWeeklyLeaderboard(),
      ]);
      setMyRank(meRes.data);
      setLeaderboard(lbRes.data);
    } catch (err) {
      console.error('Ranked fetch error:', err);
      const status = err?.response?.status;
      const data = err?.response?.data;

      if (!status) {
        setError('Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối và thử lại.');
      } else if (status === 401) {
        setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      } else if (status === 500) {
        setError('Máy chủ đang gặp sự cố. Vui lòng thử lại sau.');
      } else if (status === 404) {
        setError('Tính năng Đấu Hạng chưa sẵn sàng. Vui lòng quay lại sau.');
      } else {
        setError(data?.message || 'Đã xảy ra lỗi không xác định. Vui lòng thử lại.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const weekKey = leaderboard?.weekKey || myRank?.weekKey || '';
  const top = leaderboard?.top || [];
  const my = myRank || leaderboard?.my || {};

  const {
    tier = 'TAP_SU',
    sub = 'III',
    tierProgress = 0,
    weeklyExp = 0,
    nextRankExp,
  } = my;

  const currentTier = getTier(tier);
  const currentTierIdx = getTierIndex(tier);
  const isMaxTier = tier === 'CAO_THU';

  const top3 = top.slice(0, 3);
  const rest = top.slice(3);
  const myEntry = top.find(e => e.userId === user?.id);

  const displayExp = useAnimatedNumber(weeklyExp, 1400);
  const displayProgress = useAnimatedNumber(Math.min(tierProgress, 100), 1400);

  if (loading) {
    return (
      <div className="ranked-loading">
        <div className="ranked-spinner" />
        <div className="ranked-loading-text">Đang tải dữ liệu xếp hạng...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="ranked-error">
        <div className="ranked-error-icon">⚠️</div>
        <p>{error}</p>
        <button className="ranked-retry-btn" onClick={fetchData}>
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <div className={`ranked-mode ${mounted ? 'mounted' : ''}`}>
      {/* ═══ HERO HEADER ═══ */}
      <div className="ranked-hero">
        <div className="ranked-hero-bg" />
        <div className="ranked-hero-particles" aria-hidden="true">
          <span /><span /><span /><span /><span />
        </div>
        <div className="ranked-hero-left">
          <div className="ranked-hero-icon-wrap">
            <TrophyIcon className="ranked-hero-icon-svg" />
          </div>
          <div>
            <h1>Đấu Hạng</h1>
            <p className="ranked-hero-sub">Cạnh tranh, thăng hạng, khẳng định đẳng cấp!</p>
          </div>
        </div>
        {weekKey && <span className="ranked-week-badge">{weekKey}</span>}
      </div>

      {/* ═══ MOTIVATION BANNER ═══ */}
      <div className="ranked-motivation">
        <span className="motivation-icon">
          <LightningIcon className="motivation-icon-svg" />
        </span>
        <p>{getMotivationText(my, top)}</p>
      </div>

      {/* ═══ GRID ═══ */}
      <div className="ranked-grid">
        {/* ─── LEFT: Rank Profile ─── */}
        <div className="ranked-card rank-profile-card">
          <h2 className="ranked-card-title">Rank CỦA TÔI</h2>

          <div className="rank-profile">
            <div className={`rank-badge-wrapper tier-${tier}`}>
              <div className="rank-badge-ring" />
              <div className="rank-badge-ring rank-badge-ring--slow" />
              <div className={`rank-badge tier-${tier}`}>
                <TierIcon tier={tier} className="rank-badge-icon" />
              </div>
              <div className="rank-badge-glow" style={{ background: currentTier.glow }} />
            </div>

            <div className="rank-title-group">
              <h3 className={`rank-name tier-${tier}`}>{currentTier.label}</h3>
              <span className="rank-sub-tier">Cấp {sub}</span>
            </div>

            <div className="rank-exp-chip">
              <span className="rank-exp-value">{formatExp(displayExp)}</span>
              <span className="rank-exp-unit">EXP tuần này</span>
            </div>

            <div className="exp-section">
              <div className="exp-bar-labels">
                <span>0</span>
                <span>{isMaxTier ? 'MAX' : formatExp(nextRankExp)}</span>
              </div>
              <div className="exp-bar-container">
                <div
                  className={`exp-bar-fill tier-${tier}`}
                  style={{ width: `${displayProgress}%` }}
                />
              </div>
              <div className="exp-bar-info">
                <span className="exp-current">{formatExp(weeklyExp)} / {isMaxTier ? 'MAX' : formatExp(nextRankExp)}</span>
                <span className="exp-next">
                  {isMaxTier
                    ? 'Đã đạt cấp tối đa'
                    : `Còn ${formatExp(Math.max(0, (nextRankExp || 0) - weeklyExp))} EXP nữa`}
                </span>
              </div>
            </div>
          </div>

          {/* Tiers roadmap */}
          <div className="rank-tiers-roadmap">
            <div className="roadmap-line">
              <div
                className="roadmap-progress"
                style={{
                  width: `${Math.min((currentTierIdx / (TIERS.length - 1)) * 100, 100)}%`,
                  background: currentTier.color,
                }}
              />
            </div>
            <div className="rank-tiers-list">
              {TIERS.map((t, idx) => {
                const isUnlocked = idx <= currentTierIdx;
                const isCurrent = t.id === tier;
                return (
                  <div
                    key={t.id}
                    className={`rank-tier-item${isUnlocked ? ' unlocked' : ''}${isCurrent ? ' current' : ''}`}
                    style={{ '--tier-color': t.color }}
                  >
                    <div className="rank-tier-icon-wrap">
                      <TierIcon tier={t.id} className="rank-tier-icon" />
                    </div>
                    <div className="rank-tier-info">
                      <p className="rank-tier-name">{t.label}</p>
                      <p className="rank-tier-sub">{t.minExp.toLocaleString()} EXP</p>
                    </div>
                    {isCurrent && (
                      <span className="rank-tier-check rank-tier-check--current">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                      </span>
                    )}
                    {isUnlocked && !isCurrent && (
                      <span className="rank-tier-check">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ─── RIGHT: Leaderboard ─── */}
        <div className="ranked-card leaderboard-card">
          <h2 className="ranked-card-title">BẢNG XẾP HẠNG TUẦN</h2>

          {/* Podium Top 3 */}
          {top3.length > 0 && (
            <div className="podium">
              {[1, 0, 2].map((idx) => {
                const entry = top3[idx];
                if (!entry) return null;
                const rank = entry.rank || idx + 1;
                const isMe = entry.userId === user?.id;
                const placeClass = rank === 1 ? 'first' : rank === 2 ? 'second' : 'third';
                return (
                  <div
                    key={entry.userId || `bot-${entry.botId}-${idx}`}
                    className={`podium-item ${placeClass}${isMe ? ' me' : ''}`}
                    style={{ animationDelay: `${idx * 0.1}s` }}
                  >
                    <div className="podium-crown">
                      {rank === 1 ? (
                        <CrownIcon className="podium-crown-icon" />
                      ) : (
                        <MedalIcon place={rank} className="podium-medal-icon" />
                      )}
                    </div>
                    <div className="podium-avatar">{entry.username?.[0] || '?'}</div>
                    <div className="podium-rank">{rank}</div>
                    <div className="podium-name">{entry.username || 'Ẩn danh'}</div>
                    <div className="podium-exp">{formatExp(entry.weeklyExp)} EXP</div>
                    {isMe && <span className="podium-tag">Tôi</span>}
                  </div>
                );
              })}
            </div>
          )}

          <div className="leaderboard-list">
            {top.length === 0 && (
              <div className="leaderboard-empty">
                Chưa có dữ liệu xếp hạng tuần này.
              </div>
            )}

            {rest.map((entry, i) => {
              const isMe = entry.userId === user?.id;
              const rank = entry.rank || i + 4;

              return (
                <div
                  key={entry.userId || `bot-${entry.botId}-${i}`}
                  className={`leaderboard-row${isMe ? ' me' : ''}`}
                  style={{ animationDelay: `${0.15 + i * 0.04}s` }}
                >
                  <span className="lb-rank">{rank}</span>
                  <span className="lb-avatar">{entry.username?.[0] || '?'}</span>

                  <span className={`lb-username${isMe ? ' me-label' : ''}`}>
                    {entry.username || 'Ẩn danh'}
                  </span>

                  <span className="lb-exp">{formatExp(entry.weeklyExp)}</span>

                  {isMe && <span className="lb-tag">Tôi</span>}
                </div>
              );
            })}
          </div>

          {/* Show my rank if not in top 10 */}
          {myEntry && myEntry.rank > 10 && (
            <div className="leaderboard-row me my-rank-footer">
              <span className="lb-rank">{myEntry.rank}</span>
              <span className="lb-avatar">{user?.username?.[0] || '?'}</span>
              <span className="lb-username me-label">{user?.username || 'Bạn'}</span>
              <span className="lb-exp">{formatExp(myEntry.weeklyExp)}</span>
              <span className="lb-tag">Tôi</span>
            </div>
          )}

          <div className="leaderboard-footer">
            <p>
              Hệ thống rank sẽ reset hạng sau <span className="highlight">7 ngày</span>.
              Hãy luyện tập để vượt lên và khẳng định đẳng cấp! 💪
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RankedMode;
