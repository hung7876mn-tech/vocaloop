import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GameLobbyService } from './game-lobby.service';
import { Logger } from '@nestjs/common';
import { CollaborativeService } from '../collaborative/collaborative.service';
import { UsersService } from '../users/users.service';

@WebSocketGateway({
    cors: {
        origin: '*',
        credentials: true,
    },
})
export class GameLobbyGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    private logger = new Logger('GameLobbyGateway');
    private userSocketMap = new Map<number, string>(); // userId -> socketId

    constructor(
    private gameLobbyService: GameLobbyService,
    private collaborativeService: CollaborativeService,
    private usersService: UsersService,
  ) { }

    handleConnection(client: Socket) {
        this.logger.log(`Client connected: ${client.id}`);
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`Client disconnected: ${client.id}`);
        // Remove from userSocketMap
        for (const [userId, socketId] of this.userSocketMap.entries()) {
            if (socketId === client.id) {
                this.userSocketMap.delete(userId);
                break;
            }
        }
    }

    /**
     * Register user socket connection
     */
    @SubscribeMessage('register_user')
    handleRegisterUser(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { userId: number },
    ) {
        this.userSocketMap.set(data.userId, client.id);
        this.logger.log(`User ${data.userId} registered with socket ${client.id}`);
        return { event: 'user_registered', data: { success: true } };
    }

    /**
     * Create a new lobby
     */
    @SubscribeMessage('create_lobby')
    async handleCreateLobby(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { userId: number },
    ) {
        try {
            const lobby = await this.gameLobbyService.createLobby(data.userId, client.id);
            this.logger.log(`Lobby ${lobby.id} created by user ${data.userId}`);
            return { event: 'lobby_created', data: { lobby } };
        } catch (error) {
            this.logger.error('Error creating lobby:', error);
            return { event: 'error', data: { message: error.message } };
        }
    }

    /**
     * Invite friend to lobby
     */
    @SubscribeMessage('invite_friend')
    async handleInviteFriend(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { lobbyId: number; friendId: number },
    ) {
        try {
            const guestSocketId = this.userSocketMap.get(data.friendId);

            if (!guestSocketId) {
                return {
                    event: 'invite_error',
                    data: { message: 'Friend is not online' },
                };
            }

            const lobby = await this.gameLobbyService.inviteFriend(
                data.lobbyId,
                data.friendId,
                guestSocketId,
            );

            // Notify the invited friend
            this.server.to(guestSocketId).emit('lobby_invited', {
                lobbyId: lobby.id,
                hostId: lobby.hostId,
                gameType: lobby.gameType,
            });

            this.logger.log(`User ${data.friendId} invited to lobby ${lobby.id}`);

            return { event: 'invite_sent', data: { success: true } };
        } catch (error) {
            this.logger.error('Error inviting friend:', error);
            return { event: 'invite_error', data: { message: error.message } };
        }
    }

    /**
     * Accept lobby invitation
     */
    @SubscribeMessage('accept_invite')
    async handleAcceptInvite(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { lobbyId: number; userId: number },
    ) {
        try {
            const lobby = await this.gameLobbyService.acceptInvite(data.lobbyId, data.userId);

            // Notify the host
            this.server.to(lobby.hostSocketId).emit('invite_accepted', {
                lobbyId: lobby.id,
                guestId: lobby.guestId,
            });

            this.logger.log(`User ${data.userId} accepted lobby ${lobby.id}`);

            return { event: 'invite_accepted_response', data: { success: true, lobby } };
        } catch (error) {
            this.logger.error('Error accepting invite:', error);
            return { event: 'accept_error', data: { message: error.message } };
        }
    }

    /**
     * Reject lobby invitation
     */
    @SubscribeMessage('reject_invite')
    async handleRejectInvite(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { lobbyId: number; userId: number },
    ) {
        try {
            const lobby = await this.gameLobbyService.rejectInvite(data.lobbyId, data.userId);

            // Notify the host
            this.server.to(lobby.hostSocketId).emit('invite_rejected', {
                lobbyId: lobby.id,
                guestId: lobby.guestId,
            });

            this.logger.log(`User ${data.userId} rejected lobby ${lobby.id}`);

            return { event: 'invite_rejected_response', data: { success: true } };
        } catch (error) {
            this.logger.error('Error rejecting invite:', error);
            return { event: 'reject_error', data: { message: error.message } };
        }
    }

    /**
     * Cancel lobby
     */
    @SubscribeMessage('cancel_lobby')
    async handleCancelLobby(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { lobbyId: number; userId: number },
    ) {
        try {
            const lobby = await this.gameLobbyService.cancelLobby(data.lobbyId, data.userId);

            // Notify guest if exists
            if (lobby.guestSocketId) {
                this.server.to(lobby.guestSocketId).emit('lobby_cancelled', {
                    lobbyId: lobby.id,
                });
            }

            this.logger.log(`Lobby ${lobby.id} cancelled by user ${data.userId}`);

            return { event: 'lobby_cancelled_response', data: { success: true } };
        } catch (error) {
            this.logger.error('Error cancelling lobby:', error);
            return { event: 'cancel_error', data: { message: error.message } };
        }
    }

    /**
   * Start game
   */
  @SubscribeMessage('start_game')
  async handleStartGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { lobbyId: number },
  ) {
    try {
      const lobby = await this.gameLobbyService.startGame(data.lobbyId);

      // Get users
      const hostUser = await this.usersService.findOne(lobby.hostId);
      const guestUser = await this.usersService.findOne(lobby.guestId);

      if (!hostUser || !guestUser) {
        this.server.to(client.id).emit('error', { message: 'User not found' });
        return;
      }

      // Create collaborative session
      const session = await this.collaborativeService.createSessionWithCode(
        lobby.hostId,
        lobby.guestId,
        hostUser.learningLevel || 'Beginner',
        guestUser.learningLevel || 'Beginner',
      );

      // Notify both players
      this.server.to(lobby.hostSocketId).emit('game_started', { 
        lobbyId: lobby.id, 
        sessionId: session.id,
        roomCode: session.roomCode,
        opponent: {
          userId: guestUser.id,
          username: guestUser.username,
          level: guestUser.learningLevel || 'Beginner',
        },
        youArePlayer: 'A',
      });
      this.server.to(lobby.guestSocketId).emit('game_started', { 
        lobbyId: lobby.id, 
        sessionId: session.id,
        roomCode: session.roomCode,
        opponent: {
          userId: hostUser.id,
          username: hostUser.username,
          level: hostUser.learningLevel || 'Beginner',
        },
        youArePlayer: 'B',
      });

      // Start session and generate questions
      await this.collaborativeService.startSession(session.id);
      const questionsA = await this.collaborativeService.generateQuestionsForPlayer(
        session.id,
        lobby.hostId,
        hostUser.learningLevel || 'Beginner',
        10,
      );
      const questionsB = await this.collaborativeService.generateQuestionsForPlayer(
        session.id,
        lobby.guestId,
        guestUser.learningLevel || 'Beginner',
        10,
      );

      // Send game start events
      this.server.to(lobby.hostSocketId).emit('game_start', {
        sessionId: session.id,
        questions: questionsA,
        opponentLevel: guestUser.learningLevel || 'Beginner',
      });

      this.server.to(lobby.guestSocketId).emit('game_start', {
        sessionId: session.id,
        questions: questionsB,
        opponentLevel: hostUser.learningLevel || 'Beginner',
      });

      this.logger.log(`Game started for lobby ${lobby.id}, session ${session.id}`);

      return { event: 'game_started_response', data: { success: true, lobby } };
    } catch (error) {
      this.logger.error('Error starting game:', error);
      return { event: 'start_error', data: { message: error.message } };
    }
  }

    /**
     * Get user's socket ID
     */
    getUserSocketId(userId: number): string | undefined {
        return this.userSocketMap.get(userId);
    }
}
