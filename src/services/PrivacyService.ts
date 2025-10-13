import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface PrivacySettings {
  id: string;
  userId: string;
  useDisplayName: boolean;
  hideWalletAddress: boolean;
  hideAdaHandle: boolean;
  publicProfile: boolean;
  showTransactions: boolean;
  allowAirdrops: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicProfile {
  userId: string;
  displayName: string;
  walletAddress?: string;
  adaHandle?: string;
  isPublic: boolean;
  transactionCount: number;
  airdropCount: number;
}

class PrivacyService {
  private static instance: PrivacyService;
  private cache: Map<string, PrivacySettings> = new Map();
  private readonly CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

  private constructor() {}

  public static getInstance(): PrivacyService {
    if (!PrivacyService.instance) {
      PrivacyService.instance = new PrivacyService();
    }
    return PrivacyService.instance;
  }

  /**
   * Get privacy settings for user
   */
  public async getPrivacySettings(userId: string): Promise<PrivacySettings | null> {
    const cacheKey = `privacy_${userId}`;
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey)!;
      if (Date.now() - new Date(cached.updatedAt).getTime() < this.CACHE_DURATION) {
        return cached;
      }
    }

    try {
      const result = await client.models.PrivacySettings.list({
        filter: { userId: { eq: userId } }
      });

      if (result.data && result.data.length > 0) {
        const settings = result.data[0];
        const privacySettings: PrivacySettings = {
          id: settings.id,
          userId: settings.userId,
          useDisplayName: settings.useDisplayName || false,
          hideWalletAddress: settings.hideWalletAddress || false,
          hideAdaHandle: settings.hideAdaHandle || false,
          publicProfile: settings.publicProfile || false,
          showTransactions: settings.showTransactions || false,
          allowAirdrops: settings.allowAirdrops || true,
          createdAt: settings.createdAt,
          updatedAt: settings.updatedAt
        };

        this.cache.set(cacheKey, privacySettings);
        return privacySettings;
      }

      // Create default privacy settings
      return await this.createDefaultPrivacySettings(userId);
    } catch (error) {
      console.error('Error getting privacy settings:', error);
      return null;
    }
  }

  /**
   * Create default privacy settings
   */
  private async createDefaultPrivacySettings(userId: string): Promise<PrivacySettings> {
    try {
      const result = await client.models.PrivacySettings.create({
        userId: userId,
        useDisplayName: false,
        hideWalletAddress: false,
        hideAdaHandle: false,
        publicProfile: true,
        showTransactions: true,
        allowAirdrops: true
      });

      if (!result.data) {
        throw new Error('Failed to create privacy settings');
      }

      const privacySettings: PrivacySettings = {
        id: result.data.id,
        userId: result.data.userId,
        useDisplayName: result.data.useDisplayName || false,
        hideWalletAddress: result.data.hideWalletAddress || false,
        hideAdaHandle: result.data.hideAdaHandle || false,
        publicProfile: result.data.publicProfile || false,
        showTransactions: result.data.showTransactions || false,
        allowAirdrops: result.data.allowAirdrops || true,
        createdAt: result.data.createdAt,
        updatedAt: result.data.updatedAt
      };

      this.cache.set(`privacy_${userId}`, privacySettings);
      return privacySettings;
    } catch (error) {
      console.error('Error creating default privacy settings:', error);
      throw error;
    }
  }

  /**
   * Update privacy settings
   */
  public async updatePrivacySettings(userId: string, updates: Partial<PrivacySettings>): Promise<PrivacySettings | null> {
    try {
      const existingSettings = await this.getPrivacySettings(userId);
      if (!existingSettings) {
        throw new Error('Privacy settings not found');
      }

      const result = await client.models.PrivacySettings.update({
        id: existingSettings.id,
        useDisplayName: updates.useDisplayName ?? existingSettings.useDisplayName,
        hideWalletAddress: updates.hideWalletAddress ?? existingSettings.hideWalletAddress,
        hideAdaHandle: updates.hideAdaHandle ?? existingSettings.hideAdaHandle,
        publicProfile: updates.publicProfile ?? existingSettings.publicProfile,
        showTransactions: updates.showTransactions ?? existingSettings.showTransactions,
        allowAirdrops: updates.allowAirdrops ?? existingSettings.allowAirdrops
      });

      if (!result.data) {
        throw new Error('Failed to update privacy settings');
      }

      const updatedSettings: PrivacySettings = {
        id: result.data.id,
        userId: result.data.userId,
        useDisplayName: result.data.useDisplayName || false,
        hideWalletAddress: result.data.hideWalletAddress || false,
        hideAdaHandle: result.data.hideAdaHandle || false,
        publicProfile: result.data.publicProfile || false,
        showTransactions: result.data.showTransactions || false,
        allowAirdrops: result.data.allowAirdrops || true,
        createdAt: result.data.createdAt,
        updatedAt: result.data.updatedAt
      };

      this.cache.set(`privacy_${userId}`, updatedSettings);
      return updatedSettings;
    } catch (error) {
      console.error('Error updating privacy settings:', error);
      return null;
    }
  }

  /**
   * Get public profile for user
   */
  public async getPublicProfile(userId: string): Promise<PublicProfile | null> {
    try {
      const privacySettings = await this.getPrivacySettings(userId);
      if (!privacySettings || !privacySettings.publicProfile) {
        return null;
      }

      // Get user data (simplified - in production, fetch from user service)
      const userData = await this.getUserData(userId);
      if (!userData) {
        return null;
      }

      // Get transaction count
      const transactionCount = await this.getTransactionCount(userId);
      
      // Get airdrop count
      const airdropCount = await this.getAirdropCount(userId);

      return {
        userId: userId,
        displayName: userData.displayName || `User${userId.substring(0, 8)}`,
        walletAddress: privacySettings.hideWalletAddress ? undefined : userData.walletAddress,
        adaHandle: privacySettings.hideAdaHandle ? undefined : userData.adaHandle,
        isPublic: privacySettings.publicProfile,
        transactionCount: transactionCount,
        airdropCount: airdropCount
      };
    } catch (error) {
      console.error('Error getting public profile:', error);
      return null;
    }
  }

  /**
   * Get user data (simplified)
   */
  private async getUserData(userId: string): Promise<{
    displayName?: string;
    walletAddress?: string;
    adaHandle?: string;
  } | null> {
    try {
      // In production, this would fetch from user service
      // For now, return mock data
      return {
        displayName: `User${userId.substring(0, 8)}`,
        walletAddress: `addr1${userId.substring(0, 20)}`,
        adaHandle: `@user${userId.substring(0, 6)}`
      };
    } catch (error) {
      console.error('Error getting user data:', error);
      return null;
    }
  }

  /**
   * Get transaction count
   */
  private async getTransactionCount(userId: string): Promise<number> {
    try {
      // In production, this would count actual transactions
      // For now, return mock count
      return Math.floor(Math.random() * 100);
    } catch (error) {
      console.error('Error getting transaction count:', error);
      return 0;
    }
  }

  /**
   * Get airdrop count
   */
  private async getAirdropCount(userId: string): Promise<number> {
    try {
      // In production, this would count actual airdrops
      // For now, return mock count
      return Math.floor(Math.random() * 50);
    } catch (error) {
      console.error('Error getting airdrop count:', error);
      return 0;
    }
  }

  /**
   * Check if user allows airdrops
   */
  public async allowsAirdrops(userId: string): Promise<boolean> {
    try {
      const privacySettings = await this.getPrivacySettings(userId);
      return privacySettings?.allowAirdrops || false;
    } catch (error) {
      console.error('Error checking airdrop permission:', error);
      return false;
    }
  }

  /**
   * Check if user shows transactions
   */
  public async showsTransactions(userId: string): Promise<boolean> {
    try {
      const privacySettings = await this.getPrivacySettings(userId);
      return privacySettings?.showTransactions || false;
    } catch (error) {
      console.error('Error checking transaction visibility:', error);
      return false;
    }
  }

  /**
   * Get display name for user
   */
  public async getDisplayName(userId: string): Promise<string> {
    try {
      const privacySettings = await this.getPrivacySettings(userId);
      const userData = await this.getUserData(userId);
      
      if (privacySettings?.useDisplayName && userData?.displayName) {
        return userData.displayName;
      }
      
      return `User${userId.substring(0, 8)}`;
    } catch (error) {
      console.error('Error getting display name:', error);
      return `User${userId.substring(0, 8)}`;
    }
  }

  /**
   * Get privacy level description
   */
  public getPrivacyLevelDescription(settings: PrivacySettings): string {
    if (settings.useDisplayName && settings.hideWalletAddress && settings.hideAdaHandle) {
      return 'Maximum Privacy - Display name only';
    } else if (settings.hideWalletAddress && settings.hideAdaHandle) {
      return 'High Privacy - Wallet details hidden';
    } else if (settings.hideWalletAddress || settings.hideAdaHandle) {
      return 'Medium Privacy - Some details hidden';
    } else {
      return 'Low Privacy - All details visible';
    }
  }

  /**
   * Get privacy recommendations
   */
  public getPrivacyRecommendations(): string[] {
    return [
      'Use display name only for maximum privacy',
      'Hide wallet address to prevent tracking',
      'Hide ADA handle to maintain anonymity',
      'Enable public profile only if comfortable',
      'Allow airdrops to receive tokens',
      'Show transactions only to trusted users'
    ];
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache status
   */
  public getCacheStatus(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}

export default PrivacyService;
