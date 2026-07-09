# THIẾT KẾ HỆ THỐNG: HỌC NHÓM / TƯƠNG TÁC CỘNG ĐỒNG
## VocabLoop - Collaborative Learning Features

---

## TỔNG QUAN

Tài liệu này mô tả chi tiết thiết kế kỹ thuật cho 2 tính năng cốt lõi:
1. **Game Mật Mã Mảnh Ghép Song Sinh** (Twin Puzzle Co-op Game)
2. **Chợ Sửa Lỗi** (Peer Review Market)

Cả hai tính năng được thiết kế để tăng cường tương tác cộng đồng, giảm freeloading, và tạo hệ sinh thái tự học bền vững.

---

## CHỨC NĂNG 1: GAME MẬT MÃ MẢNH GHÉP SONG SINH (TWIN PUZZLE CO-OP)

### 1.1 Luồng Trải Nghiệm Người Dùng (User Flow)

#### Bước 1: Tìm Cặp / Tạo Phòng
```
Người dùng vào trang "Học Chung" → Bấm "Tìm Cặp" 
→ Hệ thống matching dựa trên:
   - Trình độ hiện tại (learningLevel)
   - Trạng thái online
   - Thời gian chờ (ưu tiên người chờ lâu)
→ Ghép đôi thành công → Vào phòng chơi
```

#### Bước 2: Bắt Đầu Game
```
Phòng chơi được tạo → Hiển thị thông tin đối tác:
   - Avatar, username, trình độ
   - Timer đếm ngược 5, 4, 3, 2, 1
→ Game bắt đầu: Màn hình chia đôi
   - Bên TRÁI: Bài của Người A (theo trình độ A)
   - Bên PHẢI: Bài của Người B (theo trình độ B)
```

#### Bước 3: Giải Đố Độc Lập
```
Mỗi người nhận 5-10 câu hỏi tiếng Anh phù hợp trình độ:
   - Fill in the blank
   - Word matching
   - Sentence correction
   - Vocabulary puzzle

→ KHÔNG AI THẤY BÀI CỦA AI
→ Mỗi câu đúng → Progress bar tăng
→ Có nút "Gợi ý" (hint) - tiêu tốn 5 coins
```

#### Bước 4: Mở Khóa Mảnh Ghép
```
Người A hoàn thành → Mở khóa NỬA TRÁI của mảnh ghép
Người B hoàn thành → Mở khóa NỬA PHẢI của mảnh ghép

→ Animation: Hai nửa mảnh ghép bay vào giữa màn hình
→ Nếu CẢ HAI hoàn thành → Mảnh ghép hợp nhất → Nhận coin
→ Nếu 1 người bỏ cuộc → Timer 60s → Hết giờ → Tìm cặp mới
```

#### Bước 5: Nhận Thưởng
```
Coin reward = Base reward × Difficulty multiplier × Completion bonus

Ví dụ:
- Base: 20 coins
- Difficulty: 1.0 (cơ bản) → 2.0 (nâng cao)
- Completion bonus: +10 coins nếu cả 2 hoàn thành < 3 phút

→ Coin được cộng vào tài khoản CẢ HAI
→ Hiển thị animation confetti + thông báo chiến thắng
→ Tùy chọn: Chơi lại hoặc Quay về
```

### 1.2 Thiết Kế UI/UX

#### Layout Phòng Chơi
```
┌─────────────────────────────────────────────────────┐
│  Header: Twin Puzzle Co-op                          │
│  [Back]              Timer: 04:32          [Hint 💡]│
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌────────────────────┬────────────────────┐        │
│  │  YOUR PUZZLE       │  PARTNER'S STATUS  │        │
│  │                    │                    │        │
│  │  Question 3/10     │  Progress: █████   │        │
│  │  [Question text]   │  ▓▓▓▓▓▓▓░░░ 70%    │        │
│  │                    │                    │        │
│  │  [Input field]     │  "Keep going! 💪"  │        │
│  │  [Submit]          │                    │        │
│  │                    │                    │        │
│  └────────────────────┴────────────────────┘        │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │  Chat Box (English only)                    │   │
│  │  [You]: I think the answer is...            │   │
│  │  [Partner]: Let me try...                   │   │
│  │  [Type message...]                    [Send] │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
└─────────────────────────────────────────────────────┘
```

#### Animation Mảnh Ghép
- **Swipe Effect**: Vuốt sang phải để submit answer (dùng react-swipeable)
- **Merge Animation**: Hai nửa mảnh ghép bay vào nhau với spring physics (Framer Motion)
- **Success Effect**: Confetti burst + haptic feedback (nếu mobile)

### 1.3 Logic Gamification & Coin System

#### Dynamic Difficulty Algorithm
```typescript
function calculateQuestionDifficulty(playerLevel: string): string {
  const levels = {
    'Beginner': ['A1', 'A2'],
    'Intermediate': ['B1', 'B2'],
    'Advanced': ['C1', 'C2'],
  };
  
  return levels[playerLevel] || ['A1'];
}

function calculateCoinReward(
  baseCoins: number,
  playerLevel: string,
  completionTime: number,
  bothCompleted: boolean
): number {
  const difficultyMultiplier = {
    'Beginner': 1.0,
    'Intermediate': 1.5,
    'Advanced': 2.0,
  };
  
  const timeBonus = completionTime < 180 ? 10 : 0; // < 3 phút
  const coopBonus = bothCompleted ? 15 : 0;
  
  return Math.floor(
    baseCoins * difficultyMultiplier[playerLevel] + timeBonus + coopBonus
  );
}
```

#### Anti-Freeloader Mechanism
```
1. Independent Questions: Mỗi người nhận bài KHÁC NHAU
2. Time Limit: 60s timeout nếu 1 người bỏ cuộc
3. Penalty: Freeloader bị giảm matchmaking priority
4. Rating System: Sau game, rating đối tác (1-5 sao)
5. Blacklist: Block người chơi có rating < 2 sao
```

### 1.4 Giải Pháp Công Nghệ & API

#### Tech Stack
```
Frontend:
- React + Vite (hiện có)
- Framer Motion (animation)
- react-swipeable (swipe effects)
- Socket.io-client (real-time communication)

Backend:
- Socket.io (WebSocket server)
- NestJS Gateway (WebSocket handler)
- PostgreSQL (game sessions, match history)
- OpenAI API (AI question generation)
```

#### Database Schema
```sql
-- Game Sessions
CREATE TABLE twin_puzzle_sessions (
  id SERIAL PRIMARY KEY,
  room_code VARCHAR(20) UNIQUE NOT NULL,
  player_a_id INTEGER REFERENCES users(id),
  player_b_id INTEGER REFERENCES users(id),
  status VARCHAR(20) DEFAULT 'waiting', -- waiting, active, completed, timeout
  player_a_progress INTEGER DEFAULT 0,
  player_b_progress INTEGER DEFAULT 0,
  player_a_coins_earned INTEGER DEFAULT 0,
  player_b_coins_earned INTEGER DEFAULT 0,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Game Questions
CREATE TABLE twin_puzzle_questions (
  id SERIAL PRIMARY KEY,
  session_id INTEGER REFERENCES twin_puzzle_sessions(id),
  player_id INTEGER REFERENCES users(id),
  question_text TEXT NOT NULL,
  question_type VARCHAR(20), -- fill_blank, matching, correction
  correct_answer TEXT,
  difficulty VARCHAR(10), -- A1, A2, B1, B2, C1, C2
  is_correct BOOLEAN,
  answered_at TIMESTAMP
);

-- Chat Messages
CREATE TABLE twin_puzzle_chats (
  id SERIAL PRIMARY KEY,
  session_id INTEGER REFERENCES twin_puzzle_sessions(id),
  sender_id INTEGER REFERENCES users(id),
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Player Ratings
CREATE TABLE twin_puzzle_ratings (
  id SERIAL PRIMARY KEY,
  session_id INTEGER REFERENCES twin_puzzle_sessions(id),
  rater_id INTEGER REFERENCES users(id),
  rated_id INTEGER REFERENCES users(id),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### WebSocket Event Flow
```typescript
// Client → Server
socket.emit('find_match', { userId, level });
socket.emit('submit_answer', { sessionId, questionId, answer });
socket.emit('send_chat', { sessionId, message });
socket.emit('abandon_game', { sessionId });

// Server → Client
socket.on('match_found', (data) => { /* opponent info */ });
socket.on('game_start', (data) => { /* questions */ });
socket.on('opponent_progress', (data) => { /* % completed */ });
socket.on('opponent_chat', (data) => { /* message */ });
socket.on('puzzle_complete', (data) => { /* merge animation */ });
socket.on('game_over', (data) => { /* coins earned */ });
```

#### OpenAI Integration (Question Generation)
```typescript
// Backend: Generate questions based on player level
async function generateQuestions(level: string, count: number) {
  const prompt = `Generate ${count} English vocabulary questions for ${level} level.
Format: JSON array with {question, type, answer, options}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
  });

  return JSON.parse(response.choices[0].message.content);
}
```

---

## CHỨC NĂNG 2: CHỢ SỬA LỖI (PEER REVIEW MARKET)

### 2.1 Luồng Trải Nghiệm Người Dùng (User Flow)

#### Bước 1: Đăng Bài Cần Sửa
```
Người dùng vào "Chợ Sửa Lỗi" → Bấm "Đăng Bài"
→ Chọn loại: Writing hoặc Speaking
→ Nhập nội dung:
   - Writing: Text editor (rich text)
   - Speaking: Upload audio file hoặc record trực tiếp
→ Đặt giá coin (10-100 coins tùy độ dài)
→ Bấm "Đăng lên Chợ"
→ Bài đăng hiển thị public trong 24h
```

#### Bước 2: Duyệt Bài Đăng (Reviewer)
```
Reviewer vào Chợ → Swipe qua các bài đăng (Tinder-style)
→ Mỗi card hiển thị:
   - Avatar, username người đăng
   - Loại bài (Writing/Speaking)
   - Độ dài (số từ / thời lượng audio)
   - Giá coin offered
   - Preview 2-3 dòng đầu
→ Swipe RIGHT: Nhận sửa bài
→ Swipe LEFT: Bỏ qua
→ Swipe UP: Xem chi tiết
```

#### Bước 3: Sửa Bài
```
Reviewer được chuyển đến trang sửa bài:
→ Writing:
   - Rich text editor hiển thị bài gốc
   - Công cụ: Bôi đỏ chỗ sai, viết xanh câu đúng
   - Comment box để giải thích ngữ pháp
→ Speaking:
   - Audio player với waveform visualization
   - Timestamp comments (e.g., "0:15 - Phát âm sai từ 'beautiful'")
   - Transcription + corrections

→ Nút "Hoàn Thành Sửa" → Gửi lại cho người đăng
```

#### Bước 4: Chấp Nhận & Thanh Toán
```
Người đăng nhận bài sửa → Review:
→ Nếu hài lòng: Bấm "Chấp Nhận"
   - Hệ thống trừ coins từ tài khoản người đăng
   - Cộng coins vào tài khoản reviewer (trừ 10% platform fee)
   - Cả 2 có thể rating nhau (1-5 sao)
   
→ Nếu không hài lòng: Bấm "Yêu Cầu Sửa Lại"
   - Reviewer có thể sửa thêm hoặc từ chối
   - Nếu từ chối → Bài quay lại Chợ cho người khác nhận

→ AI Fallback: Sau 24h không có ai nhận:
   - AI tự động sửa bài (dùng OpenAI API)
   - Người dùng vẫn bị trừ coins
   - Coins được giữ trong platform pool
```

### 2.2 Thiết Kế UI/UX

#### Marketplace Layout (Tinder-style Cards)
```
┌─────────────────────────────────────────────────────┐
│  Peer Review Market                        [My Posts]│
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │                                             │   │
│  │  [Avatar]  NguyenVanA                       │   │
│  │  📝 Writing Practice                        │   │
│  │  💰 Reward: 50 coins                        │   │
│  │  📏 250 words · Intermediate level          │   │
│  │                                             │   │
│  │  "Yesterday I go to school and I meet..."   │   │
│  │  [Continue reading...]                      │   │
│  │                                             │   │
│  │  ────────────────────────────────────────   │   │
│  │  👈 Swipe Left    |    Swipe Right 👉       │   │
│  │  (Skip)               (Accept)              │   │
│  │                                             │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  [Filters: Writing | Speaking | All]                │
│  [Sort: Newest | Highest Pay | My Level]            │
│                                                     │
└─────────────────────────────────────────────────────┘
```

#### Review Editor Interface
```
┌─────────────────────────────────────────────────────┐
│  Review Mode: Writing                      [Submit] │
├─────────────────────────────────────────────────────┤
│                                                     │
│  Original Text:                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │ Yesterday I go to school and I meet my      │   │
│  │ friend. We was very happy because we        │   │
│  │ not see each other for long time.           │   │
│  │                                             │   │
│  │ [Toolbar: 🔴 Mark Error | 🟢 Correct | 💬 Comment] │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  Your Corrections:                                  │
│  ┌─────────────────────────────────────────────┐   │
│  │ 🔴 "go" → 🟢 "went" (Past tense needed)     │   │
│  │ 🔴 "was" → 🟢 "were" (Plural subject)       │   │
│  │ 🔴 "not see" → 🟢 "hadn't seen" (Past perf) │   │
│  │                                             │   │
│  │ 💬 Overall: Good attempt! Focus on past     │   │
│  │     tense consistency.                      │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### 2.3 Logic Gamification & Coin System

#### Pricing Algorithm
```typescript
function calculatePostPrice(
  contentType: 'writing' | 'speaking',
  length: number, // words or seconds
  urgency: 'normal' | 'urgent'
): number {
  const baseRate = contentType === 'writing' ? 0.2 : 0.15; // coins per word/second
  const lengthPrice = Math.ceil(length * baseRate);
  const urgencyMultiplier = urgency === 'urgent' ? 1.5 : 1.0;
  
  const finalPrice = Math.max(10, Math.min(100, Math.floor(lengthPrice * urgencyMultiplier)));
  return finalPrice;
}

function calculateReviewerPayout(postPrice: number): number {
  const platformFee = 0.10; // 10% platform fee
  return Math.floor(postPrice * (1 - platformFee));
}
```

#### AI Auto-Review (24h Fallback)
```typescript
async function aiReviewPost(postId: number): Promise<void> {
  const post = await getPostById(postId);
  
  if (post.type === 'writing') {
    const prompt = `Review this English writing and provide corrections:
    - Mark grammatical errors
    - Provide corrected versions
    - Explain grammar rules
    - Give overall feedback
    
    Text: ${post.content}`;

    const aiResponse = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
    });

    await markPostAsReviewed(postId, {
      reviewer: 'AI',
      corrections: aiResponse.choices[0].message.content,
      autoApproved: true,
    });
  }
}
```

### 2.4 Giải Pháp Công Nghệ & API

#### Tech Stack
```
Frontend:
- Quill.js hoặc TipTap (Rich Text Editor)
- react-swipeable hoặc react-tinder-card (Swipe effects)
- Wavesurfer.js (Audio waveform visualization)
- MediaRecorder API (Audio recording)

Backend:
- Multer (File upload handling)
- AWS S3 hoặc Cloudinary (Audio file storage)
- OpenAI API (AI auto-review)
- Cron job (24h fallback checker)
```

#### Database Schema
```sql
-- Review Posts
CREATE TABLE review_posts (
  id SERIAL PRIMARY KEY,
  author_id INTEGER REFERENCES users(id),
  content_type VARCHAR(20) NOT NULL, -- writing, speaking
  content TEXT, -- for writing
  audio_url VARCHAR(500), -- for speaking
  word_count INTEGER,
  audio_duration INTEGER, -- seconds
  coin_reward INTEGER NOT NULL,
  status VARCHAR(20) DEFAULT 'open', -- open, assigned, reviewed, completed, expired
  reviewer_id INTEGER REFERENCES users(id),
  assigned_at TIMESTAMP,
  reviewed_at TIMESTAMP,
  completed_at TIMESTAMP,
  expires_at TIMESTAMP DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Corrections
CREATE TABLE review_corrections (
  id SERIAL PRIMARY KEY,
  post_id INTEGER REFERENCES review_posts(id),
  reviewer_id INTEGER REFERENCES users(id),
  correction_type VARCHAR(20), -- grammar, vocabulary, pronunciation, structure
  original_text TEXT,
  corrected_text TEXT,
  explanation TEXT,
  line_number INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Transactions
CREATE TABLE coin_transactions (
  id SERIAL PRIMARY KEY,
  from_user_id INTEGER REFERENCES users(id),
  to_user_id INTEGER REFERENCES users(id),
  amount INTEGER NOT NULL,
  transaction_type VARCHAR(30), -- review_post, twin_puzzle, shop_purchase
  reference_id INTEGER, -- post_id or session_id
  platform_fee INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 5. RÀ SOÁT VÀ ĐẢM BẢO TÍNH HÀI HÒA TỔNG THỂ

### 5.1 Tích Hợp Với Hệ Thống Hiện Có

#### User Entity Updates
```typescript
// Add to user.entity.ts
@Column({ default: 0 })
reviewerRating: number; // Average rating as reviewer (1-5)

@Column({ default: 0 })
reviewerCompletedCount: number; // Number of reviews completed

@Column({ default: 0 })
twinPuzzleGamesPlayed: number;

@Column({ default: 0 })
twinPuzzleWinRate: number; // Percentage

@Column('simple-json', { nullable: true })
blacklistedUsers: number[]; // Users to avoid matching with
```

#### Coin System Integration
```typescript
// Current: user.coins exists ✅
// New: Add transaction history for transparency

// All coin movements should be logged:
1. Twin Puzzle completion → +coins
2. Ranked promotion → +coins (đã implement)
3. Peer Review payout → +coins (trừ 10% fee)
4. Peer Review posting → -coins
5. Shop purchases → -coins
6. Hint purchases → -coins
```

### 5.2 Architecture Considerations

#### WebSocket Scalability
```
- Dùng Socket.io adapter với Redis cho multi-instance deployment
- Room-based isolation: Mỗi game session là 1 room riêng
- Heartbeat mechanism: Detect disconnected players (30s timeout)
- Reconnection logic: Allow reconnect within 60s of disconnect
```

#### Security & Anti-Cheating
```
1. Rate Limiting: Max 10 posts/hour, 50 messages/minute
2. Content Validation: Sanitize all user inputs
3. Coin Validation: Server-side verification of all transactions
4. Anti-Bot: CAPTCHA for new accounts (< 7 days old)
5. Report System: Allow users to report inappropriate content
```

#### API Key Management
```typescript
// Backend .env
OPENAI_API_KEY=sk-xxx
GEMINI_API_KEY=AIza-xxx

// IMPORTANT: NEVER expose API keys in frontend
// All AI calls must go through backend proxy

// Example API route:
@Post('api/ai/generate-questions')
@UseGuards(JwtAuthGuard)
async generateQuestions(@Body() dto: GenerateQuestionsDto) {
  // Server-side OpenAI call
  return this.aiService.generateQuestions(dto);
}
```

### 5.3 Performance Optimization

#### Database Indexing
```sql
CREATE INDEX idx_review_posts_status ON review_posts(status);
CREATE INDEX idx_review_posts_expires ON review_posts(expires_at);
CREATE INDEX idx_twin_sessions_status ON twin_puzzle_sessions(status);
CREATE INDEX idx_coin_transactions_from ON coin_transactions(from_user_id);
CREATE INDEX idx_coin_transactions_to ON coin_transactions(to_user_id);
```

#### Caching Strategy
```
Redis cache cho:
- Available posts in marketplace (TTL: 5 minutes)
- Active game sessions (TTL: 10 minutes)
- User coin balance (TTL: 1 minute)
- Leaderboard rankings (TTL: 15 minutes)
```

---

## IMPLEMENTATION ROADMAP

### Phase 1: Foundation (Week 1-2)
- [ ] Create database migrations
- [ ] Setup Socket.io server
- [ ] Implement WebSocket matchmaking
- [ ] Build Twin Puzzle basic UI
- [ ] AI question generation endpoint

### Phase 2: Twin Puzzle Game (Week 3-4)
- [ ] Complete game flow (start → play → complete)
- [ ] Swipe animations
- [ ] Real-time chat
- [ ] Coin reward system
- [ ] Rating system

### Phase 3: Peer Review Market (Week 5-6)
- [ ] Rich text editor integration
- [ ] Audio recording & upload
- [ ] Swipe card marketplace
- [ ] Review interface
- [ ] Coin transaction system

### Phase 4: AI Fallback & Polish (Week 7-8)
- [ ] 24h AI auto-review cron job
- [ ] Error handling & edge cases
- [ ] Performance optimization
- [ ] Testing & bug fixes
- [ ] Documentation

---

## KẾT LUẬN

Cụm tính năng này sẽ:
✅ Tăng engagement thông qua social learning
✅ Tạo hệ sinh thái tự vận hành (peer-to-peer)
✅ Giảm chi phí thuê giáo viên (AI fallback)
✅ Tăng retention (gamification + coins)
✅ Mở rộng scalability (WebSocket + Redis)

Tất cả tích hợp hài hòa với hệ thống hiện có mà không phá vỡ logic cũ.
