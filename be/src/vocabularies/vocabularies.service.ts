import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vocabulary } from './vocabulary.entity';
import { VocabularySet } from '../vocabulary-sets/vocabulary-set.entity';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { RankedService } from '../ranked/ranked.service';
import { awardRankedExpAfterSrs } from '../ranked/ranked.integration';

@Injectable()
export class VocabulariesService {
    constructor(
        @InjectRepository(Vocabulary)
        private vocabRepository: Repository<Vocabulary>,
        @InjectRepository(User)
        private userRepository: Repository<User>,
        @InjectRepository(VocabularySet)
        private setRepository: Repository<VocabularySet>,
        private usersService: UsersService,
        private rankedService: RankedService,
    ) { }


    async findBySetId(setId: number): Promise<Vocabulary[]> {
        return this.vocabRepository.find({
            where: { setId },
            order: { createdAt: 'DESC' },
        });
    }

    async findAllByUser(userId: number): Promise<Vocabulary[]> {
        return this.vocabRepository.find({
            where: { vocabularySet: { userId } },
            relations: ['vocabularySet'],
        });
    }

    async getLeaderboard(userId: number): Promise<Vocabulary[]> {
        return this.vocabRepository.find({
            where: { vocabularySet: { userId } },
            relations: ['vocabularySet'],
            order: { memoryLevel: 'DESC' },
            take: 20,
        });
    }

    async findOne(id: number): Promise<Vocabulary> {
        return this.vocabRepository.findOne({ where: { id }, relations: ['vocabularySet'] });
    }

    async create(data: Partial<Vocabulary>): Promise<Vocabulary> {
        // Ensure SRS defaults for new vocabulary
        const vocab = this.vocabRepository.create({
            ...data,
            memoryLevel: 0,
            nextReviewDate: new Date(),
        });
        return this.vocabRepository.save(vocab);
    }

    async bulkCreate(data: Partial<Vocabulary>[]): Promise<Vocabulary[]> {
        // Ensure SRS defaults for all new vocabularies
        const vocabs = this.vocabRepository.create(
            data.map(item => ({
                ...item,
                memoryLevel: 0,
                nextReviewDate: new Date(),
            }))
        );
        return this.vocabRepository.save(vocabs);
    }

    async update(id: number, data: Partial<Vocabulary>): Promise<Vocabulary> {
        await this.vocabRepository.update(id, data);
        return this.findOne(id);
    }

    async delete(id: number): Promise<void> {
        await this.vocabRepository.delete(id);
    }

    async toggleMastery(id: number): Promise<Vocabulary> {
        const vocab = await this.findOne(id);
        if (!vocab) throw new NotFoundException('Vocabulary not found');
        vocab.isMastered = !vocab.isMastered;
        return this.vocabRepository.save(vocab);
    }

    async toggleMastered(id: number, userId: number): Promise<Vocabulary> {
        const vocab = await this.vocabRepository.findOne({
            where: { id, vocabularySet: { userId } },
            relations: ['vocabularySet'],
        });
        if (!vocab) throw new NotFoundException('Vocabulary not found');

        // Gate: cannot manually enable mastery if practiceCount < 3
        if (!vocab.isMastered && (vocab.practiceCount || 0) < 3) {
            throw new BadRequestException(
                `Từ này cần luyện thêm ${3 - (vocab.practiceCount || 0)} lần trong game trước khi mở khóa SRS.`
            );
        }

        vocab.isMastered = !vocab.isMastered;
        return this.vocabRepository.save(vocab);
    }

    async getSuggestions(prefix: string): Promise<string[]> {
        try {
            const response = await fetch(
                `https://api.datamuse.com/sug?s=${encodeURIComponent(prefix)}&max=5`
            );
            if (!response.ok) return [];
            const data = await response.json();
            return data.map((item: any) => item.word).slice(0, 5);
        } catch {
            return [];
        }
    }

    // Get filtered vocabularies for Practice page
    async getFilteredVocabularies(
        userId: number,
        setId?: number | string,
        masteryFilter?: string,
        order?: string,
        limit?: number
    ): Promise<Vocabulary[]> {
        const queryBuilder = this.vocabRepository.createQueryBuilder('vocab')
            .leftJoinAndSelect('vocab.vocabularySet', 'set')
            .where('set.userId = :userId', { userId });

        // Filter by vocabulary set
        if (setId && setId !== 'all') {
            queryBuilder.andWhere('vocab.setId = :setId', { setId: Number(setId) });
        }

        // Filter by mastery status
        if (masteryFilter === 'mastered') {
            queryBuilder.andWhere('vocab.isMastered = :isMastered', { isMastered: true });
        } else if (masteryFilter === 'not-mastered') {
            queryBuilder.andWhere('vocab.isMastered = :isMastered', { isMastered: false });
        }
        // 'all' - no additional filter

        // Apply ordering
        if (order === 'random') {
            queryBuilder.orderBy('RANDOM()'); // PostgreSQL random
        } else if (order === 'newest') {
            queryBuilder.orderBy('vocab.createdAt', 'DESC');
        } else if (order === 'oldest') {
            queryBuilder.orderBy('vocab.createdAt', 'ASC');
        } else {
            // Default: random
            queryBuilder.orderBy('RANDOM()');
        }

        // Apply limit
        if (limit && limit > 0) {
            queryBuilder.limit(limit);
        }

        return queryBuilder.getMany();
    }

    // Get vocabulary count by filters (for displaying available words per game)
    async getFilteredCount(
        userId: number,
        setId?: number | string,
        masteryFilter?: string
    ): Promise<number> {
        const queryBuilder = this.vocabRepository.createQueryBuilder('vocab')
            .leftJoin('vocab.vocabularySet', 'set')
            .where('set.userId = :userId', { userId });

        if (setId && setId !== 'all') {
            queryBuilder.andWhere('vocab.setId = :setId', { setId: Number(setId) });
        }

        if (masteryFilter === 'mastered') {
            queryBuilder.andWhere('vocab.isMastered = :isMastered', { isMastered: true });
        } else if (masteryFilter === 'not-mastered') {
            queryBuilder.andWhere('vocab.isMastered = :isMastered', { isMastered: false });
        }

        return queryBuilder.getCount();
    }

    // Helper: fetch with timeout to prevent hanging requests
    private async fetchWithTimeout(url: string, timeoutMs: number = 5000): Promise<Response> {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const response = await fetch(url, { signal: controller.signal });
            return response;
        } finally {
            clearTimeout(timeout);
        }
    }

    async processWordWithAI(word: string): Promise<any> {
        let suggestions: string[] = [];
        let ipa = '';
        let partOfSpeech = 'noun';
        let definition = '';
        let meaning = '';
        let allExamples: string[] = [];
        const capWord = word.charAt(0).toUpperCase() + word.slice(1);

        // 1. Get suggestions from Datamuse (independent, won't block other steps)
        try {
            const sugResponse = await this.fetchWithTimeout(
                `https://api.datamuse.com/sug?s=${encodeURIComponent(word)}&max=5`
            );
            if (sugResponse.ok) {
                const sugData = await sugResponse.json();
                suggestions = sugData.map((item: any) => item.word).slice(0, 5);
            }
        } catch (e) {
            console.warn('Datamuse API failed for suggestions:', e.message);
        }

        // 2. Get dictionary data (IPA, part of speech, examples)
        try {
            const response = await this.fetchWithTimeout(
                `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`
            );
            if (response.ok) {
                const data = await response.json();
                const entry = data[0];

                // Extract IPA
                const rawIpa = entry.phonetic || entry.phonetics?.find((p: any) => p.text)?.text || '';
                ipa = rawIpa.replace(/^\/|\/$/g, '');

                // Part of speech
                const firstMeaning = entry.meanings?.[0];
                partOfSpeech = firstMeaning?.partOfSpeech || 'noun';
                definition = firstMeaning?.definitions?.[0]?.definition || '';

                // Extract all examples
                for (const m of (entry.meanings || [])) {
                    for (const def of (m.definitions || [])) {
                        if (def.example) allExamples.push(def.example);
                    }
                }
            }
        } catch (e) {
            console.warn('Dictionary API failed:', e.message);
        }

        // 3. Vietnamese translation (independent)
        try {
            const translateResponse = await this.fetchWithTimeout(
                `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|vi`
            );
            if (translateResponse.ok) {
                const translateData = await translateResponse.json();
                let rawTranslation = translateData.responseData?.translatedText || '';
                meaning = rawTranslation
                    .replace(/["\u201C\u201D\u2018\u2019]/g, '')
                    .replace(/!+$/g, '')
                    .replace(/^ho\u1eb7c\s+/i, '')
                    .replace(/\s+ho\u1eb7c\s+.*$/i, '')
                    .trim();

                // If translation is same as original word, try translating the definition
                if ((!meaning || meaning.toLowerCase() === word.toLowerCase()) && definition) {
                    const defRes = await this.fetchWithTimeout(
                        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(definition)}&langpair=en|vi`
                    );
                    if (defRes.ok) {
                        const defData = await defRes.json();
                        meaning = defData.responseData?.translatedText || definition;
                        meaning = meaning.replace(/["\u201C\u201D\u2018\u2019]/g, '').replace(/!+$/g, '').trim();
                    }
                }
            }
        } catch (e) {
            console.warn('Translation API failed:', e.message);
            meaning = definition; // Fall back to English definition
        }

        // If meaning is still empty, use the English definition
        if (!meaning) meaning = definition;

        // 4. Build examples with smart selection
        let ieltsExample = '';
        let simpleExample = '';
        const wordCount = (str: string) => str.trim().split(/\s+/).length;

        const shortExamples = allExamples.filter(ex => wordCount(ex) >= 3 && wordCount(ex) <= 8);
        const longExamples = allExamples.filter(ex => wordCount(ex) >= 8 && wordCount(ex) <= 15);

        // Select simple example (prefer 3-8 words)
        if (shortExamples.length > 0) {
            simpleExample = shortExamples[0];
        } else if (allExamples.length > 0) {
            const sorted = [...allExamples].sort((a, b) => wordCount(a) - wordCount(b));
            simpleExample = sorted[0];
        } else {
            if (partOfSpeech === 'verb') simpleExample = `I ${word} every day.`;
            else if (partOfSpeech === 'adjective') simpleExample = `This is very ${word}.`;
            else if (partOfSpeech === 'adverb') simpleExample = `She speaks ${word}.`;
            else simpleExample = `This is a ${word}.`;
        }

        // Select IELTS example (prefer 8-15 words)
        if (longExamples.length > 0) {
            ieltsExample = longExamples[0];
        } else if (allExamples.length > 0) {
            const sorted = [...allExamples].sort((a, b) => wordCount(b) - wordCount(a));
            ieltsExample = sorted[0] !== simpleExample ? sorted[0] : (sorted[1] || sorted[0]);
        } else {
            if (partOfSpeech === 'verb') ieltsExample = `Many people ${word} to achieve their goals in life.`;
            else if (partOfSpeech === 'adjective') ieltsExample = `It is ${word} that education plays a vital role in society.`;
            else if (partOfSpeech === 'adverb') ieltsExample = `Students should work ${word} to improve their academic performance.`;
            else ieltsExample = `${capWord} is an important factor in modern life.`;
        }

        // Ensure examples are different
        if (simpleExample === ieltsExample && allExamples.length > 1) {
            const alternatives = allExamples.filter(ex => ex !== simpleExample);
            if (alternatives.length > 0) ieltsExample = alternatives[0];
        }

        return {
            suggestions,
            ipa,
            partOfSpeech,
            meaning,
            examples: { ielts: ieltsExample, simple: simpleExample }
        };
    }

    calculateNextReviewDate(memoryLevel: number): Date {
        // Lvl 0: now, Lvl 1: 1 day, Lvl 2: 3 days, Lvl 3: 7 days, Lvl 4: 14 days, Lvl 5: 30 days
        const intervals = [0, 1, 3, 7, 14, 30];
        const index = Math.min(Math.max(memoryLevel, 0), intervals.length - 1);
        const days = intervals[index];

        const nextDate = new Date();
        nextDate.setDate(nextDate.getDate() + days);
        // DO NOT reset to midnight - keep exact time for accurate scheduling
        // Example: Complete at 10:35 AM → Review tomorrow at 10:35 AM
        return nextDate;
    }

    /**
     * Submit practice result (for games only - does NOT affect memory level)
     * Games are for practice only. Use submitSrsReview() for SRS updates.
     */
    async submitPracticeResult(id: number, isCorrect: boolean): Promise<Vocabulary> {
        const vocab = await this.findOne(id);
        if (!vocab) throw new NotFoundException('Vocabulary not found');

        // PRACTICE TRACKING ONLY - NO MEMORY LEVEL UPDATES
        // Update practice stats only
        if (isCorrect) {
            vocab.consecutiveCorrect = (vocab.consecutiveCorrect || 0) + 1;
            vocab.consecutiveWrong = 0;
        } else {
            vocab.consecutiveWrong = (vocab.consecutiveWrong || 0) + 1;
            vocab.consecutiveCorrect = 0;
        }

        // INCREMENT practiceCount (mini-game only, NOT SRS)
        vocab.practiceCount = (vocab.practiceCount || 0) + 1;

        // AUTO-UNLOCK SRS when practiceCount reaches 3
        if (vocab.practiceCount >= 3 && !vocab.isMastered) {
            vocab.isMastered = true;
            vocab.memoryLevel = 0;
            vocab.nextReviewDate = new Date();
        }

        await this.vocabRepository.save(vocab);

        // STREAK TRACKING LOGIC (for daily practice streak)
        if (vocab.vocabularySet && vocab.vocabularySet.userId) {
            await this.usersService.updateStreak(vocab.vocabularySet.userId);
        }

        return vocab;
    }

    /**
     * Submit SRS review results (ONLY method that updates memory levels)
     * This is the ONLY way to change memoryLevel and nextReviewDate
     * Games use submitPracticeResult() which does NOT affect memory
     */

    async submitSrsReview(
        userId: number,
        results: { id: number; isCorrect: boolean }[]
    ): Promise<{ updated: number; coinsEarned: number; xpEarned: number; xpInfo: any; rankedExpAwarded: number; rankedWeekKey: string }> {
        let updatedCount = 0;
        let totalCoinsEarned = 0;
        let correctCount = 0; // Track correct answers for XP
        const now = new Date();

        // Process each vocabulary result
        for (const result of results) {
            const vocab = await this.vocabRepository.findOne({
                where: { id: result.id, vocabularySet: { userId } },
                relations: ['vocabularySet']
            });

            if (!vocab) continue;

            // Update last review date
            vocab.lastReviewDate = now;

            if (result.isCorrect) {
                correctCount++;
                // ✅ CORRECT: Increase level (cap at 5)
                const newLevel = Math.min((vocab.memoryLevel || 0) + 1, 5);
                vocab.memoryLevel = newLevel;
                vocab.consecutiveWrong = 0;
                vocab.consecutiveCorrect = (vocab.consecutiveCorrect || 0) + 1;

                // Auto-master at Level 5
                if (vocab.memoryLevel >= 5) {
                    vocab.isMastered = true;
                }

                // Award coins for correct SRS answer
                totalCoinsEarned += 5;
            } else {
                // ❌ WRONG: Reset to Level 0, review immediately
                vocab.memoryLevel = 0;
                vocab.consecutiveWrong = (vocab.consecutiveWrong || 0) + 1;
                vocab.consecutiveCorrect = 0;
                vocab.isMastered = false;
            }

            // Calculate next review date based on new level
            // Uses EXACT completion time (not midnight)
            vocab.nextReviewDate = this.calculateNextReviewDate(vocab.memoryLevel);

            await this.vocabRepository.save(vocab);
            updatedCount++;
        }

        // Award coins to user for completing SRS session
        if (totalCoinsEarned > 0 && results.length > 0) {
            // Get any vocab to access userId
            const firstVocab = await this.vocabRepository.findOne({
                where: { id: results[0].id },
                relations: ['vocabularySet']
            });

            if (firstVocab?.vocabularySet?.userId) {
                const user = await this.userRepository.findOne({
                    where: { id: firstVocab.vocabularySet.userId }
                });

                if (user) {
                    // Bonus for completing SRS session
                    const sessionBonus = 10;
                    const totalReward = totalCoinsEarned + sessionBonus;

                    user.coins = (user.coins || 0) + totalReward;
                    await this.userRepository.save(user);
                    totalCoinsEarned = totalReward;

                    // Update streak for SRS completion
                    await this.usersService.updateStreak(user.id);
                }
            }
        }

        // Award XP (10 XP per correct word)
        let xpInfo = null;
        const xpEarned = correctCount * 10;
        if (xpEarned > 0) {
            xpInfo = await this.usersService.addXP(userId, xpEarned);
        }

        // Ranked Mode EXP: Award ranked exp for SRS review
        let rankedExpAwarded = 0;
        let rankedWeekKey = '';
        try {
            const nowIso = now.toISOString();
            const rankedResult = await awardRankedExpAfterSrs(this.rankedService, {
                userId,
                exp: xpEarned,
                nowIso,
                resultsCount: results.length,
                sourceType: 'srs'
            });
            rankedExpAwarded = rankedResult.awarded;
            rankedWeekKey = rankedResult.weekKey;
        } catch (e) {
            console.warn('[Ranked] award SRS exp failed', e);
        }

        return {
            updated: updatedCount,
            coinsEarned: totalCoinsEarned,
            xpEarned,
            xpInfo,
            rankedExpAwarded,
            rankedWeekKey,
        };
    }

    // === SRS METHODS ===

    /**
     * Get SRS statistics for a user
     * Returns level distribution and counts
     */
    async getSrsStats(userId: number, setId?: string) {
        const query = this.vocabRepository.createQueryBuilder('vocab')
            .leftJoin('vocab.vocabularySet', 'set')
            .where('set.userId = :userId', { userId })
            .andWhere('vocab.isMastered = :isMastered', { isMastered: true });

        if (setId && setId !== 'all') {
            query.andWhere('vocab.setId = :setId', { setId: Number(setId) });
        }

        const allVocabs = await query.getMany();

        // Count by level
        const distribution = {
            0: 0,
            1: 0,
            2: 0,
            3: 0,
            4: 0,
            5: 0
        };

        let dueCount = 0;
        const now = new Date();

        allVocabs.forEach(vocab => {
            const level = vocab.memoryLevel || 0;
            distribution[level]++;

            // Check if due
            if (!vocab.nextReviewDate || new Date(vocab.nextReviewDate) <= now) {
                dueCount++;
            }
        });

        return {
            distribution,
            dueCount,
            level0Count: distribution[0],
            totalSrsWords: allVocabs.length
        };
    }

    /**
     * Get SRS vocabulary list with filters
     */
    async getSrsList(userId: number, setId?: string, level?: number, limit?: number) {
        const query = this.vocabRepository.createQueryBuilder('vocab')
            .leftJoinAndSelect('vocab.vocabularySet', 'set')
            .where('set.userId = :userId', { userId })
            .andWhere('vocab.isMastered = :isMastered', { isMastered: true });

        if (setId && setId !== 'all') {
            query.andWhere('vocab.setId = :setId', { setId: Number(setId) });
        }

        if (level !== undefined) {
            query.andWhere('vocab.memoryLevel = :level', { level });
        }

        // Order by review date (due first, then by date)
        query.orderBy('vocab.nextReviewDate', 'ASC', 'NULLS FIRST');

        if (limit && limit > 0) {
            query.limit(limit);
        }

        return query.getMany();
    }

    /**
     * Get words due for review
     */
    async getDueWords(userId: number, setId?: string, limit?: number) {
        const now = new Date();

        const query = this.vocabRepository.createQueryBuilder('vocab')
            .leftJoinAndSelect('vocab.vocabularySet', 'set')
            .where('set.userId = :userId', { userId })
            .andWhere('vocab.isMastered = :isMastered', { isMastered: true })
            .andWhere('(vocab.nextReviewDate IS NULL OR vocab.nextReviewDate <= :now)', { now });

        if (setId && setId !== 'all') {
            query.andWhere('vocab.setId = :setId', { setId: Number(setId) });
        }

        query.orderBy('vocab.nextReviewDate', 'ASC', 'NULLS FIRST');

        if (limit && limit > 0) {
            query.limit(limit);
        }

        return query.getMany();
    }

    /**
     * Get words NOT yet due for early review
     * Returns words where nextReviewDate > now (opposite of getDueWords)
     */
    async getEarlyReviewWords(userId: number, setId?: string, limit?: number) {
        const now = new Date();

        const query = this.vocabRepository.createQueryBuilder('vocab')
            .leftJoinAndSelect('vocab.vocabularySet', 'set')
            .where('set.userId = :userId', { userId })
            .andWhere('vocab.isMastered = :isMastered', { isMastered: true })
            .andWhere('vocab.nextReviewDate IS NOT NULL')
            .andWhere('vocab.nextReviewDate > :now', { now });

        if (setId && setId !== 'all') {
            query.andWhere('vocab.setId = :setId', { setId: Number(setId) });
        }

        // Order by soonest due first
        query.orderBy('vocab.nextReviewDate', 'ASC');

        if (limit && limit > 0) {
            query.limit(limit);
        }

        return query.getMany();
    }

    /**
     * Submit Early Review results (special SRS logic)
     * ✅ Correct: +coins, KEEP level, KEEP nextReviewDate
     * ❌ Wrong: Reset to Level 0, set nextReviewDate = now
     * ⚠️ No level increase, no interval change on correct
     */
    async submitEarlyReview(
        userId: number,
        results: { id: number; isCorrect: boolean }[]
    ): Promise<{ updated: number; coinsEarned: number; xpEarned: number; xpInfo: any; rankedExpAwarded: number; rankedWeekKey: string }> {
        let updatedCount = 0;
        let totalCoinsEarned = 0;
        let correctCount = 0;
        const now = new Date();

        for (const result of results) {
            const vocab = await this.vocabRepository.findOne({
                where: { id: result.id, vocabularySet: { userId } },
                relations: ['vocabularySet']
            });

            if (!vocab) continue;

            if (result.isCorrect) {
                correctCount++;
                // ✅ CORRECT in early review:
                // - Award coins (+5)
                // - KEEP level unchanged
                // - KEEP nextReviewDate unchanged
                totalCoinsEarned += 5;
                vocab.consecutiveCorrect = (vocab.consecutiveCorrect || 0) + 1;
                vocab.consecutiveWrong = 0;
                // DO NOT change memoryLevel
                // DO NOT change nextReviewDate
            } else {
                // ❌ WRONG in early review:
                // - Reset to Level 0
                // - Set nextReviewDate = now (review immediately)
                vocab.memoryLevel = 0;
                vocab.nextReviewDate = this.calculateNextReviewDate(0);
                vocab.consecutiveWrong = (vocab.consecutiveWrong || 0) + 1;
                vocab.consecutiveCorrect = 0;
                vocab.isMastered = false;
            }

            await this.vocabRepository.save(vocab);
            updatedCount++;
        }

        // Award coins to user
        if (totalCoinsEarned > 0 && results.length > 0) {
            const firstVocab = await this.vocabRepository.findOne({
                where: { id: results[0].id },
                relations: ['vocabularySet']
            });

            if (firstVocab?.vocabularySet?.userId) {
                const user = await this.userRepository.findOne({
                    where: { id: firstVocab.vocabularySet.userId }
                });

                if (user) {
                    const sessionBonus = 10;
                    const totalReward = totalCoinsEarned + sessionBonus;
                    user.coins = (user.coins || 0) + totalReward;
                    await this.userRepository.save(user);
                    totalCoinsEarned = totalReward;

                    await this.usersService.updateStreak(user.id);
                }
            }
        }

        // Award XP (10 XP per correct word)
        let xpInfo = null;
        const xpEarned = correctCount * 10;
        if (xpEarned > 0) {
            xpInfo = await this.usersService.addXP(userId, xpEarned);
        }

        // Ranked Mode EXP: Award ranked exp for early SRS review
        let rankedExpAwarded = 0;
        let rankedWeekKey = '';
        try {
            const nowIso = now.toISOString();
            const rankedResult = await awardRankedExpAfterSrs(this.rankedService, {
                userId,
                exp: xpEarned,
                nowIso,
                resultsCount: results.length,
                sourceType: 'srs_early'
            });
            rankedExpAwarded = rankedResult.awarded;
            rankedWeekKey = rankedResult.weekKey;
        } catch (e) {
            console.warn('[Ranked] award early SRS exp failed', e);
        }

        return {
            updated: updatedCount,
            coinsEarned: totalCoinsEarned,
            xpEarned,
            xpInfo,
            rankedExpAwarded,
            rankedWeekKey,
        };
    }

    /**
     * One-time reset: Set all user vocabularies to Level 0, nextReviewDate = NOW
     * Used to fix corrupted data (e.g. Level 33, 37)
     */
    async resetAllToLevel0(userId: number) {
        // Safer approach: Get set IDs via User relation to avoid raw SQL issues
        const user = await this.userRepository.findOne({
            where: { id: userId },
            relations: ['vocabularySets']
        });

        if (!user || !user.vocabularySets || user.vocabularySets.length === 0) {
            return { reset: true, affected: 0, message: 'No vocabulary sets found for user' };
        }

        const setIds = user.vocabularySets.map(s => s.id);

        const result = await this.vocabRepository.createQueryBuilder()
            .update(Vocabulary)
            .set({
                memoryLevel: 0,
                nextReviewDate: new Date(),
                lastReviewDate: null,
                consecutiveCorrect: 0,
                consecutiveWrong: 0,
                isMastered: false,
            })
            // Use setIds array to update safely
            .where('setId IN (:...setIds)', { setIds })
            .execute();

        return { reset: true, affected: result.affected };
    }

    // =====================================================
    // OWNERSHIP-AWARE METHODS (used by controllers)
    // =====================================================

    /** Verify a set belongs to user, throw if not */
    private async verifySetOwnership(setId: number, userId: number): Promise<VocabularySet> {
        const set = await this.setRepository.findOne({ where: { id: setId } });
        if (!set) throw new NotFoundException('Bộ từ không tồn tại');
        if (set.userId !== userId) throw new ForbiddenException('Không có quyền truy cập bộ từ này');
        return set;
    }

    /** Verify a vocab belongs to user via its set */
    private async verifyVocabOwnership(vocabId: number, userId: number): Promise<Vocabulary> {
        const vocab = await this.vocabRepository.findOne({
            where: { id: vocabId },
            relations: ['vocabularySet'],
        });
        if (!vocab) throw new NotFoundException('Từ vựng không tồn tại');
        if (vocab.vocabularySet?.userId !== userId) {
            throw new ForbiddenException('Không có quyền truy cập từ vựng này');
        }
        return vocab;
    }

    async findBySetIdForUser(setId: number, userId: number): Promise<Vocabulary[]> {
        await this.verifySetOwnership(setId, userId);
        return this.findBySetId(setId);
    }

    async createForUser(data: Partial<Vocabulary>, userId: number): Promise<Vocabulary> {
        if (data.setId) await this.verifySetOwnership(data.setId, userId);
        return this.create(data);
    }

    async bulkCreateForUser(data: Partial<Vocabulary>[], userId: number): Promise<Vocabulary[]> {
        // Verify all unique setIds belong to user
        const setIds = [...new Set(data.map(d => d.setId).filter(Boolean))];
        for (const setId of setIds) {
            await this.verifySetOwnership(setId, userId);
        }
        return this.bulkCreate(data);
    }

    async updateForUser(id: number, data: Partial<Vocabulary>, userId: number): Promise<Vocabulary> {
        await this.verifyVocabOwnership(id, userId);
        return this.update(id, data);
    }

    async deleteForUser(id: number, userId: number): Promise<void> {
        await this.verifyVocabOwnership(id, userId);
        return this.delete(id);
    }

    async submitPracticeResultForUser(id: number, isCorrect: boolean, userId: number): Promise<Vocabulary> {
        await this.verifyVocabOwnership(id, userId);
        return this.submitPracticeResult(id, isCorrect);
    }
}
