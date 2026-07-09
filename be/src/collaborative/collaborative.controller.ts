import { Controller, Post, Get, Body, Param, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CollaborativeService } from './collaborative.service';

@Controller('collaborative')
@UseGuards(JwtAuthGuard)
export class CollaborativeController {
  constructor(private readonly collaborativeService: CollaborativeService) {}

  @Post('find-match')
  async findMatch(@Request() req, @Body() body: { level: string }) {
    return await this.collaborativeService.findMatch(req.user.userId, body.level);
  }

  @Post('session/:sessionId/start')
  async startSession(@Param('sessionId') sessionId: string) {
    return await this.collaborativeService.startSession(parseInt(sessionId));
  }

  @Post('submit-answer')
  async submitAnswer(@Body() body: { sessionId: number; questionId: number; answer: string; playerId: number }) {
    return await this.collaborativeService.submitAnswer(
      body.sessionId,
      body.playerId,
      body.questionId,
      body.answer,
    );
  }

  @Post('session/:sessionId/complete')
  async completeSession(@Param('sessionId') sessionId: string) {
    return await this.collaborativeService.completeSession(parseInt(sessionId));
  }

  @Post('chat')
  async sendChat(@Body() body: { sessionId: number; senderId: number; message: string }) {
    return await this.collaborativeService.sendChatMessage(body.sessionId, body.senderId, body.message);
  }

  @Get('session/:roomCode')
  async getSession(@Param('roomCode') roomCode: string) {
    return await this.collaborativeService.getSessionByCode(roomCode);
  }
}
