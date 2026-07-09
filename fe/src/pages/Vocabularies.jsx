import { useState, useEffect, useRef } from 'react';
import api, { vocabService, setsService } from '../services/api';
import AIVocabModal from '../components/AIVocabModal';
import './Vocabularies.css';

function AnimatedNumber({ value }) {
    const [count, setCount] = useState(0);

    useEffect(() => {
        const end = parseInt(value, 10);
        if (end === 0) return;

        let startTime = null;
        const duration = 1000; // Exact 1 second

        const animate = (currentTime) => {
            if (!startTime) startTime = currentTime;
            const progress = Math.min((currentTime - startTime) / duration, 1);

            // Ease out quart function for smoother effect: 1 - pow(1 - x, 4)
            const easeOut = 1 - Math.pow(1 - progress, 4);

            setCount(Math.floor(easeOut * end));

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        requestAnimationFrame(animate);
    }, [value]);

    return <span>{count}</span>;
}

function StatBox({ icon, iconBg, label, value, subUnit = '' }) {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <div
            className="stat-box"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
                background: 'white',
                padding: '20px',
                borderRadius: '16px',
                border: '2px solid #2c2c2c',
                display: 'flex',
                alignItems: 'center',
                gap: '15px',
                transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)',
                transform: isHovered ? 'translateY(-5px)' : 'translateY(0)',
                boxShadow: isHovered
                    ? `0 12px 24px ${iconBg}66` // Stronger shadow on hover
                    : `0 4px 12px ${iconBg}26`, // Light soft shadow by default
                cursor: 'pointer'
            }}
        >
            <div style={{ background: iconBg, width: '50px', height: '50px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '24px' }}>{icon}</div>
            <div>
                <div style={{ fontSize: '14px', color: '#777', fontWeight: 'bold' }}>{label}</div>
                <div style={{ fontSize: '24px', fontWeight: '800', color: '#3c3c3c' }}>
                    <AnimatedNumber value={value} />{subUnit}
                </div>
            </div>
        </div>
    );
}

function HoverableSection({ children, className, style }) {
    const [isHovered, setIsHovered] = useState(false);
    return (
        <div
            className={className}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
                ...style,
                border: '2px solid #2c2c2c', // Enforce 2px border
                boxShadow: isHovered ? '0 12px 24px rgba(0, 0, 0, 0.1)' : '0 4px 0 #f0f0f0',
                transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)',
                transform: isHovered ? 'translateY(-5px)' : 'translateY(0)',
            }}
        >
            {children}
        </div>
    );
}

function Vocabularies() {
    const [vocabs, setVocabs] = useState([]);
    const [vocabularySets, setVocabularySets] = useState([]);
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedVocabs, setSelectedVocabs] = useState([]); // Track selected vocabulary IDs
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' }); // Toast notification
    const [showDeleteModal, setShowDeleteModal] = useState(false); // Delete confirmation modal
    const [showAIModal, setShowAIModal] = useState(false); // AI vocab modal


    // Bulk add modal states
    const [showBulkModal, setShowBulkModal] = useState(false);
    const [selectedSetId, setSelectedSetId] = useState('');
    const [bulkRows, setBulkRows] = useState([
        { word: '', pronunciation: '', meaning: '', partOfSpeech: 'noun', examples: [], selectedExample: '' }
    ]);
    const [aiLoading, setAiLoading] = useState({});
    const [suggestions, setSuggestions] = useState({});
    const [activeSuggestionRow, setActiveSuggestionRow] = useState(null);
    const suggestionsTimeout = useRef({});

    // Exit confirmation state
    const [showExitConfirm, setShowExitConfirm] = useState(false);

    useEffect(() => {
        loadVocabs();
        loadVocabularySets();
    }, []);

    const loadVocabs = async () => {
        try {
            const response = await vocabService.getAll();
            setVocabs(response.data);
        } catch (error) {
            console.error('Error loading vocabularies:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadVocabularySets = async () => {
        try {
            const response = await setsService.getAll();
            setVocabularySets(response.data);
        } catch (error) {
            console.error('Error loading vocabulary sets:', error);
        }
    };

    // Show toast notification
    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => {
            setToast({ show: false, message: '', type: 'success' });
        }, 3000);
    };

    const handleToggleMastery = async (id) => {
        try {
            await vocabService.toggleMastery(id);
            setVocabs(vocabs.map(v =>
                v.id === id ? { ...v, isMastered: !v.isMastered } : v
            ));
        } catch (error) {
            const msg = error.response?.data?.message || 'Không thể thay đổi trạng thái!';
            showToast(msg, 'error');
        }
    };

    // Fetch suggestions as user types
    const fetchSuggestions = async (prefix, rowIndex) => {
        if (!prefix.trim() || prefix.trim().length < 2) {
            setSuggestions(prev => ({ ...prev, [rowIndex]: [] }));
            return;
        }
        try {
            const response = await api.get('/vocabularies/suggestions', {
                params: { prefix: prefix.trim() },
            });
            setSuggestions(prev => ({ ...prev, [rowIndex]: response.data || [] }));
        } catch {
            setSuggestions(prev => ({ ...prev, [rowIndex]: [] }));
        }
    };

    // AI-powered word processing
    const processWordWithAI = async (word, rowIndex) => {
        if (!word.trim()) return;

        setAiLoading({ ...aiLoading, [rowIndex]: true });
        setSuggestions(prev => ({ ...prev, [rowIndex]: [] }));
        setActiveSuggestionRow(null);

        try {
            const response = await api.post('/vocabularies/ai-process', {
                word: word.trim(),
            });

            const { ipa, meaning, partOfSpeech, examples: examplesObj } = response.data;

            const examplesList = [];
            if (examplesObj?.simple) examplesList.push(`📝 Cơ bản: ${examplesObj.simple}`);
            if (examplesObj?.ielts) examplesList.push(`🎓 Nâng cao: ${examplesObj.ielts}`);

            setBulkRows(prev => prev.map((row, idx) =>
                idx === rowIndex
                    ? {
                        ...row,
                        pronunciation: ipa ? `/${ipa}/` : '',
                        meaning: meaning || '',
                        partOfSpeech: partOfSpeech || 'noun',
                        examples: examplesList,
                        selectedExample: examplesObj?.simple || examplesObj?.ielts || ''
                    }
                    : row
            ));
        } catch (error) {
            console.error('Error processing word with AI:', error);
            showToast('Không thể xử lý từ với AI. Vui lòng nhập thủ công.', 'error');
        } finally {
            setAiLoading({ ...aiLoading, [rowIndex]: false });
        }
    };

    const handleWordChange = (rowIndex, word) => {
        setBulkRows(prev => prev.map((row, idx) =>
            idx === rowIndex ? { ...row, word } : row
        ));
        // Debounced suggestions
        if (suggestionsTimeout.current[rowIndex]) {
            clearTimeout(suggestionsTimeout.current[rowIndex]);
        }
        suggestionsTimeout.current[rowIndex] = setTimeout(() => {
            fetchSuggestions(word, rowIndex);
        }, 1000);
        setActiveSuggestionRow(rowIndex);
    };

    const selectSuggestion = (rowIndex, word) => {
        setBulkRows(prev => prev.map((row, idx) =>
            idx === rowIndex ? { ...row, word } : row
        ));
        setSuggestions(prev => ({ ...prev, [rowIndex]: [] }));
        setActiveSuggestionRow(null);
        processWordWithAI(word, rowIndex);
    };

    const handleWordBlur = (rowIndex, word) => {
        // Delay to allow suggestion click to complete first
        setTimeout(() => {
            setSuggestions(prev => ({ ...prev, [rowIndex]: [] }));
            setActiveSuggestionRow(null);
            // Only process if word has content and no suggestion was just selected
            if (word && word.trim()) {
                processWordWithAI(word, rowIndex);
            }
        }, 200);
    };

    // Helper: Check if form has unsaved data
    const hasFormData = () => {
        return bulkRows.some(row =>
            row.word.trim() ||
            row.pronunciation.trim() ||
            row.meaning.trim() ||
            row.selectedExample.trim()
        );
    };

    // Helper: Reset all modal state to initial values
    const resetModalState = () => {
        setBulkRows([{ word: '', pronunciation: '', meaning: '', partOfSpeech: 'noun', examples: [], selectedExample: '' }]);
        setSelectedSetId(vocabularySets.length > 0 ? vocabularySets[0].id : '');
        setAiLoading({});
        setSuggestions({});
        setActiveSuggestionRow(null);
    };

    // Handle attempt to close modal
    const handleAttemptClose = () => {
        if (hasFormData()) {
            setShowExitConfirm(true);
        } else {
            setShowBulkModal(false);
            resetModalState();
        }
    };

    // Handle confirmed exit
    const handleConfirmExit = () => {
        resetModalState();
        setShowBulkModal(false);
        setShowExitConfirm(false);
    };

    // Handle stay (close confirmation only)
    const handleStay = () => {
        setShowExitConfirm(false);
    };


    const addNewRow = () => {
        setBulkRows([
            ...bulkRows,
            { word: '', pronunciation: '', meaning: '', partOfSpeech: 'noun', examples: [], selectedExample: '' }
        ]);
    };

    const removeRow = (rowIndex) => {
        if (bulkRows.length > 1) {
            setBulkRows(bulkRows.filter((_, idx) => idx !== rowIndex));
        }
    };

    const handleBulkSave = async () => {
        if (!selectedSetId) {
            showToast('Vui lòng chọn bộ từ vựng!', 'error');
            return;
        }

        const validRows = bulkRows.filter(row =>
            row.word.trim() && row.meaning.trim() && row.selectedExample.trim()
        );

        if (validRows.length === 0) {
            showToast('Vui lòng nhập ít nhất một từ vựng hợp lệ!', 'error');
            return;
        }

        try {
            const vocabulariesToAdd = validRows.map(row => ({
                word: row.word.trim(),
                pronunciation: row.pronunciation.trim(),
                meaning: row.meaning.trim(),
                partOfSpeech: row.partOfSpeech.toUpperCase(),
                exampleSentence: row.selectedExample.trim()
            }));

            await api.post(
                `/vocabulary-sets/${selectedSetId}/vocabularies/bulk`,
                { vocabularies: vocabulariesToAdd },
            );

            showToast(`Đã thêm ${validRows.length} từ vựng thành công! 🎉`);
            setShowBulkModal(false);
            resetModalState();
            loadVocabs();
        } catch (error) {
            console.error('Error saving bulk vocabularies:', error);
            showToast('Có lỗi xảy ra khi lưu từ vựng!', 'error');
        }
    };

    // Toggle vocabulary selection
    const toggleVocabSelection = (vocabId) => {
        setSelectedVocabs(prev => {
            if (prev.includes(vocabId)) {
                return prev.filter(id => id !== vocabId);
            } else {
                return [...prev, vocabId];
            }
        });
    };

    // Play pronunciation
    const playPronunciation = (word) => {
        const utterance = new SpeechSynthesisUtterance(word);
        utterance.lang = 'en-US';
        window.speechSynthesis.speak(utterance);
    };

    // Bulk mark as mastered
    const bulkMarkMastered = async () => {
        try {
            const count = selectedVocabs.length;
            for (const vocabId of selectedVocabs) {
                const vocab = vocabs.find(v => v.id === vocabId);
                if (vocab && !vocab.isMastered) {
                    await vocabService.toggleMastery(vocabId);
                }
            }
            setVocabs(vocabs.map(v =>
                selectedVocabs.includes(v.id) ? { ...v, isMastered: true } : v
            ));
            setSelectedVocabs([]);
            showToast(`Đã đánh dấu ${count} từ là đã thuộc! ✓`);
        } catch (error) {
            console.error('Error marking mastered:', error);
            const msg = error.response?.data?.message || 'Có lỗi xảy ra!';
            showToast(msg, 'error');
        }
    };

    // Bulk mark as not mastered
    const bulkMarkNotMastered = async () => {
        try {
            const count = selectedVocabs.length;
            for (const vocabId of selectedVocabs) {
                const vocab = vocabs.find(v => v.id === vocabId);
                if (vocab && vocab.isMastered) {
                    await vocabService.toggleMastery(vocabId);
                }
            }
            setVocabs(vocabs.map(v =>
                selectedVocabs.includes(v.id) ? { ...v, isMastered: false } : v
            ));
            setSelectedVocabs([]);
            showToast(`Đã đánh dấu ${count} từ là chưa thuộc! ○`);
        } catch (error) {
            console.error('Error marking not mastered:', error);
            const msg = error.response?.data?.message || 'Có lỗi xảy ra!';
            showToast(msg, 'error');
        }
    };

    // Bulk delete - show confirmation modal
    const bulkDelete = () => {
        setShowDeleteModal(true);
    };

    // Confirm delete action
    const confirmDelete = async () => {
        try {
            const count = selectedVocabs.length;
            for (const vocabId of selectedVocabs) {
                await vocabService.delete(vocabId);
            }
            setVocabs(vocabs.filter(v => !selectedVocabs.includes(v.id)));
            setSelectedVocabs([]);
            setShowDeleteModal(false);
            showToast(`Đã xóa ${count} từ! 🗑️`);
        } catch (error) {
            console.error('Error deleting:', error);
            showToast('Có lỗi xảy ra!', 'error');
            setShowDeleteModal(false);
        }
    };

    const openBulkModal = () => {
        resetModalState();
        setShowBulkModal(true);
    };

    const getStats = () => {
        const total = vocabs.length;
        const mastered = vocabs.filter(v => v.isMastered).length;
        const notMastered = total - mastered;
        const percent = total > 0 ? Math.round((mastered / total) * 100) : 0;
        return { total, mastered, notMastered, percent };
    };

    const stats = getStats();

    const getFilteredVocabs = () => {
        const now = new Date();
        return vocabs.filter(v => {
            const matchesSearch = v.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
                v.meaning.toLowerCase().includes(searchTerm.toLowerCase());
            if (!matchesSearch) return false;

            if (filter === 'mastered') return v.isMastered;
            if (filter === 'learning') return !v.isMastered;
            if (filter === 'due') {
                return v.nextReviewDate && new Date(v.nextReviewDate) <= now;
            }
            return true;
        });
    };

    const filteredVocabs = getFilteredVocabs();

    return (
        <div className="vocab-page">
            {/* Stats Header */}
            <div className="vocab-stats-header" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '20px',
                marginBottom: '30px'
            }}>
                <StatBox
                    icon="📚"
                    iconBg="#1cb0f6"
                    label="PONYO ĐANG THEO DÕI"
                    value={stats.total}
                />
                <StatBox
                    icon="✅"
                    iconBg="#58cc02"
                    label="PONYO ĐÁNH GIÁ THUỘC"
                    value={stats.mastered}
                />
                <StatBox
                    icon="🕒"
                    iconBg="#ff9600"
                    label="CẦN LUYỆN THÊM"
                    value={stats.notMastered}
                />
                <StatBox
                    icon="%"
                    iconBg="#ce82ff"
                    label="ĐỘ THÀNH THẠO"
                    value={stats.percent}
                    subUnit="%"
                />
            </div>

            {/* Controls */}
            <HoverableSection
                className="vocab-controls"
                style={{
                    background: 'white',
                    padding: '20px',
                    borderRadius: '16px',
                    marginBottom: '30px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                <div className="vocab-controls-left" style={{ display: 'flex', gap: '15px', flex: 1 }}>
                    <input
                        type="text"
                        placeholder="🔍 Tìm từ..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            padding: '12px 20px',
                            borderRadius: '12px',
                            border: '2px solid #e5e5e5',
                            width: '100%',
                            maxWidth: '300px',
                            fontWeight: 'bold',
                            outline: 'none'
                        }}
                    />
                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        style={{
                            padding: '12px 20px',
                            borderRadius: '12px',
                            border: '2px solid #e5e5e5',
                            fontWeight: 'bold',
                            outline: 'none',
                            cursor: 'pointer'
                        }}
                    >
                        <option value="all">Tất cả từ vựng</option>
                        <option value="mastered">Ponyo đánh giá thuộc</option>
                        <option value="learning">Ponyo đề xuất luyện thêm</option>
                        <option value="due">Ponyo nhắc ôn hôm nay</option>
                    </select>
                </div>
                <div className="vocab-controls-actions" style={{ display: 'flex', gap: '10px' }}>
                    <button className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => setShowAIModal(true)}>
                        🧠 Ponyo tạo từ theo chủ đề
                    </button>
                    <button
                        className="btn btn-secondary"
                        onClick={openBulkModal}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        ➕ Thêm từ thủ công
                    </button>
                </div>
            </HoverableSection>

            {/* Bulk Action Toolbar - appears when vocabularies are selected */}
            {selectedVocabs.length > 0 && (
                <div className="vocab-bulk-toolbar" style={{
                    background: '#58cc02',
                    padding: '16px 24px',
                    borderRadius: '16px',
                    marginBottom: '20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    boxShadow: '0 4px 12px rgba(88, 204, 2, 0.3)'
                }}>
                    <div style={{ color: 'white', fontWeight: '700', fontSize: '15px' }}>
                        Đã chọn {selectedVocabs.length} từ
                    </div>
                    <div className="vocab-bulk-toolbar-actions" style={{ display: 'flex', gap: '12px' }}>
                        <button
                            onClick={bulkMarkMastered}
                            style={{
                                padding: '10px 20px',
                                background: 'white',
                                color: '#58cc02',
                                border: 'none',
                                borderRadius: '10px',
                                fontWeight: '700',
                                fontSize: '14px',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease'
                            }}
                        >
                            ✓ Xác nhận Ponyo Mastery
                        </button>
                        <button
                            onClick={bulkMarkNotMastered}
                            style={{
                                padding: '10px 20px',
                                background: 'white',
                                color: '#ff9600',
                                border: 'none',
                                borderRadius: '10px',
                                fontWeight: '700',
                                fontSize: '14px',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease'
                            }}
                        >
                            ○ Đặt lại để Ponyo đánh giá
                        </button>
                        <button
                            onClick={bulkDelete}
                            style={{
                                padding: '10px 20px',
                                background: 'white',
                                color: '#ff4b4b',
                                border: 'none',
                                borderRadius: '10px',
                                fontWeight: '700',
                                fontSize: '14px',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease'
                            }}
                        >
                            🗑️ Xóa
                        </button>
                    </div>
                </div>
            )}

            <HoverableSection
                className="vocab-list"
                style={{
                    background: 'white',
                    borderRadius: '16px'
                }}>

                <div className="list-header" style={{
                    display: 'grid',
                    gridTemplateColumns: '40px 2fr 1.5fr 1.2fr 1fr 2.5fr 1fr',
                    padding: '15px 20px',
                    borderBottom: '2px solid #e5e5e5',
                    color: '#777',
                    fontSize: '12px',
                    fontWeight: '800',
                    textTransform: 'uppercase'
                }}>
                    <div></div>
                    <div>Từ vựng</div>
                    <div>Nghĩa</div>
                    <div>Bộ từ</div>
                    <div>Loại từ</div>
                    <div>Ví dụ</div>
                    <div style={{ textAlign: 'center', position: 'relative' }} className="thuoc-header-col">
                        <span>Ponyo Mastery</span>
                        <div className="thuoc-hint-tooltip">
                            Ponyo sẽ xác nhận bạn thuộc từ này sau khi phân tích 3 lần luyện tập
                        </div>
                        <style>{`
                            .thuoc-header-col .thuoc-hint-tooltip {
                                position: absolute;
                                top: calc(100% + 12px);
                                right: -10px; /* Align to right edge */
                                left: auto; /* Override left center */
                                transform: translateY(0);
                                background: #333;
                                color: #fff;
                                font-size: 11px;
                                font-weight: 500;
                                line-height: 1.4;
                                padding: 8px 12px;
                                border-radius: 6px;
                                width: 220px; /* Fixed width to force wrap */
                                white-space: normal; /* Allow wrapping */
                                pointer-events: none;
                                opacity: 0;
                                transition: opacity 0.3s ease, transform 0.3s ease;
                                z-index: 9999;
                                box-shadow: 0 4px 12px rgba(0,0,0,0.2);

                                text-align: center;
                            }
                            .thuoc-header-col .thuoc-hint-tooltip::after {
                                content: '';
                                position: absolute;
                                bottom: 100%;
                                right: 28px; /* Position arrow above the 'Thuộc' text */
                                left: auto;
                                transform: translateX(50%);
                                border: 6px solid transparent;
                                border-bottom-color: #333;
                            }
                            .thuoc-header-col:hover .thuoc-hint-tooltip {
                                opacity: 1;
                                transform: translateY(-4px);
                            }
                        `}</style>
                    </div>
                </div>

                {filteredVocabs.map((vocab, index) => (
                    <div key={vocab.id} className="list-item" style={{
                        display: 'grid',
                        gridTemplateColumns: '40px 2fr 1.5fr 1.2fr 1fr 2.5fr 1fr',
                        padding: '20px',
                        borderBottom: index === filteredVocabs.length - 1 ? 'none' : '1px solid #eee',
                        alignItems: 'center',
                        background: vocab.id % 2 === 0 ? '#fafafa' : 'white'
                    }}>
                        {/* Checkbox */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <div
                                onClick={() => toggleVocabSelection(vocab.id)}
                                style={{
                                    width: '24px',
                                    height: '24px',
                                    borderRadius: '50%',
                                    border: selectedVocabs.includes(vocab.id) ? '2px solid #58cc02' : '2px solid #ccc',
                                    background: selectedVocabs.includes(vocab.id) ? '#58cc02' : 'white',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    transition: 'all 0.3s ease',
                                    fontSize: '14px',
                                    color: 'white',
                                    fontWeight: 'bold'
                                }}
                            >
                                {selectedVocabs.includes(vocab.id) ? '✓' : ''}
                            </div>
                        </div>

                        {/* Word with speaker button */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <button
                                onClick={() => playPronunciation(vocab.word)}
                                style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    border: 'none',
                                    background: '#1cb0f6',
                                    color: 'white',
                                    fontSize: '16px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    transition: 'all 0.3s ease',
                                    flexShrink: 0
                                }}
                                onMouseEnter={(e) => e.target.style.background = '#0ea5e0'}
                                onMouseLeave={(e) => e.target.style.background = '#1cb0f6'}
                            >
                                🔊
                            </button>
                            <div>
                                <div style={{ fontWeight: '800', fontSize: '18px', color: '#3c3c3c' }}>{vocab.word}</div>
                                <div style={{ fontSize: '14px', color: '#1cb0f6' }}>/{vocab.pronunciation || ''}/</div>
                            </div>
                        </div>

                        <div style={{ fontWeight: '600', color: '#4b4b4b' }}>{vocab.meaning}</div>
                        <div>
                            <span style={{
                                background: '#e8f5e9',
                                padding: '4px 10px',
                                borderRadius: '8px',
                                fontSize: '12px',
                                fontWeight: '700',
                                color: '#2e7d32',
                            }}>
                                {vocab.vocabularySet?.name || '—'}
                            </span>
                        </div>
                        <div>
                            <span style={{
                                background: '#e5e5e5',
                                padding: '4px 8px',
                                borderRadius: '8px',
                                fontSize: '12px',
                                fontWeight: '700',
                                color: '#777',
                                textTransform: 'uppercase'
                            }}>
                                {vocab.type || 'Noun'}
                            </span>
                        </div>
                        <div style={{ fontSize: '14px', color: '#777', fontStyle: 'italic' }}>{vocab.example || 'Example sentence...'}</div>
                        <div style={{ textAlign: 'center' }}>
                            {/* Practice count badge when not yet unlocked */}
                            {(vocab.practiceCount || 0) < 3 && !vocab.isMastered && (
                                <div style={{
                                    fontSize: '11px',
                                    color: '#ff9600',
                                    fontWeight: '700',
                                    marginBottom: '4px'
                                }}>
                                    🧠 Cần thêm {3 - (vocab.practiceCount || 0)} lần luyện
                                </div>
                            )}
                            <label
                                className="vocab-switch"
                                title={(vocab.practiceCount || 0) < 3 && !vocab.isMastered ? "Cần ôn tập 3 lần trong game để đánh dấu 'Đã thuộc'" : "Đánh dấu đã thuộc"}
                                style={{ position: 'relative', display: 'inline-block', width: '50px', height: '28px' }}
                            >
                                <input
                                    type="checkbox"
                                    checked={vocab.isMastered}
                                    onChange={() => handleToggleMastery(vocab.id)}
                                    disabled={(vocab.practiceCount || 0) < 3 && !vocab.isMastered}
                                    style={{ opacity: 0, width: 0, height: 0 }}
                                />
                                <span className="vocab-slider round" style={{
                                    position: 'absolute',
                                    cursor: (vocab.practiceCount || 0) < 3 && !vocab.isMastered ? 'not-allowed' : 'pointer',
                                    top: 0, left: 0, right: 0, bottom: 0,
                                    backgroundColor: vocab.isMastered ? '#58cc02' : '#e5e5e5',
                                    opacity: (vocab.practiceCount || 0) < 3 && !vocab.isMastered ? 0.5 : 1,
                                    transition: 'all 0.4s ease',
                                    borderRadius: '34px',
                                    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)'
                                }}>
                                    <span style={{
                                        position: 'absolute',
                                        height: '20px',
                                        width: '20px',
                                        left: vocab.isMastered ? '26px' : '4px',
                                        bottom: '4px',
                                        backgroundColor: 'white',
                                        transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                                        borderRadius: '50%',
                                        boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                                    }}></span>
                                </span>
                            </label>

                        </div>
                    </div>
                ))}
            </HoverableSection>

            {
                filteredVocabs.length === 0 && (
                    <div style={{ textAlign: 'center', marginTop: '50px', color: '#777' }}>
                        <h3>Ponyo chưa có dữ liệu để phân tích</h3>
                        <p>Thêm từ vựng để Ponyo bắt đầu theo dõi và đề xuất lộ trình ôn tập cho bạn</p>
                    </div>
                )
            }

            {/* Bulk Add Modal */}
            {
                showBulkModal && (
                    <div className="bulk-modal-overlay" onClick={handleAttemptClose} style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0,0,0,0.6)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 9999,
                        padding: '20px'
                    }}>
                        <div className="bulk-modal" onClick={(e) => e.stopPropagation()} style={{
                            background: 'white',
                            borderRadius: '20px',
                            width: '95%',
                            maxWidth: '1200px',
                            maxHeight: '90vh',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 24px 48px rgba(0,0,0,0.3)',
                            position: 'relative'
                        }}>
                            <button onClick={handleAttemptClose} style={{
                                position: 'absolute',
                                top: '20px',
                                right: '20px',
                                width: '36px',
                                height: '36px',
                                border: 'none',
                                background: '#f0f0f0',
                                borderRadius: '50%',
                                fontSize: '20px',
                                cursor: 'pointer',
                                zIndex: 10
                            }}>✕</button>

                            {/* Modal content here - I'll continue in next message due to length */}
                            <div className="bulk-modal-header" style={{ padding: '30px 30px 20px', borderBottom: '2px solid #f0f0f0' }}>
                                <div className="bulk-modal-header-row" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <label style={{ fontSize: '14px', fontWeight: '600', color: '#555' }}>Thêm vào bộ từ:</label>
                                    <select className="bulk-modal-set-select" value={selectedSetId} onChange={(e) => setSelectedSetId(e.target.value)} style={{
                                        padding: '10px 16px',
                                        border: '2px solid #e0e0e0',
                                        borderRadius: '10px',
                                        fontSize: '14px',
                                        minWidth: '200px'
                                    }}>
                                        {vocabularySets.map(set => (
                                            <option key={set.id} value={set.id}>{set.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="bulk-modal-body" style={{ flex: 1, overflowY: 'auto', padding: '20px 30px' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead style={{ position: 'sticky', top: 0, background: '#f8f9fa', zIndex: 5 }}>
                                        <tr>
                                            <th style={{ padding: '12px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#777', textTransform: 'uppercase' }}>#</th>
                                            <th style={{ padding: '12px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#777', textTransform: 'uppercase' }}>TỪ VỰNG *</th>
                                            <th style={{ padding: '12px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#777', textTransform: 'uppercase' }}>PHIÊN ÂM</th>
                                            <th style={{ padding: '12px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#777', textTransform: 'uppercase' }}>NGHĨA *</th>
                                            <th style={{ padding: '12px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#777', textTransform: 'uppercase' }}>LOẠI TỪ</th>
                                            <th style={{ padding: '12px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#777', textTransform: 'uppercase' }}>VÍ DỤ</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {bulkRows.map((row, index) => (
                                            <tr key={index} style={{ borderBottom: '1px solid #f0f0f0' }}>
                                                <td style={{ padding: '12px', fontWeight: '600', color: '#999' }}>{index + 1}</td>
                                                <td style={{ padding: '12px', position: 'relative' }}>
                                                    <input
                                                        type="text"
                                                        value={row.word}
                                                        onChange={(e) => handleWordChange(index, e.target.value)}
                                                        onBlur={(e) => handleWordBlur(index, e.target.value)}
                                                        onFocus={() => setActiveSuggestionRow(index)}
                                                        placeholder="Hello"
                                                        autoComplete="off"
                                                        style={{ width: '100%', padding: '10px 12px', border: '2px solid #e0e0e0', borderRadius: '8px', fontSize: '13px' }}
                                                    />
                                                    {activeSuggestionRow === index && suggestions[index] && suggestions[index].length > 0 && (
                                                        <div style={{
                                                            position: 'absolute',
                                                            top: '100%',
                                                            left: '12px',
                                                            right: '12px',
                                                            background: 'rgba(255, 255, 255, 0.98)',
                                                            backdropFilter: 'blur(10px)',
                                                            WebkitBackdropFilter: 'blur(10px)',
                                                            border: '1px solid rgba(224, 224, 224, 0.8)',
                                                            borderRadius: '12px',
                                                            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.08)',
                                                            zIndex: 100,
                                                            maxHeight: '200px',
                                                            overflowY: 'auto',
                                                            marginTop: '4px',
                                                            animation: 'fadeIn 0.2s ease-out'
                                                        }}>
                                                            {suggestions[index].map((sug, sIdx) => (
                                                                <div
                                                                    key={sIdx}
                                                                    onMouseDown={(e) => { e.preventDefault(); selectSuggestion(index, sug); }}
                                                                    style={{
                                                                        padding: '12px 16px',
                                                                        cursor: 'pointer',
                                                                        fontSize: '14px',
                                                                        fontWeight: '500',
                                                                        color: '#3c3c3c',
                                                                        borderBottom: sIdx < suggestions[index].length - 1 ? '1px solid rgba(240, 240, 240, 0.8)' : 'none',
                                                                        transition: 'all 0.2s ease',
                                                                        borderRadius: sIdx === 0 ? '12px 12px 0 0' : (sIdx === suggestions[index].length - 1 ? '0 0 12px 12px' : '0')
                                                                    }}
                                                                    onMouseEnter={(e) => {
                                                                        e.target.style.background = 'linear-gradient(90deg, #f0f7ff 0%, #e8f4ff 100%)';
                                                                        e.target.style.color = '#1a73e8';
                                                                        e.target.style.paddingLeft = '20px';
                                                                    }}
                                                                    onMouseLeave={(e) => {
                                                                        e.target.style.background = 'transparent';
                                                                        e.target.style.color = '#3c3c3c';
                                                                        e.target.style.paddingLeft = '16px';
                                                                    }}
                                                                >
                                                                    {sug}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </td>
                                                <td style={{ padding: '12px' }}>
                                                    <input
                                                        type="text"
                                                        value={row.pronunciation}
                                                        disabled={aiLoading[index]}
                                                        onChange={(e) => setBulkRows(prev => prev.map((r, i) => i === index ? { ...r, pronunciation: e.target.value } : r))}
                                                        placeholder="/həˈləʊ/"
                                                        style={{ width: '100%', padding: '10px 12px', border: '2px solid #e0e0e0', borderRadius: '8px', fontSize: '13px', background: aiLoading[index] ? '#f5f5f5' : 'white' }}
                                                    />
                                                </td>
                                                <td style={{ padding: '12px' }}>
                                                    <input
                                                        type="text"
                                                        value={row.meaning}
                                                        disabled={aiLoading[index]}
                                                        onChange={(e) => setBulkRows(prev => prev.map((r, i) => i === index ? { ...r, meaning: e.target.value } : r))}
                                                        placeholder="Xin chào"
                                                        style={{ width: '100%', padding: '10px 12px', border: '2px solid #e0e0e0', borderRadius: '8px', fontSize: '13px', background: aiLoading[index] ? '#f5f5f5' : 'white' }}
                                                    />
                                                </td>
                                                <td style={{ padding: '12px' }}>
                                                    <select
                                                        value={row.partOfSpeech}
                                                        onChange={(e) => setBulkRows(prev => prev.map((r, i) => i === index ? { ...r, partOfSpeech: e.target.value } : r))}
                                                        style={{ width: '100%', padding: '10px 12px', border: '2px solid #e0e0e0', borderRadius: '8px', fontSize: '13px' }}
                                                    >
                                                        <option value="noun">noun</option>
                                                        <option value="verb">verb</option>
                                                        <option value="adjective">adjective</option>
                                                        <option value="adverb">adverb</option>
                                                    </select>
                                                </td>
                                                <td style={{ padding: '12px' }}>
                                                    {aiLoading[index] ? (
                                                        <div style={{ textAlign: 'center', fontSize: '20px' }}>⏳</div>
                                                    ) : row.examples.length > 0 ? (
                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                                            <select
                                                                value={row.selectedExample}
                                                                onChange={(e) => setBulkRows(prev => prev.map((r, i) => i === index ? { ...r, selectedExample: e.target.value } : r))}
                                                                style={{ width: '100%', maxWidth: '300px', padding: '10px 12px', border: '2px solid #e0e0e0', borderRadius: '8px', fontSize: '13px' }}
                                                            >
                                                                {row.examples.map((ex, exIdx) => (
                                                                    <option key={exIdx} value={ex.replace(/^\[(IELTS|Simple)\]\s*/, '')}>{ex}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    ) : (
                                                        <input
                                                            type="text"
                                                            value={row.selectedExample}
                                                            onChange={(e) => setBulkRows(prev => prev.map((r, i) => i === index ? { ...r, selectedExample: e.target.value } : r))}
                                                            placeholder="Example sentence"
                                                            style={{ width: '100%', padding: '10px 12px', border: '2px solid #e0e0e0', borderRadius: '8px', fontSize: '13px' }}
                                                        />
                                                    )}
                                                </td>
                                                <td style={{ padding: '12px' }}>
                                                    {bulkRows.length > 1 && (
                                                        <button onClick={() => removeRow(index)} style={{ padding: '8px', background: 'transparent', border: 'none', fontSize: '18px', cursor: 'pointer' }}>🗑️</button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <button onClick={addNewRow} style={{
                                margin: '0 30px 20px',
                                padding: '12px 24px',
                                background: 'transparent',
                                color: '#4a90e2',
                                border: '2px dashed #4a90e2',
                                borderRadius: '10px',
                                fontSize: '14px',
                                fontWeight: '600',
                                cursor: 'pointer'
                            }}>+ Thêm dòng</button>

                            <div style={{ display: 'flex', gap: '12px', padding: '20px 30px', borderTop: '2px solid #f0f0f0', background: '#f8f9fa', borderRadius: '0 0 20px 20px' }}>
                                <button onClick={handleAttemptClose} style={{
                                    flex: 1,
                                    padding: '14px 28px',
                                    border: '2px solid #e0e0e0',
                                    borderRadius: '12px',
                                    fontSize: '15px',
                                    fontWeight: '700',
                                    cursor: 'pointer',
                                    background: 'white',
                                    color: '#666'
                                }}>Hủy</button>
                                <button onClick={handleBulkSave} style={{
                                    flex: 1,
                                    padding: '14px 28px',
                                    border: 'none',
                                    borderRadius: '12px',
                                    fontSize: '15px',
                                    fontWeight: '700',
                                    cursor: 'pointer',
                                    background: '#58cc02',
                                    color: 'white'
                                }}>Lưu {bulkRows.filter(r => r.word.trim()).length} từ</button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Exit Confirmation Dialog */}
            {
                showExitConfirm && (
                    <div
                        className="vocab-exit-overlay"
                        style={{
                            position: 'fixed',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: 'rgba(0,0,0,0.7)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 10000,
                            padding: '20px'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div
                            className="vocab-exit-dialog"
                            style={{
                                background: 'white',
                                borderRadius: '16px',
                                padding: '28px 32px',
                                maxWidth: '420px',
                                width: '100%',
                                boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
                                textAlign: 'center'
                            }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <h3 style={{
                                margin: '0 0 12px',
                                fontSize: '20px',
                                fontWeight: '700',
                                color: '#3c3c3c'
                            }}>
                                Xác nhận thoát
                            </h3>
                            <p style={{
                                margin: '0 0 24px',
                                fontSize: '15px',
                                color: '#666',
                                lineHeight: '1.5'
                            }}>
                                Bạn đang có dữ liệu chưa lưu. Bạn có chắc chắn muốn thoát không?
                            </p>
                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                    onClick={handleStay}
                                    style={{
                                        flex: 1,
                                        padding: '12px 24px',
                                        border: '2px solid #e0e0e0',
                                        borderRadius: '10px',
                                        fontSize: '15px',
                                        fontWeight: '700',
                                        cursor: 'pointer',
                                        background: 'white',
                                        color: '#666',
                                        transition: 'all 0.2s ease'
                                    }}
                                    onMouseEnter={(e) => e.target.style.background = '#f5f5f5'}
                                    onMouseLeave={(e) => e.target.style.background = 'white'}
                                >
                                    Ở lại
                                </button>
                                <button
                                    onClick={handleConfirmExit}
                                    style={{
                                        flex: 1,
                                        padding: '12px 24px',
                                        border: 'none',
                                        borderRadius: '10px',
                                        fontSize: '15px',
                                        fontWeight: '700',
                                        cursor: 'pointer',
                                        background: '#ff4b4b',
                                        color: 'white',
                                        transition: 'all 0.2s ease'
                                    }}
                                    onMouseEnter={(e) => e.target.style.background = '#e63946'}
                                    onMouseLeave={(e) => e.target.style.background = '#ff4b4b'}
                                >
                                    Thoát
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Delete Confirmation Modal */}
            {
                showDeleteModal && (
                    <div
                        className="vocab-delete-overlay"
                        style={{
                            position: 'fixed',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: 'rgba(0, 0, 0, 0.5)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 9999,
                            animation: 'fadeIn 0.2s ease-out'
                        }}
                        onClick={() => setShowDeleteModal(false)}
                    >
                        <div
                            className="vocab-delete-dialog"
                            style={{
                                background: 'white',
                                borderRadius: '16px',
                                padding: '28px',
                                maxWidth: '450px',
                                width: '90%',
                                boxShadow: '0 12px 40px rgba(0, 0, 0, 0.3)',
                                animation: 'scaleIn 0.3s ease-out'
                            }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <h3 style={{
                                margin: '0 0 12px 0',
                                fontSize: '20px',
                                fontWeight: '800',
                                color: '#3c3c3c'
                            }}>
                                Xóa {selectedVocabs.length} từ
                            </h3>
                            <p style={{
                                margin: '0 0 24px 0',
                                fontSize: '15px',
                                color: '#777',
                                lineHeight: '1.5'
                            }}>
                                Bạn có chắc muốn xóa {selectedVocabs.length} từ đã chọn? Hành động này không thể hoàn tác.
                            </p>
                            <div style={{
                                display: 'flex',
                                gap: '12px',
                                justifyContent: 'flex-end'
                            }}>
                                <button
                                    onClick={() => setShowDeleteModal(false)}
                                    style={{
                                        padding: '12px 24px',
                                        background: 'white',
                                        border: '2px solid #e5e5e5',
                                        borderRadius: '10px',
                                        fontSize: '15px',
                                        fontWeight: '700',
                                        color: '#777',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                    }}
                                    onMouseEnter={(e) => e.target.style.background = '#f5f5f5'}
                                    onMouseLeave={(e) => e.target.style.background = 'white'}
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={confirmDelete}
                                    style={{
                                        padding: '12px 24px',
                                        background: '#58cc02',
                                        border: 'none',
                                        borderRadius: '10px',
                                        fontSize: '15px',
                                        fontWeight: '700',
                                        color: 'white',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                    }}
                                    onMouseEnter={(e) => e.target.style.background = '#46a302'}
                                    onMouseLeave={(e) => e.target.style.background = '#58cc02'}
                                >
                                    Xóa
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Toast Notification */}
            {
                toast.show && (
                    <div className="vocab-toast" style={{
                        position: 'fixed',
                        bottom: toast.show ? '30px' : '-100px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: toast.type === 'success' ? '#58cc02' : '#ff4b4b',
                        color: 'white',
                        padding: '16px 32px',
                        borderRadius: '12px',
                        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)',
                        fontSize: '15px',
                        fontWeight: '700',
                        zIndex: 10000,
                        animation: 'slideUp 0.3s ease-out',
                        minWidth: '300px',
                        textAlign: 'center'
                    }}>
                        {toast.message}
                    </div>
                )
            }

            <style>{`
                @keyframes slideUp {
                    from {
                        bottom: -100px;
                        opacity: 0;
                    }
                    to {
                        bottom: 30px;
                        opacity: 1;
                    }
                }
                @keyframes fadeIn {
                    from {
                        opacity: 0;
                    }
                    to {
                        opacity: 1;
                    }
                }
                @keyframes scaleIn {
                    from {
                        transform: scale(0.9);
                        opacity: 0;
                    }
                    to {
                        transform: scale(1);
                        opacity: 1;
                    }
                }
            `}</style>

            {/* AI Vocabulary Modal */}
            <AIVocabModal
                isOpen={showAIModal}
                onClose={() => setShowAIModal(false)}
                currentSetId={vocabs[0]?.setId}
                onVocabAdded={() => loadVocabs()}
            />
        </div >
    );
}

export default Vocabularies;
