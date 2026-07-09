import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vocabulary } from '../vocabularies/vocabulary.entity';
import { GameHistory } from './game-history.entity';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';

@Injectable()
export class GamesService {
    constructor(
        @InjectRepository(Vocabulary)
        private vocabRepository: Repository<Vocabulary>,
        @InjectRepository(GameHistory)
        private gameHistoryRepository: Repository<GameHistory>,
        @InjectRepository(User)
        private userRepository: Repository<User>,
        private usersService: UsersService,
    ) { }

    async getFlashcardData(userId: number, setId: string, limit: number = 20, mastery?: string) {
        const whereCondition: any = { vocabularySet: { userId } };

        if (setId && setId !== 'all') {
            whereCondition.setId = Number(setId);
        }

        if (mastery === 'mastered') {
            whereCondition.isMastered = true;
        } else if (mastery === 'learning' || mastery === 'not-mastered') {
            whereCondition.isMastered = false;
        }

        let vocabs = await this.vocabRepository.find({
            where: whereCondition,
            relations: ['vocabularySet'],
        });

        vocabs = vocabs.sort(() => 0.5 - Math.random());

        if (limit && limit > 0) {
            vocabs = vocabs.slice(0, limit);
        }

        return vocabs;
    }

    async getMatchingData(userId: number, setId: string, mastery?: string) {
        const vocabs = await this.getFlashcardData(userId, setId, 10, mastery);

        const words = vocabs.map(v => ({ id: v.id, word: v.word })).sort(() => 0.5 - Math.random());
        const meanings = vocabs.map(v => ({ id: v.id, meaning: v.meaning })).sort(() => 0.5 - Math.random());

        return { words, meanings };
    }

    async getRecentHistory(userId: number, limit: number = 10): Promise<GameHistory[]> {
        return this.gameHistoryRepository.find({
            where: { userId },
            order: { playedAt: 'DESC' },
            take: limit
        });
    }

    /**
     * Complete a game session: calculate coins, XP, save history, update user balance
     * Coin formula:
     *   +10  hoàn thành game
     *   +20  bonus perfect (100%)
     *   +10  mỗi từ đúng
     * XP formula:
     *   +2 XP per correct word
     *   +20 XP bonus for perfect score
     */
    async completeGame(userId: number, gameType: string, correctCount: number, totalCount: number) {
        // Bug #12 fix: Validate and cap inputs to prevent cheating
        totalCount = Math.min(Math.max(Math.floor(totalCount) || 0, 0), 50);
        correctCount = Math.min(Math.max(Math.floor(correctCount) || 0, 0), totalCount);

        let completionBonus = 10;
        let perfectBonus = (correctCount === totalCount && totalCount > 0) ? 20 : 0;
        let perWordBonus = correctCount * 10;
        let totalCoins = completionBonus + perfectBonus + perWordBonus;

        const percentage = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

        // Calculate XP: 2 XP per correct word + 20 XP perfect bonus
        const xpEarned = (correctCount * 2) + (perfectBonus > 0 ? 20 : 0);

        const history = this.gameHistoryRepository.create({
            userId,
            gameType,
            score: percentage,
            maxScore: 100,
            correctCount,
            totalCount,
            coinsEarned: totalCoins,
        });
        await this.gameHistoryRepository.save(history);

        // Bug #1 fix: Atomic coin update (prevents race conditions)
        await this.userRepository.increment({ id: userId }, 'coins', totalCoins);

        // Award XP (handles level-up detection)
        let xpInfo = null;
        if (xpEarned > 0) {
            xpInfo = await this.usersService.addXP(userId, xpEarned);
        }

        // Bug #5 fix: Fetch fresh user data for accurate coin balance
        const freshUser = await this.userRepository.findOne({ where: { id: userId } });

        return {
            coinsEarned: totalCoins,
            xpEarned,
            xpInfo,
            breakdown: {
                completion: completionBonus,
                perfect: perfectBonus,
                perWord: perWordBonus,
                correctCount,
            },
            percentage,
            newCoinBalance: freshUser ? freshUser.coins : 0,
        };
    }
}
