/**
 * Snapchat Integration Service
 * Provides full integration with Snapchat for games, camera, messaging, and friends
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface SnapchatUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  snapcode?: string;
  bitmoji?: string;
  isConnected: boolean;
  connectedAt?: Date;
}

export interface SnapchatGame {
  id: string;
  name: string;
  iconUrl?: string;
  isInstalled: boolean;
  lastPlayed?: Date;
}

export interface SnapchatFriend {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  snapcode?: string;
  bitmoji?: string;
  isAdded: boolean;
  addedAt?: Date;
  streak?: number;
  lastSnapSent?: Date;
  lastSnapReceived?: Date;
}

export interface SnapchatMessage {
  id: string;
  conversationId: string;
  from: {
    id: string;
    username: string;
    avatarUrl?: string;
  };
  to: {
    id: string;
    username: string;
    avatarUrl?: string;
  };
  content: {
    text?: string;
    imageUrl?: string;
    videoUrl?: string;
    snapType?: 'text' | 'photo' | 'video' | 'audio';
  };
  timestamp: Date;
  isRead: boolean;
  isOpened: boolean;
}

export interface SnapchatCameraPhoto {
  id: string;
  imageUri: string;
  timestamp: Date;
  filters?: string[];
  lenses?: string[];
  duration?: number; // For videos in seconds
}

export default class SnapchatService {
  private static instance: SnapchatService;
  private readonly STORAGE_KEY = 'snapchat_connection';
  private readonly FRIENDS_KEY = 'snapchat_friends';
  private readonly MESSAGES_KEY = 'snapchat_messages';
  private readonly GAMES_KEY = 'snapchat_games';
  private readonly CAMERA_KEY = 'snapchat_camera';

  private constructor() {}

  public static getInstance(): SnapchatService {
    if (!SnapchatService.instance) {
      SnapchatService.instance = new SnapchatService();
    }
    return SnapchatService.instance;
  }

  /**
   * Connect Snapchat account via OAuth
   */
  async connectSnapchat(accessToken: string, userData: any): Promise<{ success: boolean; error?: string }> {
    try {
      const snapchatUser: SnapchatUser = {
        id: userData.id || userData.user_id,
        username: userData.username || userData.display_name,
        displayName: userData.display_name || userData.username,
        avatarUrl: userData.avatar_url || userData.profile_picture_url,
        snapcode: userData.snapcode,
        bitmoji: userData.bitmoji_avatar_url,
        isConnected: true,
        connectedAt: new Date(),
      };

      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(snapchatUser));
      return { success: true };
    } catch (error) {
      console.error('Error connecting Snapchat:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to connect Snapchat'
      };
    }
  }

  /**
   * Get connected Snapchat user
   */
  async getConnectedUser(): Promise<SnapchatUser | null> {
    try {
      const userJson = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (userJson) {
        const user = JSON.parse(userJson);
        return {
          ...user,
          connectedAt: user.connectedAt ? new Date(user.connectedAt) : undefined
        };
      }
      return null;
    } catch (error) {
      console.error('Error getting Snapchat user:', error);
      return null;
    }
  }

  /**
   * Disconnect Snapchat account
   */
  async disconnectSnapchat(): Promise<{ success: boolean }> {
    try {
      await AsyncStorage.removeItem(this.STORAGE_KEY);
      await AsyncStorage.removeItem(this.FRIENDS_KEY);
      await AsyncStorage.removeItem(this.MESSAGES_KEY);
      return { success: true };
    } catch (error) {
      console.error('Error disconnecting Snapchat:', error);
      return { success: false };
    }
  }

  /**
   * Get Snapchat friends
   */
  async getFriends(): Promise<SnapchatFriend[]> {
    try {
      const friendsJson = await AsyncStorage.getItem(this.FRIENDS_KEY);
      if (friendsJson) {
        const friends = JSON.parse(friendsJson);
        return friends.map((f: any) => ({
          ...f,
          addedAt: f.addedAt ? new Date(f.addedAt) : undefined,
          lastSnapSent: f.lastSnapSent ? new Date(f.lastSnapSent) : undefined,
          lastSnapReceived: f.lastSnapReceived ? new Date(f.lastSnapReceived) : undefined,
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting Snapchat friends:', error);
      return [];
    }
  }

  /**
   * Add Snapchat friend
   */
  async addFriend(friendData: Omit<SnapchatFriend, 'id' | 'isAdded' | 'addedAt'>): Promise<{ success: boolean; friend?: SnapchatFriend; error?: string }> {
    try {
      const friends = await this.getFriends();
      
      const existingFriend = friends.find(f => f.username === friendData.username);
      if (existingFriend) {
        return {
          success: false,
          error: 'Friend already added'
        };
      }

      const friend: SnapchatFriend = {
        ...friendData,
        id: `snapchat_${friendData.username}_${Date.now()}`,
        isAdded: true,
        addedAt: new Date(),
      };

      friends.push(friend);
      await AsyncStorage.setItem(this.FRIENDS_KEY, JSON.stringify(friends));
      return { success: true, friend };
    } catch (error) {
      console.error('Error adding Snapchat friend:', error);
      return {
        success: false,
        error: 'Failed to add friend'
      };
    }
  }

  /**
   * Sync friends from Snapchat API
   */
  async syncFriends(snapchatFriends: any[]): Promise<{ success: boolean; added: number }> {
    try {
      let addedCount = 0;
      for (const friendData of snapchatFriends) {
        const result = await this.addFriend({
          username: friendData.username,
          displayName: friendData.display_name || friendData.username,
          avatarUrl: friendData.avatar_url,
          snapcode: friendData.snapcode,
          bitmoji: friendData.bitmoji_avatar_url,
        });
        if (result.success) {
          addedCount++;
        }
      }
      return { success: true, added: addedCount };
    } catch (error) {
      console.error('Error syncing Snapchat friends:', error);
      return { success: false, added: 0 };
    }
  }

  /**
   * Get Snapchat messages
   */
  async getMessages(conversationId?: string): Promise<SnapchatMessage[]> {
    try {
      const messagesJson = await AsyncStorage.getItem(this.MESSAGES_KEY);
      if (messagesJson) {
        const messages = JSON.parse(messagesJson);
        const allMessages = messages.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp),
        }));
        
        if (conversationId) {
          return allMessages.filter((m: SnapchatMessage) => m.conversationId === conversationId);
        }
        return allMessages;
      }
      return [];
    } catch (error) {
      console.error('Error getting Snapchat messages:', error);
      return [];
    }
  }

  /**
   * Send Snapchat message
   */
  async sendMessage(message: Omit<SnapchatMessage, 'id' | 'timestamp' | 'isRead' | 'isOpened'>): Promise<{ success: boolean; message?: SnapchatMessage; error?: string }> {
    try {
      const messages = await this.getMessages();
      const newMessage: SnapchatMessage = {
        ...message,
        id: `snapchat_msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date(),
        isRead: false,
        isOpened: false,
      };

      messages.push(newMessage);
      await AsyncStorage.setItem(this.MESSAGES_KEY, JSON.stringify(messages));
      return { success: true, message: newMessage };
    } catch (error) {
      console.error('Error sending Snapchat message:', error);
      return {
        success: false,
        error: 'Failed to send message'
      };
    }
  }

  /**
   * Get Snapchat games
   */
  async getGames(): Promise<SnapchatGame[]> {
    try {
      const gamesJson = await AsyncStorage.getItem(this.GAMES_KEY);
      if (gamesJson) {
        const games = JSON.parse(gamesJson);
        return games.map((g: any) => ({
          ...g,
          lastPlayed: g.lastPlayed ? new Date(g.lastPlayed) : undefined,
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting Snapchat games:', error);
      return [];
    }
  }

  /**
   * Save camera photo/video
   */
  async saveCameraPhoto(photo: Omit<SnapchatCameraPhoto, 'id' | 'timestamp'>): Promise<{ success: boolean; photo?: SnapchatCameraPhoto; error?: string }> {
    try {
      const photosJson = await AsyncStorage.getItem(this.CAMERA_KEY);
      const photos: SnapchatCameraPhoto[] = photosJson ? JSON.parse(photosJson) : [];
      
      const newPhoto: SnapchatCameraPhoto = {
        ...photo,
        id: `snapchat_photo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date(),
      };

      photos.push(newPhoto);
      await AsyncStorage.setItem(this.CAMERA_KEY, JSON.stringify(photos));
      return { success: true, photo: newPhoto };
    } catch (error) {
      console.error('Error saving camera photo:', error);
      return {
        success: false,
        error: 'Failed to save photo'
      };
    }
  }

  /**
   * Get camera photos
   */
  async getCameraPhotos(): Promise<SnapchatCameraPhoto[]> {
    try {
      const photosJson = await AsyncStorage.getItem(this.CAMERA_KEY);
      if (photosJson) {
        const photos = JSON.parse(photosJson);
        return photos.map((p: any) => ({
          ...p,
          timestamp: new Date(p.timestamp),
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting camera photos:', error);
      return [];
    }
  }

  /**
   * Check if Snapchat is connected
   */
  async isConnected(): Promise<boolean> {
    const user = await this.getConnectedUser();
    return user?.isConnected || false;
  }

  /**
   * Sync messages with UnifiedMessagingService
   */
  async syncMessagesToUnified(): Promise<{ success: boolean; synced: number }> {
    try {
      const messages = await this.getMessages();
      const unifiedService = (await import('./UnifiedMessagingService')).default.getInstance();
      const result = await unifiedService.syncSnapchatMessages(messages);
      return result;
    } catch (error) {
      console.error('Error syncing messages to unified service:', error);
      return { success: false, synced: 0 };
    }
  }
}

