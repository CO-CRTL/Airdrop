/**
 * Real-Time Service
 * WebSocket connections for live updates, streaming, and notifications
 */

export interface RealTimeEvent {
  type: 'post_created' | 'post_liked' | 'comment_added' | 'user_online' | 'live_stream_started' | 'notification';
  data: any;
  timestamp: Date;
  userId?: string;
}

export interface LiveStream {
  id: string;
  userId: string;
  username: string;
  title: string;
  description?: string;
  thumbnail?: string;
  viewers: number;
  isLive: boolean;
  startedAt: Date;
  streamUrl: string;
  chatEnabled: boolean;
}

export interface StreamChatMessage {
  id: string;
  streamId: string;
  userId: string;
  username: string;
  message: string;
  timestamp: Date;
  isModerator: boolean;
  isSubscriber: boolean;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'like' | 'comment' | 'follow' | 'mention' | 'live_stream' | 'trending';
  title: string;
  message: string;
  data?: any;
  read: boolean;
  timestamp: Date;
}

class RealTimeService {
  private static instance: RealTimeService;
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private isConnected = false;
  private eventListeners: Map<string, Function[]> = new Map();
  private liveStreams: Map<string, LiveStream> = new Map();
  private notifications: Map<string, Notification[]> = new Map();
  private onlineUsers: Set<string> = new Set();

  private constructor() {
    this.initializeWebSocket();
  }

  public static getInstance(): RealTimeService {
    if (!RealTimeService.instance) {
      RealTimeService.instance = new RealTimeService();
    }
    return RealTimeService.instance;
  }

  /**
   * Initialize WebSocket connection
   */
  private initializeWebSocket(): void {
    try {
      // In production, this would connect to your WebSocket server
      const wsUrl = process.env.REACT_APP_WS_URL || 'ws://localhost:8080/ws';
      
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        console.log('WebSocket connected');
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.emit('connection_status', { connected: true });
      };

      this.ws.onmessage = (event) => {
        try {
          const realTimeEvent: RealTimeEvent = JSON.parse(event.data);
          this.handleRealTimeEvent(realTimeEvent);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      this.ws.onclose = () => {
        console.log('WebSocket disconnected');
        this.isConnected = false;
        this.emit('connection_status', { connected: false });
        this.attemptReconnect();
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.emit('connection_error', error);
      };

    } catch (error) {
      console.error('Error initializing WebSocket:', error);
      this.attemptReconnect();
    }
  }

  /**
   * Attempt to reconnect WebSocket
   */
  private attemptReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      
      setTimeout(() => {
        console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
        this.initializeWebSocket();
      }, delay);
    }
  }

  /**
   * Handle real-time events
   */
  private handleRealTimeEvent(event: RealTimeEvent): void {
    switch (event.type) {
      case 'post_created':
        this.handlePostCreated(event.data);
        break;
      case 'post_liked':
        this.handlePostLiked(event.data);
        break;
      case 'comment_added':
        this.handleCommentAdded(event.data);
        break;
      case 'user_online':
        this.handleUserOnline(event.data);
        break;
      case 'live_stream_started':
        this.handleLiveStreamStarted(event.data);
        break;
      case 'notification':
        this.handleNotification(event.data);
        break;
      default:
        console.log('Unknown event type:', event.type);
    }
  }

  /**
   * Send real-time event
   */
  public sendEvent(type: string, data: any): void {
    if (this.isConnected && this.ws) {
      const event: RealTimeEvent = {
        type: type as any,
        data,
        timestamp: new Date()
      };
      
      this.ws.send(JSON.stringify(event));
    }
  }

  /**
   * Subscribe to real-time events
   */
  public subscribe(eventType: string, callback: Function): void {
    if (!this.eventListeners.has(eventType)) {
      this.eventListeners.set(eventType, []);
    }
    this.eventListeners.get(eventType)!.push(callback);
  }

  /**
   * Unsubscribe from real-time events
   */
  public unsubscribe(eventType: string, callback: Function): void {
    const listeners = this.eventListeners.get(eventType);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * Emit event to listeners
   */
  private emit(eventType: string, data: any): void {
    const listeners = this.eventListeners.get(eventType);
    if (listeners) {
      listeners.forEach(callback => callback(data));
    }
  }

  /**
   * Handle post created event
   */
  private handlePostCreated(data: any): void {
    this.emit('post_created', data);
  }

  /**
   * Handle post liked event
   */
  private handlePostLiked(data: any): void {
    this.emit('post_liked', data);
  }

  /**
   * Handle comment added event
   */
  private handleCommentAdded(data: any): void {
    this.emit('comment_added', data);
  }

  /**
   * Handle user online event
   */
  private handleUserOnline(data: any): void {
    this.onlineUsers.add(data.userId);
    this.emit('user_online', data);
  }

  /**
   * Handle live stream started event
   */
  private handleLiveStreamStarted(data: any): void {
    this.liveStreams.set(data.id, data);
    this.emit('live_stream_started', data);
  }

  /**
   * Handle notification event
   */
  private handleNotification(data: any): void {
    const userId = data.userId;
    if (!this.notifications.has(userId)) {
      this.notifications.set(userId, []);
    }
    
    this.notifications.get(userId)!.push(data);
    this.emit('notification', data);
  }

  /**
   * Start live stream
   */
  public async startLiveStream(streamData: {
    userId: string;
    username: string;
    title: string;
    description?: string;
    thumbnail?: string;
  }): Promise<LiveStream> {
    const stream: LiveStream = {
      id: `stream_${Date.now()}`,
      userId: streamData.userId,
      username: streamData.username,
      title: streamData.title,
      description: streamData.description,
      thumbnail: streamData.thumbnail,
      viewers: 0,
      isLive: true,
      startedAt: new Date(),
      streamUrl: `rtmp://stream.example.com/live/${streamData.userId}`,
      chatEnabled: true
    };

    this.liveStreams.set(stream.id, stream);
    this.sendEvent('live_stream_started', stream);
    
    return stream;
  }

  /**
   * End live stream
   */
  public async endLiveStream(streamId: string): Promise<void> {
    const stream = this.liveStreams.get(streamId);
    if (stream) {
      stream.isLive = false;
      this.liveStreams.set(streamId, stream);
      this.sendEvent('live_stream_ended', { streamId });
    }
  }

  /**
   * Get live streams
   */
  public getLiveStreams(): LiveStream[] {
    return Array.from(this.liveStreams.values()).filter(stream => stream.isLive);
  }

  /**
   * Send stream chat message
   */
  public sendStreamChatMessage(streamId: string, message: string, userId: string, username: string): void {
    const chatMessage: StreamChatMessage = {
      id: `chat_${Date.now()}`,
      streamId,
      userId,
      username,
      message,
      timestamp: new Date(),
      isModerator: false,
      isSubscriber: false
    };

    this.sendEvent('stream_chat_message', chatMessage);
  }

  /**
   * Get notifications for user
   */
  public getNotifications(userId: string): Notification[] {
    return this.notifications.get(userId) || [];
  }

  /**
   * Mark notification as read
   */
  public markNotificationAsRead(userId: string, notificationId: string): void {
    const notifications = this.notifications.get(userId);
    if (notifications) {
      const notification = notifications.find(n => n.id === notificationId);
      if (notification) {
        notification.read = true;
      }
    }
  }

  /**
   * Get online users
   */
  public getOnlineUsers(): string[] {
    return Array.from(this.onlineUsers);
  }

  /**
   * Check if user is online
   */
  public isUserOnline(userId: string): boolean {
    return this.onlineUsers.has(userId);
  }

  /**
   * Send notification
   */
  public sendNotification(notification: Omit<Notification, 'id' | 'timestamp' | 'read'>): void {
    const newNotification: Notification = {
      ...notification,
      id: `notif_${Date.now()}`,
      timestamp: new Date(),
      read: false
    };

    this.handleNotification(newNotification);
  }

  /**
   * Track user engagement in real-time
   */
  public trackEngagement(engagement: {
    userId: string;
    postId: string;
    action: 'view' | 'like' | 'comment' | 'share' | 'skip';
    duration?: number;
  }): void {
    this.sendEvent('engagement_tracked', engagement);
  }

  /**
   * Get connection status
   */
  public getConnectionStatus(): { connected: boolean; reconnectAttempts: number } {
    return {
      connected: this.isConnected,
      reconnectAttempts: this.reconnectAttempts
    };
  }

  /**
   * Disconnect WebSocket
   */
  public disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
  }
}

export default RealTimeService;
