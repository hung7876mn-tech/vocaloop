import { useState, useEffect } from 'react';
import { vocabService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getPonyoState } from '../hooks/usePonyoState';
import '../styles/Ponyo.css';

function Leaderboard() {
    const { user } = useAuth();
    const [topVocabs, setTopVocabs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchLeaderboard();
    }, []);

    const fetchLeaderboard = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await vocabService.getLeaderboard();
            setTopVocabs(res.data || []);
        } catch (error) {
            console.error('Error fetching leaderboard:', error);
            if (error.code === 'ECONNABORTED') {
                setError('Kết nối quá chậm. Vui lòng thử lại!');
            } else if (error.code === 'ERR_NETWORK') {
                setError('Không thể kết nối server. Hãy kiểm tra backend!');
            } else {
                setError('Lỗi tải bảng xếp hạng. Vui lòng thử lại!');
            }
        } finally {
            setLoading(false);
        }
    };

    const getMemoryLevelLabel = (level) => {
        const labels = [
            { text: 'Mới học', color: '#777' },
            { text: 'Đang nhớ', color: '#1cb0f6' },
            { text: 'Khá thuộc', color: '#ff9600' },
            { text: 'Rất thuộc', color: '#58cc02' },
            { text: 'Thành thạo', color: '#ce82ff' },
            { text: 'Vững vàng', color: '#ff4b4b' }
        ];
        return labels[Math.min(level || 0, labels.length - 1)];
    };

    if (loading) return (
        <div className="container" style={{ textAlign: 'center', marginTop: '50px' }}>
            <div style={{
                width: '40px', height: '40px', margin: '0 auto 16px',
                border: '4px solid #e5e7eb', borderTop: '4px solid #1cb0f6',
                borderRadius: '50%', animation: 'spin 0.8s linear infinite'
            }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <p style={{ color: '#999' }}>Đang tải bảng xếp hạng...</p>
        </div>
    );

    if (error) return (
        <div className="container" style={{ textAlign: 'center', marginTop: '50px' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
            <p style={{ color: '#666', marginBottom: '20px' }}>{error}</p>
            <button onClick={fetchLeaderboard} style={{
                padding: '10px 24px', background: '#1cb0f6', color: 'white',
                border: 'none', borderRadius: '8px', cursor: 'pointer',
                fontWeight: 'bold', fontSize: '14px'
            }}>🔄 Thử lại</button>
        </div>
    );

    return (
        <div className="container">
            {(() => {
                const ponyo = getPonyoState({ user });
                const isStreak = ponyo.mood === 'streak';
                return (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
                        <h1 style={{ margin: 0, color: '#1cb0f6' }}>🏆 Bảng Xếp Hạng Từ Vựng</h1>
                        {isStreak && (
                            <div className="ponyo-avatar ponyo-glow" style={{ position: 'relative' }}>
                                <img src={ponyo.image} alt="Streak Ponyo" className="ponyo-leaderboard-badge" style={{ width: '32px', height: '32px', objectFit: 'cover', transform: 'scale(1.2)' }} />
                                <div className="ponyo-tooltip">{ponyo.tooltip}</div>
                            </div>
                        )}
                    </div>
                );
            })()}
            <p style={{ color: '#777', marginBottom: '30px' }}>Những từ bạn "nhớ lâu" nhất dựa trên kết quả luyện tập.</p>

            <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ background: '#f8f8f8', borderBottom: '2px solid #e5e5e5' }}>
                            <th style={{ padding: '20px', textAlign: 'center', width: '80px' }}>Hạng</th>
                            <th style={{ padding: '20px', textAlign: 'left' }}>Từ vựng</th>
                            <th style={{ padding: '20px', textAlign: 'left' }}>Ý nghĩa</th>
                            <th style={{ padding: '20px', textAlign: 'left' }}>Bộ từ</th>
                            <th style={{ padding: '20px', textAlign: 'center' }}>Mức độ ghi nhớ</th>
                        </tr>
                    </thead>
                    <tbody>
                        {topVocabs.length === 0 ? (
                            <tr>
                                <td colSpan="5" style={{ padding: '40px', textAlign: 'center', color: '#999' }}>
                                    Chưa có dữ liệu xếp hạng. Hãy luyện tập nhiều hơn!
                                </td>
                            </tr>
                        ) : (
                            topVocabs.map((vocab, index) => {
                                const levelInfo = getMemoryLevelLabel(vocab.memoryLevel);
                                return (
                                    <tr key={vocab.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                                        <td style={{ padding: '15px', textAlign: 'center' }}>
                                            <div style={{
                                                width: '36px',
                                                height: '36px',
                                                borderRadius: '50%',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                margin: '0 auto',
                                                background: index === 0 ? '#ff9600' : index === 1 ? '#e5e5e5' : index === 2 ? '#cd7f32' : '#f0f0f0',
                                                color: index < 3 ? 'white' : '#777',
                                                fontWeight: 'bold'
                                            }}>
                                                {index + 1}
                                            </div>
                                        </td>
                                        <td style={{ padding: '15px' }}>
                                            <div style={{ fontWeight: 'bold', color: '#1cb0f6', fontSize: '18px' }}>{vocab.word}</div>
                                            <div style={{ color: '#777', fontSize: '14px' }}>{vocab.pronunciation && `/${vocab.pronunciation}/`}</div>
                                        </td>
                                        <td style={{ padding: '15px', fontSize: '16px' }}>{vocab.meaning}</td>
                                        <td style={{ padding: '15px' }}>
                                            <span style={{
                                                padding: '4px 10px',
                                                background: '#f0f0f0',
                                                borderRadius: '12px',
                                                fontSize: '12px',
                                                color: '#666'
                                            }}>
                                                {vocab.vocabularySet?.name || 'Chưa phân loại'}
                                            </span>
                                        </td>
                                        <td style={{ padding: '15px', textAlign: 'center' }}>
                                            <div style={{
                                                display: 'inline-block',
                                                padding: '5px 15px',
                                                borderRadius: '20px',
                                                background: levelInfo.color + '20',
                                                color: levelInfo.color,
                                                fontWeight: 'bold',
                                                fontSize: '14px'
                                            }}>
                                                {levelInfo.text} (Cấp {vocab.memoryLevel || 0})
                                            </div>
                                            <div style={{ width: '100px', height: '6px', background: '#e5e5e5', borderRadius: '3px', margin: '8px auto 0' }}>
                                                <div style={{
                                                    width: `${Math.min(((vocab.memoryLevel || 0) + 1) * 16.6, 100)}%`,
                                                    height: '100%',
                                                    background: levelInfo.color,
                                                    borderRadius: '3px'
                                                }}></div>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            <div style={{ marginTop: '40px', padding: '30px', background: '#f7f7f7', borderRadius: '20px', border: '2px dashed #e5e5e5', textAlign: 'center' }}>
                <h3 style={{ color: '#58cc02' }}>💡 Mẹo nhỏ cho bạn</h3>
                <p style={{ color: '#777' }}>Tiếp tục chơi <strong>Mini Game</strong> hàng ngày để tăng memory level. Cấp độ càng cao, từ vựng sẽ càng xuất hiện ít hơn trong các bài ôn tập vì bộ não bạn đã nhớ chúng rất kỹ!</p>
            </div>
        </div>
    );
}

export default Leaderboard;

