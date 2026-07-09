import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { RankedService } from './ranked.service';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';

@Controller('ranked')
@UseGuards(AuthGuard('jwt'))
export class RankedController {
  constructor(private readonly rankedService: RankedService) {}

  @Get('me')
  getMe(@Req() req: Request & { user?: any }) {
    return this.rankedService.getMySnapshot(req.user.userId);
  }

  @Get('weekly')
  getWeekly(@Req() req: Request & { user?: any }) {
    return this.rankedService.getWeeklyLeaderboard(req.user.userId, 10);
  }
}

