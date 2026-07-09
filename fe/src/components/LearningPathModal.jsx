import { useState, useEffect, useMemo } from 'react';
import { learningPathService, setsService } from '../services/api';
import './LearningPathModal.css';

function LearningPathModal({ isOpen, onClose, cardTitle }) {
    const [loading, setLoading] = useState(true);
    const [vocabularies, setVocabularies] = useState([]);
    const [error, setError] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedWords, setSelectedWords] = useState([]);
    const [vocabularySets, setVocabularySets] = useState([]);
    const [selectedSetId, setSelectedSetId] = useState('');
    const [showSuccess, setShowSuccess] = useState(false);

    // New states for Dashboard UI
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('All');

    const WORDS_PER_PAGE = 20;

    useEffect(() => {
        if (isOpen && cardTitle) {
            loadVocabulary();
            loadVocabularySets();
            // Reset filters on open
            setSearchTerm('');
            setFilterType('All');
            setCurrentPage(1);
        }
    }, [isOpen, cardTitle]);

    const loadVocabulary = async () => {
        setLoading(true);
        setError('');
        try {
            const [response] = await Promise.all([
                learningPathService.generateVocabulary(cardTitle, 100),
                new Promise(resolve => setTimeout(resolve, 600))
            ]);

            if (response.data.success && response.data.vocabularies?.length > 0) {
                setVocabularies(response.data.vocabularies);
            } else {
                setError('Không thể tạo từ vựng. Hãy thử lại!');
                setVocabularies([]);
            }
        } catch (error) {
            console.error('Error loading vocabulary:', error);
            setError('Lỗi kết nối. Vui lòng kiểm tra server và thử lại!');
            setVocabularies([]);
        } finally {
            setLoading(false);
        }
    };

    const loadVocabularySets = async () => {
        try {
            const response = await setsService.getAll();
            setVocabularySets(response.data);
            if (response.data.length > 0) {
                setSelectedSetId(response.data[0].id);
            }
        } catch (error) {
            console.error('Error loading sets:', error);
        }
    };

    // Filter Logic
    const filteredVocabs = useMemo(() => {
        return vocabularies.filter(vocab => {
            const matchesSearch = vocab.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
                vocab.meaning.toLowerCase().includes(searchTerm.toLowerCase());

            let matchesFilter = true;
            if (filterType !== 'All') {
                const type = vocab.partOfSpeech?.toLowerCase() || '';
                if (filterType === 'Noun') matchesFilter = type.includes('noun');
                else if (filterType === 'Verb') matchesFilter = type.includes('verb') && !type.includes('phrasal');
                else if (filterType === 'Adjective') matchesFilter = type.includes('adj');
                else if (filterType === 'Adverb') matchesFilter = type.includes('adv');
                else if (filterType === 'Phrase') matchesFilter = type.includes('phrase') && !type.includes('phrasal');
                else if (filterType === 'Phrasal Verb') matchesFilter = type.includes('phrasal verb');
            }

            return matchesSearch && matchesFilter;
        });
    }, [vocabularies, searchTerm, filterType]);

    const totalPages = Math.ceil(filteredVocabs.length / WORDS_PER_PAGE);
    const startIndex = (currentPage - 1) * WORDS_PER_PAGE;
    const currentWords = filteredVocabs.slice(startIndex, startIndex + WORDS_PER_PAGE);

    const handleSelectWord = (word) => {
        const isSelected = selectedWords.find(w => w.word === word.word);
        if (isSelected) {
            setSelectedWords(selectedWords.filter(w => w.word !== word.word));
        } else {
            // Allow selecting more than 20 if user manually toggles? 
            // The prompt says "Toggle Thuộc ON = đánh dấu mastered + auto select để Add to Set".
            // It doesn't strictly explicitly limit to 20 like the previous code, but let's keep it safe or allow all.
            // Requirement said "Logic current Add to Set" -> "Keep logic". 
            // Previous logic limited to 20 for "Quick Select", but manual select had a limit in the UI disabled state?
            // "disabled={selectedWords.length >= 20 && !selectedWords.find(w => w.word === vocab.word)}"
            // Let's keep the limit to avoid breaking backend if it has limits, or just warn.
            // Actually, limiting to 20 might be annoying for a "Mastered" checklist. 
            // But let's stick to the previous constraint to be safe: "Keep Logic".
            if (selectedWords.length < 20) {
                setSelectedWords([...selectedWords, word]);
            } else {
                alert("Bạn chỉ có thể chọn tối đa 20 từ mỗi lần thêm!");
            }
        }
    };

    const handleAddToSet = async () => {
        if (!selectedSetId || selectedWords.length === 0) return;

        try {
            await learningPathService.addWordsToSet(selectedWords, parseInt(selectedSetId));
            setShowSuccess(true);
            setTimeout(() => {
                setShowSuccess(false);
                // Don't close, just reset selection so they can add more? 
                // Or follow previous behavior: Close.
                onClose();
                setSelectedWords([]);
                setSearchTerm('');
            }, 1500);
        } catch (error) {
            console.error('Error adding words:', error);
            alert('Có lỗi khi thêm từ vựng. Vui lòng thử lại!');
        }
    };

    const playPronunciation = (word) => {
        const utterance = new SpeechSynthesisUtterance(word);
        utterance.lang = 'en-US';
        window.speechSynthesis.speak(utterance);
    };

    const getPillClass = (pos) => {
        const p = pos?.toLowerCase() || '';
        if (p.includes('noun')) return 'pill-noun';
        if (p.includes('verb') && !p.includes('phrasal')) return 'pill-verb';
        if (p.includes('adj')) return 'pill-adj';
        if (p.includes('adv')) return 'pill-adv';
        if (p.includes('phrase') || p.includes('n. phrase')) return 'pill-phrase'; // 'pill-n-phrase' mappings
        if (p.includes('phrasal')) return 'pill-phrasal'; // Dark blue
        return 'pill-other';
    };

    const getPillLabel = (pos) => {
        const p = pos?.toLowerCase() || '';
        if (p.includes('noun') && !p.includes('phrase')) return 'NOUN';
        if (p.includes('verb') && !p.includes('phrasal')) return 'VERB';
        if (p.includes('adj')) return 'ADJ';
        if (p.includes('adv')) return 'ADV';
        if (p.includes('phrase') && !p.includes('phrasal')) return 'N.PHRASE'; // simplified
        if (p.includes('phrasal')) return 'PHRASAL VERB';
        return pos?.toUpperCase() || 'OTHER';
    }

    if (!isOpen) return null;

    return (
        <div className="learning-path-overlay" onClick={onClose}>
            <div className="learning-path-dashboard" onClick={e => e.stopPropagation()}>
                {loading ? (
                    <div className="dashboard-loading">
                        <div className="loading-spinner"></div>
                        <p>Đang tải dữ liệu từ vựng...</p>
                    </div>
                ) : error ? (
                    <div className="dashboard-error">
                        <p>{error}</p>
                        <button onClick={onClose}>Đóng</button>
                    </div>
                ) : (
                    <>
                        {/* 3. HEADER */}
                        <div className="lp-dashboard-header">
                            <div className="header-left">
                                <div className="search-wrapper">
                                    <span className="search-icon">🔍</span>
                                    <input
                                        type="text"
                                        placeholder="Tìm kiếm từ vựng..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="search-input"
                                    />
                                </div>
                                <div className="filter-wrapper">
                                    <select
                                        value={filterType}
                                        onChange={(e) => setFilterType(e.target.value)}
                                        className="filter-select"
                                    >
                                        <option value="All">Tất cả</option>
                                        <option value="Noun">Noun</option>
                                        <option value="Verb">Verb</option>
                                        <option value="Adjective">Adjective</option>
                                        <option value="Phrase">Phrase</option>
                                        <option value="Phrasal Verb">Phrasal Verb</option>
                                    </select>
                                </div>
                            </div>
                            <div className="header-right">
                                <span className="total-badge">
                                    Tổng số: <strong>{vocabularies.length} từ</strong>
                                </span>
                                <button className="close-dashboard-btn" onClick={onClose}>✕</button>
                            </div>
                        </div>

                        {/* 2. TABLE DASHBOARD */}
                        <div className="dashboard-content">
                            <table className="vocab-dashboard-table">
                                <thead>
                                    <tr>
                                        <th style={{ width: '60px', textAlign: 'center' }}>🔊</th>
                                        <th>TỪ VỰNG</th>
                                        <th>NGHĨA</th>
                                        <th>LOẠI TỪ</th>
                                        <th>VÍ DỤ</th>
                                        <th style={{ width: '100px', textAlign: 'center' }}>THUỘC</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentWords.map((vocab, index) => {
                                        const isSelected = !!selectedWords.find(w => w.word === vocab.word);
                                        return (
                                            <tr key={index} className={isSelected ? 'row-selected' : ''}>
                                                <td style={{ textAlign: 'center' }}>
                                                    <button
                                                        className="audio-btn"
                                                        onClick={() => playPronunciation(vocab.word)}
                                                    >
                                                        🔊
                                                    </button>
                                                </td>
                                                <td>
                                                    <div className="word-info">
                                                        <span className="word-text">{vocab.word}</span>
                                                        <span className="word-ipa">{vocab.phonetic}</span>
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className="meaning-text">{vocab.meaning}</span>
                                                </td>
                                                <td>
                                                    <span className={`pos-pill ${getPillClass(vocab.partOfSpeech)}`}>
                                                        {getPillLabel(vocab.partOfSpeech)}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className="example-text" title={vocab.example}>
                                                        {vocab.example}
                                                    </span>
                                                </td>
                                                <td style={{ textAlign: 'center' }}>
                                                    <label className="switch-toggle">
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => handleSelectWord(vocab)}
                                                            disabled={!isSelected && selectedWords.length >= 20}
                                                        />
                                                        <span className="slider round"></span>
                                                    </label>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="dashboard-pagination">
                                    <button
                                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                        disabled={currentPage === 1}
                                    >
                                        ←
                                    </button>
                                    <span>Trang {currentPage} / {totalPages}</span>
                                    <button
                                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                        disabled={currentPage === totalPages}
                                    >
                                        →
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Footer / Action Bar */}
                        <div className="dashboard-footer">
                            <div className="footer-left">
                                <span>Đã thuộc (chọn): <strong>{selectedWords.length}/20</strong></span>
                            </div>
                            <div className="footer-right">
                                <select
                                    value={selectedSetId}
                                    onChange={(e) => setSelectedSetId(e.target.value)}
                                    className="set-select"
                                >
                                    {vocabularySets.map(set => (
                                        <option key={set.id} value={set.id}>{set.name}</option>
                                    ))}
                                </select>
                                <button
                                    className="add-to-set-btn"
                                    onClick={handleAddToSet}
                                    disabled={selectedWords.length === 0}
                                >
                                    Thêm vào bộ từ
                                </button>
                            </div>
                        </div>

                        {showSuccess && (
                            <div className="success-toast">
                                ✅ Đã thêm {selectedWords.length} từ vào bộ từ vựng!
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

export default LearningPathModal;
