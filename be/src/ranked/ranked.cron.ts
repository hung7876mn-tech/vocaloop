import { Injectable, Logger } from '@nestjs/common';
import { Interval, Cron } from '@nestjs/schedule';
import { RankedService } from './ranked.service';

@Injectable()
export class RankedCron {
  private readonly logger = new Logger(RankedCron.name);

  constructor(private readonly rankedService: RankedService) {}

  // Bot auto-increase every 7 days (168h) – bots earn EXP based on their diligence
  @Interval(7 * 24 * 60 * 60 * 1000)
  async handleBotTick() {
    try {
      this.logger.log('Running 7-day bot tick update');
      await this.rankedService.botTickUpdate();
    } catch (e) {
      this.logger.error('Bot tick update failed', e);
    }
  }

  // Weekly reset Sunday 23:59 (server timezone)
  @Cron('59 23 * * 0')
  async handleWeeklyReset() {
    try {
      this.logger.log('Running weekly ranked reset');
      await this.rankedService.weeklyResetAndSnapshot();
    } catch (e) {
      this.logger.error('Weekly reset failed', e);
    }
  }
}

