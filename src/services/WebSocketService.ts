import { Message, User, ChatGroup } from '../types/chat';

export interface WebSocketMessage {
  type: 'message' | 'typing' | 'online_status' | 'reaction' | 'user_joined' | 'user_left' | 'group_updated';
  data: any;
  timestamp: Date;
  chatId: string;
  userId: string;
}

export interface TypingIndicator {
  userId: string;
  username: string;
  isTyping: boolean;
  chatId: string;
}

export interface OnlineStatus {
  userId: string;
  isOnline: boolean;
  lastSeen?: Date;
}

export class WebSocketService {
  private static instance: WebSocketService;
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private listeners: Map<string, Set<Function>> = new Map();
  private isConnected = false;
  private heartbeatInterval: NodeJS.Timeout | null = null;

  private constructor() {}

  public static getInstance(): WebSocketService {
    if (!WebSocketService.instance) {
      WebSocketService.instance = new WebSocketService();
    }
    return WebSocketService.instance;
  }

  public connect(userId: string, token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // In a real app, this would connect to your WebSocket server
        // For now, we'll simulate the connection
        console.log(`Connecting to WebSocket for user: ${userId}`);
        
        // Simulate connection delay
        setTimeout(() => {
          this.isConnected = true;
          this.startHeartbeat();
          this.emit('connected', { userId, timestamp: new Date() });
          resolve();
        }, 1000);

        // Simulate connection errors occasionally
        if (Math.random() < 0.1) {
          setTimeout(() => {
            this.handleDisconnect();
            reject(new Error('Connection failed'));
          }, 500);
        }
      } catch (error) {
        reject(error);
      }
    });
  }

  public disconnect(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    
    this.isConnected = false;
    this.emit('disconnected', { timestamp: new Date() });
  }

  public sendMessage(message: Message, chatId: string): void {
    if (!this.isConnected) {
      console.warn('WebSocket not connected, message queued');
      return;
    }

    const wsMessage: WebSocketMessage = {
      type: 'message',
      data: message,
      timestamp: new Date(),
      chatId,
      userId: message.sender.id,
    };

    this.send(wsMessage);
  }

  public sendTypingIndicator(chatId: string, userId: string, username: string, isTyping: boolean): void {
    if (!this.isConnected) return;

    const typingData: TypingIndicator = {
      userId,
      username,
      isTyping,
      chatId,
    };

    const wsMessage: WebSocketMessage = {
      type: 'typing',
      data: typingData,
      timestamp: new Date(),
      chatId,
      userId,
    };

    this.send(wsMessage);
  }

  public sendReaction(messageId: string, emoji: string, userId: string, chatId: string): void {
    if (!this.isConnected) return;

    const wsMessage: WebSocketMessage = {
      type: 'reaction',
      data: { messageId, emoji, userId },
      timestamp: new Date(),
      chatId,
      userId,
    };

    this.send(wsMessage);
  }

  public updateOnlineStatus(userId: string, isOnline: boolean): void {
    if (!this.isConnected) return;

    const statusData: OnlineStatus = {
      userId,
      isOnline,
      lastSeen: isOnline ? undefined : new Date(),
    };

    const wsMessage: WebSocketMessage = {
      type: 'online_status',
      data: statusData,
      timestamp: new Date(),
      chatId: 'global',
      userId,
    };

    this.send(wsMessage);
  }

  public joinChat(chatId: string, userId: string): void {
    if (!this.isConnected) return;

    const wsMessage: WebSocketMessage = {
      type: 'user_joined',
      data: { chatId, userId },
      timestamp: new Date(),
      chatId,
      userId,
    };

    this.send(wsMessage);
  }

  public leaveChat(chatId: string, userId: string): void {
    if (!this.isConnected) return;

    const wsMessage: WebSocketMessage = {
      type: 'user_left',
      data: { chatId, userId },
      timestamp: new Date(),
      chatId,
      userId,
    };

    this.send(wsMessage);
  }

  public on(event: string, callback: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  public off(event: string, callback: Function): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(callback);
    }
  }

  private emit(event: string, data: any): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('Error in WebSocket event listener:', error);
        }
      });
    }
  }

  private send(message: WebSocketMessage): void {
    // In a real app, this would send via WebSocket
    console.log('Sending WebSocket message:', message);
    
    // Simulate receiving the message back (for testing)
    setTimeout(() => {
      this.handleIncomingMessage(message);
    }, 100);
  }

  private handleIncomingMessage(message: WebSocketMessage): void {
    switch (message.type) {
      case 'message':
        this.emit('new_message', message.data);
        break;
      case 'typing':
        this.emit('typing_indicator', message.data);
        break;
      case 'online_status':
        this.emit('online_status_update', message.data);
        break;
      case 'reaction':
        this.emit('reaction_update', message.data);
        break;
      case 'user_joined':
        this.emit('user_joined', message.data);
        break;
      case 'user_left':
        this.emit('user_left', message.data);
        break;
      case 'group_updated':
        this.emit('group_updated', message.data);
        break;
    }
  }

  private handleDisconnect(): void {
    this.isConnected = false;
    this.emit('disconnected', { timestamp: new Date() });
    
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      setTimeout(() => {
        console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
        // In a real app, this would attempt to reconnect
      }, this.reconnectDelay * this.reconnectAttempts);
    }
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected) {
        // Send heartbeat to keep connection alive
        console.log('WebSocket heartbeat');
      }
    }, 30000); // 30 seconds
  }

  public getConnectionStatus(): boolean {
    return this.isConnected;
  }
}

export default WebSocketService;
