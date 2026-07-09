import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, MoreThanOrEqual, Repository } from 'typeorm';
import { Vocabulary } from '../vocabularies/vocabulary.entity';
import { VocabularySet } from '../vocabulary-sets/vocabulary-set.entity';
import { User } from '../users/user.entity';
import { PonyoFeedback } from '../ponyo/ponyo-feedback.entity';
import { GameHistory } from '../games/game-history.entity';
import { SkillSnapshot } from '../users/skill-snapshot.entity';

@Injectable()
export class DashboardService {
    private readonly delayGuardConfig = {
        minTotalLearningActivities: 12,
        minCompletedPracticeLessons: 6,
        minSrsHistoryItems: 8,
        minPracticeSessions: 6,
        minSnapshotsForStableTrend: 4,
        minAvgConsistencyForStableTrend: 0.55,
        minAvgConfidenceForStableTrend: 0.5,
    };

    private readonly delayGuardFallbackMessage =
        "Chưa đủ dữ liệu để đánh giá mức ảnh hưởng của kỹ năng này. Hãy luyện tập thêm để hệ thống phân tích chính xác hơn.";

    constructor(
        @InjectRepository(Vocabulary)
        private vocabRepository: Repository<Vocabulary>,
        @InjectRepository(VocabularySet)
        private setRepository: Repository<VocabularySet>,
        @InjectRepository(User)
        private userRepository: Repository<User>,
        @InjectRepository(PonyoFeedback)
        private feedbackRepository: Repository<PonyoFeedback>,
        @InjectRepository(GameHistory)
        private gameHistoryRepository: Repository<GameHistory>,
        @InjectRepository(SkillSnapshot)
        private skillSnapshotRepository: Repository<SkillSnapshot>,
    ) { }

    // Math Utility: Calculate mean
    private calcMean(arr: number[]): number {
        if (arr.length === 0) return 0;
        return arr.reduce((sum, val) => sum + val, 0) / arr.length;
    }

    // Math Utility: Calculate standard deviation
    private calcStdDev(arr: number[]): number {
        if (arr.length < 2) return 0;
        const mean = this.calcMean(arr);
        const variance = arr.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / arr.length;
        return Math.sqrt(variance);
    }

    private clamp(value: number, min: number, max: number): number {
        return Math.max(min, Math.min(max, value));
    }

    private normalizeTimezoneOffset(offsetMinutes?: number): number {
        if (!Number.isFinite(offsetMinutes as number)) return 0;
        // Keep only realistic UTC offsets in minutes (-12h to +14h).
        return this.clamp(Math.trunc(offsetMinutes as number), -720, 840);
    }

    private toDayKeyWithOffset(date: Date, offsetMinutes: number): string {
        const shifted = new Date(date.getTime() - offsetMinutes * 60 * 1000);
        return shifted.toISOString().split('T')[0];
    }

    private diffDayKeys(currentDayKey: string, previousDayKey: string): number {
        const msPerDay = 24 * 60 * 60 * 1000;
        const current = Date.parse(`${currentDayKey}T00:00:00.000Z`);
        const previous = Date.parse(`${previousDayKey}T00:00:00.000Z`);
        if (!Number.isFinite(current) || !Number.isFinite(previous)) return 0;
        return Math.floor((current - previous) / msPerDay);
    }

    private getDayWindow(offsetMinutesInput?: number) {
        const offsetMinutes = this.normalizeTimezoneOffset(offsetMinutesInput);
        const nowUtc = new Date();

        // Shift the timeline so UTC midnight becomes user's local midnight.
        const shiftedNow = new Date(nowUtc.getTime() - offsetMinutes * 60 * 1000);
        const shiftedStartOfDay = new Date(shiftedNow);
        shiftedStartOfDay.setUTCHours(0, 0, 0, 0);

        const shiftedEndOfDay = new Date(shiftedStartOfDay);
        shiftedEndOfDay.setUTCHours(23, 59, 59, 999);

        const startOfDay = new Date(shiftedStartOfDay.getTime() + offsetMinutes * 60 * 1000);
        const endOfDay = new Date(shiftedEndOfDay.getTime() + offsetMinutes * 60 * 1000);
        const nextResetAt = new Date(shiftedStartOfDay.getTime() + (24 * 60 * 60 * 1000) + offsetMinutes * 60 * 1000);

        return {
            offsetMinutes,
            startOfDay,
            endOfDay,
            dayKey: shiftedStartOfDay.toISOString().split('T')[0],
            nextResetAt,
        };
    }

    private toAccuracyPercent(game: GameHistory): number {
        if (game.totalCount > 0) {
            return this.clamp((game.correctCount / game.totalCount) * 100, 0, 100);
        }
        // Fallback for old history rows that only have score/maxScore
        if (game.maxScore > 0) {
            return this.clamp((game.score / game.maxScore) * 100, 0, 100);
        }
        return this.clamp(game.score || 0, 0, 100);
    }

    private calculateWindowPerformance(feedbacks: PonyoFeedback[], games: GameHistory[]): number {
        const feedbackMean = this.calcMean(feedbacks.map(f => this.clamp(f.ponyoScore || 0, 0, 100)));
        const gameMean = this.calcMean(games.map(g => this.toAccuracyPercent(g)));

        const parts: Array<{ value: number; weight: number }> = [];
        if (feedbacks.length > 0) parts.push({ value: feedbackMean, weight: 0.6 });
        if (games.length > 0) parts.push({ value: gameMean, weight: 0.4 });

        if (parts.length === 0) return 0;

        const totalWeight = parts.reduce((sum, p) => sum + p.weight, 0);
        const weighted = parts.reduce((sum, p) => sum + p.value * p.weight, 0);
        return totalWeight > 0 ? weighted / totalWeight : 0;
    }

    // Main robust evaluation math processing a list of items
    private evaluateSkill(
        items: any[],
        scoreExtractor: (item: any) => number,
        dateExtractor: (item: any) => Date,
        scoreRange: number,
        threshold: number,
        countGuard: number
    ) {
        if (items.length === 0) {
            return { score: 0, consistency: 0, confidence: 0 };
        }

        const now = new Date();
        const decayedScores: number[] = [];
        let totalWeight = 0;
        let weightedSum = 0;
        let sumDaysAgo = 0;

        items.forEach(item => {
            const date = dateExtractor(item);
            const score = Math.max(0, Math.min(scoreRange, scoreExtractor(item))); // ensure valid range
            const daysAgo = (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);

            const weight = Math.exp(-daysAgo / 7);
            const decayedScore = score * weight;

            decayedScores.push(decayedScore);
            weightedSum += score * weight;
            totalWeight += weight;
            sumDaysAgo += daysAgo;
        });

        const weightedMean = totalWeight > 0 ? weightedSum / totalWeight : 0;

        // Consistency
        const stdDev = this.calcStdDev(decayedScores);
        const normalizedStdDev = stdDev / scoreRange;
        const consistency = Math.max(0, Math.min(1, 1 - normalizedStdDev));

        // Confidence
        const recentCount = items.length;
        const avgDaysAgo = sumDaysAgo / recentCount;
        let confidence = Math.min(1, (recentCount * Math.exp(-avgDaysAgo / 7)) / threshold);

        // Min Volume Guard
        if (recentCount < countGuard) {
            confidence *= 0.7;
        }

        // Final Score
        const rawSkillScore = weightedMean * (0.7 + 0.3 * consistency) * (0.6 + 0.4 * confidence);
        // Soft Cap
        const finalScore = rawSkillScore * (0.85 + 0.15 * consistency);

        // Map to 0-100 scale based on the expected range
        const finalPercentage = Math.min(100, Math.max(0, (finalScore / scoreRange) * 100));

        return { score: finalPercentage, consistency, confidence };
    }

    private calculateSnapshotTrend(snapshots: SkillSnapshot[]): number {
        if (snapshots.length < 2) return 0;

        const sorted = [...snapshots].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
        const n = sorted.length;

        let sumX = 0;
        let sumY = 0;
        let sumXY = 0;
        let sumX2 = 0;

        sorted.forEach((snap, i) => {
            const x = i;
            const totalScore = (snap.vocabScore + snap.speakingScore + snap.writingScore + snap.srsScore) / 4;
            sumX += x;
            sumY += totalScore;
            sumXY += x * totalScore;
            sumX2 += x * x;
        });

        const denominator = n * sumX2 - sumX * sumX;
        if (denominator === 0) return 0;

        // Normalize to [-1, 1] scale so thresholding is meaningful.
        const slopePoints = (n * sumXY - sumX * sumY) / denominator;
        return this.clamp(slopePoints / 100, -1, 1);
    }

    private async processSkillAnalysis(userId: number, allVocabs: Vocabulary[]) {
        const now = new Date();
        const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
        const twentyEightDaysAgo = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);

        const feedbacks28d = await this.feedbackRepository.find({
            where: {
                userId,
                createdAt: MoreThanOrEqual(twentyEightDaysAgo)
            }
        });

        const games28d = await this.gameHistoryRepository.find({
            where: {
                userId,
                playedAt: MoreThanOrEqual(twentyEightDaysAgo)
            }
        });

        const recentFeedbacks = feedbacks28d.filter(f => new Date(f.createdAt) >= fourteenDaysAgo);
        const previousFeedbacks = feedbacks28d.filter(f => new Date(f.createdAt) < fourteenDaysAgo);
        const recentGames = games28d.filter(g => new Date(g.playedAt) >= fourteenDaysAgo);
        const previousGames = games28d.filter(g => new Date(g.playedAt) < fourteenDaysAgo);
        const completedGameLessons = games28d.filter(g => (g.totalCount || g.maxScore || g.score) > 0).length;

        // Vocabulary skill = game accuracy + mastery depth + practice coverage.
        const vocabFromGames = this.evaluateSkill(
            recentGames,
            g => this.toAccuracyPercent(g),
            g => g.playedAt,
            100,
            10,
            3
        );

        const totalVocabs = allVocabs.length;
        const practicedVocabs = allVocabs.filter(v => (v.practiceCount || 0) > 0);
        const masteredVocabs = allVocabs.filter(v => v.isMastered);
        const srsHistoryItems = allVocabs.filter(v => !!v.lastReviewDate).length;
        const srsHistory28d = allVocabs.filter(v => {
            if (!v.lastReviewDate) return false;
            return new Date(v.lastReviewDate) >= twentyEightDaysAgo;
        }).length;
        const completedPracticeLessons = completedGameLessons + feedbacks28d.length;
        const practiceSessions = games28d.length + feedbacks28d.length;
        const totalLearningActivities = practiceSessions + srsHistory28d;

        const masteryRate = totalVocabs > 0 ? (masteredVocabs.length / totalVocabs) * 100 : 0;
        const retentionQuality = masteredVocabs.length > 0
            ? this.calcMean(masteredVocabs.map(v => this.clamp(v.memoryLevel || 0, 0, 5) * 20))
            : 0;
        const practiceCoverage = totalVocabs > 0 ? (practicedVocabs.length / totalVocabs) * 100 : 0;
        const inventoryConfidence = this.clamp(totalVocabs / 30, 0, 1);

        let vocabScore = 0;
        if (recentGames.length > 0) {
            vocabScore =
                vocabFromGames.score * 0.5 +
                masteryRate * 0.25 +
                retentionQuality * 0.15 +
                practiceCoverage * 0.1;
        } else {
            // No recent games: fallback to inventory health, but keep confidence lower.
            vocabScore =
                masteryRate * 0.55 +
                retentionQuality * 0.3 +
                practiceCoverage * 0.15;
        }

        const vocabData = {
            score: this.clamp(vocabScore, 0, 100),
            consistency: this.clamp(vocabFromGames.consistency * 0.7 + (retentionQuality / 100) * 0.3, 0, 1),
            confidence: this.clamp(vocabFromGames.confidence * 0.65 + inventoryConfidence * 0.35, 0, 1),
        };

        // Speaking uses direct Ponyo score (0-100).
        const speakingFB = recentFeedbacks.filter(f => f.type === 'speaking');
        const speakingData = this.evaluateSkill(
            speakingFB,
            f => this.clamp(f.ponyoScore || 0, 0, 100),
            f => f.createdAt,
            100,
            6,
            2
        );

        // Writing uses direct Ponyo score (0-100).
        const writingFB = recentFeedbacks.filter(f => f.type === 'writing');
        const writingData = this.evaluateSkill(
            writingFB,
            f => this.clamp(f.ponyoScore || 0, 0, 100),
            f => f.createdAt,
            100,
            6,
            2
        );

        // SRS skill = retention level + due discipline + review coverage.
        const srsVocabs = allVocabs.filter(v => v.isMastered || (v.practiceCount || 0) > 0);
        let srsData = { score: 0, consistency: 0, confidence: 0 };

        if (srsVocabs.length > 0) {
            const levelScores = srsVocabs.map(v => this.clamp(v.memoryLevel || 0, 0, 5) * 20);
            const levelMean = this.calcMean(levelScores);
            const levelStd = this.calcStdDev(levelScores);

            const dueCount = srsVocabs.filter(v => v.nextReviewDate && new Date(v.nextReviewDate) <= now).length;
            const dueRatio = dueCount / srsVocabs.length;
            const dueDisciplineScore = (1 - this.clamp(dueRatio, 0, 1)) * 100;

            const reviewedRecentlyCount = srsVocabs.filter(v => {
                if (!v.lastReviewDate) return false;
                return new Date(v.lastReviewDate) >= fourteenDaysAgo;
            }).length;
            const reviewCoverage = reviewedRecentlyCount / srsVocabs.length;
            const reviewCoverageScore = this.clamp(reviewCoverage, 0, 1) * 100;

            const srsScore =
                levelMean * 0.6 +
                dueDisciplineScore * 0.25 +
                reviewCoverageScore * 0.15;

            const srsConsistency = this.clamp(1 - (levelStd / 100), 0, 1);
            const srsConfidence = this.clamp(
                Math.min(1, srsVocabs.length / 20) * 0.6 +
                Math.min(1, reviewedRecentlyCount / 10) * 0.4,
                0,
                1
            );

            srsData = {
                score: this.clamp(srsScore, 0, 100),
                consistency: srsConsistency,
                confidence: srsConfidence
            };
        }

        // Combine into node list
        const skills = [
            { id: 'vocab', name: 'Từ vựng', type: 'reading', ...vocabData },
            { id: 'speaking', name: 'Giao tiếp', type: 'speaking', ...speakingData },
            { id: 'writing', name: 'Viết', type: 'writing', ...writingData },
            { id: 'srs', name: 'Ôn tập', type: 'reading', ...srsData }
        ];

        // Overall averages
        const avgConsistency = this.calcMean(skills.map(s => s.consistency));
        const avgConfidence = this.calcMean(skills.map(s => s.confidence));

        // Fetch Snapshots for Trend
        const snapshots = await this.skillSnapshotRepository.find({
            where: { userId },
            order: { createdAt: 'DESC' },
            take: 8
        });

        // Trend uses real 2-window progress (28d split) + historical snapshots.
        const recentWindow = this.calculateWindowPerformance(recentFeedbacks, recentGames);
        const previousWindow = this.calculateWindowPerformance(previousFeedbacks, previousGames);
        const hasRecentWindowData = (recentFeedbacks.length + recentGames.length) > 0;
        const hasPreviousWindowData = (previousFeedbacks.length + previousGames.length) > 0;

        const windowTrend = (hasRecentWindowData && hasPreviousWindowData)
            ? this.clamp((recentWindow - previousWindow) / 100, -1, 1)
            : 0;
        const snapshotTrend = this.calculateSnapshotTrend(snapshots);

        let trend = 0;
        if (hasRecentWindowData && hasPreviousWindowData) {
            const snapshotWeight = snapshots.length >= 3 ? 0.35 : 0.15;
            trend = windowTrend * (1 - snapshotWeight) + snapshotTrend * snapshotWeight;
        } else {
            trend = snapshotTrend;
        }

        // Clean noise
        if (Math.abs(trend) < 0.02) {
            trend = 0;
        }

        const meetsDataVolumeRequirements =
            totalLearningActivities >= this.delayGuardConfig.minTotalLearningActivities &&
            completedPracticeLessons >= this.delayGuardConfig.minCompletedPracticeLessons &&
            srsHistoryItems >= this.delayGuardConfig.minSrsHistoryItems &&
            practiceSessions >= this.delayGuardConfig.minPracticeSessions;

        const isTrendStable =
            snapshots.length >= this.delayGuardConfig.minSnapshotsForStableTrend &&
            avgConsistency >= this.delayGuardConfig.minAvgConsistencyForStableTrend &&
            avgConfidence >= this.delayGuardConfig.minAvgConfidenceForStableTrend &&
            (hasRecentWindowData || hasPreviousWindowData);

        const canEstimateDelay = meetsDataVolumeRequirements && isTrendStable;

        // Sort skills by score
        skills.sort((a, b) => b.score - a.score);
        const strongest = skills[0];
        const weakest = skills[skills.length - 1];

        // Generate Analysis Object
        const analysis = {
            nodes: skills,
            strongest: {
                id: strongest.id,
                name: strongest.name,
                score: Math.round(strongest.score),
                detail: `Điểm năng lực lõi đạt ${Math.round(strongest.score)}/100`
            },
            weakest: {
                id: weakest.id,
                name: weakest.name,
                score: Math.round(weakest.score),
                detail: `Điểm năng lực lõi chỉ đạt ${Math.round(weakest.score)}/100`
            },
            trend,
            avgConsistency,
            avgConfidence,
            insight: '',
            bottleneckCause: '',
            delayGuard: {
                canEstimateDelay,
                fallbackMessage: this.delayGuardFallbackMessage,
                checks: {
                    totalLearningActivities,
                    completedPracticeLessons,
                    srsHistoryItems,
                    practiceSessions,
                    snapshots: snapshots.length,
                    avgConsistency: Number(avgConsistency.toFixed(3)),
                    avgConfidence: Number(avgConfidence.toFixed(3)),
                    hasRecentWindowData,
                    hasPreviousWindowData,
                },
                thresholds: this.delayGuardConfig
            },
            actionLink: weakest.id === 'vocab' ? '/vocabularies' : weakest.id === 'srs' ? '/srs-review' : '/practice',
            actionText: `Luyện ${weakest.name} ngay để kéo điểm trung bình`
        };

        // Negative/Positive Insight Rules
        if (avgConfidence < 0.4) {
            analysis.insight = "Ponyo cần thu thập thêm dữ liệu để đánh giá chính xác năng lực thực tế của bạn.";
            analysis.bottleneckCause = "Dữ liệu quá ít để phân tích đứt gãy.";
        } else if (trend < 0) {
            analysis.insight = "Đang có dấu hiệu chững lại và đi xuống. Hãy quay lại nhịp học đều đặn nhé!";
            if (weakest.consistency < 0.5) analysis.bottleneckCause = `Phong độ ${weakest.name} rất thất thường, kéo tụt biểu đồ chung.`;
            else analysis.bottleneckCause = `${weakest.name} đang bị lãng quên lâu nhất.`;
        } else if (trend === 0 && avgConsistency > 0.7) {
            if (avgConfidence > 0.6) {
                analysis.insight = "Đang duy trì tốt phong độ ổn định. Chuẩn bị bứt phá lên tầm cao mới nhé!";
                analysis.bottleneckCause = "Không có điểm nghẽn lớn, nhưng có thể bứt phá hơn bằng cách tập trung: " + weakest.name;
            } else {
                analysis.insight = "Đang duy trì nhưng tiến bộ chậm. Cần tăng tốc độ luyện tập hơn nữa.";
                analysis.bottleneckCause = "Độ phủ bài tập luyện chưa nhiều.";
            }
        } else if (avgConsistency < 0.5) {
            analysis.insight = "Hiệu suất chưa ổn định. Có những ngày bạn làm rất tốt nhưng cũng có ngày giảm sút mạnh.";
            analysis.bottleneckCause = `Cần duy trì đều đặn ở môn ${weakest.name} để ổn định biểu đồ.`;
        } else {
            // Default positive insight based on strongest
            analysis.insight = `${strongest.name} đang giúp tổng điểm của bạn được kéo lên nhanh chóng.`;
            analysis.bottleneckCause = `${weakest.name} kìm hãm: Yêu cầu luyện tập thêm để cân bằng.`;
        }

        // Save a snapshot optionally (for prod you might run a cronjob, but we can do it daily on dashboard load)
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const existingSnapshot = snapshots.find(s => s.createdAt.getTime() >= startOfDay.getTime());
        if (!existingSnapshot) {
            const newSnapshot = this.skillSnapshotRepository.create({
                userId,
                vocabScore: vocabData.score,
                speakingScore: speakingData.score,
                writingScore: writingData.score,
                srsScore: srsData.score,
                confidence: avgConfidence,
                trend: trend,
            });
            await this.skillSnapshotRepository.save(newSnapshot);
        }

        return analysis;
    }

    async getStats(userId: number, tzOffsetMinutes = 0) {
        // Get all user's vocabularies directly (consistent with Vocabularies Service)
        const allVocabs = await this.vocabRepository.find({
            where: { vocabularySet: { userId } }
        });

        // Combine into node list
        const skillAnalysis = await this.processSkillAnalysis(userId, allVocabs);

        const totalWords = allVocabs.length;
        const masteredWords = allVocabs.filter(v => v.isMastered).length;
        const progressPercent = totalWords > 0 ? Math.round((masteredWords / totalWords) * 100) : 0;

        // Calculate due words (SRS logic) -> ONLY MASTERED WORDS
        const now = new Date();
        const dayWindow = this.getDayWindow(tzOffsetMinutes);
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);

        const wordsDue = allVocabs.filter(v => {
            if (!v.isMastered || !v.nextReviewDate) return false;
            return new Date(v.nextReviewDate) <= now;
        }).length;

        const tomorrowDue = allVocabs.filter(v => {
            if (!v.isMastered || !v.nextReviewDate) return false;
            const reviewDate = new Date(v.nextReviewDate);
            return reviewDate > now && reviewDate < tomorrow;
        }).length;

        // Get user streak info
        const user = await this.userRepository.findOne({ where: { id: userId } });

        let effectiveStreak = user?.currentStreak || 0;
        const todayKey = dayWindow.dayKey;
        const lastStudyKey = user?.lastStudyDate
            ? this.toDayKeyWithOffset(new Date(user.lastStudyDate), dayWindow.offsetMinutes)
            : null;

        if (lastStudyKey) {
            const diffDays = this.diffDayKeys(todayKey, lastStudyKey);
            // If last active was more than 1 day ago (yesterday), streak is broken (visually 0 until they practice).
            if (diffDays > 1) {
                effectiveStreak = 0;
            }
        }

        const hasPracticedToday = lastStudyKey === todayKey;

        // Count mastered words that are due for review (need warning)
        const masteredDueWords = allVocabs.filter(v => {
            if (!v.nextReviewDate) return false;
            return v.isMastered && new Date(v.nextReviewDate) <= now;
        }).length;

        // --- AI Coach Progress Stats ---
        const startOfDay = dayWindow.startOfDay;
        const endOfDay = dayWindow.endOfDay;

        // Calculate words added today
        const wordsToday = allVocabs.filter(v => {
            const created = new Date(v.createdAt);
            return created >= startOfDay && created <= endOfDay;
        }).length;

        // Calculate SRS reviewed today (assuming lastReviewDate is updated upon SRS check)
        const srsToday = allVocabs.filter(v => {
            if (!v.lastReviewDate) return false;
            const reviewed = new Date(v.lastReviewDate);
            return reviewed >= startOfDay && reviewed <= endOfDay;
        }).length;

        // Calculate speaking and writing tasks done today
        const todayFeedbacks = await this.feedbackRepository.find({
            where: {
                userId,
                createdAt: Between(startOfDay, endOfDay)
            }
        });
        const speakingToday = todayFeedbacks.filter(f => f.type === 'speaking').length;
        const writingToday = todayFeedbacks.filter(f => f.type === 'writing').length;

        return {
            totalWords,
            masteredWords,
            progressPercent,
            wordsDue,
            masteredDueWords,
            currentStreak: effectiveStreak,
            hasPracticedToday,
            totalXP: user?.totalXP || 0,
            tomorrowDue,
            wordsToday,
            srsToday,
            speakingToday,
            writingToday,
            skillAnalysis,
            dayKey: dayWindow.dayKey,
            dailyResetAt: dayWindow.nextResetAt.toISOString(),
        };
    }
}
