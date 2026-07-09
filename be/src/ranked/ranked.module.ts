import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RankedBot } from './ranked-bot.entity';
import { RankedWeeklyEntry } from './ranked-weekly-entry.entity';
import { RankedSessionEvent } from './ranked-session-event.entity';
import { RankedController } from './ranked.controller';
import { RankedService } from './ranked.service';
import { RankedCron } from './ranked.cron';
import { User } from '../users/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([RankedBot, RankedWeeklyEntry, RankedSessionEvent, User]),
  ],
  controllers: [RankedController],
  providers: [RankedService, RankedCron],
  exports: [RankedService],
})
export class RankedModule {}

