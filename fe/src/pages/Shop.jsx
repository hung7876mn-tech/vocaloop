import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usersService } from '../services/api';
import mascotHappy from '../assets/mascot_happy.png';

import knightImage from '../assets/knight.jpg';
import shieldImage from '../assets/shield.jpg';

// Equipment power descriptions
const EQUIPMENT_INFO = {
    'equip-1': {
        icon: '🗡',
        effectTitle: '+20% XP Combo',
        effectDesc: 'Nhận thêm 20% XP khi trả lời đúng liên tiếp 5 câu trong các game luyện tập.',
        learningBenefit: 'Tăng động lực giữ streak, khuyến khích tập trung cao độ khi luyện tập.',
        source: '🎮 Áp dụng trong 6 game luyện tập'
    },
    'equip-2': {
        icon: '🛡',
        effectTitle: 'Bảo vệ Streak',
        effectDesc: 'Sai 1 câu không mất streak trong game luyện tập. Cooldown: 1 lần mỗi phiên học.',
        learningBenefit: 'Giảm cảm giác "tụt mood" khi sai, giúp người học không nản chí.',
        source: '🎮 Áp dụng trong 6 game luyện tập'
    },
    'equip-3': {
        icon: '🧥',
        effectTitle: '+10% XP SRS',
        effectDesc: 'Nhận thêm 10% XP từ mỗi phiên ôn tập SRS Review.',
        learningBenefit: 'Thưởng thêm cho việc ôn tập đều đặn, khuyến khích học dài hạn.',
        source: '📝 Áp dụng trong SRS Review'
    }
};

function Shop() {
    const { user, refreshUser } = useAuth();
    const [activeTab, setActiveTab] = useState('avatar');
    const [loading, setLoading] = useState(false);
    const [previewItem, setPreviewItem] = useState(null);

    const shopItems = [
        {
            id: 'avatar-1',
            name: 'Ponyo Vui Vẻ',
            price: 500,
            image: 'https://i.pinimg.com/originals/95/2c/f3/952cf3c7fbf9370de3eed6afcc888a1e.gif',
            category: 'avatar',
            minLevel: 1
        },
        {
            id: 'avatar-2',
            name: 'Shin-chan',
            price: 1000,
            image: 'https://cdn.tienphong.vn/images/793d5298057504ea09345b85a4008eb4046ab3d8234b2160a44442fb5340b31531226420f121f6f2dcb389f8b5f5c7a5/shin_ZXMK.gif',
            category: 'avatar',
            minLevel: 3
        },
        {
            id: 'avatar-3',
            name: 'Ponyo Chiến Binh',
            price: 5000,
            image: 'https://i.pinimg.com/originals/d7/b8/9d/d7b89d642633e3b0e9f39e783968b9d5.gif',
            category: 'avatar',
            minLevel: 10
        },
        {
            id: 'equip-1',
            name: 'Kiếm Ánh Sáng',
            price: 1500,
            image: 'https://kenh14cdn.com/2018/7/19/3-15319933505441659464690.jpg',
            category: 'equipment',
            minLevel: 5
        },
        {
            id: 'equip-2',
            name: 'Khiên Bảo Vệ',
            price: 1200,
            image: shieldImage,
            category: 'equipment',
            minLevel: 4
        },
        {
            id: 'equip-3',
            name: 'Giáp Hiệp Sĩ',
            price: 2500,
            image: knightImage,
            category: 'equipment',
            minLevel: 8
        }
    ];

    const isOwned = (itemId) => {
        return user?.ownedItems?.includes(itemId);
    };

    const isEquipped = (itemImage) => {
        return user?.avatar === itemImage;
    };

    const handleEquip = async (item) => {
        if (loading) return;

        try {
            setLoading(true);
            await usersService.updateProfile(user.id, { avatar: item.image });
            alert(`Đã trang bị ${item.name} thành công!`);
            await refreshUser();
        } catch (error) {
            console.error('Lỗi khi trang bị vật phẩm:', error);
            alert('Có lỗi xảy ra khi trang bị vật phẩm.');
        } finally {
            setLoading(false);
        }
    };

    const handleBuy = async (item) => {
        if (loading) return;

        if ((user?.coins || 0) < item.price) {
            alert('Bạn không đủ Coins để mua vật phẩm này!');
            return;
        }

        const confirmBuy = window.confirm(`Bạn có chắc muốn mua "${item.name}" với giá ${item.price} coins?`);
        if (!confirmBuy) return;

        try {
            setLoading(true);
            const response = await usersService.buyItem(item.id);

            if (response.data.success) {
                alert(`Chúc mừng! Bạn đã mua thành công ${item.name}.`);
                await refreshUser();
            } else {
                alert(response.data.message || 'Có lỗi xảy ra khi mua vật phẩm.');
            }
        } catch (error) {
            console.error('Lỗi khi mua vật phẩm:', error);
            alert(error.response?.data?.message || 'Có lỗi xảy ra khi mua vật phẩm. Vui lòng thử lại.');
        } finally {
            setLoading(false);
        }
    };

    const userLevel = user?.level || 1;

    // Level progress bar component
    const LevelProgressBar = ({ currentLevel, requiredLevel }) => {
        const progress = Math.min(100, (currentLevel / requiredLevel) * 100);
        return (
            <div style={{ width: '100%', marginTop: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: '700', color: '#9ca3af', marginBottom: '4px' }}>
                    <span>Lv{currentLevel}</span>
                    <span>Lv{requiredLevel}</span>
                </div>
                <div style={{
                    width: '100%', height: '6px', background: '#e5e7eb',
                    borderRadius: '3px', overflow: 'hidden'
                }}>
                    <div style={{
                        width: `${progress}%`, height: '100%',
                        background: progress >= 100
                            ? 'linear-gradient(90deg, #58cc02, #46a302)'
                            : 'linear-gradient(90deg, #fbbf24, #f59e0b)',
                        borderRadius: '3px',
                        transition: 'width 0.6s ease-out'
                    }}></div>
                </div>
            </div>
        );
    };

    return (
        <div className="container">
            {/* Shop Styles */}
            <style>{`
                .shop-locked-card {
                    position: relative;
                    border: 2px solid #d1d5db !important;
                    box-shadow: 0 0 12px rgba(156, 163, 175, 0.2) !important;
                    transition: all 0.3s ease;
                }
                .shop-locked-card:hover {
                    border-color: #9ca3af !important;
                    box-shadow: 0 0 20px rgba(156, 163, 175, 0.35) !important;
                    transform: translateY(-2px);
                }
                .shop-locked-overlay {
                    position: absolute;
                    inset: 0;
                    background: rgba(255, 255, 255, 0.15);
                    z-index: 5;
                    pointer-events: none;
                    border-radius: inherit;
                }
                .shop-lock-badge {
                    position: absolute;
                    top: 10px;
                    right: 10px;
                    width: 30px;
                    height: 30px;
                    background: rgba(255, 255, 255, 0.9);
                    backdrop-filter: blur(4px);
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 14px;
                    z-index: 6;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
                }
                .shop-preview-btn {
                    width: auto;
                    padding: 8px 20px;
                    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
                    color: white;
                    border: none;
                    border-radius: 12px;
                    font-weight: 700;
                    font-size: 13px;
                    cursor: pointer;
                    box-shadow: 0 4px 0 #4f46e5;
                    transition: all 0.15s ease;
                    display: flex;
                    align-items: center;
                    gap: 4px;
                }
                .shop-preview-btn:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 5px 0 #4f46e5;
                    filter: brightness(1.05);
                }
                .shop-preview-btn:active {
                    transform: translateY(2px);
                    box-shadow: 0 2px 0 #4f46e5;
                }

                /* Preview Modal */
                .preview-modal-overlay {
                    position: fixed;
                    inset: 0;
                    background: rgba(0,0,0,0.5);
                    backdrop-filter: blur(4px);
                    z-index: 1000;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    animation: fadeIn 0.2s ease;
                }
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                .preview-modal {
                    background: white;
                    border-radius: 20px;
                    width: 420px;
                    max-width: 90vw;
                    overflow: hidden;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.2);
                    animation: slideUp 0.3s ease-out;
                }
                @keyframes slideUp {
                    from { transform: translateY(20px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
                .preview-modal-image {
                    width: 100%;
                    height: 200px;
                    object-fit: cover;
                }
                .preview-modal-body {
                    padding: 24px;
                }
                .preview-power-card {
                    background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
                    border: 2px solid #bae6fd;
                    border-radius: 14px;
                    padding: 16px;
                    margin: 16px 0;
                }
                .preview-benefit-card {
                    background: #f0fdf4;
                    border: 1.5px solid #bbf7d0;
                    border-radius: 12px;
                    padding: 14px;
                    margin: 12px 0;
                }
                .preview-close-btn {
                    width: 100%;
                    padding: 12px;
                    background: #f3f4f6;
                    border: 2px solid #e5e7eb;
                    border-radius: 12px;
                    font-weight: 700;
                    color: #6b7280;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    font-size: 14px;
                    margin-top: 8px;
                }
                .preview-close-btn:hover {
                    background: #e5e7eb;
                    color: #374151;
                }
                .locked-unlock-text {
                    font-size: 12px;
                    font-weight: 700;
                    color: #f59e0b;
                    margin-top: 2px;
                }
            `}</style>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                <h1 style={{ color: '#1cb0f6', margin: 0 }}>Cửa hàng</h1>
                <div style={{
                    background: '#ffc800',
                    padding: '10px 20px',
                    borderRadius: '15px',
                    color: 'white',
                    fontWeight: 'bold',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    boxShadow: '0 4px 0 #e5a500'
                }}>
                    <span style={{ fontSize: '20px' }}>🪙</span>
                    <span>{user?.coins || 0} Coins của bạn</span>
                </div>
            </div>

            <div className="shop-tabs" style={{ display: 'flex', gap: '20px', borderBottom: '2px solid #e5e5e5', marginBottom: '30px' }}>
                <button
                    onClick={() => setActiveTab('avatar')}
                    style={{
                        padding: '10px 20px',
                        background: 'none',
                        border: 'none',
                        fontWeight: 'bold',
                        color: activeTab === 'avatar' ? '#1cb0f6' : '#777',
                        borderBottom: activeTab === 'avatar' ? '3px solid #1cb0f6' : '3px solid transparent',
                        cursor: 'pointer',
                        marginBottom: '-2px'
                    }}
                >
                    👤 Ảnh đại diện
                </button>
                <button
                    onClick={() => setActiveTab('equipment')}
                    style={{
                        padding: '10px 20px',
                        background: 'none',
                        border: 'none',
                        fontWeight: 'bold',
                        color: activeTab === 'equipment' ? '#1cb0f6' : '#777',
                        borderBottom: activeTab === 'equipment' ? '3px solid #1cb0f6' : '3px solid transparent',
                        cursor: 'pointer',
                        marginBottom: '-2px'
                    }}
                >
                    🎒 Vật phẩm trang bị
                </button>

            </div>

            <div className="card-grid">
                {shopItems.filter(item => item.category === activeTab).map(item => {
                    const owned = isOwned(item.id);
                    const canEquip = item.category === 'avatar';
                    const equipped = canEquip && isEquipped(item.image);
                    const isLocked = (item.minLevel || 0) > userLevel;
                    const equipInfo = EQUIPMENT_INFO[item.id];

                    return (
                        <div
                            key={item.id}
                            className={`card shop-card ${isLocked ? 'shop-locked-card' : ''}`}
                            style={{ padding: '0', overflow: 'hidden', position: 'relative' }}
                            title={isLocked ? 'Tiếp tục học để mở vật phẩm này' : ''}
                        >
                            {/* Subtle Glass Overlay for Locked Items */}
                            {isLocked && <div className="shop-locked-overlay"></div>}

                            {/* Lock Badge — Top Right Corner */}
                            {isLocked && (
                                <div className="shop-lock-badge">
                                    🔒
                                </div>
                            )}

                            {/* Image */}
                            <div style={{ height: '200px', background: '#f0f0f0', overflow: 'hidden', position: 'relative' }}>
                                <img
                                    src={item.image}
                                    alt={item.name}
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover',
                                        filter: isLocked ? 'saturate(0.6) brightness(0.95)' : 'none',
                                        transition: 'filter 0.3s ease'
                                    }}
                                />
                                {equipped && (
                                    <div style={{
                                        position: 'absolute',
                                        top: '10px',
                                        right: '10px',
                                        background: '#58cc02',
                                        color: 'white',
                                        padding: '5px 10px',
                                        borderRadius: '10px',
                                        fontWeight: 'bold',
                                        fontSize: '12px',
                                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                                    }}>
                                        Đang sử dụng
                                    </div>
                                )}
                                {owned && !equipped && (
                                    <div style={{
                                        position: 'absolute',
                                        top: '10px',
                                        right: '10px',
                                        background: '#58cc02',
                                        color: 'white',
                                        padding: '5px 10px',
                                        borderRadius: '10px',
                                        fontWeight: 'bold',
                                        fontSize: '12px'
                                    }}>
                                        Đã sở hữu
                                    </div>
                                )}
                            </div>

                            {/* Card Content */}
                            <div style={{ padding: '16px 20px 20px', textAlign: 'center' }}>
                                <h3 style={{ marginBottom: '4px', fontSize: '16px' }}>{item.name}</h3>

                                {/* Locked: Show unlock level text + progress */}
                                {isLocked && (
                                    <>
                                        <div className="locked-unlock-text">
                                            🔓 Mở ở Level {item.minLevel}
                                        </div>
                                        <LevelProgressBar currentLevel={userLevel} requiredLevel={item.minLevel} />
                                    </>
                                )}

                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginTop: isLocked ? '12px' : '15px'
                                }}>
                                    <div style={{ fontWeight: 'bold', color: '#ffc800', fontSize: '18px' }}>
                                        $ {item.price.toLocaleString()}
                                    </div>

                                    {/* Locked → "Xem sức mạnh" button */}
                                    {isLocked ? (
                                        <button
                                            className="shop-preview-btn"
                                            onClick={() => setPreviewItem(item)}
                                        >
                                            ✨ Xem sức mạnh
                                        </button>
                                    ) : owned ? (
                                        canEquip ? (
                                            <button
                                                onClick={() => handleEquip(item)}
                                                disabled={loading || equipped}
                                                className="btn"
                                                style={{
                                                    width: 'auto',
                                                    padding: '8px 25px',
                                                    background: equipped ? '#e5e5e5' : '#1cb0f6',
                                                    color: equipped ? '#afafaf' : 'white',
                                                    boxShadow: equipped ? 'none' : '0 4px 0 #1480b3',
                                                    cursor: (loading || equipped) ? 'default' : 'pointer'
                                                }}
                                            >
                                                {equipped ? 'Đang dùng' : 'Trang bị'}
                                            </button>
                                        ) : (
                                            <button
                                                disabled
                                                className="btn"
                                                style={{
                                                    width: 'auto',
                                                    padding: '8px 25px',
                                                    background: '#e5e5e5',
                                                    color: '#afafaf',
                                                    boxShadow: 'none',
                                                    cursor: 'default'
                                                }}
                                            >
                                                Đã sở hữu
                                            </button>
                                        )
                                    ) : (
                                        <button
                                            onClick={() => handleBuy(item)}
                                            disabled={loading}
                                            className="btn"
                                            style={{
                                                width: 'auto',
                                                padding: '8px 25px',
                                                background: '#58cc02',
                                                color: 'white',
                                                boxShadow: '0 4px 0 #46a302',
                                                cursor: loading ? 'not-allowed' : 'pointer'
                                            }}
                                        >
                                            Mua
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>



            {/* ✨ PREVIEW MODAL */}
            {previewItem && (() => {
                const equipInfo = EQUIPMENT_INFO[previewItem.id];
                const progress = Math.min(100, (userLevel / previewItem.minLevel) * 100);

                return (
                    <div className="preview-modal-overlay" onClick={() => setPreviewItem(null)}>
                        <div className="preview-modal" onClick={e => e.stopPropagation()}>
                            {/* Item Image */}
                            <div style={{ position: 'relative' }}>
                                <img
                                    src={previewItem.image}
                                    alt={previewItem.name}
                                    className="preview-modal-image"
                                />
                                <div style={{
                                    position: 'absolute',
                                    bottom: 0,
                                    left: 0,
                                    right: 0,
                                    height: '60px',
                                    background: 'linear-gradient(transparent, rgba(0,0,0,0.4))'
                                }}></div>
                                <div style={{
                                    position: 'absolute',
                                    bottom: '12px',
                                    left: '20px',
                                    color: 'white',
                                    fontWeight: '800',
                                    fontSize: '22px',
                                    textShadow: '0 2px 8px rgba(0,0,0,0.3)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px'
                                }}>
                                    {equipInfo?.icon || '🎁'} {previewItem.name}
                                </div>
                            </div>

                            <div className="preview-modal-body">
                                {/* Power Card */}
                                {equipInfo ? (
                                    <>
                                        <div className="preview-power-card">
                                            <div style={{ fontSize: '13px', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                                                ⚡ Sức mạnh: {equipInfo.effectTitle}
                                            </div>
                                            <div style={{ fontSize: '14px', color: '#334155', lineHeight: '1.5' }}>
                                                {equipInfo.effectDesc}
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '8px', fontStyle: 'italic' }}>
                                                {equipInfo.source}
                                            </div>
                                        </div>

                                        <div className="preview-benefit-card">
                                            <div style={{ fontSize: '13px', fontWeight: '800', color: '#15803d', marginBottom: '6px' }}>
                                                🧠 Hỗ trợ học tập
                                            </div>
                                            <div style={{ fontSize: '13px', color: '#374151', lineHeight: '1.5' }}>
                                                {equipInfo.learningBenefit}
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <div style={{
                                        background: '#fef3c7',
                                        border: '2px solid #fde68a',
                                        borderRadius: '14px',
                                        padding: '16px',
                                        margin: '16px 0',
                                        textAlign: 'center'
                                    }}>
                                        <div style={{ fontSize: '28px', marginBottom: '8px' }}>🎨</div>
                                        <div style={{ fontWeight: '700', color: '#92400e' }}>
                                            Ảnh đại diện độc quyền
                                        </div>
                                        <div style={{ fontSize: '13px', color: '#a16207', marginTop: '4px' }}>
                                            Trang bị để nổi bật hơn trong bảng xếp hạng!
                                        </div>
                                    </div>
                                )}

                                {/* Level Progress */}
                                <div style={{
                                    background: '#f9fafb',
                                    border: '1.5px solid #e5e7eb',
                                    borderRadius: '12px',
                                    padding: '14px',
                                    marginTop: '12px'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#374151' }}>
                                            Tiến độ mở khóa
                                        </span>
                                        <span style={{
                                            fontSize: '12px',
                                            fontWeight: '800',
                                            color: progress >= 100 ? '#16a34a' : '#f59e0b',
                                            background: progress >= 100 ? '#dcfce7' : '#fef9c3',
                                            padding: '2px 8px',
                                            borderRadius: '8px'
                                        }}>
                                            {progress >= 100 ? '✅ Sẵn sàng!' : `${Math.round(progress)}%`}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '700', color: '#6b7280', marginBottom: '6px' }}>
                                        <span>Level {userLevel} (Bạn)</span>
                                        <span>Level {previewItem.minLevel}</span>
                                    </div>
                                    <div style={{
                                        width: '100%', height: '10px', background: '#e5e7eb',
                                        borderRadius: '5px', overflow: 'hidden'
                                    }}>
                                        <div style={{
                                            width: `${progress}%`, height: '100%',
                                            background: progress >= 100
                                                ? 'linear-gradient(90deg, #22c55e, #16a34a)'
                                                : 'linear-gradient(90deg, #fbbf24, #f59e0b)',
                                            borderRadius: '5px',
                                            transition: 'width 0.6s ease-out'
                                        }}></div>
                                    </div>
                                    <div style={{ textAlign: 'center', marginTop: '8px', fontSize: '12px', color: '#9ca3af' }}>
                                        {progress >= 100
                                            ? 'Bạn đã đủ level để mua vật phẩm này!'
                                            : `Còn ${previewItem.minLevel - userLevel} level nữa — tiếp tục học nhé! 💪`}
                                    </div>
                                </div>

                                <button
                                    className="preview-close-btn"
                                    onClick={() => setPreviewItem(null)}
                                >
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}
        </div>
    );
}

export default Shop;
