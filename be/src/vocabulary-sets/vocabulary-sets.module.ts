import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VocabularySetsService } from './vocabulary-sets.service';
import { VocabularySetsController } from './vocabulary-sets.controller';
import { VocabularySet } from './vocabulary-set.entity';
import { Vocabulary } from '../vocabularies/vocabulary.entity';

@Module({
    imports: [TypeOrmModule.forFeature([VocabularySet, Vocabulary])],
    providers: [VocabularySetsService],
    controllers: [VocabularySetsController],
    exports: [VocabularySetsService],
})
export class VocabularySetsModule { }
