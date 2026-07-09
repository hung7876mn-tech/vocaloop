import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { CollaborativeService } from './collaborative.service';

@WebSocketGateway({
  cors: {
    origin: process.env.NODE_ENV === 'production'
      ? (process.env.CORS_ORIGIN || 'https://vocabloap.vercel.app').split(',')
      : ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
  },
  namespace: 'collaborative',
})
export class CollaborativeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(CollaborativeGateway.name);
  private userSocketMap: Map<number, string> = new Map(); // userId -> socketId
  private waitingQueue: Array<{ userId: number; level: string; socketId: string }> = [];

  constructor(private readonly collaborativeService: CollaborativeService) {}

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  async handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    
    // Remove from queue if waiting
    const queueIndex = this.waitingQueue.findIndex(q => q.socketId === client.id);
    if (queueIndex !== -1) {
      this.waitingQueue.splice(queueIndex, 1);
    }

    // Find user and remove from map
    for (const [userId, socketId] of this.userSocketMap.entries()) {
      if (socketId === client.id) {
        this.userSocketMap.delete(userId);
        this.logger.log(`User ${userId} disconnected`);
        break;
      }
    }
  }

  /**
   * Find match for user
   */
  @SubscribeMessage('find_match')
  async handleFindMatch(
    @MessageBody() data: { userId: number; level: string },
    @ConnectedSocket() client: Socket,
  ) {
    const { userId, level } = data;
    
    this.userSocketMap.set(userId, client.id);
    client.join(`user_${userId}`);

    this.logger.log(`User ${userId} looking for match with level: ${level}`);

    // Add to queue
    const queueEntry = { userId, level, socketId: client.id };
    const existingIndex = this.waitingQueue.findIndex(q => q.userId === userId);
    if (existingIndex === -1) {
      this.waitingQueue.push(queueEntry);
    }

    // Try to find match
    const levelOrder = ['Beginner', 'Intermediate', 'Advanced'];
    const userLevelIdx = levelOrder.indexOf(level);

    const opponentIndex = this.waitingQueue.findIndex(q => {
      if (q.userId === userId) return false;
      const qLevelIdx = levelOrder.indexOf(q.level);
      return Math.abs(userLevelIdx - qLevelIdx) <= 1;
    });

    if (opponentIndex !== -1) {
      const opponent = this.waitingQueue[opponentIndex];
      this.waitingQueue.splice(opponentIndex, 1);
      this.waitingQueue.splice(this.waitingQueue.findIndex(q => q.userId === userId), 1);

      // Create session
      const session = await this.collaborativeService.createSessionWithCode(
        userId,
        opponent.userId,
        level,
        opponent.level,
      );

      const opponentUser = await this.collaborativeService.getUserById(opponent.userId);

      // Notify both players
      this.server.to(`user_${userId}`).emit('match_found', {
        sessionId: session.id,
        roomCode: session.roomCode,
        opponent: {
          userId: opponent.userId,
          username: opponentUser?.username,
          level: opponent.level,
        },
        youArePlayer: 'A',
      });

      // Look up current user's username for Player B
      const currentUser = await this.collaborativeService.getUserById(userId);
      this.server.to(`user_${opponent.userId}`).emit('match_found', {
        sessionId: session.id,
        roomCode: session.roomCode,
        opponent: {
          userId,
          username: currentUser?.username || `User ${userId}`,
          level,
        },
        youArePlayer: 'B',
      });

      this.logger.log(`Match found: User ${userId} vs User ${opponent.userId}`);

      // Start game after 3 seconds countdown
      setTimeout(async () => {
        try {
          await this.collaborativeService.startSession(session.id);
          
          // Generate questions for both players
          const questionsA = await this.collaborativeService.generateQuestionsForPlayer(
            session.id,
            userId,
            level,
            10,
          );
          const questionsB = await this.collaborativeService.generateQuestionsForPlayer(
            session.id,
            opponent.userId,
            opponent.level,
            10,
          );

          this.server.to(`user_${userId}`).emit('game_start', {
            sessionId: session.id,
            questions: questionsA,
            opponentLevel: opponent.level,
          });

          this.server.to(`user_${opponent.userId}`).emit('game_start', {
            sessionId: session.id,
            questions: questionsB,
            opponentLevel: level,
          });

          this.logger.log(`Game started: Session ${session.id}`);
        } catch (error) {
          this.logger.error(`Failed to start game session ${session.id}: ${error.message}`);
        }
      }, 3000);
    } else {
      // No match found, send waiting status
      this.server.to(client.id).emit('waiting_for_match', {
        position: this.waitingQueue.length,
        estimatedTime: this.waitingQueue.length * 30, // seconds
      });
    }
  }

  /**
   * Submit answer
   */
  @SubscribeMessage('submit_answer')
  async handleSubmitAnswer(
    @MessageBody() data: { sessionId: number; questionId: number; answer: string; playerId: number },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const result = await this.collaborativeService.submitAnswer(
        data.sessionId,
        data.playerId,
        data.questionId,
        data.answer,
      );

      // Send result to player
      this.server.to(client.id).emit('answer_result', {
        questionId: data.questionId,
        correct: result.correct,
        progress: result.progress,
      });

      // Notify opponent of progress update
      const session = await this.collaborativeService.getSessionById(data.sessionId);
      const opponentId = session.playerAId === data.playerId ? session.playerBId : session.playerAId;
      
      this.server.to(`user_${opponentId}`).emit('opponent_progress', {
        progress: data.playerId === session.playerAId ? session.playerAProgress : session.playerBProgress,
        playerId: data.playerId,
      });

      // Check if both completed → send both_completed (wait for merge)
      if (result.progress === 100 && 
          ((data.playerId === session.playerAId && session.playerBProgress === 100) ||
           (data.playerId === session.playerBId && session.playerAProgress === 100))) {
        this.server.to(`user_${session.playerAId}`).emit('both_completed', {
          sessionId: data.sessionId,
        });
        this.server.to(`user_${session.playerBId}`).emit('both_completed', {
          sessionId: data.sessionId,
        });
        this.logger.log(`Both players completed session ${data.sessionId}, waiting for merge`);
      }
    } catch (error) {
      this.logger.error(`Error submitting answer: ${error.message}`);
      this.server.to(client.id).emit('error', { message: error.message });
    }
  }

  /**
   * Merge puzzle pieces and finalize game
   */
  @SubscribeMessage('merge_puzzle')
  async handleMergePuzzle(
    @MessageBody() data: { sessionId: number; playerId: number },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      await this.handleGameComplete(data.sessionId);
    } catch (error) {
      this.logger.error(`Error merging puzzle: ${error.message}`);
      this.server.to(client.id).emit('error', { message: error.message });
    }
  }

  /**
   * Send chat message
   */
  @SubscribeMessage('chat_message')
  async handleChatMessage(
    @MessageBody() data: { sessionId: number; senderId: number; message: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const chat = await this.collaborativeService.sendChatMessage(
        data.sessionId,
        data.senderId,
        data.message,
      );

      const session = await this.collaborativeService.getSessionById(data.sessionId);
      const receiverId = session.playerAId === data.senderId ? session.playerBId : session.playerAId;

      this.server.to(`user_${receiverId}`).emit('receive_chat', {
        senderId: data.senderId,
        message: data.message,
        timestamp: chat.createdAt,
      });
    } catch (error) {
      this.logger.error(`Error sending chat: ${error.message}`);
    }
  }

  /**
   * Player abandons game
   */
  @SubscribeMessage('abandon_game')
  async handleAbandon(
    @MessageBody() data: { sessionId: number; playerId: number },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const session = await this.collaborativeService.getSessionById(data.sessionId);
      const opponentId = session.playerAId === data.playerId ? session.playerBId : session.playerAId;

      this.server.to(`user_${opponentId}`).emit('opponent_abandoned', {
        sessionId: data.sessionId,
        message: 'Opponent has left the game',
      });

      // Offer to find new match or end game
      this.server.to(client.id).emit('abandon_confirm', {
        sessionId: data.sessionId,
        canFindNewMatch: true,
      });
    } catch (error) {
      this.logger.error(`Error abandoning game: ${error.message}`);
    }
  }

  /**
   * Complete game and award coins
   */
  private async handleGameComplete(sessionId: number) {
    try {
      const rewards = await this.collaborativeService.completeSession(sessionId);
      const session = await this.collaborativeService.getSessionById(sessionId);

      // Notify both players
      this.server.to(`user_${session.playerAId}`).emit('game_complete', {
        coinsEarned: rewards.playerACoins,
        opponentCoins: rewards.playerBCoins,
        yourProgress: session.playerAProgress,
        opponentProgress: session.playerBProgress,
        sessionId,
      });

      this.server.to(`user_${session.playerBId}`).emit('game_complete', {
        coinsEarned: rewards.playerBCoins,
        opponentCoins: rewards.playerACoins,
        yourProgress: session.playerBProgress,
        opponentProgress: session.playerAProgress,
        sessionId,
      });

      this.logger.log(`Game completed: Session ${sessionId}. A: ${rewards.playerACoins} coins, B: ${rewards.playerBCoins} coins`);
    } catch (error) {
      this.logger.error(`Error completing game: ${error.message}`);
    }
  }

  /**
   * Send encouragement to opponent
   */
  @SubscribeMessage('send_encouragement')
  async handleSendEncouragement(
    @MessageBody() data: { sessionId: number; playerId: number },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const session = await this.collaborativeService.getSessionById(data.sessionId);
      const receiverId = session.playerAId === data.playerId ? session.playerBId : session.playerAId;
      this.server.to(`user_${receiverId}`).emit('encouragement_received', {
        from: data.playerId,
      });
    } catch (error) {
      this.logger.error(`Error sending encouragement: ${error.message}`);
    }
  }

  /**
   * Send hint to opponent
   */
  @SubscribeMessage('send_hint')
  async handleSendHint(
    @MessageBody() data: { sessionId: number; playerId: number; hint: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const session = await this.collaborativeService.getSessionById(data.sessionId);
      const receiverId = session.playerAId === data.playerId ? session.playerBId : session.playerAId;
      this.server.to(`user_${receiverId}`).emit('hint_received', {
        from: data.playerId,
        hint: data.hint,
      });
    } catch (error) {
      this.logger.error(`Error sending hint: ${error.message}`);
    }
  }

  /**
   * Request help (sends a signal to opponent)
   */
  @SubscribeMessage('request_help')
  async handleRequestHelp(
    @MessageBody() data: { sessionId: number; playerId: number },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const session = await this.collaborativeService.getSessionById(data.sessionId);
      const receiverId = session.playerAId === data.playerId ? session.playerBId : session.playerAId;
      this.server.to(`user_${receiverId}`).emit('help_requested', {
        from: data.playerId,
      });
    } catch (error) {
      this.logger.error(`Error requesting help: ${error.message}`);
    }
  }

  /**
   * Cancel matchmaking
   */
  @SubscribeMessage('cancel_match')
  handleCancelMatch(
    @MessageBody() data: { userId: number },
    @ConnectedSocket() client: Socket,
  ) {
    const queueIndex = this.waitingQueue.findIndex(q => q.userId === data.userId);
    if (queueIndex !== -1) {
      this.waitingQueue.splice(queueIndex, 1);
      this.server.to(client.id).emit('match_cancelled');
      this.logger.log(`User ${data.userId} cancelled matchmaking`);
    }
  }
}
