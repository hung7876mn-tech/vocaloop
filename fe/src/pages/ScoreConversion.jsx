import { useState } from 'react';
import './ScoreConversion.css';

const SCORE_TABLE = [
    { range: '95 – 100', ielts: '9.0', toeic: '965 – 990', toefl: '115 – 120', level: 'Expert', color: '#10b981', emoji: '👑' },
    { range: '90 – 94', ielts: '8.5', toeic: '945 – 965', toefl: '110 – 114', level: 'Advanced+', color: '#14b8a6', emoji: '🌟' },
    { range: '85 – 89', ielts: '8.0', toeic: '905 – 940', toefl: '102 – 109', level: 'Advanced', color: '#06b6d4', emoji: '💎' },
    { range: '80 – 84', ielts: '7.5', toeic: '860 – 900', toefl: '95 – 101', level: 'Strong', color: '#3b82f6', emoji: '🔥' },
    { range: '75 – 79', ielts: '7.0', toeic: '785 – 855', toefl: '90 – 94', level: 'Upper-Int', color: '#6366f1', emoji: '⚡' },
    { range: '70 – 74', ielts: '6.5', toeic: '720 – 780', toefl: '85 – 89', level: 'Upper-Int', color: '#8b5cf6', emoji: '✨' },
    { range: '65 – 69', ielts: '6.0', toeic: '650 – 715', toefl: '78 – 84', level: 'Competent', color: '#a855f7', emoji: '💪' },
    { range: '60 – 64', ielts: '5.5', toeic: '600 – 645', toefl: '72 – 77', level: 'Int+', color: '#d946ef', emoji: '📈' },
    { range: '55 – 59', ielts: '5.0', toeic: '540 – 595', toefl: '65 – 71', level: 'Intermediate', color: '#ec4899', emoji: '📊' },
    { range: '50 – 54', ielts: '4.5', toeic: '480 – 535', toefl: '57 – 64', level: 'Developing', color: '#f43f5e', emoji: '🌱' },
    { range: '45 – 49', ielts: '4.0', toeic: '420 – 475', toefl: '50 – 56', level: 'Basic+', color: '#f97316', emoji: '📝' },
    { range: '40 – 44', ielts: '3.5', toeic: '360 – 415', toefl: '43 – 49', level: 'Basic', color: '#fb923c', emoji: '📖' },
    { range: '35 – 39', ielts: '3.0', toeic: '300 – 355', toefl: '35 – 42', level: 'Limited', color: '#fbbf24', emoji: '🔰' },
    { range: '30 – 34', ielts: '2.5', toeic: '250 – 295', toefl: '28 – 34', level: 'Very Basic', color: '#facc15', emoji: '🏁' },
    { range: '20 – 29', ielts: '2.0', toeic: '180 – 245', toefl: '18 – 27', level: 'Beginner', color: '#a3a3a3', emoji: '🐣' },
    { range: '10 – 19', ielts: '1.5', toeic: '120 – 175', toefl: '10 – 17', level: 'Starter', color: '#9ca3af', emoji: '🌀' },
    { range: '0 – 9', ielts: '1.0', toeic: '<120', toefl: '<10', level: 'No ability', color: '#d4d4d4', emoji: '—' },
];

const SPEAKING_CRITERIA = [
    {
        range: '95 – 100', level: 'Expert', color: '#10b981',
        fluency: 'Nói trôi chảy hoàn toàn như người bản xứ. Không ngập ngừng để tìm từ. Mạch lạc tuyệt đối.',
        lexical: 'Vốn từ phong phú, dùng chính xác 100%. Thành ngữ (idioms) và collocations tự nhiên.',
        grammar: 'Cấu trúc câu đa dạng, hoàn toàn tự nhiên. Lỗi sai cực kỳ hiếm.',
        pronunciation: 'Dễ hiểu hoàn toàn. Ngữ điệu tinh tế, giọng điệu linh hoạt như bản xứ.',
    },
    {
        range: '85 – 94', level: 'Advanced', color: '#06b6d4',
        fluency: 'Nói trôi chảy, chỉ đôi khi ngập ngừng để sắp xếp ý (không phải tìm từ). Dùng từ nối tự nhiên.',
        lexical: 'Dùng từ vựng linh hoạt, ít phổ biến (less common) và thành ngữ chính xác. Lỗi rất nhỏ khi dùng từ khó.',
        grammar: 'Đa dạng câu đơn & phức. Hầu như không có lỗi sai. Câu phức dùng chính xác.',
        pronunciation: 'Dễ hiểu, ngữ điệu tốt. Accent ảnh hưởng rất ít đến giao tiếp.',
    },
    {
        range: '75 – 84', level: 'Strong', color: '#3b82f6',
        fluency: 'Nói dài hơi dễ dàng. Đôi khi lặp từ hoặc tự sửa lỗi. Dùng từ nối (connectives) tốt.',
        lexical: 'Dùng được từ vựng ít phổ biến, có ý thức dùng idioms (có thể sai sót nhẹ về collocations).',
        grammar: 'Dùng nhiều câu phức chính xác. Câu thường xuyên đúng ngữ pháp (frequently error-free).',
        pronunciation: 'Đầy đủ các đặc điểm phát âm (nhấn âm, nối âm). Dễ hiểu dù còn chút accent.',
    },
    {
        range: '65 – 74', level: 'Competent', color: '#a855f7',
        fluency: 'Có thể nói dài nhưng đôi khi mất mạch lạc do lặp từ hoặc tự sửa lỗi nhiều.',
        lexical: 'Vốn từ đủ dùng cho chủ đề quen thuộc. Cố gắng dùng từ khó nhưng hay sai nghĩa.',
        grammar: 'Có kết hợp câu đơn và câu phức. Câu phức thường sai nhưng vẫn giao tiếp được.',
        pronunciation: 'Dùng được một số đặc điểm phát âm nhưng không ổn định. Có thể gây khó hiểu ở vài chỗ.',
    },
    {
        range: '55 – 64', level: 'Intermediate', color: '#ec4899',
        fluency: 'Nói được nhưng ngắt quãng thường xuyên. Lặp lại câu hoặc từ nối đơn giản.',
        lexical: 'Vốn từ hạn chế, chỉ nói được về bản thân và điều quen thuộc.',
        grammar: 'Chủ yếu dùng câu đơn. Câu phức rất hay sai ngữ pháp.',
        pronunciation: 'Ít ngữ điệu, nói đều đều (flat). Gây khó khăn cho người nghe ở nhiều chỗ.',
    },
    {
        range: '45 – 54', level: 'Developing', color: '#f43f5e',
        fluency: 'Nói rất chậm, tạm dừng nhiều. Khó duy trì được cuộc hội thoại.',
        lexical: 'Từ vựng rất cơ bản, chỉ đủ cho nhu cầu đơn giản nhất.',
        grammar: 'Chỉ nói được câu ngắn, rời rạc. Sai ngữ pháp liên tục.',
        pronunciation: 'Phát âm sai nhiều từ. Người nghe phải cố gắng để hiểu.',
    },
    {
        range: '0 – 44', level: 'Basic / Starter', color: '#9ca3af',
        fluency: 'Không thể duy trì hội thoại. Chỉ nói được từ/cụm từ rời rạc.',
        lexical: 'Gần như không có vốn từ. Chỉ biết vài từ cơ bản nhất.',
        grammar: 'Không thể tạo câu hoàn chỉnh.',
        pronunciation: 'Rất khó hiểu hoặc không thể hiểu được.',
    },
];

const WRITING_CRITERIA = [
    {
        range: '95 – 100', level: 'Expert', color: '#10b981',
        taskResponse: 'Trả lời hoàn hảo, triển khai luận điểm sắc sảo, ví dụ chính xác và sâu sắc.',
        coherence: 'Mạch lạc hoàn toàn. Chia đoạn logic, từ nối tự nhiên không máy móc.',
        lexical: 'Từ vựng phong phú như nhà văn bản xứ. Collocations và idioms hoàn hảo.',
        grammar: 'Cấu trúc câu đa dạng, tự nhiên. Lỗi sai cực kỳ hiếm, nếu có thì nhỏ.',
    },
    {
        range: '85 – 94', level: 'Advanced', color: '#06b6d4',
        taskResponse: 'Trả lời đầy đủ mọi ý. Ý tưởng được phát triển hoàn chỉnh với ví dụ cụ thể.',
        coherence: 'Logic rõ ràng. Dùng cohesive devices tinh tế, không lặp. Chia đoạn hợp lý.',
        lexical: 'Dùng từ vựng "sang" (sophisticated) và ít phổ biến trôi chảy. Rất ít lỗi chính tả.',
        grammar: 'Câu phức đa dạng và chính xác. Hầu như không sai ngữ pháp.',
    },
    {
        range: '75 – 84', level: 'Strong', color: '#3b82f6',
        taskResponse: 'Hoàn thành tốt yêu cầu. Quan điểm rõ ràng xuyên suốt bài. Có dẫn chứng.',
        coherence: 'Dùng từ nối (Linking words) tốt. Chia đoạn (paragraphing) hợp lý. Ý trong đoạn nhất quán.',
        lexical: 'Dùng từ vựng linh hoạt, collocations chính xác. Dùng được từ ít phổ biến.',
        grammar: 'Viết nhiều câu phức đúng. Lỗi sai chiếm thiểu số. Đa dạng cấu trúc.',
    },
    {
        range: '65 – 74', level: 'Competent', color: '#a855f7',
        taskResponse: 'Có trả lời câu hỏi nhưng có thể lan man hoặc chưa sâu. Ví dụ chung chung.',
        coherence: 'Dùng từ nối hơi máy móc (cứ hết câu là "However", "In addition"). Chia đoạn OK.',
        lexical: 'Cố dùng từ khó nhưng hay sai ngữ cảnh hoặc chính tả. Vốn từ đủ dùng.',
        grammar: 'Có câu phức nhưng sai nhiều hơn đúng. Câu đơn thường chính xác.',
    },
    {
        range: '55 – 64', level: 'Intermediate', color: '#ec4899',
        taskResponse: 'Trả lời một phần câu hỏi. Có thể lạc đề ở vài chỗ. Thiếu kết luận rõ ràng.',
        coherence: 'Thiếu hoặc lạm dụng từ nối. Chia đoạn chưa rõ ràng.',
        lexical: 'Từ vựng hạn chế, hay lặp từ. Sai chính tả gây khó hiểu ở vài chỗ.',
        grammar: 'Chủ yếu câu đơn. Câu phức rất ít và thường sai. Sai mạo từ (a/the) thường xuyên.',
    },
    {
        range: '45 – 54', level: 'Developing', color: '#f43f5e',
        taskResponse: 'Lạc đề nhiều. Chỉ trả lời một phần nhỏ yêu cầu.',
        coherence: 'Lộn xộn, khó theo dõi. Không chia đoạn hoặc chia sai.',
        lexical: 'Từ vựng rất cơ bản. Sai chính tả gây khó hiểu nhiều chỗ.',
        grammar: 'Chỉ viết được câu đơn ngắn. Sai ngữ pháp dày đặc.',
    },
    {
        range: '0 – 44', level: 'Basic / Starter', color: '#9ca3af',
        taskResponse: 'Không trả lời được câu hỏi hoặc hoàn toàn lạc đề.',
        coherence: 'Không có tổ chức bài viết. Câu rời rạc.',
        lexical: 'Gần như không có vốn từ phù hợp.',
        grammar: 'Không thể viết câu hoàn chỉnh. Sai liên tục.',
    },
];

function ScoreConversion() {
    const [highlight, setHighlight] = useState(null);
    const [activeTab, setActiveTab] = useState('conversion'); // conversion, speaking, writing

    return (
        <div className="score-conv-page">
            <div className="score-conv-header">
                <div className="score-conv-title">
                    <span className="score-conv-icon">📊</span>
                    <div>
                        <h1>Bảng Quy Đổi Điểm Chuẩn</h1>
                        <p>Ponyo Score ↔ IELTS ↔ TOEIC ↔ TOEFL iBT</p>
                    </div>
                </div>
            </div>

            <div className="score-conv-info-cards">
                <div className="score-info-card">
                    <div className="info-card-icon">🐟</div>
                    <div>
                        <h3>Ponyo Score</h3>
                        <p>Thang điểm thống nhất 0–100 được sử dụng trong Speaking & Writing ảo</p>
                    </div>
                </div>
                <div className="score-info-card">
                    <div className="info-card-icon">🎯</div>
                    <div>
                        <h3>Dùng để làm gì?</h3>
                        <p>So sánh nhanh trình độ của bạn với các kỳ thi quốc tế</p>
                    </div>
                </div>
            </div>

            {/* Tab bar */}
            <div className="score-tab-bar">
                <button className={`score-tab ${activeTab === 'conversion' ? 'active' : ''}`} onClick={() => setActiveTab('conversion')}>📊 Bảng quy đổi</button>
                <button className={`score-tab ${activeTab === 'speaking' ? 'active' : ''}`} onClick={() => setActiveTab('speaking')}>🎙️ Tiêu chí Speaking</button>
                <button className={`score-tab ${activeTab === 'writing' ? 'active' : ''}`} onClick={() => setActiveTab('writing')}>✍️ Tiêu chí Writing</button>
            </div>

            {/* Conversion Table */}
            {activeTab === 'conversion' && (
                <div className="score-conv-table-wrapper">
                    <table className="score-conv-table">
                        <thead>
                            <tr>
                                <th>Ponyo Score</th>
                                <th>IELTS</th>
                                <th>TOEIC</th>
                                <th>TOEFL iBT</th>
                                <th>Level</th>
                            </tr>
                        </thead>
                        <tbody>
                            {SCORE_TABLE.map((row, idx) => (
                                <tr
                                    key={idx}
                                    className={highlight === idx ? 'highlighted' : ''}
                                    onMouseEnter={() => setHighlight(idx)}
                                    onMouseLeave={() => setHighlight(null)}
                                >
                                    <td>
                                        <div className="score-range-cell">
                                            <span className="score-range-badge" style={{ background: row.color }}>{row.range}</span>
                                        </div>
                                    </td>
                                    <td className="ielts-cell">{row.ielts}</td>
                                    <td>{row.toeic}</td>
                                    <td>{row.toefl}</td>
                                    <td>
                                        <span className="level-badge" style={{ '--level-color': row.color }}>
                                            {row.emoji} {row.level}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Speaking Criteria Table */}
            {activeTab === 'speaking' && (
                <div className="criteria-section">
                    <div className="criteria-intro">
                        <h2>🎙️ Tiêu chí chấm Speaking — Ponyo Score</h2>
                        <p>Mỗi tiêu chí chiếm <strong>25%</strong> tổng điểm. AI Ponyo chấm dựa trên 4 yếu tố giống chuẩn IELTS quốc tế.</p>
                    </div>
                    <div className="score-conv-table-wrapper">
                        <table className="score-conv-table criteria-table">
                            <thead>
                                <tr>
                                    <th style={{ width: '110px' }}>Ponyo Score</th>
                                    <th>Fluency & Coherence<br /><span className="th-sub">Trôi chảy & Mạch lạc</span></th>
                                    <th>Lexical Resource<br /><span className="th-sub">Từ vựng</span></th>
                                    <th>Grammar<br /><span className="th-sub">Ngữ pháp</span></th>
                                    <th>Pronunciation<br /><span className="th-sub">Phát âm</span></th>
                                </tr>
                            </thead>
                            <tbody>
                                {SPEAKING_CRITERIA.map((row, idx) => (
                                    <tr key={idx}>
                                        <td>
                                            <div className="criteria-score-cell">
                                                <span className="score-range-badge" style={{ background: row.color }}>{row.range}</span>
                                                <span className="criteria-level" style={{ color: row.color }}>{row.level}</span>
                                            </div>
                                        </td>
                                        <td className="criteria-desc">{row.fluency}</td>
                                        <td className="criteria-desc">{row.lexical}</td>
                                        <td className="criteria-desc">{row.grammar}</td>
                                        <td className="criteria-desc">{row.pronunciation}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Writing Criteria Table */}
            {activeTab === 'writing' && (
                <div className="criteria-section">
                    <div className="criteria-intro">
                        <h2>✍️ Tiêu chí chấm Writing — Ponyo Score</h2>
                        <p>Mỗi tiêu chí chiếm <strong>25%</strong> tổng điểm. AI Ponyo chấm dựa trên 4 yếu tố giống chuẩn IELTS quốc tế.</p>
                    </div>
                    <div className="score-conv-table-wrapper">
                        <table className="score-conv-table criteria-table">
                            <thead>
                                <tr>
                                    <th style={{ width: '110px' }}>Ponyo Score</th>
                                    <th>Task Response<br /><span className="th-sub">Trả lời đúng đề</span></th>
                                    <th>Coherence & Cohesion<br /><span className="th-sub">Mạch lạc & Liên kết</span></th>
                                    <th>Lexical Resource<br /><span className="th-sub">Từ vựng</span></th>
                                    <th>Grammar<br /><span className="th-sub">Ngữ pháp</span></th>
                                </tr>
                            </thead>
                            <tbody>
                                {WRITING_CRITERIA.map((row, idx) => (
                                    <tr key={idx}>
                                        <td>
                                            <div className="criteria-score-cell">
                                                <span className="score-range-badge" style={{ background: row.color }}>{row.range}</span>
                                                <span className="criteria-level" style={{ color: row.color }}>{row.level}</span>
                                            </div>
                                        </td>
                                        <td className="criteria-desc">{row.taskResponse}</td>
                                        <td className="criteria-desc">{row.coherence}</td>
                                        <td className="criteria-desc">{row.lexical}</td>
                                        <td className="criteria-desc">{row.grammar}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ScoreConversion;
