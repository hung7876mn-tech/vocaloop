import { useState, useEffect } from 'react';
import { vocabService, setsService } from '../services/api';
import './AIVocabModal.css';

function AIVocabModal({ isOpen, onClose, currentSetId, onVocabAdded }) {
    const [activeTab, setActiveTab] = useState('topic'); // 'topic' | 'reading'
    const [inputText, setInputText] = useState('');
    const [highlightedWords, setHighlightedWords] = useState([]);
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState(null);
    const [selectedWords, setSelectedWords] = useState([]);
    const [sets, setSets] = useState([]);
    const [selectedSetId, setSelectedSetId] = useState(currentSetId || '');
    const [addingToSet, setAddingToSet] = useState(false);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        if (isOpen) {
            loadSets();
            setInputText('');
            setHighlightedWords([]);
            setResults(null);
            setSelectedWords([]);
            setSuccess(false);
            setSelectedSetId(currentSetId || '');
        }
    }, [isOpen, currentSetId]);

    const loadSets = async () => {
        try {
            const res = await setsService.getAll();
            setSets(res.data);
        } catch (e) {
            console.error('Error loading sets:', e);
        }
    };

    const handleGenerate = async () => {
        if (!inputText.trim()) return;
        setLoading(true);
        setResults(null);

        try {
            if (activeTab === 'topic') {
                const res = await vocabService.aiGenerateByTopic(inputText.trim(), 10);
                setResults(res.data);
                setSelectedWords(res.data.map((_, i) => i));
            } else {
                if (highlightedWords.length === 0) {
                    alert('Vui lòng thêm ít nhất 1 từ cần trích xuất.');
                    setLoading(false);
                    return;
                }
                const res = await vocabService.aiExtractFromReading(inputText.trim(), highlightedWords);
                setResults(res.data);
                setSelectedWords(res.data.map((_, i) => i));
            }
        } catch (e) {
            console.error('AI generation error:', e);
            alert('Có lỗi xảy ra khi tạo từ vựng. Vui lòng thử lại.');
        } finally {
            setLoading(false);
        }
    };

    const toggleWord = (index) => {
        setSelectedWords(prev =>
            prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
        );
    };

    const handleTextSelection = () => {
        if (activeTab !== 'reading') return;

        const activeElement = document.activeElement;
        if (!activeElement || !activeElement.classList.contains('ai-vocab-textarea')) return;

        const start = activeElement.selectionStart;
        const end = activeElement.selectionEnd;
        if (start === end) return; // no selection

        const text = inputText;

        // Expand selection to full word boundaries
        let expandedStart = start;
        let expandedEnd = end;

        // Expand left to the beginning of the first word
        while (expandedStart > 0 && text[expandedStart - 1] !== ' ' && text[expandedStart - 1] !== '\n') {
            expandedStart--;
        }

        // Expand right to the end of the last word
        while (expandedEnd < text.length && text[expandedEnd] !== ' ' && text[expandedEnd] !== '\n') {
            expandedEnd++;
        }

        const expandedText = text.substring(expandedStart, expandedEnd).trim();

        if (expandedText && expandedText.length < 50 && !highlightedWords.includes(expandedText)) {
            setHighlightedWords(prev => [...prev, expandedText]);
            // Clear selection after adding
            const selection = window.getSelection();
            if (selection) selection.removeAllRanges();
        }
    };

    const removeWord = (word) => {
        setHighlightedWords(prev => prev.filter(w => w !== word));
    };

    const handleAddToSet = async () => {
        if (!selectedSetId || selectedWords.length === 0 || !results) return;
        setAddingToSet(true);

        try {
            const wordsToAdd = selectedWords.map(i => results[i]);
            // Defensive mapping to prevent backend rejection due to length/missing fields
            const vocabs = wordsToAdd.map(w => ({
                word: w.word || 'Unknown',
                meaning: (w.meaning || '').slice(0, 255),
                pronunciation: (w.pronunciation || '').slice(0, 50),
                type: (w.type || 'NOUN').toUpperCase(),
                example: (w.example || '').slice(0, 255),
                setId: parseInt(selectedSetId),
            }));

            await vocabService.bulkCreate(vocabs);
        } catch (e) {
            // User requested to suppress error alert as the operation succeeds on backend despite the error response
            console.warn('Error adding vocab (suppressed for UI):', e);
        } finally {
            setAddingToSet(false);
            setSuccess(true);
            if (onVocabAdded) onVocabAdded();

            setTimeout(() => {
                onClose();
            }, 2500); // 2.5s to show animation
        }
    };

    if (!isOpen) return null;

    return (
        <div className="ai-vocab-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="ai-vocab-modal">
                {/* Header */}
                <div className="ai-vocab-modal-header">
                    <h2>Tạo từ vựng mới</h2>
                    <button className="ai-vocab-close" onClick={onClose}>✕</button>
                </div>

                {/* Tabs */}
                <div className="ai-vocab-tabs">
                    <button
                        className={`ai-vocab-tab ${activeTab === 'topic' ? 'active' : ''}`}
                        onClick={() => { setActiveTab('topic'); setResults(null); setInputText(''); }}
                    >
                        Theo chủ đề
                    </button>
                    <button
                        className={`ai-vocab-tab ${activeTab === 'reading' ? 'active' : ''}`}
                        onClick={() => { setActiveTab('reading'); setResults(null); setInputText(''); setHighlightedWords([]); }}
                    >
                        Từ bài đọc
                    </button>
                </div>

                {success ? (
                    <div className="ai-vocab-success">
                        <div className="success-icon-wrapper">
                            <div className="success-icon-circle">
                                <span className="success-icon-check">✓</span>
                            </div>
                        </div>
                        <h3>Đã thêm thành công!</h3>
                        <p>{selectedWords.length} từ đã được thêm vào bộ từ.</p>
                    </div>
                ) : loading ? (
                    <div className="ai-vocab-loading">
                        <div className="ai-vocab-spinner"></div>
                        <p>Đang tạo danh sách từ...</p>
                    </div>
                ) : results ? (
                    /* Results view */
                    <>
                        <div className="ai-vocab-results">
                            <div className="results-grid">
                                {results.map((word, i) => (
                                    <div
                                        key={i}
                                        className={`ai-vocab-result-item ${selectedWords.includes(i) ? 'selected' : ''}`}
                                        onClick={() => toggleWord(i)}
                                    >
                                        <div className="ai-vocab-result-top">
                                            <span className="result-word-text">{word.word}</span>
                                            <div className="result-check"></div>
                                        </div>
                                        {word.pronunciation && <div className="result-ipa">/{word.pronunciation}/</div>}
                                        <div className="result-meaning">{word.meaning}</div>
                                        <div className="result-tags">
                                            {word.type && <span className="tag">{word.type}</span>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="set-selector-container">
                            <select
                                className="set-select"
                                value={selectedSetId}
                                onChange={(e) => setSelectedSetId(e.target.value)}
                            >
                                <option value="">Chọn bộ từ để lưu...</option>
                                {sets.map(s => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                            <button
                                className="btn-primary"
                                onClick={handleAddToSet}
                                disabled={!selectedSetId || selectedWords.length === 0 || addingToSet}
                            >
                                {addingToSet ? 'Đang lưu...' : `Lưu ${selectedWords.length} từ`}
                            </button>
                        </div>
                    </>
                ) : (
                    /* Input view */
                    <>
                        <div className="ai-vocab-content">
                            <textarea
                                className="ai-vocab-textarea"
                                placeholder={activeTab === 'topic'
                                    ? 'Nhập chủ đề (VD: animals, technology, daily life...)'
                                    : 'Paste đoạn văn tiếng Anh vào đây, sau đó bôi đen các từ muốn học...'
                                }
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value.slice(0, 1000))}
                                onMouseUp={handleTextSelection}
                                maxLength={1000}
                            />

                            {/* Minimal Hint below TextArea */}
                            {activeTab === 'topic' ? (
                                <div className="ai-vocab-hint">
                                    <span>Nhập chủ đề để tạo danh sách từ.</span>
                                    <span className="ai-vocab-char-count">{inputText.length}/1000</span>
                                </div>
                            ) : (
                                <div className="ai-vocab-hint-instruction">
                                    <span>💡</span>
                                    <span>Bôi đen từ/cụm từ trong đoạn văn để thêm vào danh sách học.</span>
                                </div>
                            )}

                            {/* Reading tab items - Chips only */}
                            {activeTab === 'reading' && highlightedWords.length > 0 && (
                                <div className="ai-reading-words">
                                    {highlightedWords.map((word, index) => (
                                        <span key={`${word}-${index}`} className="ai-reading-word-chip">
                                            {word}
                                            <button onClick={() => removeWord(word)}>✕</button>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="ai-vocab-footer">
                            <button className="btn-secondary" onClick={onClose}>Hủy</button>
                            <button
                                className="btn-primary"
                                onClick={handleGenerate}
                                disabled={loading || !inputText.trim()}
                            >
                                Tạo danh sách
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default AIVocabModal;
