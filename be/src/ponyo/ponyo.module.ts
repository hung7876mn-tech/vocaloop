import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PonyoController } from './ponyo.controller';
import { PonyoService } from './ponyo.service';
import { VocabulariesModule } from '../vocabularies/vocabularies.module';
import { PonyoFeedback } from './ponyo-feedback.entity';
import { DailyCoach } from './daily-coach.entity';

@Module({
    imports: [TypeOrmModule.forFeature([PonyoFeedback, DailyCoach]), VocabulariesModule],
    controllers: [PonyoController],
    providers: [PonyoService],
})
export class PonyoModule { }
