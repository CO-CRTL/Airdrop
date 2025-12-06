/**
 * App Posting API Service
 * Provides API endpoints for posting apps
 * Supports both REST and GraphQL APIs
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import AppStorePostingService, { AppStorePostingRequest } from './AppStorePostingService';
import AppsService from './AppsService';

export interface APIAppPostingRequest {
  apiKey: string;
  appData: {
    name: string;
    description: string;
    category: string;
    icon?: string;
    screenshots?: string[];
    version: string;
    pricing: 'free' | 'paid' | 'freemium';
    platforms: string[];
    downloadLinks?: Array<{
      platform: string;
      url: string;
      store?: string;
    }>;
  };
  stores?: string[]; // Optional: specific stores to post to
  onChain?: {
    enabled: boolean;
    walletAddress: string;
    transactionHash?: string;
  };
}

export interface APIAppPostingResponse {
  success: boolean;
  appId?: string;
  postingId?: string;
  error?: string;
  storesPosted?: string[];
}

class AppPostingAPIService {
  private static instance: AppPostingAPIService;
  private apiKeys: Map<string, { userId: string; createdAt: Date }> = new Map();

  private constructor() {}

  public static getInstance(): AppPostingAPIService {
    if (!AppPostingAPIService.instance) {
      AppPostingAPIService.instance = new AppPostingAPIService();
    }
    return AppPostingAPIService.instance;
  }

  /**
   * Post app via API
   */
  async postAppViaAPI(
    request: APIAppPostingRequest
  ): Promise<APIAppPostingResponse> {
    try {
      // Validate API key
      const apiKeyValid = await this.validateAPIKey(request.apiKey);
      if (!apiKeyValid) {
        return {
          success: false,
          error: 'Invalid API key',
        };
      }

      const apiKeyData = this.apiKeys.get(request.apiKey);
      if (!apiKeyData) {
        return {
          success: false,
          error: 'API key not found',
        };
      }

      // Create app in AppsService
      const appsService = AppsService.getInstance();
      const appId = `app_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Add app to AppsService
      const app = {
        id: appId,
        name: request.appData.name,
        description: request.appData.description,
        category: request.appData.category as any,
        icon: request.appData.icon || 'apps',
        color: '#3154A5',
        pricing: request.appData.pricing,
        type: 'mobile' as any,
        platforms: request.appData.platforms as any[],
        downloadLinks: request.appData.downloadLinks || [],
        tickerVotes: 0,
        totalDownloads: 0,
        totalClicks: 0,
        activeUsers: 0,
        isOAuthProvider: false,
        updatedAt: new Date(),
        createdAt: new Date(),
      };

      // Register app (would need to add method to AppsService)
      // For now, we'll use the posting service directly

      // Post to app stores
      const postingService = AppStorePostingService.getInstance();
      const stores = request.stores || [
        'app-store',
        'google-play',
        'microsoft-store',
        'steam',
        'epic',
        'playstation-store',
        'xbox-store',
        'nintendo-eshop',
        'itch-io',
        'web',
      ];

      let postingResult;

      if (request.onChain?.enabled && request.onChain.transactionHash) {
        // Post on-chain to all stores
        postingResult = await postingService.postAppOnChain(
          {
            appId,
            walletAddress: request.onChain.walletAddress,
            userId: apiKeyData.userId,
            stores: stores as any[],
            appData: request.appData,
          },
          request.onChain.transactionHash
        );
      } else {
        // Post via API to specified stores
        postingResult = await postingService.postAppViaAPI({
          appId,
          walletAddress: request.onChain?.walletAddress || '',
          userId: apiKeyData.userId,
          stores: stores as any[],
          appData: request.appData,
        });
      }

      if (postingResult.success) {
        return {
          success: true,
          appId,
          postingId: postingResult.postingId,
          storesPosted: stores,
        };
      } else {
        return {
          success: false,
          appId,
          error: postingResult.error || 'Failed to post app',
        };
      }
    } catch (error) {
      console.error('Error posting app via API:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to post app via API',
      };
    }
  }

  /**
   * Generate API key for user
   */
  async generateAPIKey(userId: string): Promise<{ success: boolean; apiKey?: string; error?: string }> {
    try {
      const apiKey = `api_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
      
      this.apiKeys.set(apiKey, {
        userId,
        createdAt: new Date(),
      });

      await this.saveAPIKey(apiKey, userId);

      return {
        success: true,
        apiKey,
      };
    } catch (error) {
      console.error('Error generating API key:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate API key',
      };
    }
  }

  /**
   * Validate API key
   */
  async validateAPIKey(apiKey: string): Promise<boolean> {
    try {
      if (this.apiKeys.has(apiKey)) {
        return true;
      }

      // Check storage
      const key = `api_key_${apiKey}`;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        const keyData = JSON.parse(data);
        this.apiKeys.set(apiKey, {
          userId: keyData.userId,
          createdAt: new Date(keyData.createdAt),
        });
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error validating API key:', error);
      return false;
    }
  }

  /**
   * Get user's API keys
   */
  async getUserAPIKeys(userId: string): Promise<string[]> {
    try {
      const userKeys: string[] = [];
      
      for (const [apiKey, keyData] of this.apiKeys.entries()) {
        if (keyData.userId === userId) {
          userKeys.push(apiKey);
        }
      }

      // Also check storage
      const allKeys = await AsyncStorage.getAllKeys();
      const apiKeyPrefix = 'api_key_';
      for (const key of allKeys) {
        if (key.startsWith(apiKeyPrefix)) {
          const data = await AsyncStorage.getItem(key);
          if (data) {
            const keyData = JSON.parse(data);
            if (keyData.userId === userId) {
              const apiKey = key.replace(apiKeyPrefix, '');
              if (!userKeys.includes(apiKey)) {
                userKeys.push(apiKey);
              }
            }
          }
        }
      }

      return userKeys;
    } catch (error) {
      console.error('Error getting user API keys:', error);
      return [];
    }
  }

  /**
   * Revoke API key
   */
  async revokeAPIKey(apiKey: string, userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const keyData = this.apiKeys.get(apiKey);
      if (!keyData || keyData.userId !== userId) {
        return {
          success: false,
          error: 'API key not found or unauthorized',
        };
      }

      this.apiKeys.delete(apiKey);
      await AsyncStorage.removeItem(`api_key_${apiKey}`);

      return { success: true };
    } catch (error) {
      console.error('Error revoking API key:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to revoke API key',
      };
    }
  }

  // Storage methods
  private async saveAPIKey(apiKey: string, userId: string): Promise<void> {
    try {
      const key = `api_key_${apiKey}`;
      const keyData = {
        userId,
        createdAt: new Date().toISOString(),
      };
      await AsyncStorage.setItem(key, JSON.stringify(keyData));
    } catch (error) {
      console.error('Error saving API key:', error);
    }
  }
}

export default AppPostingAPIService.getInstance();

