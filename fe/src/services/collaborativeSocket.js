import { io } from 'socket.io-client';
import { API_BASE_URL } from './api';

const SOCKET_URL = API_BASE_URL || window.location.origin;

class CollaborativeSocketService {
  constructor() {
    this.socket = null;
    this.listeners = {};
  }

  connect(userId) {
    if (this.socket?.connected) return;

    this.socket = io(`${SOCKET_URL}/collaborative`, {
      transports: ['websocket', 'polling'],
      query: { userId },
    });

    this.socket.on('connect', () => {
      console.log('[CollaborativeSocket] Connected:', this.socket.id);
    });

    this.socket.on('disconnect', () => {
      console.log('[CollaborativeSocket] Disconnected');
    });

    this.socket.on('error', (error) => {
      console.error('[CollaborativeSocket] Error:', error);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Event Listeners
  on(event, callback) {
    if (!this.socket) return;
    this.socket.on(event, callback);
  }

  off(event, callback) {
    if (!this.socket) return;
    this.socket.off(event, callback);
  }

  // Emit Events
  findMatch(userId, level) {
    if (!this.socket) return;
    this.socket.emit('find_match', { userId, level });
  }

  cancelMatch(userId) {
    if (!this.socket) return;
    this.socket.emit('cancel_match', { userId });
  }

  submitAnswer(sessionId, questionId, answer, playerId) {
    if (!this.socket) return;
    this.socket.emit('submit_answer', {
      sessionId,
      questionId,
      answer,
      playerId,
    });
  }

  sendChatMessage(sessionId, senderId, message) {
    if (!this.socket) return;
    this.socket.emit('chat_message', {
      sessionId,
      senderId,
      message,
    });
  }

  abandonGame(sessionId, playerId) {
    if (!this.socket) return;
    this.socket.emit('abandon_game', {
      sessionId,
      playerId,
    });
  }

  sendEncouragement(sessionId, playerId) {
    if (!this.socket) return;
    this.socket.emit('send_encouragement', { sessionId, playerId });
  }

  sendHint(sessionId, playerId, hint) {
    if (!this.socket) return;
    this.socket.emit('send_hint', { sessionId, playerId, hint });
  }

  requestHelp(sessionId, playerId) {
    if (!this.socket) return;
    this.socket.emit('request_help', { sessionId, playerId });
  }

  mergePuzzle(sessionId, playerId) {
    if (!this.socket) return;
    this.socket.emit('merge_puzzle', { sessionId, playerId });
  }

  // Connection status
  isConnected() {
    return this.socket?.connected || false;
  }
}

export const collaborativeSocket = new CollaborativeSocketService();
