import { Module } from '@nestjs/common';
import { GamesController } from './games.controller';
import { GamesService } from './games.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Vocabulary } from '../vocabularies/vocabulary.entity';
import { GameProgress } from './game-progress.entity';
import { GameHistory } from './game-history.entity';
import { User } from '../users/user.entity';
import { UsersModule } from '../users/users.module';
import { RankedModule } from '../ranked/ranked.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Vocabulary, GameProgress, GameHistory, User]),
        UsersModule,
        RankedModule,
    ],
    controllers: [GamesController],
    providers: [GamesService],
    exports: [GamesService],
})
export class GamesModule { }

