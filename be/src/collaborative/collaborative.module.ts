import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TwinPuzzleSession } from './twin-puzzle-session.entity';
import { TwinPuzzleQuestion } from './twin-puzzle-question.entity';
import { TwinPuzzleChat } from './twin-puzzle-chat.entity';
import { Vocabulary } from '../vocabularies/vocabulary.entity';
import { VocabularySet } from '../vocabulary-sets/vocabulary-set.entity';
import { User } from '../users/user.entity';
import { CollaborativeService } from './collaborative.service';
import { CollaborativeController } from './collaborative.controller';
import { CollaborativeGateway } from './collaborative.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TwinPuzzleSession,
      TwinPuzzleQuestion,
      TwinPuzzleChat,
      Vocabulary,
      VocabularySet,
      User,
    ]),
  ],
  providers: [CollaborativeService, CollaborativeGateway],
  controllers: [CollaborativeController],
  exports: [CollaborativeService],
})
export class CollaborativeModule {}
