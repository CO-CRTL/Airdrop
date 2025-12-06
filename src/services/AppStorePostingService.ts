/**
 * App Store Posting Service
 * Posts apps to all app stores when posted by wallets on-chain
 * Supports API-based posting and on-chain wallet posting
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppStore = 
  | 'app-store'      // Apple App Store
  | 'google-play'    // Google Play Store
  | 'microsoft-store' // Microsoft Store
  | 'steam'          // Steam
  | 'epic'           // Epic Games Store
  | 'playstation-store' // PlayStation Store
  | 'xbox-store'     // Xbox Store
  | 'nintendo-eshop' // Nintendo eShop
  | 'itch-io'        // itch.io
  | 'web';           // Web/Progressive Web App

export interface AppStorePosting {
  id: string;
  appId: string;
  walletAddress: string;
  userId?: string;
  postingMethod: 'api' | 'on-chain';
  transactionHash?: string;
  stores: AppStore[];
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'partial';
  results: Map<AppStore, {
    success: boolean;
    storeAppId?: string;
    error?: string;
    postedAt?: Date;
  }>;
  createdAt: Date;
  completedAt?: Date;
}

export interface AppStorePostingRequest {
  appId: string;
  walletAddress: string;
  userId?: string;
  stores: AppStore[];
  appData: {
    name: string;
    description: string;
    category: string;
    icon?: string;
    screenshots?: string[];
    version: string;
    pricing: 'free' | 'paid' | 'freemium';
    downloadLinks?: Array<{
      platform: string;
      url: string;
      store?: string;
    }>;
  };
}

class AppStorePostingService {
  private static instance: AppStorePostingService;
  private postings: Map<string, AppStorePosting> = new Map();

  private constructor() {}

  public static getInstance(): AppStorePostingService {
    if (!AppStorePostingService.instance) {
      AppStorePostingService.instance = new AppStorePostingService();
    }
    return AppStorePostingService.instance;
  }

  /**
   * Post app via API to specified stores
   */
  async postAppViaAPI(
    request: AppStorePostingRequest
  ): Promise<{ success: boolean; postingId?: string; error?: string }> {
    try {
      const postingId = `posting_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const posting: AppStorePosting = {
        id: postingId,
        appId: request.appId,
        walletAddress: request.walletAddress,
        userId: request.userId,
        postingMethod: 'api',
        stores: request.stores,
        status: 'processing',
        results: new Map(),
        createdAt: new Date(),
      };

      this.postings.set(postingId, posting);
      await this.savePosting(posting);

      // Post to each store via API
      const postingPromises = request.stores.map(store => 
        this.postToStore(postingId, store, request.appData)
      );

      const results = await Promise.allSettled(postingPromises);
      
      // Update posting status based on results
      let successCount = 0;
      let failCount = 0;

      results.forEach((result, index) => {
        const store = request.stores[index];
        if (result.status === 'fulfilled' && result.value.success) {
          posting.results.set(store, {
            success: true,
            storeAppId: result.value.storeAppId,
            postedAt: new Date(),
          });
          successCount++;
        } else {
          posting.results.set(store, {
            success: false,
            error: result.status === 'rejected' 
              ? result.reason?.message || 'Unknown error'
              : result.value.error || 'Posting failed',
          });
          failCount++;
        }
      });

      // Update posting status
      if (successCount === request.stores.length) {
        posting.status = 'completed';
      } else if (failCount === request.stores.length) {
        posting.status = 'failed';
      } else {
        posting.status = 'partial';
      }

      posting.completedAt = new Date();
      await this.savePosting(posting);

      return {
        success: posting.status === 'completed' || posting.status === 'partial',
        postingId,
      };
    } catch (error) {
      console.error('Error posting app via API:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to post app',
      };
    }
  }

  /**
   * Post app on-chain to all app stores
   * When a wallet posts on-chain, automatically post to all stores
   */
  async postAppOnChain(
    request: AppStorePostingRequest,
    transactionHash: string
  ): Promise<{ success: boolean; postingId?: string; error?: string }> {
    try {
      const postingId = `onchain_posting_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Get all available app stores
      const allStores: AppStore[] = [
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

      const posting: AppStorePosting = {
        id: postingId,
        appId: request.appId,
        walletAddress: request.walletAddress,
        userId: request.userId,
        postingMethod: 'on-chain',
        transactionHash,
        stores: allStores, // Post to all stores when on-chain
        status: 'processing',
        results: new Map(),
        createdAt: new Date(),
      };

      this.postings.set(postingId, posting);
      await this.savePosting(posting);

      // Verify on-chain transaction first
      const verified = await this.verifyOnChainTransaction(transactionHash, request.walletAddress);
      if (!verified) {
        posting.status = 'failed';
        await this.savePosting(posting);
        return {
          success: false,
          postingId,
          error: 'On-chain transaction verification failed',
        };
      }

      // Post to all stores
      const postingPromises = allStores.map(store => 
        this.postToStore(postingId, store, request.appData)
      );

      const results = await Promise.allSettled(postingPromises);
      
      let successCount = 0;
      let failCount = 0;

      results.forEach((result, index) => {
        const store = allStores[index];
        if (result.status === 'fulfilled' && result.value.success) {
          posting.results.set(store, {
            success: true,
            storeAppId: result.value.storeAppId,
            postedAt: new Date(),
          });
          successCount++;
        } else {
          posting.results.set(store, {
            success: false,
            error: result.status === 'rejected' 
              ? result.reason?.message || 'Unknown error'
              : result.value.error || 'Posting failed',
          });
          failCount++;
        }
      });

      if (successCount === allStores.length) {
        posting.status = 'completed';
      } else if (failCount === allStores.length) {
        posting.status = 'failed';
      } else {
        posting.status = 'partial';
      }

      posting.completedAt = new Date();
      await this.savePosting(posting);

      return {
        success: posting.status === 'completed' || posting.status === 'partial',
        postingId,
      };
    } catch (error) {
      console.error('Error posting app on-chain:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to post app on-chain',
      };
    }
  }

  /**
   * Post to a specific app store
   */
  private async postToStore(
    postingId: string,
    store: AppStore,
    appData: AppStorePostingRequest['appData']
  ): Promise<{ success: boolean; storeAppId?: string; error?: string }> {
    try {
      // In a real implementation, this would call the actual app store APIs
      // For now, we'll simulate the posting process

      switch (store) {
        case 'app-store':
          return await this.postToAppleAppStore(appData);
        case 'google-play':
          return await this.postToGooglePlay(appData);
        case 'microsoft-store':
          return await this.postToMicrosoftStore(appData);
        case 'steam':
          return await this.postToSteam(appData);
        case 'epic':
          return await this.postToEpicGames(appData);
        case 'playstation-store':
          return await this.postToPlayStationStore(appData);
        case 'xbox-store':
          return await this.postToXboxStore(appData);
        case 'nintendo-eshop':
          return await this.postToNintendoEshop(appData);
        case 'itch-io':
          return await this.postToItchIO(appData);
        case 'web':
          return await this.postToWeb(appData);
        default:
          return {
            success: false,
            error: `Unsupported app store: ${store}`,
          };
      }
    } catch (error) {
      console.error(`Error posting to ${store}:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : `Failed to post to ${store}`,
      };
    }
  }

  /**
   * Verify on-chain transaction
   */
  private async verifyOnChainTransaction(
    transactionHash: string,
    walletAddress: string
  ): Promise<boolean> {
    try {
      // In a real implementation, this would verify the transaction on-chain
      // Check if transaction exists and is from the correct wallet
      const { BlockfrostService } = await import('./BlockfrostService');
      const blockfrostService = BlockfrostService.getInstance();
      
      // Verify transaction on Cardano
      const tx = await blockfrostService.getTransaction(transactionHash);
      if (tx && tx.inputs?.some((input: any) => input.address === walletAddress)) {
        return true;
      }

      // Also check Ergo if needed
      const { ErgoService } = await import('./ErgoService');
      const ergoService = ErgoService.getInstance();
      const ergoTx = await ergoService.getTransaction(transactionHash);
      if (ergoTx && ergoTx.inputs?.some((input: any) => input.address === walletAddress)) {
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error verifying on-chain transaction:', error);
      return false;
    }
  }

  // Store-specific posting methods (would integrate with actual APIs)
  private async postToAppleAppStore(appData: AppStorePostingRequest['appData']): Promise<{ success: boolean; storeAppId?: string; error?: string }> {
    // Simulate Apple App Store API call
    return {
      success: true,
      storeAppId: `ios_${Date.now()}`,
    };
  }

  private async postToGooglePlay(appData: AppStorePostingRequest['appData']): Promise<{ success: boolean; storeAppId?: string; error?: string }> {
    // Simulate Google Play Store API call
    return {
      success: true,
      storeAppId: `android_${Date.now()}`,
    };
  }

  private async postToMicrosoftStore(appData: AppStorePostingRequest['appData']): Promise<{ success: boolean; storeAppId?: string; error?: string }> {
    // Simulate Microsoft Store API call
    return {
      success: true,
      storeAppId: `windows_${Date.now()}`,
    };
  }

  private async postToSteam(appData: AppStorePostingRequest['appData']): Promise<{ success: boolean; storeAppId?: string; error?: string }> {
    // Simulate Steam API call
    return {
      success: true,
      storeAppId: `steam_${Date.now()}`,
    };
  }

  private async postToEpicGames(appData: AppStorePostingRequest['appData']): Promise<{ success: boolean; storeAppId?: string; error?: string }> {
    // Simulate Epic Games Store API call
    return {
      success: true,
      storeAppId: `epic_${Date.now()}`,
    };
  }

  private async postToPlayStationStore(appData: AppStorePostingRequest['appData']): Promise<{ success: boolean; storeAppId?: string; error?: string }> {
    // Simulate PlayStation Store API call
    return {
      success: true,
      storeAppId: `ps_${Date.now()}`,
    };
  }

  private async postToXboxStore(appData: AppStorePostingRequest['appData']): Promise<{ success: boolean; storeAppId?: string; error?: string }> {
    // Simulate Xbox Store API call
    return {
      success: true,
      storeAppId: `xbox_${Date.now()}`,
    };
  }

  private async postToNintendoEshop(appData: AppStorePostingRequest['appData']): Promise<{ success: boolean; storeAppId?: string; error?: string }> {
    // Simulate Nintendo eShop API call
    return {
      success: true,
      storeAppId: `nintendo_${Date.now()}`,
    };
  }

  private async postToItchIO(appData: AppStorePostingRequest['appData']): Promise<{ success: boolean; storeAppId?: string; error?: string }> {
    // Simulate itch.io API call
    return {
      success: true,
      storeAppId: `itch_${Date.now()}`,
    };
  }

  private async postToWeb(appData: AppStorePostingRequest['appData']): Promise<{ success: boolean; storeAppId?: string; error?: string }> {
    // Web apps are automatically available
    return {
      success: true,
      storeAppId: `web_${Date.now()}`,
    };
  }

  /**
   * Get posting status
   */
  async getPostingStatus(postingId: string): Promise<AppStorePosting | null> {
    try {
      if (this.postings.has(postingId)) {
        return this.postings.get(postingId)!;
      }

      // Load from storage
      const key = `app_store_posting_${postingId}`;
      const data = await AsyncStorage.getItem(key);
      if (data) {
        const posting = JSON.parse(data);
        posting.createdAt = new Date(posting.createdAt);
        if (posting.completedAt) {
          posting.completedAt = new Date(posting.completedAt);
        }
        posting.results = new Map(Object.entries(posting.results || {}));
        this.postings.set(postingId, posting);
        return posting;
      }

      return null;
    } catch (error) {
      console.error('Error getting posting status:', error);
      return null;
    }
  }

  /**
   * Get postings for an app
   */
  async getAppPostings(appId: string): Promise<AppStorePosting[]> {
    try {
      const allPostings = Array.from(this.postings.values());
      return allPostings.filter(p => p.appId === appId);
    } catch (error) {
      console.error('Error getting app postings:', error);
      return [];
    }
  }

  // Storage methods
  private async savePosting(posting: AppStorePosting): Promise<void> {
    try {
      const key = `app_store_posting_${posting.id}`;
      const postingData = {
        ...posting,
        results: Array.from(posting.results.entries()),
      };
      await AsyncStorage.setItem(key, JSON.stringify(postingData));
    } catch (error) {
      console.error('Error saving posting:', error);
    }
  }
}

export default AppStorePostingService.getInstance();

