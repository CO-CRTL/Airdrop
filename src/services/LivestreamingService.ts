import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentUser } from 'aws-amplify/auth';
import AgeVerificationService from './AgeVerificationService';

export interface Livestream {
  id: string;
  streamerId: string;
  streamerName: string;
  title: string;
  description?: string;
  category: 'gaming' | 'education' | 'entertainment' | 'music' | 'art' | 'other';
  startTime: string;
  endTime?: string;
  status: 'scheduled' | 'live' | 'ended' | 'cancelled';
  viewerCount: number;
  maxViewers: number;
  duration: number; // in seconds
  streamUrl: string;
  thumbnailUrl?: string;
  isAgeRestricted: boolean;
  minAge: number;
  tags: string[];
  earnings: {
    totalDonations: number;
    totalEcommerce: number;
    totalEarnings: number;
  };
  chatEnabled: boolean;
  donationsEnabled: boolean;
  ecommerceEnabled: boolean;
  screenShareEnabled: boolean;
  discordIntegration: boolean;
}

export interface LivestreamViewer {
  userId: string;
  username: string;
  joinTime: string;
  leaveTime?: string;
  watchDuration: number;
  donationsGiven: number;
  isModerator: boolean;
  isSubscriber: boolean;
}

export interface LivestreamChatMessage {
  id: string;
  streamId: string;
  userId: string;
  username: string;
  message: string;
  timestamp: string;
  isModerator: boolean;
  isSubscriber: boolean;
  isStreamer: boolean;
  messageType: 'text' | 'donation' | 'system';
  donationAmount?: number;
  donationCurrency?: string;
}

export interface LivestreamSettings {
  userId: string;
  minAge: number;
  chatEnabled: boolean;
  donationsEnabled: boolean;
  ecommerceEnabled: boolean;
  screenShareEnabled: boolean;
  discordIntegration: boolean;
  autoModeration: boolean;
  profanityFilter: boolean;
  spamProtection: boolean;
  followerOnlyChat: boolean;
  subscriberOnlyChat: boolean;
  slowMode: boolean;
  slowModeDelay: number; // in seconds
}

class LivestreamingService {
  private static instance: LivestreamingService;
  private readonly STORAGE_KEY = 'livestreams';
  private readonly VIEWERS_KEY = 'livestream_viewers';
  private readonly CHAT_KEY = 'livestream_chat';
  private readonly SETTINGS_KEY = 'livestream_settings';

  // Age restrictions
  private readonly MIN_AGE_LIVESTREAM = 16;
  private readonly MIN_AGE_SCREEN_SHARE = 18;

  // Stream limits
  private readonly MAX_STREAM_DURATION = 8 * 60 * 60; // 8 hours
  private readonly MAX_CONCURRENT_STREAMS = 1;
  private readonly MAX_VIEWERS_PER_STREAM = 1000;

  private constructor() {}

  public static getInstance(): LivestreamingService {
    if (!LivestreamingService.instance) {
      LivestreamingService.instance = new LivestreamingService();
    }
    return LivestreamingService.instance;
  }

  /**
   * Check if user can start a livestream
   */
  public async canStartLivestream(): Promise<{
    canStream: boolean;
    reason?: string;
    minAge: number;
  }> {
    try {
      const user = await getCurrentUser();
      const ageVerification = await AgeVerificationService.getInstance().getVerificationStatus();
      
      if (!ageVerification) {
        return {
          canStream: false,
          reason: 'Age verification required',
          minAge: this.MIN_AGE_LIVESTREAM
        };
      }

      if (ageVerification.age < this.MIN_AGE_LIVESTREAM) {
        return {
          canStream: false,
          reason: `Must be at least ${this.MIN_AGE_LIVESTREAM} years old to livestream`,
          minAge: this.MIN_AGE_LIVESTREAM
        };
      }

      // Check if user already has an active stream
      const activeStreams = await this.getActiveStreams();
      const userActiveStream = activeStreams.find(stream => stream.streamerId === user.userId);
      
      if (userActiveStream) {
        return {
          canStream: false,
          reason: 'You already have an active stream',
          minAge: this.MIN_AGE_LIVESTREAM
        };
      }

      return {
        canStream: true,
        minAge: this.MIN_AGE_LIVESTREAM
      };
    } catch (error) {
      console.error('Error checking livestream eligibility:', error);
      return {
        canStream: false,
        reason: 'Error checking eligibility',
        minAge: this.MIN_AGE_LIVESTREAM
      };
    }
  }

  /**
   * Start a new livestream
   */
  public async startLivestream(
    title: string,
    description?: string,
    category: Livestream['category'] = 'other',
    tags: string[] = []
  ): Promise<Livestream> {
    try {
      const eligibility = await this.canStartLivestream();
      if (!eligibility.canStream) {
        throw new Error(eligibility.reason || 'Cannot start livestream');
      }

      const user = await getCurrentUser();
      const ageVerification = await AgeVerificationService.getInstance().getVerificationStatus();
      
      const livestream: Livestream = {
        id: `stream_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        streamerId: user.userId,
        streamerName: user.username || 'Anonymous',
        title,
        description,
        category,
        startTime: new Date().toISOString(),
        status: 'live',
        viewerCount: 0,
        maxViewers: 0,
        duration: 0,
        streamUrl: `rtmp://stream.example.com/live/${user.userId}`,
        isAgeRestricted: ageVerification.age < 18,
        minAge: ageVerification.age < 18 ? 18 : 16,
        tags,
        earnings: {
          totalDonations: 0,
          totalEcommerce: 0,
          totalEarnings: 0
        },
        chatEnabled: true,
        donationsEnabled: true,
        ecommerceEnabled: true,
        screenShareEnabled: ageVerification.age >= this.MIN_AGE_SCREEN_SHARE,
        discordIntegration: false
      };

      await this.storeLivestream(livestream);
      return livestream;
    } catch (error) {
      console.error('Error starting livestream:', error);
      throw error;
    }
  }

  /**
   * End a livestream
   */
  public async endLivestream(streamId: string): Promise<void> {
    try {
      const livestream = await this.getLivestream(streamId);
      if (!livestream) {
        throw new Error('Stream not found');
      }

      if (livestream.status !== 'live') {
        throw new Error('Stream is not active');
      }

      const endTime = new Date().toISOString();
      const duration = Math.floor((new Date(endTime).getTime() - new Date(livestream.startTime).getTime()) / 1000);

      livestream.endTime = endTime;
      livestream.status = 'ended';
      livestream.duration = duration;

      await this.storeLivestream(livestream);
    } catch (error) {
      console.error('Error ending livestream:', error);
      throw error;
    }
  }

  /**
   * Join a livestream as viewer
   */
  public async joinLivestream(streamId: string): Promise<boolean> {
    try {
      const livestream = await this.getLivestream(streamId);
      if (!livestream) {
        throw new Error('Stream not found');
      }

      if (livestream.status !== 'live') {
        throw new Error('Stream is not live');
      }

      // Check age restrictions
      const ageVerification = await AgeVerificationService.getInstance().getVerificationStatus();
      if (ageVerification && ageVerification.age < livestream.minAge) {
        throw new Error(`Must be at least ${livestream.minAge} years old to view this stream`);
      }

      // Check viewer limit
      if (livestream.viewerCount >= this.MAX_VIEWERS_PER_STREAM) {
        throw new Error('Stream has reached maximum viewer limit');
      }

      const user = await getCurrentUser();
      const viewer: LivestreamViewer = {
        userId: user.userId,
        username: user.username || 'Anonymous',
        joinTime: new Date().toISOString(),
        watchDuration: 0,
        donationsGiven: 0,
        isModerator: false,
        isSubscriber: false
      };

      await this.storeViewer(streamId, viewer);
      
      // Update viewer count
      livestream.viewerCount += 1;
      if (livestream.viewerCount > livestream.maxViewers) {
        livestream.maxViewers = livestream.viewerCount;
      }
      
      await this.storeLivestream(livestream);
      return true;
    } catch (error) {
      console.error('Error joining livestream:', error);
      return false;
    }
  }

  /**
   * Leave a livestream
   */
  public async leaveLivestream(streamId: string): Promise<void> {
    try {
      const user = await getCurrentUser();
      const viewer = await this.getViewer(streamId, user.userId);
      
      if (viewer) {
        viewer.leaveTime = new Date().toISOString();
        const watchDuration = Math.floor(
          (new Date(viewer.leaveTime).getTime() - new Date(viewer.joinTime).getTime()) / 1000
        );
        viewer.watchDuration = watchDuration;
        
        await this.storeViewer(streamId, viewer);
        
        // Update viewer count
        const livestream = await this.getLivestream(streamId);
        if (livestream) {
          livestream.viewerCount = Math.max(0, livestream.viewerCount - 1);
          await this.storeLivestream(livestream);
        }
      }
    } catch (error) {
      console.error('Error leaving livestream:', error);
    }
  }

  /**
   * Send chat message
   */
  public async sendChatMessage(
    streamId: string,
    message: string,
    messageType: LivestreamChatMessage['messageType'] = 'text'
  ): Promise<LivestreamChatMessage> {
    try {
      const livestream = await this.getLivestream(streamId);
      if (!livestream) {
        throw new Error('Stream not found');
      }

      if (!livestream.chatEnabled) {
        throw new Error('Chat is disabled for this stream');
      }

      const user = await getCurrentUser();
      const viewer = await this.getViewer(streamId, user.userId);
      
      if (!viewer) {
        throw new Error('You must be watching the stream to send messages');
      }

      const chatMessage: LivestreamChatMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        streamId,
        userId: user.userId,
        username: user.username || 'Anonymous',
        message,
        timestamp: new Date().toISOString(),
        isModerator: viewer.isModerator,
        isSubscriber: viewer.isSubscriber,
        isStreamer: livestream.streamerId === user.userId,
        messageType
      };

      await this.storeChatMessage(streamId, chatMessage);
      return chatMessage;
    } catch (error) {
      console.error('Error sending chat message:', error);
      throw error;
    }
  }

  /**
   * Get active livestreams
   */
  public async getActiveStreams(): Promise<Livestream[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!data) return [];

      const streams: Livestream[] = JSON.parse(data);
      return streams.filter(stream => stream.status === 'live');
    } catch (error) {
      console.error('Error getting active streams:', error);
      return [];
    }
  }

  /**
   * Get livestream by ID
   */
  public async getLivestream(streamId: string): Promise<Livestream | null> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!data) return null;

      const streams: Livestream[] = JSON.parse(data);
      return streams.find(stream => stream.id === streamId) || null;
    } catch (error) {
      console.error('Error getting livestream:', error);
      return null;
    }
  }

  /**
   * Get livestream settings
   */
  public async getLivestreamSettings(): Promise<LivestreamSettings> {
    try {
      const user = await getCurrentUser();
      const key = `${this.SETTINGS_KEY}_${user.userId}`;
      const data = await AsyncStorage.getItem(key);
      
      if (data) {
        return JSON.parse(data);
      }

      // Default settings
      const defaultSettings: LivestreamSettings = {
        userId: user.userId,
        minAge: this.MIN_AGE_LIVESTREAM,
        chatEnabled: true,
        donationsEnabled: true,
        ecommerceEnabled: true,
        screenShareEnabled: false,
        discordIntegration: false,
        autoModeration: true,
        profanityFilter: true,
        spamProtection: true,
        followerOnlyChat: false,
        subscriberOnlyChat: false,
        slowMode: false,
        slowModeDelay: 5
      };

      await this.updateLivestreamSettings(defaultSettings);
      return defaultSettings;
    } catch (error) {
      console.error('Error getting livestream settings:', error);
      throw error;
    }
  }

  /**
   * Update livestream settings
   */
  public async updateLivestreamSettings(settings: LivestreamSettings): Promise<void> {
    try {
      const user = await getCurrentUser();
      const key = `${this.SETTINGS_KEY}_${user.userId}`;
      await AsyncStorage.setItem(key, JSON.stringify(settings));
    } catch (error) {
      console.error('Error updating livestream settings:', error);
      throw error;
    }
  }

  /**
   * Get stream viewers
   */
  public async getStreamViewers(streamId: string): Promise<LivestreamViewer[]> {
    try {
      const key = `${this.VIEWERS_KEY}_${streamId}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting stream viewers:', error);
      return [];
    }
  }

  /**
   * Get stream chat messages
   */
  public async getStreamChatMessages(streamId: string, limit: number = 100): Promise<LivestreamChatMessage[]> {
    try {
      const key = `${this.CHAT_KEY}_${streamId}`;
      const data = await AsyncStorage.getItem(key);
      if (!data) return [];

      const messages: LivestreamChatMessage[] = JSON.parse(data);
      return messages
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting stream chat messages:', error);
      return [];
    }
  }

  /**
   * Store livestream
   */
  private async storeLivestream(livestream: Livestream): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      let streams: Livestream[] = data ? JSON.parse(data) : [];
      
      const existingIndex = streams.findIndex(s => s.id === livestream.id);
      if (existingIndex >= 0) {
        streams[existingIndex] = livestream;
      } else {
        streams.push(livestream);
      }
      
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(streams));
    } catch (error) {
      console.error('Error storing livestream:', error);
    }
  }

  /**
   * Store viewer
   */
  private async storeViewer(streamId: string, viewer: LivestreamViewer): Promise<void> {
    try {
      const key = `${this.VIEWERS_KEY}_${streamId}`;
      const data = await AsyncStorage.getItem(key);
      let viewers: LivestreamViewer[] = data ? JSON.parse(data) : [];
      
      const existingIndex = viewers.findIndex(v => v.userId === viewer.userId);
      if (existingIndex >= 0) {
        viewers[existingIndex] = viewer;
      } else {
        viewers.push(viewer);
      }
      
      await AsyncStorage.setItem(key, JSON.stringify(viewers));
    } catch (error) {
      console.error('Error storing viewer:', error);
    }
  }

  /**
   * Get viewer
   */
  private async getViewer(streamId: string, userId: string): Promise<LivestreamViewer | null> {
    try {
      const key = `${this.VIEWERS_KEY}_${streamId}`;
      const data = await AsyncStorage.getItem(key);
      if (!data) return null;

      const viewers: LivestreamViewer[] = JSON.parse(data);
      return viewers.find(v => v.userId === userId) || null;
    } catch (error) {
      console.error('Error getting viewer:', error);
      return null;
    }
  }

  /**
   * Store chat message
   */
  private async storeChatMessage(streamId: string, message: LivestreamChatMessage): Promise<void> {
    try {
      const key = `${this.CHAT_KEY}_${streamId}`;
      const data = await AsyncStorage.getItem(key);
      let messages: LivestreamChatMessage[] = data ? JSON.parse(data) : [];
      
      messages.push(message);
      
      // Keep only last 1000 messages
      if (messages.length > 1000) {
        messages = messages.slice(-1000);
      }
      
      await AsyncStorage.setItem(key, JSON.stringify(messages));
    } catch (error) {
      console.error('Error storing chat message:', error);
    }
  }
}

export default LivestreamingService;
