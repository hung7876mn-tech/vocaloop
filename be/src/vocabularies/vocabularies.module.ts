import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { VocabularySet } from '../vocabulary-sets/vocabulary-set.entity';
import { Vocabulary } from './vocabulary.entity';
import { VocabulariesService } from './vocabularies.service';
import { VocabulariesController } from './vocabularies.controller';
import { LearningPathController } from './learning-path.controller';
import { LearningPathService } from './learning-path.service';
import { MegaLLMService } from './megallm.service';
import { UsersModule } from '../users/users.module';
import { RankedModule } from '../ranked/ranked.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Vocabulary, User, VocabularySet]),
        UsersModule,
        RankedModule
    ],
    providers: [VocabulariesService, LearningPathService, MegaLLMService],
    controllers: [VocabulariesController, LearningPathController],
    exports: [VocabulariesService, MegaLLMService],
})
export class VocabulariesModule { }
