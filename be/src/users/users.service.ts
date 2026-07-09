import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import * as bcrypt from 'bcrypt';

export const SHOP_ITEMS = [
    {
        id: 'avatar-1',
        name: 'Chó con hiếu học',
        price: 500,
        image: 'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&q=80&w=400',
        category: 'avatar'
    },
    {
        id: 'avatar-2',
        name: 'Mèo con tốt nghiệp',
        price: 1000,
        image: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=400',
        category: 'avatar'
    },
    {
        id: 'avatar-3',
        name: 'Huyền thoại 8.0 IELTS',
        price: 5000,
        image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=400',
        category: 'avatar'
    },
    {
        id: 'equip-1',
        name: 'Kiếm Ánh Sáng',
        price: 1500,
        image: 'https://images.unsplash.com/photo-1593642632823-8f78536788c6?auto=format&fit=crop&q=80&w=400',
        category: 'equipment'
    },
    {
        id: 'equip-2',
        name: 'Khiên Bảo Vệ',
        price: 1200,
        image: 'https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?auto=format&fit=crop&q=80&w=400',
        category: 'equipment'
    },
    {
        id: 'equip-3',
        name: 'Giáp Hiệp Sĩ',
        price: 2500,
        image: 'https://images.unsplash.com/photo-1596727147705-eccd2d2a4a75?auto=format&fit=crop&q=80&w=400',
        category: 'equipment'
    }
];

@Injectable()
export class UsersService {
    constructor(
        @InjectRepository(User)
        private usersRepository: Repository<User>,
    ) { }

    private getUtcDateOnly(date: Date = new Date()): Date {
        return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    }

    async findAll(): Promise<User[]> {
        return this.usersRepository.find({
            select: ['id', 'username', 'email', 'role', 'createdAt'],
        });
    }

    // === GAMIFICATION LOGIC ===

    /**
     * Level formula: Level = floor(sqrt(XP / 100))
     * Level 1 = 100 XP, Level 2 = 400 XP, Level 3 = 900 XP, Level 10 = 10,000 XP
     */
    calculateLevel(totalXP: number): number {
        if (totalXP < 100) return 1;
        return Math.floor(Math.sqrt(totalXP / 100));
    }

    /**
     * XP needed for next level: (currentLevel + 1)^2 * 100
     */
    getXPForNextLevel(currentLevel: number): number {
        return (currentLevel + 1) * (currentLevel + 1) * 100;
    }

    /**
     * Title milestones (Vietnamese)
     */
    getTitleForLevel(level: number): string {
        if (level >= 50) return 'Huyền thoại';
        if (level >= 30) return 'Bậc thầy';
        if (level >= 20) return 'Chuyên gia';
        if (level >= 15) return 'Giáo sư';
        if (level >= 10) return 'Học giả';
        if (level >= 7) return 'Tiến sĩ';
        if (level >= 5) return 'Thạc sĩ';
        if (level >= 3) return 'Cử nhân';
        if (level >= 2) return 'Học sinh giỏi';
        return 'Người mới';
    }

    /**
     * Add XP to user and handle level-up logic
     * Returns level-up info for frontend celebrations
     */
    async addXP(userId: number, xpAmount: number): Promise<{
        totalXP: number;
        level: number;
        title: string;
        levelUp: boolean;
        oldLevel: number;
        newLevel: number;
        bonusCoins: number;
        nextLevelXP: number;
    }> {
        const normalizedXp = Math.max(0, Math.floor(xpAmount) || 0);
        if (normalizedXp === 0) {
            const currentUser = await this.usersRepository.findOne({ where: { id: userId } });
            if (!currentUser) return null;
            const currentLevel = this.calculateLevel(currentUser.totalXP || 0);
            return {
                totalXP: currentUser.totalXP || 0,
                level: currentLevel,
                title: currentUser.title || this.getTitleForLevel(currentLevel),
                levelUp: false,
                oldLevel: currentLevel,
                newLevel: currentLevel,
                bonusCoins: 0,
                nextLevelXP: this.getXPForNextLevel(currentLevel),
            };
        }

        return this.usersRepository.manager.transaction(async (manager) => {
            const user = await manager.findOne(User, {
                where: { id: userId },
                lock: { mode: 'pessimistic_write' },
            });
            if (!user) return null;

            user.totalXP = (user.totalXP || 0) + normalizedXp;

            const oldLevel = user.level || 1;
            const newLevel = this.calculateLevel(user.totalXP);

            let bonusCoins = 0;
            let levelUp = false;

            if (newLevel > oldLevel) {
                levelUp = true;
                for (let lvl = oldLevel + 1; lvl <= newLevel; lvl++) {
                    bonusCoins += lvl * 100;
                }
                user.coins = (user.coins || 0) + bonusCoins;
                user.level = newLevel;
                user.title = this.getTitleForLevel(newLevel);
            } else if (newLevel !== oldLevel) {
                user.level = newLevel;
                user.title = this.getTitleForLevel(newLevel);
            } else if (!user.title) {
                user.title = this.getTitleForLevel(newLevel);
            }

            await manager.save(User, user);

            return {
                totalXP: user.totalXP,
                level: newLevel,
                title: user.title,
                levelUp,
                oldLevel,
                newLevel,
                bonusCoins,
                nextLevelXP: this.getXPForNextLevel(newLevel),
            };
        });
    }

    async findAllPaginated(page: number = 1, limit: number = 10, search?: string): Promise<{ users: any[]; total: number; page: number; totalPages: number }> {
        const qb = this.usersRepository.createQueryBuilder('user')
            .select(['user.id', 'user.username', 'user.email', 'user.role', 'user.createdAt', 'user.coins', 'user.totalXP', 'user.currentStreak'])
            .leftJoinAndSelect('user.vocabularySets', 'sets');

        if (search) {
            qb.where('user.username ILIKE :search OR user.email ILIKE :search', { search: `%${search}%` });
        }

        const total = await qb.getCount();
        const users = await qb
            .orderBy('user.createdAt', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getMany();

        const result = users.map(u => ({
            id: u.id,
            username: u.username,
            email: u.email,
            role: u.role,
            createdAt: u.createdAt,
            coins: u.coins,
            totalXP: u.totalXP,
            currentStreak: u.currentStreak,
            vocabSetCount: u.vocabularySets?.length || 0,
        }));

        return { users: result, total, page, totalPages: Math.ceil(total / limit) };
    }

    async getAdminStats(): Promise<any> {
        const totalUsers = await this.usersRepository.count();
        const adminCount = await this.usersRepository.count({ where: { role: 'admin' } });
        return { totalUsers, adminCount, regularUsers: totalUsers - adminCount };
    }

    async findOne(id: number): Promise<User> {
        return this.usersRepository.findOne({ where: { id } });
    }

    async findByUsername(username: string): Promise<User> {
        return this.usersRepository.createQueryBuilder('user')
            .where('LOWER(user.username) = LOWER(:username)', { username: username.trim() })
            .getOne();
    }

    async findByEmail(email: string): Promise<User> {
        return this.usersRepository.createQueryBuilder('user')
            .where('LOWER(user.email) = LOWER(:email)', { email: email.trim() })
            .getOne();
    }

    async findByGoogleId(googleId: string): Promise<User> {
        return this.usersRepository.findOne({ where: { googleId } });
    }

    async findByUsernameOrEmail(usernameOrEmail: string): Promise<User> {
        const trimmed = usernameOrEmail.trim();
        // Case-insensitive lookup for both username and email
        return this.usersRepository.createQueryBuilder('user')
            .where('LOWER(user.username) = LOWER(:input)', { input: trimmed })
            .orWhere('LOWER(user.email) = LOWER(:input)', { input: trimmed })
            .getOne();
    }

    async create(userData: Partial<User>): Promise<User> {
        const hashedPassword = await bcrypt.hash(userData.password, 10);
        
        // Generate unique friend ID
        const friendId = this.generateFriendId();
        
        const user = this.usersRepository.create({
            ...userData,
            password: hashedPassword,
            friendId,
        });
        return this.usersRepository.save(user);
    }

    /**
     * Generate unique friend ID (format: VL-XXXXXX)
     */
    private generateFriendId(): string {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = 'VL-';
        for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }

    /**
     * Find user by friend ID
     */
    async findByFriendId(friendId: string): Promise<User> {
        const user = await this.usersRepository.findOne({ 
            where: { friendId },
            select: ['id', 'username', 'email', 'friendId', 'learningLevel', 'avatar'],
        });
        
        if (!user) {
            throw new NotFoundException('User not found with this friend ID');
        }
        
        return user;
    }

    /**
     * Find user by ID and username (for friend search)
     */
    async findByIdAndUsername(id: number, username: string): Promise<User> {
        const user = await this.usersRepository.findOne({
            where: { id, username },
            select: ['id', 'username', 'email', 'learningLevel', 'avatar', 'totalXP', 'level'],
        });
        
        if (!user) {
            throw new NotFoundException('Không tìm thấy người dùng với ID và tên đăng nhập này');
        }
        
        return user;
    }

    async update(id: number, userData: Partial<User>): Promise<User> {
        if (userData.password) {
            userData.password = await bcrypt.hash(userData.password, 10);
        }
        await this.usersRepository.update(id, userData);
        return this.findOne(id);
    }

    async markSeenUpdate(userId: number, key: string): Promise<User> {
        const user = await this.findOne(userId);
        if (!user) {
            throw new NotFoundException('User not found');
        }

        const seen = Array.isArray(user.seenUpdates) ? user.seenUpdates : [];
        if (!seen.includes(key)) {
            user.seenUpdates = [...seen, key];
            await this.usersRepository.save(user);
        }

        return this.findOne(userId);
    }

    async delete(id: number): Promise<void> {
        await this.usersRepository.delete(id);
    }

    async updateStreak(userId: number): Promise<void> {
        await this.usersRepository.manager.transaction(async (manager) => {
            const user = await manager.findOne(User, {
                where: { id: userId },
                lock: { mode: 'pessimistic_write' },
            });
            if (!user) return;

            const today = this.getUtcDateOnly();
            const lastStudy = user.lastStudyDate
                ? this.getUtcDateOnly(new Date(user.lastStudyDate))
                : null;

            if (!lastStudy) {
                user.currentStreak = 1;
                user.lastStudyDate = today;
                await manager.save(User, user);
                return;
            }

            const diffDays = Math.floor((today.getTime() - lastStudy.getTime()) / (1000 * 60 * 60 * 24));

            if (diffDays <= 0) {
                return;
            }

            if (diffDays === 1) {
                user.currentStreak = (user.currentStreak || 0) + 1;
                user.lastStudyDate = today;
            } else {
                user.currentStreak = 1;
                user.lastStudyDate = today;
            }

            await manager.save(User, user);
        });
    }

    async buyItem(userId: number, itemId: string): Promise<User> {
        return this.usersRepository.manager.transaction(async (manager) => {
            const user = await manager.findOne(User, {
                where: { id: userId },
                lock: { mode: 'pessimistic_write' },
            });
            if (!user) {
                throw new Error('User not found');
            }

            // Initialize ownedItems if null
            if (!user.ownedItems) {
                user.ownedItems = [];
            }

            // Check if already owned
            if (user.ownedItems.includes(itemId)) {
                throw new Error('Bạn đã sở hữu vật phẩm này!');
            }

            // Find item price
            const item = SHOP_ITEMS.find(i => i.id === itemId);
            if (!item) {
                throw new Error('Vật phẩm không tồn tại!');
            }

            // Check balance
            if ((user.coins || 0) < item.price) {
                throw new Error('Bạn không đủ Coins để mua vật phẩm này!');
            }

            // Deduct coins and add item atomically
            user.coins = (user.coins || 0) - item.price;
            user.ownedItems.push(itemId);

            return manager.save(User, user);
        });
    }

    /** Save onboarding data and generate a personal learning plan */
    async saveOnboarding(userId: number, data: {
        learningLevel: string;
        dailyTime: number;
        reminderEnabled: boolean;
        reminderTime?: string;
    }) {
        const user = await this.findOne(userId);
        if (!user) throw new Error('User not found');

        // User allows re-taking onboarding to update their learning plan
        // (Removed strict isOnboarded check here to allow plan regeneration)

        const { learningLevel, dailyTime, reminderEnabled, reminderTime } = data;

        // Basic validation
        if (!learningLevel || !dailyTime) {
            throw new Error('Learning level and daily time are required');
        }

        // === Deterministic plan generation ===
        const planMap: Record<string, Record<number, any>> = {
            A1: {
                15: { wordsPerDay: 10, speaking: null, writing: null, srsReviews: 1 },
                30: { wordsPerDay: 12, speaking: 'nhẹ', writing: null, srsReviews: 1 },
                45: { wordsPerDay: 14, speaking: 'nhẹ', writing: '1 câu đơn giản', srsReviews: 1 },
                60: { wordsPerDay: 16, speaking: 'cơ bản', writing: '1 câu', srsReviews: 1 },
            },
            A2: {
                15: { wordsPerDay: 11, speaking: null, writing: '1 câu siêu đơn giản', srsReviews: 1 },
                30: { wordsPerDay: 13, speaking: 'nhẹ', writing: '1 câu', srsReviews: 1 },
                45: { wordsPerDay: 15, speaking: 'cơ bản', writing: '1 đoạn ngắn', srsReviews: 1 },
                60: { wordsPerDay: 18, speaking: 'cơ bản', writing: '1 đoạn', srsReviews: 2 },
            },
            B1: {
                15: { wordsPerDay: 12, speaking: 'nhẹ', writing: '1 câu', srsReviews: 1 },
                30: { wordsPerDay: 15, speaking: 'nhẹ', writing: '1 câu', srsReviews: 1 },
                45: { wordsPerDay: 18, speaking: '1 task', writing: '1 đoạn', srsReviews: 1 },
                60: { wordsPerDay: 20, speaking: '1 task', writing: '1 đoạn dài', srsReviews: 2 },
            },
            B2: {
                15: { wordsPerDay: 14, speaking: 'cơ bản', writing: '1 đoạn ngắn', srsReviews: 1 },
                30: { wordsPerDay: 17, speaking: 'đầy đủ', writing: '1 đoạn', srsReviews: 1 },
                45: { wordsPerDay: 20, speaking: 'đầy đủ', writing: '1 đoạn', srsReviews: 2 },
                60: { wordsPerDay: 23, speaking: 'nâng cao', writing: '1 bài luận ngắn', srsReviews: 2 },
            },
            C1: {
                15: { wordsPerDay: 16, speaking: 'đầy đủ', writing: '1 đoạn', srsReviews: 1 },
                30: { wordsPerDay: 20, speaking: 'nâng cao', writing: '1 bài luận', srsReviews: 2 },
                45: { wordsPerDay: 23, speaking: 'nâng cao', writing: '1 bài luận', srsReviews: 2 },
                60: { wordsPerDay: 26, speaking: '2 bài nâng cao', writing: '1 bài luận dài', srsReviews: 2 },
            },
            C2: {
                15: { wordsPerDay: 18, speaking: 'chuyên sâu', writing: '1 bài luận', srsReviews: 2 },
                30: { wordsPerDay: 22, speaking: 'chuyên sâu', writing: '1 bài luận', srsReviews: 2 },
                45: { wordsPerDay: 26, speaking: 'chuyên sâu', writing: '1 bài luận dài', srsReviews: 2 },
                60: { wordsPerDay: 30, speaking: '2 bài chuyên sâu', writing: '1 tiểu luận', srsReviews: 3 },
            },
        };

        // Find closest time bucket
        const timeBuckets = [15, 30, 45, 60];
        const closestTime = timeBuckets.reduce((prev, curr) =>
            Math.abs(curr - dailyTime) < Math.abs(prev - dailyTime) ? curr : prev
        );

        const levelKey = Object.keys(planMap).includes(learningLevel) ? learningLevel : 'A1';
        const dayPlan = planMap[levelKey][closestTime];

        // === Progress prediction ===
        const baseDaysMap: Record<string, number> = {
            A1: 45, A2: 60, B1: 75, B2: 90, C1: 120, C2: 0
        };
        const difficultyMultiplierMap: Record<string, number> = {
            A1: 1.0, A2: 1.3, B1: 1.6, B2: 2.0, C1: 3.0, C2: 3.0
        };

        const baseDays = baseDaysMap[levelKey] ?? 60;
        const difficultyMultiplier = difficultyMultiplierMap[levelKey] ?? 1.0;

        // Non-linear time factor: diminishing returns for longer daily study (exponent < 1)
        // e.g., 60m/day is 4x as much as 15m/day, but progress is only ~3x faster
        const timeFactor = Math.pow(15 / dailyTime, 0.8);

        const estimatedLevelUpDays = baseDays > 0
            ? Math.round(baseDays * difficultyMultiplier * timeFactor)
            : null;

        const nextLevelMap: Record<string, string> = {
            A1: 'A2', A2: 'B1', B1: 'B2', B2: 'C1', C1: 'C2', C2: 'Thành thạo'
        };
        const nextLevel = nextLevelMap[levelKey] ?? 'cấp độ tiếp theo';

        const personalPlan = {
            level: learningLevel,
            dailyTime,
            wordsPerDay: dayPlan.wordsPerDay,
            speaking: dayPlan.speaking,
            writing: dayPlan.writing,
            srsReviews: dayPlan.srsReviews,
            weeklyWords: dayPlan.wordsPerDay * 7,
            monthlyWords: dayPlan.wordsPerDay * 30,
            estimatedLevelUpDays,
            nextLevel,
            generatedAt: new Date().toISOString(),
        };

        await this.usersRepository.update(userId, {
            learningLevel,
            dailyTime,
            reminderEnabled,
            reminderTime: reminderTime || null,
            personalPlan,
            isOnboarded: true,
        });

        const updatedUser = await this.findOne(userId);
        const { password, ...result } = updatedUser as any;
        return { ...result, estimatedLevelUpDays, nextLevel };
    }
}

