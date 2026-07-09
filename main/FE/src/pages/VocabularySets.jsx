import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { setsService, vocabService } from '../services/api';
import mascotImage from '../assets/mascot_idle.png';
import LearningModal from '../components/LearningModal';
import LearningPathModal from '../components/LearningPathModal';
import './VocabularySets.css';
import '../styles/LearningPathJourney.css';

const SYSTEM_SET_NAME = 'bộ từ vựng của tôi';
const SYSTEM_SET_DESC = 'hãy cho những từ đầu tiên của bạn vào';
const AVAILABLE_PACK_FILTER_TABS = ['Tất cả', 'THPT', 'Sách IELTS', 'IELTS', 'TOEIC'];
const AVAILABLE_PACK_CATEGORIES = [
    {
        name: 'THPT', slug: 'thpt', cards: [
            { title: "📚 100 TỪ VỰNG TRỌNG ĐIỂM 2025 (SGK + COLLOCATION + PHRASAL VERB)", status: 'not-started', progress: 0 },
            { title: "📚 5 Chủ Đề Từ Vựng Tiếng Anh Chắc Chắn Xuất Hiện Trong Kỳ Thi", status: 'not-started', progress: 0 }
        ]
    },
    {
        name: 'Sách IELTS', slug: 'sach-ielts', cards: [
            { title: "📚 100 Vocabulary in Use - Pre-intermediate & Intermediate", status: 'not-started', progress: 0 },
            { title: "📚 100 Vocabulary In Use - Upper-Intermediate", status: 'not-started', progress: 0 }
        ]
    },
    {
        name: 'IELTS', slug: 'ielts', cards: [
            { title: "📚 IELTS theo chủ đề", status: 'not-started', progress: 0 },
            { title: "📚 IELTS theo kỹ năng trong bài thi", status: 'not-started', progress: 0 }
        ]
    },
    {
        name: 'TOEIC', slug: 'toeic', cards: [
            { title: "📚 TOEIC 0-500+", status: 'not-started', progress: 0 },
            { title: "📚 TOEIC theo kỹ năng trong bài thi", status: 'not-started', progress: 0 }
        ]
    }
];
const AVAILABLE_PACK_COUNT = AVAILABLE_PACK_CATEGORIES.reduce((sum, category) => sum + category.cards.length, 0);

function VocabularySets() {
    const [sets, setSets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [activeTab, setActiveTab] = useState('all'); // 'all' | 'mine' | 'available'
    const [availableCategoryTab, setAvailableCategoryTab] = useState('Tất cả');
    const [selectedAvailablePackTitle, setSelectedAvailablePackTitle] = useState('');
    const [isAvailablePackModalOpen, setIsAvailablePackModalOpen] = useState(false);
    const [formData, setFormData] = useState({ name: '', description: '' });

    // Learning Modal State
    const [viewingSet, setViewingSet] = useState(null);
    const [modalVocabs, setModalVocabs] = useState([]);
    const [isLoadingModal, setIsLoadingModal] = useState(false);
    const [modalOrigin, setModalOrigin] = useState(null);

    const location = useLocation();
    const navigate = useNavigate();

    useEffect(() => {
        loadSets();
    }, [location.key]);

    const loadSets = async () => {
        try {
            const response = await setsService.getAll();
            setSets(response.data);
        } catch (error) {
            console.error('Error loading sets:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await setsService.create(formData);
            setShowModal(false);
            setFormData({ name: '', description: '' });
            loadSets();
        } catch (error) {
            console.error('Error saving set:', error);
        }
    };

    const handleDelete = async (e, id) => {
        e.preventDefault(); // Prevent navigation if button is inside Link
        e.stopPropagation();
        if (window.confirm('Bạn có chắc muốn xóa bộ từ vựng này?')) {
            try {
                await setsService.delete(id);
                loadSets();
            } catch (error) {
                console.error('Error deleting set:', error);
            }
        }
    };

    const openAddModal = () => {
        setFormData({ name: '', description: '' });
        setShowModal(true);
    };

    const copySet = (e, setName) => {
        e.preventDefault();
        e.stopPropagation();
        navigator.clipboard.writeText(setName);
        // Could use a toast notification here
        alert('Đã sao chép tên bộ từ!');
    };

    const shareSet = (e, setId) => {
        e.preventDefault();
        e.stopPropagation();
        const url = `${window.location.origin}/sets/${setId}`;
        navigator.clipboard.writeText(url);
        alert('Đã sao chép link chia sẻ!');
    };

    const handleSetClick = async (e, set) => {
        // 1. Capture Coordinates for Animation
        const rect = e.currentTarget.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        setModalOrigin({ x: centerX, y: centerY });

        // 2. Open Modal Immediate (Skeleton State)
        setViewingSet(set);
        setIsLoadingModal(true);

        // 3. Fetch Data
        try {
            const response = await vocabService.getBySet(set.id);
            setModalVocabs(response.data);
        } catch (error) {
            console.error('Error fetching vocabs:', error);
            setModalVocabs([]);
        } finally {
            setIsLoadingModal(false);
        }
    };

    const closeLearningModal = () => {
        setViewingSet(null);
        setModalVocabs([]);
        setModalOrigin(null);
    };

    const handleAvailablePackClick = (e, title) => {
        e.preventDefault();
        setSelectedAvailablePackTitle(title);
        setIsAvailablePackModalOpen(true);
    };

    const isAvailableSet = (set) => {
        const source = String(set?.source || '').toLowerCase();
        const provider = String(set?.provider || '').toLowerCase();
        const setType = String(set?.setType || '').toLowerCase();
        const createdBy = String(set?.createdBy || '').toLowerCase();

        if (set?.isSystem === true || set?.isTemplate === true || set?.isAiGenerated === true) return true;
        if (['system', 'ai', 'template', 'curated', 'recommended'].includes(source)) return true;
        if (['system', 'ai'].includes(provider)) return true;
        if (['system', 'ai', 'template'].includes(setType)) return true;
        if (['system', 'ai'].includes(createdBy)) return true;

        const normalizedName = String(set?.name || '').trim().toLowerCase();
        const normalizedDesc = String(set?.description || '').trim().toLowerCase();
        return normalizedName === SYSTEM_SET_NAME && normalizedDesc === SYSTEM_SET_DESC;
    };

    const mineSets = sets.filter(set => !isAvailableSet(set));
    const visibleAvailableCategories = availableCategoryTab === 'Tất cả'
        ? AVAILABLE_PACK_CATEGORIES
        : AVAILABLE_PACK_CATEGORIES.filter(category => category.name === availableCategoryTab);

    const filteredSets = activeTab === 'mine'
        ? mineSets
        : sets;

    if (loading) {
        return (
            <div className="vocabulary-sets-page loading-container">
                <div className="loader"></div>
                <p className="loading-text">Đang tải dữ liệu...</p>
            </div>
        );
    }

    return (
        <div className="vocabulary-sets-page">
            <div className="page-header-section">
                <div className="header-content-wrapper">
                    <div>
                        <h1 className="page-title">Kho Từ Vựng Ponyo</h1>
                        <p className="page-subtitle">Ponyo đang theo dõi và đánh giá mức độ ghi nhớ của bạn</p>
                    </div>
                    <img src={mascotImage} alt="Mascot" className="header-mascot" />
                </div>

                <div className="sets-controls">
                    <div className="tabs-container">
                        <button
                            className={`filter-tab ${activeTab === 'all' ? 'active' : ''}`}
                            onClick={() => setActiveTab('all')}
                        >
                            Tất cả ({sets.length})
                        </button>
                        <button
                            className={`filter-tab ${activeTab === 'mine' ? 'active' : ''}`}
                            onClick={() => setActiveTab('mine')}
                        >
                            Đã có từ ({mineSets.length})
                        </button>
                        <button
                            className={`filter-tab ${activeTab === 'available' ? 'active' : ''}`}
                            onClick={() => setActiveTab('available')}
                        >
                            Có Sẵn ({AVAILABLE_PACK_COUNT})
                        </button>
                    </div>
                    <button className="btn-create-new" onClick={openAddModal}>
                        <span className="icon-plus">+</span> Tạo bộ từ mới
                    </button>
                </div>
            </div>

            {/* Sets Grid / Available Packs */}
            {activeTab === 'available' ? (
                <div className="learning-path-journey-section">
                    <div className="learning-path-journey-header">
                        <h3 className="learning-path-journey-title">Lộ trình học do Ponyo đề xuất</h3>
                    </div>
                    <p className="learning-path-journey-subtitle">
                        Dựa trên mục tiêu của bạn, Ponyo gợi ý lộ trình phù hợp nhất
                    </p>
                    <p className="learning-path-journey-helper">
                        Bộ từ vựng hệ thống gợi ý sẵn để học
                    </p>
                    <div className="learning-path-filter-row">
                        {AVAILABLE_PACK_FILTER_TABS.map((tab) => (
                            <button
                                key={tab}
                                className={`pill-btn ${availableCategoryTab === tab ? 'active' : ''}`}
                                onClick={() => setAvailableCategoryTab(tab)}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    {visibleAvailableCategories.map((category) => (
                        <div className="learning-path-category" key={category.slug} style={{ marginBottom: availableCategoryTab === 'Tất cả' ? '32px' : '18px' }}>
                            <h4 className="learning-path-category-header">
                                {category.name}
                                <span className="learning-path-category-count">{category.cards.length} bộ từ</span>
                            </h4>
                            <div className="learning-path-category-divider"></div>
                            <div className="card-grid learning-path-grid">
                                {category.cards.map((card, index) => (
                                    <div
                                        key={`${category.slug}-${index}`}
                                        onClick={(e) => handleAvailablePackClick(e, card.title)}
                                        className={`card learning-path-card category-${category.slug} status-${card.status}`}
                                        style={{ '--learning-path-delay': `${index * 0.06}s` }}
                                    >
                                        <div className="learning-path-card-head">
                                            <div className="learning-path-icon-shell" aria-hidden="true">
                                                <span className="learning-path-icon">🧭</span>
                                            </div>
                                            <div className={`progress-badge ${card.status === 'completed' ? 'badge-completed' :
                                                card.status === 'in-progress' ? 'badge-in-progress' : 'badge-new'}`}>
                                                {card.status === 'completed' ? '✔ Hoàn thành' :
                                                    card.status === 'in-progress' ? '🔄 Đang học' : '🔰 Mới'}
                                            </div>
                                        </div>

                                        <div className="learning-path-card-copy">
                                            <h3 className="learning-path-card-title" title={card.title}>{card.title}</h3>
                                            <p className="learning-path-card-subtitle">Điểm bắt đầu cho hành trình này</p>
                                            <div className="mini-progress-bar">
                                                <div className="mini-progress-fill" style={{ width: `${card.progress}%` }}></div>
                                            </div>
                                        </div>

                                        <div className="learning-path-card-footer" aria-hidden="true">
                                            <span className="learning-path-card-star">★</span>
                                            <span className="learning-path-card-cta">Bắt đầu học</span>
                                            <span className="learning-path-card-arrow">→</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            ) : filteredSets.length === 0 ? (
                <div className="empty-state-card">
                    <div className="empty-illustration">📚</div>
                    <h3>Chưa có bộ từ vựng nào</h3>
                    <p>Hãy tạo bộ từ vựng đầu tiên để bắt đầu hành trình chinh phục ngôn ngữ!</p>
                    <button onClick={openAddModal} className="btn-create-now-large">
                        Tạo Ngay
                    </button>
                </div>
            ) : (
                <div className="sets-grid-modern">
                    {filteredSets.map((set, index) => {
                        const vocabCount = set.wordCount ?? 0;
                        const masteredCount = set.masteredCount ?? 0;
                        const progress = vocabCount > 0 ? Math.round((masteredCount / vocabCount) * 100) : 0;

                        // Define gradients and corresponding accent colors
                        const styles = [
                            { gradient: 'linear-gradient(135deg, #FF9966 0%, #FF5E62 100%)', accent: '#FF5E62', shadow: 'rgba(255, 94, 98, 0.4)' },
                            { gradient: 'linear-gradient(135deg, #56CCF2 0%, #2F80ED 100%)', accent: '#2F80ED', shadow: 'rgba(47, 128, 237, 0.4)' },
                            { gradient: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)', accent: '#11998e', shadow: 'rgba(17, 153, 142, 0.4)' },
                            { gradient: 'linear-gradient(135deg, #8E2DE2 0%, #4A00E0 100%)', accent: '#8E2DE2', shadow: 'rgba(142, 45, 226, 0.4)' },
                            { gradient: 'linear-gradient(135deg, #F2994A 0%, #F2C94C 100%)', accent: '#F2994A', shadow: 'rgba(242, 153, 74, 0.4)' }
                        ];

                        const style = styles[index % styles.length];

                        return (
                            <div
                                key={set.id}
                                className="set-card-modern"
                                onClick={(e) => handleSetClick(e, set)}
                                style={{
                                    '--card-accent': style.accent,
                                    '--card-shadow-color': style.shadow,
                                    cursor: 'pointer'
                                }}
                            >
                                <div className="card-header-visual" style={{ background: style.gradient }}>
                                    <div className="card-icon-overlay">
                                        <span className="card-icon">📖</span>
                                    </div>
                                    <div className="card-actions-overlay">
                                        <button
                                            className="action-icon-btn"
                                            onClick={(e) => copySet(e, set.name)}
                                            title="Sao chép tên"
                                        >
                                            📋
                                        </button>
                                        <button
                                            className="action-icon-btn"
                                            onClick={(e) => shareSet(e, set.id)}
                                            title="Chia sẻ"
                                        >
                                            🔗
                                        </button>
                                        <button
                                            className="action-icon-btn delete"
                                            onClick={(e) => handleDelete(e, set.id)}
                                            title="Xóa bộ từ"
                                        >
                                            🗑️
                                        </button>
                                        <button
                                            className="action-icon-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(`/sets/${set.id}`);
                                            }}
                                            title="Chỉnh sửa chi tiết"
                                        >
                                            ✏️
                                        </button>
                                    </div>
                                </div>

                                <div className="card-body">
                                    <h3 className="card-title" title={set.name}>{set.name}</h3>
                                    <p className="card-desc">
                                        {set.description || 'Chưa có mô tả cho bộ từ này.'}
                                    </p>

                                    <div className="card-stats">
                                        <div className="stat-item">
                                            <span className="stat-value">{vocabCount}</span>
                                            <span className="stat-label">Ponyo theo dõi</span>
                                        </div>
                                        <div className="stat-divider"></div>
                                        <div className="stat-item">
                                            <span className="stat-value">{progress}%</span>
                                            <span className="stat-label">Ponyo Mastery</span>
                                        </div>
                                    </div>

                                    <div className="progress-container">
                                        <div className="progress-track">
                                            <div
                                                className="progress-indicator"
                                                style={{ width: `${progress}%`, background: style.gradient }}
                                            ></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Modal for Creating New Set */}
            {showModal && (
                <div className="modal-backdrop" onClick={() => setShowModal(false)}>
                    <div className="modal-modern" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>✨ Tạo Bộ Từ Mới</h2>
                            <button className="close-btn" onClick={() => setShowModal(false)}>×</button>
                        </div>
                        <form onSubmit={handleSubmit} className="modal-form">
                            <div className="form-field">
                                <label>Tên bộ từ vựng</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="VD: Từ vựng IELTS chủ đề Environment..."
                                    required
                                    autoFocus
                                />
                            </div>
                            <div className="form-field">
                                <label>Mô tả (Tùy chọn)</label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Ghi chú về bộ từ vựng này..."
                                    rows="4"
                                />
                            </div>
                            <div className="modal-footer">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="btn-text-cancel"
                                >
                                    Hủy bỏ
                                </button>
                                <button type="submit" className="btn-primary-submit">
                                    Hoàn tất
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Learning Modal */}
            <LearningModal
                isOpen={!!viewingSet}
                onClose={closeLearningModal}
                set={viewingSet}
                vocabs={modalVocabs}
                isLoading={isLoadingModal}
                origin={modalOrigin}
            />

            <LearningPathModal
                isOpen={isAvailablePackModalOpen}
                onClose={() => setIsAvailablePackModalOpen(false)}
                cardTitle={selectedAvailablePackTitle}
            />
        </div>
    );
}

export default VocabularySets;



