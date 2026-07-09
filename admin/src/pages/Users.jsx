import { useState, useEffect } from 'react';
import { usersService } from '../services/api';

function Users() {
    const [users, setUsers] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [editingUser, setEditingUser] = useState(null);
    const [editForm, setEditForm] = useState({ username: '', email: '', role: '' });
    const limit = 10;

    useEffect(() => {
        loadUsers();
    }, [page]);

    const loadUsers = async () => {
        setLoading(true);
        try {
            const res = await usersService.getPaginated(page, limit, search);
            setUsers(res.data.users || []);
            setTotalPages(res.data.totalPages || 1);
            setTotal(res.data.total || 0);
        } catch (error) {
            console.error('Error loading users:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        loadUsers();
    };

    const handleDelete = async (id, username) => {
        if (!window.confirm(`Bạn có chắc chắn muốn xóa người dùng "${username}"?`)) return;
        try {
            await usersService.delete(id);
            loadUsers();
        } catch (error) {
            alert('Lỗi khi xóa người dùng.');
        }
    };

    const startEdit = (user) => {
        setEditingUser(user.id);
        setEditForm({ username: user.username, email: user.email, role: user.role });
    };

    const saveEdit = async () => {
        try {
            await usersService.update(editingUser, editForm);
            setEditingUser(null);
            loadUsers();
        } catch (error) {
            alert('Lỗi khi cập nhật.');
        }
    };

    return (
        <div>
            {/* Search Bar */}
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
                <input
                    type="text"
                    placeholder="🔍 Tìm kiếm theo username hoặc email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{
                        flex: 1, padding: '12px 20px', borderRadius: '12px',
                        border: '2px solid #e5e5e5', fontSize: '14px', outline: 'none',
                        fontWeight: 600
                    }}
                />
                <button type="submit" style={{
                    padding: '12px 24px', background: '#1cb0f6', color: 'white',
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
                <span style={{ fontWeight: '700', color: '#555' }}>Tổng cộng: {total} người dùng</span>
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
                                <th style={thStyle}>Username</th>
                                <th style={thStyle}>Email</th>
                                <th style={thStyle}>Vai trò</th>
                                <th style={thStyle}>XP</th>
                                <th style={thStyle}>Coins</th>
                                <th style={thStyle}>Bộ từ</th>
                                <th style={thStyle}>Ngày tạo</th>
                                <th style={thStyle}>Hành động</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(user => (
                                <tr key={user.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={tdStyle}>{user.id}</td>
                                    <td style={tdStyle}>
                                        {editingUser === user.id ? (
                                            <input value={editForm.username} onChange={e => setEditForm({ ...editForm, username: e.target.value })} style={editInputStyle} />
                                        ) : (
                                            <strong>{user.username}</strong>
                                        )}
                                    </td>
                                    <td style={tdStyle}>
                                        {editingUser === user.id ? (
                                            <input value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} style={editInputStyle} />
                                        ) : user.email}
                                    </td>
                                    <td style={tdStyle}>
                                        {editingUser === user.id ? (
                                            <select value={editForm.role} onChange={e => setEditForm({ ...editForm, role: e.target.value })} style={editInputStyle}>
                                                <option value="user">user</option>
                                                <option value="admin">admin</option>
                                            </select>
                                        ) : (
                                            <span style={{
                                                padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '700',
                                                background: user.role === 'admin' ? '#ce82ff20' : '#58cc0220',
                                                color: user.role === 'admin' ? '#9b59b6' : '#58cc02'
                                            }}>
                                                {user.role}
                                            </span>
                                        )}
                                    </td>
                                    <td style={tdStyle}>{user.totalXP || 0}</td>
                                    <td style={tdStyle}>{user.coins || 0}</td>
                                    <td style={tdStyle}>{user.vocabSetCount || 0}</td>
                                    <td style={tdStyle}>{new Date(user.createdAt).toLocaleDateString('vi-VN')}</td>
                                    <td style={tdStyle}>
                                        {editingUser === user.id ? (
                                            <div style={{ display: 'flex', gap: '6px' }}>
                                                <button onClick={saveEdit} style={saveBtnStyle}>💾</button>
                                                <button onClick={() => setEditingUser(null)} style={cancelBtnStyle}>✕</button>
                                            </div>
                                        ) : (
                                            <div style={{ display: 'flex', gap: '6px' }}>
                                                <button onClick={() => startEdit(user)} style={editBtnStyle}>✏️</button>
                                                <button onClick={() => handleDelete(user.id, user.username)} style={deleteBtnStyle}>🗑️</button>
                                            </div>
                                        )}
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

const editInputStyle = {
    padding: '6px 10px', border: '2px solid #1cb0f6', borderRadius: '8px',
    fontSize: '13px', outline: 'none', width: '100%', maxWidth: '150px'
};

const editBtnStyle = {
    padding: '6px 10px', background: '#e8f5ff', border: 'none',
    borderRadius: '8px', cursor: 'pointer', fontSize: '14px'
};

const deleteBtnStyle = {
    padding: '6px 10px', background: '#ffe5e5', border: 'none',
    borderRadius: '8px', cursor: 'pointer', fontSize: '14px'
};

const saveBtnStyle = {
    padding: '6px 10px', background: '#e5ffe5', border: 'none',
    borderRadius: '8px', cursor: 'pointer', fontSize: '14px'
};

const cancelBtnStyle = {
    padding: '6px 10px', background: '#f0f0f0', border: 'none',
    borderRadius: '8px', cursor: 'pointer', fontSize: '14px'
};

const paginationBtnStyle = (disabled) => ({
    padding: '10px 18px', border: '2px solid #e5e5e5',
    borderRadius: '10px', background: disabled ? '#f5f5f5' : 'white',
    color: disabled ? '#ccc' : '#555', fontWeight: '700',
    cursor: disabled ? 'not-allowed' : 'pointer', fontSize: '13px'
});

const pageNumStyle = (active) => ({
    width: '38px', height: '38px', border: active ? '2px solid #1cb0f6' : '2px solid #e5e5e5',
    borderRadius: '10px', background: active ? '#1cb0f6' : 'white',
    color: active ? 'white' : '#555', fontWeight: '700',
    cursor: 'pointer', fontSize: '14px'
});

export default Users;
