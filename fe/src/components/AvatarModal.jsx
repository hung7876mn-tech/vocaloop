import React, { useState } from 'react';
import './AvatarModal.css';
import { usersService } from '../services/api';
import { useAuth } from '../context/AuthContext';

// Sample data - You can replace these URLs with your own assets
const GIF_AVATARS = [
    'https://media.giphy.com/media/Lp71UWmAAeJHi/giphy.gif',      // Shin-chan studying/writing
    'https://media.giphy.com/media/11sBLVxNs7v6WA/giphy.gif',     // Shin-chan
    'https://media.giphy.com/media/GeimqsH0TLDt4tScGw/giphy.gif', // Cat vibing (Kept)
    'https://media.giphy.com/media/MDJ9IbxxvDUQM/giphy.gif',      // Surprised cat (Kept)
    'https://media.giphy.com/media/arbHBoiUWUgmc/giphy.gif',      // One Punch Man (Saitama OK)
    'https://media.giphy.com/media/mCRJDo24UvJMA/giphy.gif'       // Funny pug (Kept)
];

const STATIC_AVATARS = [
    'https://api.dicebear.com/9.x/adventurer/svg?seed=Felix',
    'https://api.dicebear.com/9.x/adventurer/svg?seed=Aneka',
    'https://api.dicebear.com/9.x/adventurer/svg?seed=Zoe',
    'https://api.dicebear.com/9.x/adventurer/svg?seed=Jack',
    'https://api.dicebear.com/9.x/adventurer/svg?seed=Bella',
    'https://api.dicebear.com/9.x/adventurer/svg?seed=Coco'
];

function AvatarModal({ isOpen, onClose }) {
    const [activeTab, setActiveTab] = useState('gif'); // 'gif' | 'static'
    const { user, updateUser } = useAuth();
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleSelectAvatar = async (url) => {
        setLoading(true);
        try {
            // Updated: Call API to update user avatar
            if (user?.id) {
                await usersService.updateProfile(user.id, { avatar: url });
                // Update local context
                updateUser({ ...user, avatar: url });
            }
            // Close modal with a small delay to show selection effect if needed, 
            // but requirements say "Select immediately -> Close".
            onClose();
        } catch (error) {
            console.error("Failed to update avatar:", error);
            alert("Có lỗi xảy ra khi cập nhật ảnh nền. Vui lòng thử lại.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="avatar-modal-overlay" onClick={onClose}>
            <div className="avatar-modal" onClick={(e) => e.stopPropagation()}>
                <div className="avatar-modal-header">
                    <h2>Chọn ảnh nền</h2>
                    <button className="close-btn" onClick={onClose}>✕</button>
                </div>

                <div className="avatar-modal-tabs">
                    <button
                        className={`tab-btn ${activeTab === 'gif' ? 'active' : ''}`}
                        onClick={() => setActiveTab('gif')}
                    >
                        🎞️ GIF động
                    </button>
                    <button
                        className={`tab-btn ${activeTab === 'static' ? 'active' : ''}`}
                        onClick={() => setActiveTab('static')}
                    >
                        🖼️ Ảnh tĩnh
                    </button>
                </div>

                <div className="avatar-modal-content">
                    <div className="avatar-grid">
                        {activeTab === 'gif' && GIF_AVATARS.map((url, index) => (
                            <div
                                key={index}
                                className={`avatar-item ${user?.avatar === url ? 'selected' : ''}`}
                                onClick={() => handleSelectAvatar(url)}
                            >
                                <img src={url} alt={`Avatar GIF ${index + 1}`} loading="lazy" />
                            </div>
                        ))}

                        {activeTab === 'static' && (
                            <>
                                <div
                                    className="avatar-item upload-item"
                                    onClick={() => document.getElementById('avatar-upload').click()}
                                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#e0f2fe', color: '#0ea5e9' }}
                                >
                                    <span style={{ fontSize: '24px' }}>📤</span>
                                    <span style={{ fontSize: '12px', fontWeight: 'bold', marginTop: '4px' }}>Tải lên</span>
                                    <input
                                        id="avatar-upload"
                                        type="file"
                                        onChange={async (e) => {
                                            const file = e.target.files[0];
                                            if (!file) return;

                                            if (file.size > 5 * 1024 * 1024) {
                                                alert("File quá lớn! Vui lòng chọn ảnh nền dưới 5MB.");
                                                return;
                                            }

                                            const formData = new FormData();
                                            formData.append('file', file);

                                            setLoading(true);
                                            try {
                                                const res = await usersService.uploadAvatar(formData);
                                                if (res.data && res.data.url) {
                                                    handleSelectAvatar(res.data.url);
                                                }
                                            } catch (error) {
                                                console.error("Upload failed:", error);
                                                alert("Upload thất bại. Vui lòng thử lại.");
                                                setLoading(false);
                                            }
                                        }}
                                        style={{ display: 'none' }}
                                        accept="image/*"
                                    />
                                </div>
                                {STATIC_AVATARS.map((url, index) => (
                                    <div
                                        key={index}
                                        className={`avatar-item ${user?.avatar === url ? 'selected' : ''}`}
                                        onClick={() => handleSelectAvatar(url)}
                                    >
                                        <img src={url} alt={`Avatar Static ${index + 1}`} loading="lazy" />
                                    </div>
                                ))}
                            </>
                        )}
                    </div>
                </div>

                <div className="avatar-modal-footer">
                    💡 Mẹo: Ảnh nền động giúp hồ sơ của bạn nổi bật hơn!
                </div>
            </div>
        </div>
    );
}

export default AvatarModal;
