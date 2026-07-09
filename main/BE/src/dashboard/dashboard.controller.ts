import { Controller, Get, UseGuards, Request, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
    constructor(private readonly dashboardService: DashboardService) { }

    @Get('stats')
    getStats(
        @Request() req,
        @Query('tzOffsetMinutes') tzOffsetMinutes?: string,
    ) {
        const parsedOffset = Number.parseInt(tzOffsetMinutes ?? '', 10);
        const safeOffset = Number.isFinite(parsedOffset) ? parsedOffset : 0;
        return this.dashboardService.getStats(req.user.userId, safeOffset);
    }
}
