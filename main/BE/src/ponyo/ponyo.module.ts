import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PonyoController } from './ponyo.controller';
import { PonyoService } from './ponyo.service';
import { MegaLLMService } from '../vocabularies/megallm.service';
import { PonyoFeedback } from './ponyo-feedback.entity';
import { DailyCoach } from './daily-coach.entity';

@Module({
    imports: [TypeOrmModule.forFeature([PonyoFeedback, DailyCoach])],
    controllers: [PonyoController],
    providers: [PonyoService, MegaLLMService],
})
export class PonyoModule { }
