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
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group" style={{ textAlign: 'center', marginBottom: '24px' }}>
                        <div style={{
                            width: '100px',
                            height: '100px',
                            borderRadius: '50%',
                            margin: '0 auto 12px',
                            overflow: 'hidden',
                            border: '3px solid #58cc02',
                            background: '#f3f4f6',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <img src={formData.avatar || mascotIdle} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.2)' }} />
                        </div>
                        <label
                            htmlFor="avatar-upload"
                            style={{
                                cursor: 'pointer',
                                color: '#58cc02',
                                fontWeight: '700',
                                fontSize: '14px',
                                display: 'block'
                            }}
                        >
                            ĐỔI ẢNH ĐẠI DIỆN
                        </label>
                        <span style={{ fontSize: '12px', color: '#9ca3af', marginTop: '4px', display: 'block' }}>
                            Tải ảnh đại diện của bạn lên
                        </span>
                        <input
                            id="avatar-upload"
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            style={{ display: 'none' }}
                        />

                        {/* Level Badge */}
                        <div className="profile-level-badge">
                            <span className="level-number">Level {user?.level || 1}</span>
                            <span className="level-title">{user?.title || 'Người mới'}</span>
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Tên hiển thị</label>
                        <input
                            type="text"
                            name="username"
                            className="form-control"
                            value={formData.username}
                            onChange={handleChange}
                            placeholder="Nhập tên hiển thị"
                        />
                    </div>

                    <div className="form-group">
                        <label>Ngày sinh</label>
                        <input
                            type="date"
                            name="dob"
                            className="form-control"
                            value={formData.dob}
                            onChange={handleChange}
                        />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div className="form-group">
                            <label>Ngày bắt đầu học</label>
                            <input
                                type="date"
                                name="learningStartDate"
                                className="form-control"
                                value={formData.learningStartDate}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label>Mục tiêu thi (Ngày)</label>
                            <input
                                type="date"
                                name="examDate"
                                className="form-control"
                                value={formData.examDate}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Mục tiêu bản thân</label>
                        <textarea
                            name="personalGoal"
                            className="form-control"
                            value={formData.personalGoal}
                            onChange={handleChange}
                            placeholder="Ví dụ: Đạt 7.0 IELTS trong 6 tháng..."
                        />
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn-cancel" onClick={onClose}>
                            Hủy
                        </button>
                        <button type="submit" className="btn-save">
                            Lưu thay đổi
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default UserProfileModal;
