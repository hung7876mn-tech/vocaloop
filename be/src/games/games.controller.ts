import { Controller, Get, Post, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { GamesService } from './games.service';

@Controller('games')
@UseGuards(AuthGuard('jwt'))
export class GamesController {
    constructor(private readonly gamesService: GamesService) { }

    @Get('history/recent')
    async getRecentHistory(@Req() req) {
        const userId = req.user.userId;
        return this.gamesService.getRecentHistory(userId, 10);
    }

    @Post('complete')
    async completeGame(@Req() req, @Body() body: { gameType: string; correctCount: number; totalCount: number }) {
        const userId = req.user.userId;
        return this.gamesService.completeGame(userId, body.gameType, body.correctCount, body.totalCount);
    }

    @Get('stats')
    async getGameStats(@Req() req) {
        const userId = req.user.userId;
        return this.gamesService.getGameStats(userId);
    }

    @Get(':setId/flashcard')
    async getFlashcard(
        @Param('setId') setId: string,
        @Query('limit') limit: number,
        @Query('mastery') mastery: string,
        @Req() req
    ) {
        const userId = req.user.userId;
        return this.gamesService.getFlashcardData(userId, setId, limit, mastery);
    }

    @Get(':setId/matching')
    async getMatching(
        @Param('setId') setId: string,
        @Query('mastery') mastery: string,
        @Req() req
    ) {
        const userId = req.user.userId;
        return this.gamesService.getMatchingData(userId, setId, mastery);
    }
}

