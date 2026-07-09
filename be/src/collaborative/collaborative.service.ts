import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TwinPuzzleSession, SessionStatus } from './twin-puzzle-session.entity';
import { TwinPuzzleQuestion } from './twin-puzzle-question.entity';
import { TwinPuzzleChat } from './twin-puzzle-chat.entity';
import { Vocabulary } from '../vocabularies/vocabulary.entity';
import { VocabularySet } from '../vocabulary-sets/vocabulary-set.entity';
import { User } from '../users/user.entity';

@Injectable()
export class CollaborativeService {
  private readonly logger = new Logger(CollaborativeService.name);
  private waitingQueue: Array<{ userId: number; level: string }> = [];

  constructor(
    @InjectRepository(TwinPuzzleSession)
    private sessionRepo: Repository<TwinPuzzleSession>,
    @InjectRepository(TwinPuzzleQuestion)
    private questionRepo: Repository<TwinPuzzleQuestion>,
    @InjectRepository(TwinPuzzleChat)
    private chatRepo: Repository<TwinPuzzleChat>,
    @InjectRepository(Vocabulary)
    private vocabRepo: Repository<Vocabulary>,
    @InjectRepository(VocabularySet)
    private vocabSetRepo: Repository<VocabularySet>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
  ) {}

  /**
   * Matchmaking: Find opponent for user
   */
  async findMatch(userId: number, level: string): Promise<{ matched: boolean; session?: TwinPuzzleSession; opponent?: User }> {
    // Check if already in queue
    const existingIndex = this.waitingQueue.findIndex(q => q.userId === userId);
    if (existingIndex === -1) {
      this.waitingQueue.push({ userId, level });
    }

    // Find compatible opponent (similar level or within 1 level)
    const levelOrder = ['Beginner', 'Intermediate', 'Advanced'];
    const userLevelIdx = levelOrder.indexOf(level);
    
    const opponentIndex = this.waitingQueue.findIndex(q => {
      if (q.userId === userId) return false;
      const qLevelIdx = levelOrder.indexOf(q.level);
      return Math.abs(userLevelIdx - qLevelIdx) <= 1; // Within 1 level
    });

    if (opponentIndex !== -1) {
      const opponent = this.waitingQueue[opponentIndex];
      this.waitingQueue.splice(opponentIndex, 1);
      this.waitingQueue.splice(this.waitingQueue.findIndex(q => q.userId === userId), 1);

      // Create session
      const session = await this.createSession(userId, opponent.userId, level, opponent.level);
      const opponentUser = await this.userRepo.findOne({ where: { id: opponent.userId } });

      return { matched: true, session, opponent: opponentUser };
    }

    return { matched: false };
  }

  /**
   * Create a new game session (public for gateway)
   */
  async createSessionWithCode(playerAId: number, playerBId: number, levelA: string, levelB: string): Promise<TwinPuzzleSession> {
    const roomCode = this.generateRoomCode();
    
    const session = this.sessionRepo.create({
      roomCode,
      playerAId,
      playerBId,
      status: 'waiting',
      playerALevel: levelA,
      playerBLevel: levelB,
    });

    return await this.sessionRepo.save(session);
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: number): Promise<User> {
    return await this.userRepo.findOne({ where: { id: userId } });
  }

  /**
   * Create a new game session
   */
  private async createSession(playerAId: number, playerBId: number, levelA: string, levelB: string): Promise<TwinPuzzleSession> {
    const roomCode = this.generateRoomCode();
    
    const session = this.sessionRepo.create({
      roomCode,
      playerAId,
      playerBId,
      status: 'waiting',
      playerALevel: levelA,
      playerBLevel: levelB,
    });

    return await this.sessionRepo.save(session);
  }

  /**
   * Generate unique room code
   */
  private generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'TP-';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  /**
   * Start game session
   */
  async startSession(sessionId: number): Promise<TwinPuzzleSession> {
    const session = await this.sessionRepo.findOne({ where: { id: sessionId } });
    if (!session) throw new Error('Session not found');

    session.status = 'active';
    session.startedAt = new Date();
    return await this.sessionRepo.save(session);
  }

  /**
   * Submit answer for a question
   */
  async submitAnswer(
    sessionId: number,
    playerId: number,
    questionId: number,
    answer: string,
  ): Promise<{ correct: boolean; progress: number }> {
    const question = await this.questionRepo.findOne({ where: { id: questionId, sessionId } });
    if (!question) throw new Error('Question not found');

    const normalizedAnswer = (answer ?? '').toString().toLowerCase().trim();
    const isCorrect = question.correctAnswer.toLowerCase().trim() === normalizedAnswer;
    
    question.playerAnswer = answer;
    question.isCorrect = isCorrect;
    question.answeredAt = new Date();
    await this.questionRepo.save(question);

    // Calculate progress
    const totalQuestions = await this.questionRepo.count({ where: { sessionId, playerId } });
    const correctAnswers = await this.questionRepo.count({ where: { sessionId, playerId, isCorrect: true } });
    const progress = Math.floor((correctAnswers / totalQuestions) * 100);

    // Update session progress
    const session = await this.sessionRepo.findOne({ where: { id: sessionId } });
    if (session.playerAId === playerId) {
      session.playerAProgress = progress;
    } else {
      session.playerBProgress = progress;
    }
    await this.sessionRepo.save(session);

    return { correct: isCorrect, progress };
  }

  /**
   * Complete session and award coins
   */
  async completeSession(sessionId: number): Promise<{ playerACoins: number; playerBCoins: number }> {
    const session = await this.sessionRepo.findOne({ where: { id: sessionId } });
    if (!session) throw new Error('Session not found');

    session.status = 'completed';
    session.completedAt = new Date();

    // Calculate coin rewards
    const startedAt = session.startedAt?.getTime() ?? Date.now();
    const duration = (session.completedAt.getTime() - startedAt) / 1000; // seconds
    const playerACoins = this.calculateCoins(session.playerALevel, duration, session.playerAProgress === 100 && session.playerBProgress === 100);
    const playerBCoins = this.calculateCoins(session.playerBLevel, duration, session.playerAProgress === 100 && session.playerBProgress === 100);

    session.playerACoinsEarned = playerACoins;
    session.playerBCoinsEarned = playerBCoins;

    await this.sessionRepo.save(session);

    // Award coins to users
    await this.awardCoins(session.playerAId, playerACoins);
    await this.awardCoins(session.playerBId, playerBCoins);

    this.logger.log(`Session ${sessionId} completed. Player A: ${playerACoins} coins, Player B: ${playerBCoins} coins`);

    return { playerACoins, playerBCoins };
  }

  /**
   * Calculate coin rewards
   */
  private calculateCoins(level: string, durationSeconds: number, bothCompleted: boolean): number {
    const difficultyMultiplier = {
      'Beginner': 1.0,
      'Intermediate': 1.5,
      'Advanced': 2.0,
    };

    const baseCoins = 20;
    const timeBonus = durationSeconds < 180 ? 10 : 0; // < 3 minutes
    const coopBonus = bothCompleted ? 15 : 0;

    return Math.floor(baseCoins * (difficultyMultiplier[level] || 1.0) + timeBonus + coopBonus);
  }

  /**
   * Award coins to user
   */
  private async awardCoins(userId: number, amount: number): Promise<void> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (user) {
      user.coins = (user.coins || 0) + amount;
      await this.userRepo.save(user);
    }
  }

  /**
   * Send chat message
   */
  async sendChatMessage(sessionId: number, senderId: number, message: string): Promise<TwinPuzzleChat> {
    const chat = this.chatRepo.create({
      sessionId,
      senderId,
      message,
    });

    return await this.chatRepo.save(chat);
  }

  /**
   * Get session by room code
   */
  async getSessionByCode(roomCode: string): Promise<TwinPuzzleSession> {
    return await this.sessionRepo.findOne({ where: { roomCode } });
  }

  /**
   * Get session by ID
   */
  async getSessionById(sessionId: number): Promise<TwinPuzzleSession> {
    return await this.sessionRepo.findOne({ where: { id: sessionId } });
  }

  /**
   * Generate questions from the user's real vocabulary data
   */
  async generateQuestionsForPlayer(sessionId: number, playerId: number, level: string, count: number = 10): Promise<TwinPuzzleQuestion[]> {
    const questions: TwinPuzzleQuestion[] = [];
    const difficulty = level === 'Beginner' ? 'A1' : level === 'Intermediate' ? 'B1' : 'C1';

    // Fetch all vocab sets owned by this user
    const sets = await this.vocabSetRepo.find({ where: { userId: playerId } });
    const setIds = sets.map(s => s.id);

    if (setIds.length === 0) {
      // Fallback: no vocab found, create simple default questions
      for (let i = 0; i < count; i++) {
        questions.push(this.questionRepo.create({
          sessionId, playerId, difficulty,
          questionText: 'What is the meaning of "hello"?',
          questionType: 'fill_blank',
          correctAnswer: 'xin chào',
        }));
      }
      return await this.questionRepo.save(questions);
    }

    // Fetch real vocabulary items
    let allVocab = await this.vocabRepo.find({
      where: setIds.map(id => ({ setId: id })),
    });

    // Shuffle and pick requested count
    allVocab = allVocab.sort(() => 0.5 - Math.random()).slice(0, count);

    // If not enough vocab, duplicate with different question types
    if (allVocab.length === 0) {
      for (let i = 0; i < count; i++) {
        questions.push(this.questionRepo.create({
          sessionId, playerId, difficulty,
          questionText: 'What is the meaning of "hello"?',
          questionType: 'fill_blank',
          correctAnswer: 'xin chào',
        }));
      }
      return await this.questionRepo.save(questions);
    }
    while (allVocab.length < count) {
      allVocab.push(allVocab[allVocab.length % allVocab.length]);
    }

    const questionTypes: Array<'fill_blank' | 'matching'> = ['fill_blank', 'matching'];

    for (let i = 0; i < count; i++) {
      const v = allVocab[i];
      const qType = questionTypes[i % questionTypes.length];

      if (qType === 'fill_blank') {
        // Show meaning, user types the English word
        questions.push(this.questionRepo.create({
          sessionId, playerId, difficulty,
          questionText: `Nghĩa: "${v.meaning}" — Gõ từ tiếng Anh:`,
          questionType: 'fill_blank',
          correctAnswer: v.word,
        }));
      } else {
        // Matching: show word, user types the meaning
        questions.push(this.questionRepo.create({
          sessionId, playerId, difficulty,
          questionText: `Từ: "${v.word}" — Gõ nghĩa tiếng Việt:`,
          questionType: 'matching',
          correctAnswer: v.meaning,
        }));
      }
    }

    return await this.questionRepo.save(questions);
  }
}
