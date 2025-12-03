/**
 * Favorite Chat Service
 * 
 * Manage favorite chat titles to display on wallet/profile
 * Users can select one favorite chat to showcase
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ChatGroup } from '../types/chat';

export interface FavoriteChat {
  chatId: string;
  chatName: string;
  chatImage?: string;
  selectedAt: Date;
}

class FavoriteChatService {
  private static instance: FavoriteChatService;
  private readonly STORAGE_KEY_PREFIX = 'favorite_chat_';

  private constructor() {}

  public static getInstance(): FavoriteChatService {
    if (!FavoriteChatService.instance) {
      FavoriteChatService.instance = new FavoriteChatService();
    }
    return FavoriteChatService.instance;
  }

  private storageKey(userId: string): string {
    return `${this.STORAGE_KEY_PREFIX}${userId}`;
  }

  /**
   * Get favorite chat for user
   */
  async getFavoriteChat(userId: string): Promise<FavoriteChat | null> {
    try {
      const key = this.storageKey(userId);
      const data = await AsyncStorage.getItem(key);
      if (!data) return null;
      
      const favorite: FavoriteChat = JSON.parse(data);
      return {
        ...favorite,
        selectedAt: new Date(favorite.selectedAt),
      };
    } catch (error) {
      console.error('Error getting favorite chat:', error);
      return null;
    }
  }

  /**
   * Set favorite chat
   */
  async setFavoriteChat(
    userId: string,
    chat: ChatGroup
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const favorite: FavoriteChat = {
        chatId: chat.id,
        chatName: chat.name,
        chatImage: chat.image,
        selectedAt: new Date(),
      };

      const key = this.storageKey(userId);
      await AsyncStorage.setItem(key, JSON.stringify(favorite));
      
      return { success: true };
    } catch (error) {
      console.error('Error setting favorite chat:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set favorite chat',
      };
    }
  }

  /**
   * Remove favorite chat
   */
  async removeFavoriteChat(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const key = this.storageKey(userId);
      await AsyncStorage.removeItem(key);
      return { success: true };
    } catch (error) {
      console.error('Error removing favorite chat:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to remove favorite chat',
      };
    }
  }

  /**
   * Check if a chat is the favorite
   */
  async isFavoriteChat(userId: string, chatId: string): Promise<boolean> {
    const favorite = await this.getFavoriteChat(userId);
    return favorite?.chatId === chatId;
  }
}

export default FavoriteChatService;



