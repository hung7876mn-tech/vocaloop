import { Body, Controller, Get, Post, Query, Request, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DailyCoach } from './daily-coach.entity';
import { PonyoFeedback } from './ponyo-feedback.entity';
import { PonyoService } from './ponyo.service';

type SpeechMetaPayload = {
    durationSec?: number;
    confidence?: number;
    audioBytes?: number;
    wordCount?: number;
    wpm?: number;
};

type ConversationTurnPayload = {
    userText: string;
    assistantText?: string;
    speechMeta?: SpeechMetaPayload;
};

@Controller('ponyo')
@UseGuards(JwtAuthGuard)
export class PonyoController {
    constructor(
        private readonly ponyoService: PonyoService,
        @InjectRepository(PonyoFeedback)
        private readonly feedbackRepo: Repository<PonyoFeedback>,
        @InjectRepository(DailyCoach)
        private readonly dailyCoachRepo: Repository<DailyCoach>,
    ) { }

    @Post('speaking/question')
    async getSpeakingQuestion(
        @Body() data: { examType?: string; partNumber?: number; vocabWords?: string[] },
    ) {
        return this.ponyoService.generateSpeakingQuestion(
            data.examType || 'IELTS',
            data.partNumber || 1,
            data.vocabWords || [],
        );
    }

    @Post('speaking/evaluate')
    async evaluateSpeaking(
        @Body() data: {
            question: string;
            answer?: string;
            examType?: string;
            mode?: 'voice' | 'text';
            transcript?: string;
            speechMeta?: SpeechMetaPayload;
        },
    ) {
        return this.ponyoService.evaluateSpeakingAnswer(
            data.question,
            data.answer || '',
            data.examType || 'IELTS',
            data.mode || 'text',
            data.transcript || '',
            data.speechMeta || {},
        );
    }

    @Post('conversation/chat')
    async conversationChat(
        @Body() data: {
            messages: { role: string; content: string }[];
            examType?: string;
            vocabWords?: string[];
            mode?: 'voice' | 'text';
        },
    ) {
        return this.ponyoService.conversationChat(
            data.messages || [],
            data.examType || '',
            data.vocabWords || [],
            data.mode || 'text',
        );
    }

    @Post('conversation/evaluate-session')
    async evaluateConversationSession(
        @Body() data: {
            mode?: 'voice' | 'text';
            examType?: string;
            turns?: ConversationTurnPayload[];
        },
    ) {
        return this.ponyoService.evaluateConversationSession(
            data.turns || [],
            data.examType || '',
            data.mode || 'text',
        );
    }

    @Post('writing/prompt')
    async getWritingPrompt(
        @Body() data: {
            type?: string;
            subType?: string;
            topic?: string;
            vocabWords?: string[];
        },
    ) {
        return this.ponyoService.generateWritingPrompt(
            data.type || 'Free Writing',
            data.subType || '',
            data.topic || '',
            data.vocabWords || [],
        );
    }

    @Post('writing/evaluate')
    async evaluateWriting(
        @Body() data: {
            prompt: string;
            essay: string;
            type?: string;
            vocabWords?: string[];
        },
    ) {
        return this.ponyoService.evaluateWriting(
            data.prompt,
            data.essay,
            data.type || '',
            data.vocabWords || [],
        );
    }

    @Post('story/chapter')
    async getStoryChapter(
        @Body() data: {
            chapterNumber?: number;
            previousSummary?: string;
            choice?: string;
            vocabWords?: { word: string; meaning: string }[];
        },
    ) {
        return this.ponyoService.generateStoryChapter(
            data.chapterNumber || 1,
            data.previousSummary || '',
            data.choice || '',
            data.vocabWords || [],
        );
    }

    @Get('coach/daily')
    async getDailyCoach(@Request() req) {
        const userId = req.user.userId;
        const today = new Date().toISOString().split('T')[0];

        const cached = await this.dailyCoachRepo.findOne({
            where: { userId, date: today },
        });
        if (cached) {
            return cached.coachData;
        }

        const recentFeedback = await this.feedbackRepo.find({
            where: { userId },
            order: { createdAt: 'DESC' },
            take: 5,
        });

        const recentScores = recentFeedback.map(f => f.ponyoScore).filter(Boolean);
        const level = recentFeedback[0]?.level || '';
        const vocabCount = 0;
        const coachData = await this.ponyoService.generateDailyCoach(recentScores, vocabCount, level);

        const entry = this.dailyCoachRepo.create({ userId, date: today, coachData });
        await this.dailyCoachRepo.save(entry).catch(err => {
            console.warn('DailyCoach save race:', err.message);
        });

        return coachData;
    }

    @Post('coach/weakness')
    async detectWeakness(
        @Body() data: { question: string; answer: string; type?: string },
    ) {
        return this.ponyoService.detectWeakness(
            data.question,
            data.answer,
            data.type || 'speaking',
        );
    }

    @Post('coach/progress')
    async getProgressStory(
        @Body() data: { feedbackHistory?: { ponyoScore: number; level: string; type: string; feedback: any }[] },
    ) {
        return this.ponyoService.generateProgressStory(data.feedbackHistory || []);
    }

    @Post('coach/roadmap')
    async getLearningRoadmap(
        @Body() data: { level?: string },
    ) {
        return this.ponyoService.generateLearningRoadmap(data.level || '');
    }

    @Post('coach/micro-feedback')
    async getMicroFeedback(
        @Body() data: { answer: string },
    ) {
        return this.ponyoService.generateMicroFeedback(data.answer);
    }

    @Post('feedback')
    async saveFeedback(
        @Request() req,
        @Body() data: {
            type: string;
            examType?: string;
            question: string;
            userAnswer: string;
            feedback: any;
            ponyoScore: number;
            level?: string;
        },
    ) {
        const entry = this.feedbackRepo.create({
            userId: req.user.userId,
            type: data.type,
            examType: data.examType || '',
            question: data.question,
            userAnswer: data.userAnswer,
            feedback: data.feedback,
            ponyoScore: data.ponyoScore,
            level: data.level || '',
        });
        return this.feedbackRepo.save(entry);
    }

    @Get('feedback')
    async getFeedbackHistory(
        @Request() req,
        @Query('type') type?: string,
    ) {
        const where: any = { userId: req.user.userId };
        if (type) where.type = type;
        return this.feedbackRepo.find({
            where,
            order: { createdAt: 'DESC' },
            take: 50,
        });
    }
}
