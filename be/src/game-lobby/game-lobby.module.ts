import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GameLobby } from './game-lobby.entity';
import { GameLobbyService } from './game-lobby.service';
import { GameLobbyGateway } from './game-lobby.gateway';
import { UsersModule } from '../users/users.module';
import { CollaborativeModule } from '../collaborative/collaborative.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([GameLobby]),
        UsersModule,
        CollaborativeModule,
    ],
    providers: [GameLobbyService, GameLobbyGateway],
    exports: [GameLobbyService],
})
export class GameLobbyModule { }
