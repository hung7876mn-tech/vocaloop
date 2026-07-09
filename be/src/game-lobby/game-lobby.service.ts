import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GameLobby } from './game-lobby.entity';
import { UsersService } from '../users/users.service';

@Injectable()
export class GameLobbyService {
    constructor(
        @InjectRepository(GameLobby)
        private gameLobbyRepository: Repository<GameLobby>,
        private usersService: UsersService,
    ) { }

    /**
     * Create a new game lobby
     */
    async createLobby(hostId: number, hostSocketId: string): Promise<GameLobby> {
        const lobby = this.gameLobbyRepository.create({
            hostId,
            hostSocketId,
            status: 'waiting',
            gameType: 'twin_puzzle',
        });

        return await this.gameLobbyRepository.save(lobby);
    }

    /**
     * Invite friend to lobby
     */
    async inviteFriend(lobbyId: number, guestId: number, guestSocketId: string): Promise<GameLobby> {
        const lobby = await this.gameLobbyRepository.findOne({
            where: { id: lobbyId, status: 'waiting' },
        });

        if (!lobby) {
            throw new NotFoundException('Lobby not found or already started');
        }

        if (lobby.hostId === guestId) {
            throw new BadRequestException('Cannot invite yourself');
        }

        lobby.guestId = guestId;
        lobby.guestSocketId = guestSocketId;
        lobby.status = 'invited';

        return await this.gameLobbyRepository.save(lobby);
    }

    /**
     * Accept lobby invitation
     */
    async acceptInvite(lobbyId: number, guestId: number): Promise<GameLobby> {
        const lobby = await this.gameLobbyRepository.findOne({
            where: { id: lobbyId, guestId, status: 'invited' },
        });

        if (!lobby) {
            throw new NotFoundException('Lobby invitation not found');
        }

        lobby.status = 'accepted';
        lobby.acceptedAt = new Date();

        return await this.gameLobbyRepository.save(lobby);
    }

    /**
     * Reject lobby invitation
     */
    async rejectInvite(lobbyId: number, guestId: number): Promise<GameLobby> {
        const lobby = await this.gameLobbyRepository.findOne({
            where: { id: lobbyId, guestId, status: 'invited' },
        });

        if (!lobby) {
            throw new NotFoundException('Lobby invitation not found');
        }

        lobby.status = 'rejected';

        return await this.gameLobbyRepository.save(lobby);
    }

    /**
     * Cancel lobby invitation
     */
    async cancelLobby(lobbyId: number, hostId: number): Promise<GameLobby> {
        const lobby = await this.gameLobbyRepository.findOne({
            where: { id: lobbyId, hostId },
        });

        if (!lobby) {
            throw new NotFoundException('Lobby not found');
        }

        lobby.status = 'cancelled';

        return await this.gameLobbyRepository.save(lobby);
    }

    /**
     * Start game (both players ready)
     */
    async startGame(lobbyId: number): Promise<GameLobby> {
        const lobby = await this.gameLobbyRepository.findOne({
            where: { id: lobbyId, status: 'accepted' },
        });

        if (!lobby) {
            throw new NotFoundException('Lobby not ready to start');
        }

        lobby.status = 'in_game';

        return await this.gameLobbyRepository.save(lobby);
    }

    /**
     * Get lobby by ID
     */
    async getLobby(lobbyId: number): Promise<GameLobby> {
        const lobby = await this.gameLobbyRepository.findOne({
            where: { id: lobbyId },
        });

        if (!lobby) {
            throw new NotFoundException('Lobby not found');
        }

        return lobby;
    }

    /**
     * Get active lobby by user ID (as host or guest)
     */
    async getActiveLobbyByUserId(userId: number): Promise<GameLobby | null> {
        return await this.gameLobbyRepository.findOne({
            where: [
                { hostId: userId, status: 'waiting' },
                { hostId: userId, status: 'invited' },
                { guestId: userId, status: 'invited' },
                { guestId: userId, status: 'accepted' },
            ],
            order: { createdAt: 'DESC' },
        });
    }

    /**
     * Update lobby game data
     */
    async updateGameData(lobbyId: number, gameData: any): Promise<GameLobby> {
        const lobby = await this.gameLobbyRepository.findOne({
            where: { id: lobbyId },
        });

        if (!lobby) {
            throw new NotFoundException('Lobby not found');
        }

        lobby.gameData = gameData;

        return await this.gameLobbyRepository.save(lobby);
    }
}
