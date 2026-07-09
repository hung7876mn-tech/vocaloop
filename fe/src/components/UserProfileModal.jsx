import React, { useState, useEffect } from 'react';
import './UserProfileModal.css';
import mascotIdle from '../assets/mascot_idle.png';

const UserProfileModal = ({ isOpen, onClose, user, onUpdate }) => {
    const [formData, setFormData] = useState({
        username: '',
        dob: '',
        learningStartDate: '',
        examDate: '',
        personalGoal: '',
        avatar: ''
    });

    useEffect(() => {
        if (user) {
            setFormData({
                username: user.username || '',
                dob: user.dob || '',
                learningStartDate: user.learningStartDate || '',
                examDate: user.examDate || '',
                personalGoal: user.personalGoal || '',
                avatar: user.avatar || ''
            });
        }
    }, [user, isOpen]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({
                    ...prev,
                    avatar: reader.result
                }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onUpdate({ ...user, ...formData });
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Hồ sơ của bạn</h2>
                    <button className="modal-close-btn" onClick={onClose}>×</button>
                </div>

                {/* Avatar & User Info Section */}
                <div className="profile-hero-section">
                    <div className="avatar-ring-animated">
                        <img src={formData.avatar || mascotIdle} alt="Avatar" className="avatar-img" />
                        <div className="level-badge-animated">Lv.{user?.level || 1}</div>
                    </div>
                    
                    <h3 className="display-username">{formData.username || 'Chưa đặt tên'}</h3>
                    <p className="user-title">{user?.title || 'Người mới bắt đầu'}</p>
                    
                    {/* User ID Card */}
                    <div className="user-id-card-modern">
                        <div className="id-left">
                            <span className="id-label">ID:</span>
                            <span className="id-value">{user?.id || 'N/A'}</span>
                        </div>
                        <button 
                            className="copy-id-btn-modern"
                            onClick={() => {
                                navigator.clipboard.writeText(user?.id?.toString() || '');
                                alert('✅ Đã copy ID!');
                            }}
                        >
                            📋 Copy
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit}>
                    {/* Avatar Upload */}
                    <div className="avatar-upload-section">
                        <label htmlFor="avatar-upload" className="upload-btn">
                            <span className="upload-icon">📷</span>
                            <span>Đổi ảnh đại diện</span>
                        </label>
                        <input
                            id="avatar-upload"
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                        />
                    </div>

                    {/* Form Fields */}
                    <div className="form-fields-grid">
                        <div className="form-group-modern">
                            <label className="field-label">Tên hiển thị</label>
                            <input
                                type="text"
                                name="username"
                                className="field-input"
                                value={formData.username}
                                onChange={handleChange}
                                placeholder="Nhập tên hiển thị"
                            />
                        </div>

                        <div className="form-group-modern">
                            <label className="field-label">Ngày sinh</label>
                            <input
                                type="date"
                                name="dob"
                                className="field-input"
                                value={formData.dob}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group-modern">
                            <label className="field-label">Ngày bắt đầu học</label>
                            <input
                                type="date"
                                name="learningStartDate"
                                className="field-input"
                                value={formData.learningStartDate}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group-modern">
                            <label className="field-label">Mục tiêu thi (Ngày)</label>
                            <input
                                type="date"
                                name="examDate"
                                className="field-input"
                                value={formData.examDate}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="form-group-modern full-width">
                        <label className="field-label">Mục tiêu bản thân</label>
                        <textarea
                            name="personalGoal"
                            className="field-textarea"
                            value={formData.personalGoal}
                            onChange={handleChange}
                            placeholder="Ví dụ: Đạt 7.0 IELTS trong 6 tháng..."
                            rows="3"
                        />
                    </div>

                    {/* Action Buttons */}
                    <div className="modal-actions-modern">
                        <button type="button" className="btn-cancel-modern" onClick={onClose}>
                            Hủy
                        </button>
                        <button type="submit" className="btn-save-modern">
                            💾 Lưu thay đổi
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default UserProfileModal;
