import { io } from 'socket.io-client';
import { API_BASE_URL } from './api';

const SOCKET_URL = API_BASE_URL || window.location.origin;

class GameLobbySocketService {
  constructor() {
    this.socket = null;
    this.listeners = {};
  }

  connect(userId) {
    if (this.socket?.connected) return;

    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
    });

    this.socket.on('connect', () => {
      console.log('[GameLobbySocket] Connected:', this.socket.id);
      if (userId) {
        this.registerUser(userId);
      }
    });

    this.socket.on('disconnect', () => {
      console.log('[GameLobbySocket] Disconnected');
    });

    this.socket.on('error', (error) => {
      console.error('[GameLobbySocket] Error:', error);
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
  registerUser(userId) {
    if (!this.socket) return;
    this.socket.emit('register_user', { userId });
  }

  createLobby(userId) {
    if (!this.socket) return;
    this.socket.emit('create_lobby', { userId });
  }

  inviteFriend(lobbyId, friendId) {
    if (!this.socket) return;
    this.socket.emit('invite_friend', { lobbyId, friendId });
  }

  acceptInvite(lobbyId, userId) {
    if (!this.socket) return;
    this.socket.emit('accept_invite', { lobbyId, userId });
  }

  rejectInvite(lobbyId, userId) {
    if (!this.socket) return;
    this.socket.emit('reject_invite', { lobbyId, userId });
  }

  cancelLobby(lobbyId, userId) {
    if (!this.socket) return;
    this.socket.emit('cancel_lobby', { lobbyId, userId });
  }

  startGame(lobbyId) {
    if (!this.socket) return;
    this.socket.emit('start_game', { lobbyId });
  }

  // Connection status
  isConnected() {
    return this.socket?.connected || false;
  }
}

export const gameLobbySocket = new GameLobbySocketService();
