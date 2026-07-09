import { useState, useEffect } from 'react';
import { usersService, vocabSetsService } from '../services/api';

function Dashboard() {
    const [stats, setStats] = useState({
        totalUsers: 0, admins: 0, regularUsers: 0,
        totalSets: 0, totalVocabularies: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            const [userStats, setStats] = await Promise.all([
                usersService.getAdminStats(),
                vocabSetsService.getAdminStats(),
            ]);
            setStats({
                totalUsers: userStats.data.totalUsers,
                admins: userStats.data.adminCount,
                regularUsers: userStats.data.regularUsers,
                totalSets: setStats.data.totalSets,
                totalVocabularies: setStats.data.totalVocabularies,
            });
        } catch (error) {
            console.error('Error loading stats:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <p style={{ textAlign: 'center', padding: '40px', color: '#999' }}>Đang tải...</p>;
    }

    const statCards = [
        { label: 'Tổng người dùng', value: stats.totalUsers, icon: '👥', color: '#1cb0f6' },
        { label: 'Admin', value: stats.admins, icon: '🔐', color: '#ce82ff' },
        { label: 'Người dùng', value: stats.regularUsers, icon: '👤', color: '#58cc02' },
        { label: 'Bộ từ vựng', value: stats.totalSets, icon: '📚', color: '#ff9600' },
        { label: 'Tổng từ vựng', value: stats.totalVocabularies, icon: '📝', color: '#ff4b4b' },
    ];

    return (
        <div>
            <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                {statCards.map((card, i) => (
                    <div key={i} className="stat-card" style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '24px',
                        border: '2px solid #e5e5e5',
                        borderBottom: `4px solid ${card.color}`,
                        transition: 'all 0.3s',
                        cursor: 'default'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ fontSize: '14px', color: '#888', fontWeight: '600', marginBottom: '8px' }}>{card.label}</div>
                                <div style={{ fontSize: '32px', fontWeight: '800', color: '#333' }}>{card.value}</div>
                            </div>
                            <div style={{
                                width: '50px', height: '50px', borderRadius: '50%',
                                background: `${card.color}20`, display: 'flex',
                                alignItems: 'center', justifyContent: 'center', fontSize: '24px'
                            }}>{card.icon}</div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="table-container" style={{
                background: 'white', borderRadius: '16px',
                border: '2px solid #e5e5e5', overflow: 'hidden'
            }}>
                <div style={{ padding: '24px' }}>
                    <h2 style={{ margin: 0, fontSize: '18px', color: '#333' }}>📊 Tổng quan hệ thống</h2>
                </div>
                <div style={{ padding: '40px', textAlign: 'center', color: '#888' }}>
                    <p style={{ fontSize: '60px', marginBottom: '20px' }}>🎯</p>
                    <h3>Chào mừng đến Admin Panel</h3>
                    <p style={{ marginTop: '10px' }}>Sử dụng menu bên trái để quản lý hệ thống</p>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
