import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { setsService, vocabService } from '../services/api';

function VocabularyDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [set, setSet] = useState(null);
    const [vocabs, setVocabs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingVocab, setEditingVocab] = useState(null);
    const [formData, setFormData] = useState({ word: '', meaning: '', example: '', pronunciation: '' });

    const [showBulkModal, setShowBulkModal] = useState(false);
    const [bulkVocabs, setBulkVocabs] = useState([{ word: '', meaning: '', type: '', example: '', pronunciation: '' }]);
    const [sets, setSets] = useState([]);
    const [selectedSetId, setSelectedSetId] = useState(id);

    useEffect(() => {
        loadData();
    }, [id]);

    const loadData = async () => {
        try {
            const [setRes, vocabRes, allSetsRes] = await Promise.all([
                setsService.getOne(id),
                vocabService.getBySet(id),
                setsService.getAll()
            ]);
            setSet(setRes.data);
            setVocabs(vocabRes.data);
            setSets(allSetsRes.data);
            setSelectedSetId(id);
        } catch (error) {
            console.error('Error loading data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingVocab) {
                await vocabService.update(editingVocab.id, formData);
            } else {
                await vocabService.create({ ...formData, setId: parseInt(id) });
            }
            setShowModal(false);
            setEditingVocab(null);
            setFormData({ word: '', meaning: '', example: '', pronunciation: '' });
            loadData();
        } catch (error) {
            console.error('Error saving vocab:', error);
        }
    };

    const handleBulkSubmit = async (e) => {
        e.preventDefault();
        try {
            const validVocabs = bulkVocabs.filter(v => v.word && v.meaning);

            if (validVocabs.length === 0) {
                alert('Vui lòng nhập ít nhất một từ có đầy đủ Từ vựng và Nghĩa');
                return;
            }

            const payload = validVocabs.map(v => ({
                ...v,
                setId: parseInt(selectedSetId)
            }));

            await vocabService.bulkCreate(payload);
            setShowBulkModal(false);
            setBulkVocabs([{ word: '', meaning: '', type: '', example: '', pronunciation: '' }]); // Reset to 1 empty row
            loadData();
            alert(`Đã thêm thành công ${payload.length} từ!`);
        } catch (error) {
            console.error('Error bulk adding:', error);
            alert('Có lỗi xảy ra khi thêm nhiều từ');
        }
    };

    const addBulkRow = () => {
        setBulkVocabs([...bulkVocabs, { word: '', meaning: '', type: '', example: '', pronunciation: '' }]);
    };

    const removeBulkRow = (index) => {
        const newVocabs = bulkVocabs.filter((_, i) => i !== index);
        setBulkVocabs(newVocabs.length ? newVocabs : [{ word: '', meaning: '', type: '', example: '', pronunciation: '' }]);
    };

    const updateBulkRow = (index, field, value) => {
        const newVocabs = [...bulkVocabs];
        newVocabs[index][field] = value;
        setBulkVocabs(newVocabs);
    };

    const handleEdit = (vocab) => {
        setEditingVocab(vocab);
        setFormData({
            word: vocab.word,
            meaning: vocab.meaning,
            example: vocab.example || '',
            pronunciation: vocab.pronunciation || ''
        });
        setShowModal(true);
    };

    const handleToggleMastery = async (vocabId) => {
        try {
            await vocabService.toggleMastery(vocabId);
            setVocabs(vocabs.map(v =>
                v.id === vocabId ? { ...v, isMastered: !v.isMastered } : v
            ));
        } catch (error) {
            console.error('Error toggling mastery:', error);
            alert('Không thể thay đổi trạng thái!');
        }
    };

    const handleDelete = async (vocabId) => {

        if (window.confirm('Bạn có chắc muốn xóa từ vựng này?')) {
            try {
                await vocabService.delete(vocabId);
                loadData();
            } catch (error) {
                console.error('Error deleting vocab:', error);
            }
        }
    };

    const openAddModal = () => {
        setEditingVocab(null);
        setFormData({ word: '', meaning: '', example: '', pronunciation: '' });
        setShowModal(true);
    };

    if (loading) {
        return <div className="container" style={{ textAlign: 'center', marginTop: '50px' }}>Đang tải...</div>;
    }

    return (
        <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '30px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <button onClick={() => navigate('/sets')} className="btn btn-secondary">
                        ← QUAY LẠI
                    </button>
                    <div>
                        <h1 style={{ marginBottom: '5px' }}>{set?.name}</h1>
                        <p style={{ color: '#777', fontSize: '16px' }}>{set?.description}</p>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <Link to={`/games/${id}`} className="btn btn-primary">
                        LUYỆN TẬP
                    </Link>
                    <button onClick={() => setShowBulkModal(true)} className="btn btn-secondary">
                        📝 THÊM NHIỀU
                    </button>
                    <button onClick={openAddModal} className="add-btn">
                        + THÊM TỪ
                    </button>
                </div>
            </div>

            {vocabs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px', background: '#f7f7f7', borderRadius: '20px', border: '2px dashed #e5e5e5' }}>
                    <div style={{ fontSize: '60px', marginBottom: '20px', opacity: 0.5 }}>📝</div>
                    <h2 style={{ color: '#777' }}>Ponyo đang chờ dữ liệu</h2>
                    <p style={{ marginBottom: '30px', color: '#999' }}>Thêm từ vựng để Ponyo bắt đầu phân tích và lên kế hoạch ôn tập cho bạn</p>
                    <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                        <button onClick={() => setShowBulkModal(true)} className="btn btn-secondary">
                            THÊM NHIỀU TỪ
                        </button>
                        <button onClick={openAddModal} className="btn btn-primary" style={{ width: 'auto' }}>
                            THÊM TỪ MỚI
                        </button>
                    </div>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {vocabs.map((vocab, index) => (
                        <div key={vocab.id} className="card" style={{ padding: '0', display: 'flex', overflow: 'hidden' }}>
                            <div style={{ width: '60px', background: '#e5e5e5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', fontWeight: 'bold', color: '#777' }}>
                                {index + 1}
                            </div>
                            <div style={{ padding: '20px', flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <h3 style={{ fontSize: '20px', color: '#1cb0f6', marginBottom: '5px' }}>
                                        {vocab.word}
                                        {vocab.pronunciation && <span style={{ fontSize: '16px', color: '#777', fontWeight: 'normal', marginLeft: '10px' }}>/{vocab.pronunciation}/</span>}
                                    </h3>
                                    <p style={{ fontSize: '18px', fontWeight: 'bold', color: '#58cc02', marginBottom: '5px' }}>{vocab.meaning}</p>
                                    {vocab.example && <p style={{ fontStyle: 'italic', color: '#777' }}>"{vocab.example}"</p>}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                                    <div style={{ textAlign: 'center' }}>
                                        {/* Practice count badge */}
                                        {(vocab.practiceCount || 0) < 3 && !vocab.isMastered && (
                                            <div style={{ fontSize: '11px', color: '#ff9600', fontWeight: '700', marginBottom: '4px' }}>
                                                🎮 {vocab.practiceCount || 0}/3
                                            </div>
                                        )}
                                        <label
                                            className="vocab-switch"
                                            title={(vocab.practiceCount || 0) < 3 && !vocab.isMastered ? "Ponyo cần phân tích 3 lần luyện tập trước khi xác nhận bạn thuộc từ này" : "Ponyo Mastery — đã xác nhận thuộc"}
                                            style={{ position: 'relative', display: 'inline-block', width: '50px', height: '28px', cursor: (vocab.practiceCount || 0) < 3 && !vocab.isMastered ? 'not-allowed' : 'pointer' }}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={vocab.isMastered}
                                                onChange={() => handleToggleMastery(vocab.id)}
                                                disabled={(vocab.practiceCount || 0) < 3 && !vocab.isMastered}
                                                style={{ opacity: 0, width: 0, height: 0 }}
                                            />
                                            <span style={{
                                                position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                                                backgroundColor: vocab.isMastered ? '#58cc02' : '#e5e5e5',
                                                opacity: (vocab.practiceCount || 0) < 3 && !vocab.isMastered ? 0.5 : 1,
                                                transition: 'all 0.4s ease', borderRadius: '34px'
                                            }}>
                                                <span style={{
                                                    position: 'absolute', height: '20px', width: '20px',
                                                    left: vocab.isMastered ? '26px' : '4px', bottom: '4px',
                                                    backgroundColor: 'white', transition: 'all 0.4s', borderRadius: '50%'
                                                }}></span>
                                            </span>
                                        </label>
                                    </div>
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <button onClick={() => handleEdit(vocab)} className="btn btn-secondary" style={{ padding: '10px', minWidth: '40px' }}>✏️</button>
                                        <button onClick={() => handleDelete(vocab.id)} className="btn btn-danger" style={{ padding: '10px', minWidth: '40px' }}>🗑️</button>
                                    </div>
                                </div>

                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 style={{ textAlign: 'center', color: '#1cb0f6' }}>{editingVocab ? 'Sửa Từ Vựng' : 'Thêm Từ Mới'}</h2>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>TỪ VỰNG</label>
                                <input
                                    type="text"
                                    value={formData.word}
                                    onChange={(e) => setFormData({ ...formData, word: e.target.value })}
                                    placeholder="Ví dụ: apple"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>NGHĨA CỦA TỪ</label>
                                <input
                                    type="text"
                                    value={formData.meaning}
                                    onChange={(e) => setFormData({ ...formData, meaning: e.target.value })}
                                    placeholder="Ví dụ: quả táo"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>PHIÊN ÂM (TÙY CHỌN)</label>
                                <input
                                    type="text"
                                    value={formData.pronunciation}
                                    onChange={(e) => setFormData({ ...formData, pronunciation: e.target.value })}
                                    placeholder="Ví dụ: ˈæp.əl"
                                />
                            </div>
                            <div className="form-group">
                                <label>VÍ DỤ (TÙY CHỌN)</label>
                                <input
                                    type="text"
                                    value={formData.example}
                                    onChange={(e) => setFormData({ ...formData, example: e.target.value })}
                                    placeholder="Ví dụ: I eat an apple every day"
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '15px', marginTop: '30px' }}>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                                    {editingVocab ? 'CẬP NHẬT' : 'THÊM TỪ'}
                                </button>
                                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary" style={{ flex: 1 }}>
                                    HỦY
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Bulk Add Modal */}
            {showBulkModal && (
                <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
                    <div className="modal" style={{ maxWidth: '90%', width: '1000px' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{ fontWeight: 'bold' }}>Thêm vào bộ từ:</span>
                                <select
                                    value={selectedSetId}
                                    onChange={(e) => setSelectedSetId(e.target.value)}
                                    style={{ padding: '8px', borderRadius: '8px', border: '1px solid #ccc' }}
                                >
                                    {sets.map(s => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </select>
                            </div>
                            <h2 style={{ color: '#1cb0f6', margin: 0 }}>Thêm Nhiều Từ</h2>

                            <button className="btn btn-secondary" onClick={() => setShowBulkModal(false)}>✕</button>
                        </div>


                        <form onSubmit={handleBulkSubmit}>
                            <div style={{ maxHeight: '60vh', overflowY: 'auto', marginBottom: '20px' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead style={{ position: 'sticky', top: 0, background: 'white', zIndex: 1 }}>
                                        <tr style={{ background: '#f0f0f0', borderBottom: '2px solid #ddd' }}>
                                            <th style={{ padding: '10px', textAlign: 'left', width: '50px' }}>#</th>
                                            <th style={{ padding: '10px', textAlign: 'left' }}>TỪ VỰNG *</th>
                                            <th style={{ padding: '10px', textAlign: 'left' }}>PHIÊN ÂM</th>
                                            <th style={{ padding: '10px', textAlign: 'left' }}>NGHĨA *</th>
                                            <th style={{ padding: '10px', textAlign: 'left' }}>LOẠI TỪ</th>
                                            <th style={{ padding: '10px', textAlign: 'left' }}>VÍ DỤ</th>
                                            <th style={{ padding: '10px', textAlign: 'center', width: '50px' }}></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {bulkVocabs.map((vocab, index) => (
                                            <tr key={index} style={{ borderBottom: '1px solid #eee' }}>
                                                <td style={{ padding: '10px' }}>{index + 1}</td>
                                                <td style={{ padding: '5px' }}>
                                                    <input
                                                        type="text"
                                                        value={vocab.word}
                                                        onChange={(e) => updateBulkRow(index, 'word', e.target.value)}
                                                        placeholder="Hello"
                                                        style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #ddd' }}
                                                        required
                                                    />
                                                </td>
                                                <td style={{ padding: '5px' }}>
                                                    <input
                                                        type="text"
                                                        value={vocab.pronunciation}
                                                        onChange={(e) => updateBulkRow(index, 'pronunciation', e.target.value)}
                                                        placeholder="/həˈləʊ/"
                                                        style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #ddd' }}
                                                    />
                                                </td>
                                                <td style={{ padding: '5px' }}>
                                                    <input
                                                        type="text"
                                                        value={vocab.meaning}
                                                        onChange={(e) => updateBulkRow(index, 'meaning', e.target.value)}
                                                        placeholder="Xin chào"
                                                        style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #ddd' }}
                                                        required
                                                    />
                                                </td>
                                                <td style={{ padding: '5px' }}>
                                                    <input
                                                        type="text"
                                                        value={vocab.type}
                                                        onChange={(e) => updateBulkRow(index, 'type', e.target.value)}
                                                        placeholder="noun"
                                                        style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #ddd' }}
                                                    />
                                                </td>
                                                <td style={{ padding: '5px' }}>
                                                    <input
                                                        type="text"
                                                        value={vocab.example}
                                                        onChange={(e) => updateBulkRow(index, 'example', e.target.value)}
                                                        placeholder="Hello world"
                                                        style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #ddd' }}
                                                    />
                                                </td>
                                                <td style={{ padding: '5px', textAlign: 'center' }}>
                                                    {bulkVocabs.length > 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => removeBulkRow(index)}
                                                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ff4b4b' }}
                                                        >
                                                            🗑
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
                                <button
                                    type="button"
                                    onClick={addBulkRow}
                                    className="btn btn-secondary"
                                    style={{ width: '100%', borderStyle: 'dashed' }}
                                >
                                    + Thêm dòng
                                </button>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '15px' }}>
                                <button type="button" onClick={() => setShowBulkModal(false)} className="btn btn-secondary">
                                    Hủy
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    Lưu {bulkVocabs.filter(v => v.word && v.meaning).length} từ
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default VocabularyDetail;
