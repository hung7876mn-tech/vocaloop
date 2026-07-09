import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { Vocabulary } from '../vocabularies/vocabulary.entity';
import { VocabularySet } from '../vocabulary-sets/vocabulary-set.entity';
import { User } from '../users/user.entity';
import { PonyoFeedback } from '../ponyo/ponyo-feedback.entity';
import { GameHistory } from '../games/game-history.entity';
import { SkillSnapshot } from '../users/skill-snapshot.entity';

@Module({
    imports: [TypeOrmModule.forFeature([Vocabulary, VocabularySet, User, PonyoFeedback, GameHistory, SkillSnapshot])],
    controllers: [DashboardController],
    providers: [DashboardService],
})
export class DashboardModule { }
