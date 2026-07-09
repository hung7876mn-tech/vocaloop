import { useState, useEffect } from 'react';
import { vocabSetsService } from '../services/api';

function Vocabularies() {
    const [sets, setSets] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const limit = 10;

    useEffect(() => {
        loadSets();
    }, [page]);

    const loadSets = async () => {
        setLoading(true);
        try {
            const res = await vocabSetsService.getAllAdmin(page, limit, search);
            setSets(res.data.sets || []);
            setTotalPages(res.data.totalPages || 1);
            setTotal(res.data.total || 0);
        } catch (error) {
            console.error('Error loading vocabulary sets:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        loadSets();
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Bạn có chắc chắn muốn xóa bộ từ "${name}"?`)) return;
        try {
            await vocabSetsService.delete(id);
            loadSets();
        } catch (error) {
            alert('Lỗi khi xóa bộ từ.');
        }
    };

    return (
        <div>
            {/* Search */}
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
                <input
                    type="text"
                    placeholder="🔍 Tìm bộ từ vựng..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{
                        flex: 1, padding: '12px 20px', borderRadius: '12px',
                        border: '2px solid #e5e5e5', fontSize: '14px', outline: 'none',
                        fontWeight: 600
                    }}
                />
                <button type="submit" style={{
                    padding: '12px 24px', background: '#ff9600', color: 'white',
                    border: 'none', borderRadius: '12px', fontWeight: '700',
                    cursor: 'pointer', fontSize: '14px'
                }}>
                    Tìm kiếm
                </button>
            </form>

            {/* Stats bar */}
            <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                marginBottom: '16px', padding: '12px 20px', background: '#f7f7f7',
                borderRadius: '12px'
            }}>
                <span style={{ fontWeight: '700', color: '#555' }}>Tổng cộng: {total} bộ từ vựng</span>
                <span style={{ color: '#888', fontSize: '14px' }}>Trang {page}/{totalPages}</span>
            </div>

            {/* Table */}
            <div style={{
                background: 'white', borderRadius: '16px',
                border: '2px solid #e5e5e5', overflow: 'hidden'
            }}>
                {loading ? (
                    <div style={{ padding: '40px', textAlign: 'center', color: '#999' }}>Đang tải...</div>
                ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ background: '#f8f8f8' }}>
                                <th style={thStyle}>ID</th>
                                <th style={thStyle}>Tên bộ từ</th>
                                <th style={thStyle}>Mô tả</th>
                                <th style={thStyle}>Chủ sở hữu</th>
                                <th style={thStyle}>Số từ</th>
                                <th style={thStyle}>Ngày tạo</th>
                                <th style={thStyle}>Hành động</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sets.map(s => (
                                <tr key={s.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={tdStyle}>{s.id}</td>
                                    <td style={tdStyle}><strong>{s.name}</strong></td>
                                    <td style={{ ...tdStyle, color: '#888', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {s.description || '—'}
                                    </td>
                                    <td style={tdStyle}>
                                        <span style={{
                                            padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '700',
                                            background: '#e8f5ff', color: '#1cb0f6'
                                        }}>
                                            {s.username}
                                        </span>
                                    </td>
                                    <td style={tdStyle}>
                                        <span style={{
                                            padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: '700',
                                            background: '#58cc0220', color: '#58cc02'
                                        }}>
                                            {s.wordCount} từ
                                        </span>
                                    </td>
                                    <td style={tdStyle}>{new Date(s.createdAt).toLocaleDateString('vi-VN')}</td>
                                    <td style={tdStyle}>
                                        <button onClick={() => handleDelete(s.id, s.name)} style={deleteBtnStyle}>🗑️</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Pagination */}
            <div style={{
                display: 'flex', justifyContent: 'center', gap: '8px',
                marginTop: '20px', alignItems: 'center'
            }}>
                <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    style={paginationBtnStyle(page === 1)}
                >
                    ← Trước
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                        pageNum = i + 1;
                    } else if (page <= 3) {
                        pageNum = i + 1;
                    } else if (page >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                    } else {
                        pageNum = page - 2 + i;
                    }
                    return (
                        <button
                            key={pageNum}
                            onClick={() => setPage(pageNum)}
                            style={pageNumStyle(page === pageNum)}
                        >
                            {pageNum}
                        </button>
                    );
                })}
                <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    style={paginationBtnStyle(page === totalPages)}
                >
                    Sau →
                </button>
            </div>
        </div>
    );
}

const thStyle = {
    textAlign: 'left', padding: '14px 16px', fontWeight: '700',
    fontSize: '13px', color: '#888', textTransform: 'uppercase',
    letterSpacing: '0.5px'
};

const tdStyle = {
    padding: '14px 16px', fontSize: '14px', color: '#333'
};

const deleteBtnStyle = {
    padding: '6px 10px', background: '#ffe5e5', border: 'none',
    borderRadius: '8px', cursor: 'pointer', fontSize: '14px'
};

const paginationBtnStyle = (disabled) => ({
    padding: '10px 18px', border: '2px solid #e5e5e5',
    borderRadius: '10px', background: disabled ? '#f5f5f5' : 'white',
    color: disabled ? '#ccc' : '#555', fontWeight: '700',
    cursor: disabled ? 'not-allowed' : 'pointer', fontSize: '13px'
});

const pageNumStyle = (active) => ({
    width: '38px', height: '38px', border: active ? '2px solid #ff9600' : '2px solid #e5e5e5',
    borderRadius: '10px', background: active ? '#ff9600' : 'white',
    color: active ? 'white' : '#555', fontWeight: '700',
    cursor: 'pointer', fontSize: '14px'
});

export default Vocabularies;
