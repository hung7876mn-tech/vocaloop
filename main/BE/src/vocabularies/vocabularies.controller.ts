import { Controller, Get, Post, Put, Delete, Patch, Body, Param, UseGuards, Query, Request, NotFoundException, ForbiddenException } from '@nestjs/common';
import { VocabulariesService } from './vocabularies.service';
import { MegaLLMService } from './megallm.service';
import { Vocabulary } from './vocabulary.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('vocabularies')
@UseGuards(JwtAuthGuard)
export class VocabulariesController {
    constructor(
        private readonly vocabService: VocabulariesService,
        private readonly megaLLMService: MegaLLMService,
    ) { }

    // IMPORTANT: Specific routes must come BEFORE dynamic routes like :id
    // Otherwise NestJS will match 'suggestions' as an id parameter

    @Get('suggestions')
    async getSuggestions(@Query('prefix') prefix: string) {
        return this.vocabService.getSuggestions(prefix);
    }

    @Get('all')
    findAll(@Request() req): Promise<Vocabulary[]> {
        return this.vocabService.findAllByUser(req.user.userId);
    }

    @Get('leaderboard')
    getLeaderboard(@Request() req) {
        return this.vocabService.getLeaderboard(req.user.userId);
    }

    @Get()
    findBySetId(@Query('setId') setId: number, @Request() req): Promise<Vocabulary[]> {
        return this.vocabService.findBySetIdForUser(setId, req.user.userId);
    }

    // Get filtered vocabularies for Practice page
    @Get('filtered')
    async getFiltered(
        @Request() req,
        @Query('setId') setId?: string,
        @Query('mastery') mastery?: string,
        @Query('order') order?: string,
        @Query('limit') limit?: string
    ) {
        return this.vocabService.getFilteredVocabularies(
            req.user.userId,
            setId,
            mastery,
            order,
            limit ? parseInt(limit) : undefined
        );
    }

    // Get filtered count for Practice page
    @Get('filtered/count')
    async getFilteredCount(
        @Request() req,
        @Query('setId') setId?: string,
        @Query('mastery') mastery?: string
    ) {
        const count = await this.vocabService.getFilteredCount(
            req.user.userId,
            setId,
            mastery
        );
        return { count };
    }

    // === SRS ENDPOINTS ===

    // Get SRS statistics (level distribution)
    @Get('srs/stats')
    async getSrsStats(
        @Request() req,
        @Query('setId') setId?: string
    ) {
        return this.vocabService.getSrsStats(req.user.userId, setId);
    }

    // Get SRS vocabulary list
    @Get('srs/list')
    async getSrsList(
        @Request() req,
        @Query('setId') setId?: string,
        @Query('level') level?: string,
        @Query('limit') limit?: string
    ) {
        return this.vocabService.getSrsList(
            req.user.userId,
            setId,
            level ? parseInt(level) : undefined,
            limit ? parseInt(limit) : undefined
        );
    }

    // Get due words for review
    @Get('srs/due-words')
    async getDueWords(
        @Request() req,
        @Query('setId') setId?: string,
        @Query('limit') limit?: string
    ) {
        return this.vocabService.getDueWords(
            req.user.userId,
            setId,
            limit ? parseInt(limit) : undefined
        );
    }

    // Submit SRS review results (ONLY way to update memory levels)
    @Post('srs/submit-review')
    async submitSrsReview(
        @Request() req,
        @Body() data: { results: { id: number; isCorrect: boolean }[] }
    ) {
        return this.vocabService.submitSrsReview(req.user.userId, data.results);
    }

    // Get words for early review (not yet due)
    @Get('srs/early-review-words')
    async getEarlyReviewWords(
        @Request() req,
        @Query('setId') setId?: string,
        @Query('limit') limit?: string
    ) {
        return this.vocabService.getEarlyReviewWords(
            req.user.userId,
            setId,
            limit ? parseInt(limit) : undefined
        );
    }

    // Submit early review results (special logic: no level increase on correct)
    @Post('srs/submit-early-review')
    async submitEarlyReview(
        @Request() req,
        @Body() data: { results: { id: number; isCorrect: boolean }[] }
    ) {
        return this.vocabService.submitEarlyReview(req.user.userId, data.results);
    }

    // One-time reset all vocab to Level 0
    @Post('srs/reset')
    async resetAllToLevel0(@Request() req) {
        return this.vocabService.resetAllToLevel0(req.user.userId);
    }

    // Dynamic route :id must come AFTER all specific routes
    @Get(':id')
    async findOne(@Param('id') id: number, @Request() req): Promise<Vocabulary> {
        const vocab = await this.vocabService.findOne(id);
        if (!vocab) throw new NotFoundException('Từ vựng không tồn tại');
        if (vocab.vocabularySet?.userId !== req.user.userId && req.user.role !== 'admin') {
            throw new ForbiddenException('Không có quyền truy cập');
        }
        return vocab;
    }

    @Post()
    create(@Body() data: Partial<Vocabulary>, @Request() req): Promise<Vocabulary> {
        return this.vocabService.createForUser(data, req.user.userId);
    }

    @Post('bulk')
    bulkCreate(@Body() data: Partial<Vocabulary>[], @Request() req): Promise<Vocabulary[]> {
        return this.vocabService.bulkCreateForUser(data, req.user.userId);
    }

    @Post('ai-process')
    async processWithAI(@Body() data: { word: string }) {
        return this.vocabService.processWordWithAI(data.word);
    }

    @Post('ai-generate-topic')
    async generateByTopic(@Body() data: { topic: string; count?: number }) {
        return this.megaLLMService.generateVocabularyByTopic(data.topic, data.count || 10);
    }

    @Post('ai-extract-reading')
    async extractFromReading(@Body() data: { text: string; highlightedWords: string[] }) {
        return this.megaLLMService.extractVocabularyFromText(data.text, data.highlightedWords);
    }

    @Patch(':id/toggle')
    async toggleMastered(@Param('id') id: number, @Request() req) {
        return this.vocabService.toggleMastered(id, req.user.userId);
    }

    @Put(':id')
    update(@Param('id') id: number, @Body() data: Partial<Vocabulary>, @Request() req): Promise<Vocabulary> {
        return this.vocabService.updateForUser(id, data, req.user.userId);
    }

    @Delete(':id')
    delete(@Param('id') id: number, @Request() req): Promise<void> {
        return this.vocabService.deleteForUser(id, req.user.userId);
    }

    @Post(':id/practice')
    async submitPracticeResult(
        @Param('id') id: number,
        @Body() data: { isCorrect: boolean },
        @Request() req
    ) {
        return this.vocabService.submitPracticeResultForUser(id, data.isCorrect, req.user.userId);
    }
}
