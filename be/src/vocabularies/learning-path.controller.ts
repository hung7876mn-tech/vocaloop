import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { LearningPathService } from './learning-path.service';
import { VocabulariesService } from './vocabularies.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('vocabularies/learning-path')
@UseGuards(JwtAuthGuard)
export class LearningPathController {
    constructor(
        private readonly learningPathService: LearningPathService,
        private readonly vocabulariesService: VocabulariesService
    ) { }

    /**
     * Generate vocabulary list from learning path card title
     */
    @Post('generate')
    async generateVocabulary(
        @Body() data: { title: string; count?: number }
    ) {
        const count = data.count || 100;
        return this.learningPathService.generateVocabularyFromTitle(data.title, count);
    }

    /**
     * Add selected words to user's vocabulary set
     */
    @Post('add-to-set')
    async addToSet(
        @Request() req,
        @Body() data: {
            words: Array<{
                word: string;
                phonetic: string;
                partOfSpeech: string;
                meaning: string;
                example: string;
                collocation?: string;
            }>;
            setId: number;
        }
    ) {
        const userId = req.user.userId;

        // Transform words to vocabulary format
        const vocabularies = data.words.map(word => ({
            word: word.word,
            pronunciation: word.phonetic || '',
            type: word.partOfSpeech || '',
            meaning: word.meaning,
            example: word.example || '',
            setId: data.setId,
            // Mark as new
            memoryLevel: 0,
            nextReviewDate: new Date(),
            isMastered: false
        }));

        // Bulk create vocabularies with ownership verification
        const created = await this.vocabulariesService.bulkCreateForUser(vocabularies, userId);

        return {
            success: true,
            count: created.length,
            message: `Đã thêm ${created.length} từ vựng vào bộ của bạn!`
        };
    }
}
