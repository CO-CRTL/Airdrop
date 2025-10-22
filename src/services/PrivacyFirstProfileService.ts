/**
 * PrivacyFirstProfileService
 * Privacy-first profile viewing with granular controls
 * On-chain data always visible, social data opt-in
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface OnChainProfileData {
  walletAddress: string;
  pyBalance: number;
  totalAirdrops: number;
  stakingStatus: boolean;
  stakingPool?: string;
  stakingAmount?: number;
  transactionCount: number;
  lastActivity: Date;
}

export interface SocialProfileData {
  friends: number;
  quests: number;
  gamingStats: any;
  socialActivity: any[];
  profileViews: number;
  timeOnline: number;
}

export interface OAuthConnectionData {
  discord?: {
    connected: boolean;
    username?: string;
    avatar?: string;
  };
  google?: {
    connected: boolean;
    name?: string;
    email?: string;
  };
  twitch?: {
    connected: boolean;
    username?: string;
    displayName?: string;
  };
}

export interface PrivacySettings {
  walletAddress: string;
  publicProfile: boolean;
  showFriends: boolean;
  showQuests: boolean;
  showGamingStats: boolean;
  showSocialActivity: boolean;
  showProfileViews: boolean;
  showTimeOnline: boolean;
  showOAuthConnections: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProfileViewResult {
  onChainData: OnChainProfileData;
  socialData?: Partial<SocialProfileData>;
  oauthConnections?: Partial<OAuthConnectionData>;
  isPublic: boolean;
  privacyLevel: 'maximum' | 'high' | 'medium' | 'low';
}

class PrivacyFirstProfileService {
  private static instance: PrivacyFirstProfileService;

  private constructor() {}

  public static getInstance(): PrivacyFirstProfileService {
    if (!PrivacyFirstProfileService.instance) {
      PrivacyFirstProfileService.instance = new PrivacyFirstProfileService();
    }
    return PrivacyFirstProfileService.instance;
  }

  /**
   * Get profile data for viewing
   */
  public async getProfileData(
    viewerWallet: string,
    targetWallet: string
  ): Promise<ProfileViewResult> {
    try {
      // Always get on-chain data (public blockchain data)
      const onChainData = await this.getOnChainData(targetWallet);

      // Get privacy settings
      const privacySettings = await this.getPrivacySettings(targetWallet);

      if (!privacySettings.publicProfile) {
        return {
          onChainData,
          isPublic: false,
          privacyLevel: 'maximum'
        };
      }

      const result: ProfileViewResult = {
        onChainData,
        isPublic: true,
        privacyLevel: this.calculatePrivacyLevel(privacySettings)
      };

      // Add social data if opted in
      if (privacySettings.showFriends || privacySettings.showQuests || 
          privacySettings.showGamingStats || privacySettings.showSocialActivity ||
          privacySettings.showProfileViews || privacySettings.showTimeOnline) {
        
        result.socialData = {};
        
        if (privacySettings.showFriends) {
          result.socialData.friends = await this.getFriendsCount(targetWallet);
        }
        if (privacySettings.showQuests) {
          result.socialData.quests = await this.getQuestsCompleted(targetWallet);
        }
        if (privacySettings.showGamingStats) {
          result.socialData.gamingStats = await this.getGamingStats(targetWallet);
        }
        if (privacySettings.showSocialActivity) {
          result.socialData.socialActivity = await this.getSocialActivity(targetWallet);
        }
        if (privacySettings.showProfileViews) {
          result.socialData.profileViews = await this.getProfileViews(targetWallet);
        }
        if (privacySettings.showTimeOnline) {
          result.socialData.timeOnline = await this.getTimeOnline(targetWallet);
        }
      }

      // Add OAuth connections if opted in
      if (privacySettings.showOAuthConnections) {
        result.oauthConnections = await this.getOAuthConnections(targetWallet);
      }

      return result;

    } catch (error) {
      console.error('Error getting profile data:', error);
      return {
        onChainData: await this.getOnChainData(targetWallet),
        isPublic: false,
        privacyLevel: 'maximum'
      };
    }
  }

  /**
   * Update privacy settings
   */
  public async updatePrivacySettings(
    walletAddress: string,
    settings: Partial<PrivacySettings>
  ): Promise<{
    success: boolean;
    signature?: string;
    error?: string;
  }> {
    try {
      // Generate message for privacy changes
      const message = `Update privacy settings - ${JSON.stringify(settings)} - ${Date.now()}`;
      
      // In a real implementation, this would request message signing
      // For now, we'll simulate the signature
      const signature = `sig_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Update privacy settings
      await this.savePrivacySettings(walletAddress, settings);

      return {
        success: true,
        signature
      };

    } catch (error) {
      console.error('Error updating privacy settings:', error);
      return {
        success: false,
        error: 'Failed to update privacy settings'
      };
    }
  }

  /**
   * Get on-chain data (always visible)
   */
  private async getOnChainData(walletAddress: string): Promise<OnChainProfileData> {
    try {
      // In a real implementation, this would query the Cardano blockchain
      // For now, we'll return mock data
      return {
        walletAddress,
        pyBalance: Math.floor(Math.random() * 1000),
        totalAirdrops: Math.floor(Math.random() * 50),
        stakingStatus: Math.random() > 0.5,
        stakingPool: Math.random() > 0.5 ? 'POOL123' : undefined,
        stakingAmount: Math.random() > 0.5 ? Math.floor(Math.random() * 10000) : undefined,
        transactionCount: Math.floor(Math.random() * 100),
        lastActivity: new Date()
      };
    } catch (error) {
      console.error('Error getting on-chain data:', error);
      return {
        walletAddress,
        pyBalance: 0,
        totalAirdrops: 0,
        stakingStatus: false,
        transactionCount: 0,
        lastActivity: new Date()
      };
    }
  }

  /**
   * Get privacy settings
   */
  private async getPrivacySettings(walletAddress: string): Promise<PrivacySettings> {
    try {
      const result = await client.models.PrivacySettings.list({
        filter: { walletAddress: { eq: walletAddress } }
      });

      if (result.data && result.data.length > 0) {
        const settings = result.data[0];
        return {
          walletAddress: settings.walletAddress,
          publicProfile: settings.publicProfile,
          showFriends: settings.showFriends,
          showQuests: settings.showQuests,
          showGamingStats: settings.showGamingStats,
          showSocialActivity: settings.showSocialActivity,
          showProfileViews: settings.showProfileViews,
          showTimeOnline: settings.showTimeOnline,
          showOAuthConnections: settings.showOAuthConnections,
          createdAt: new Date(settings.createdAt),
          updatedAt: new Date(settings.updatedAt)
        };
      }

      // Create default privacy settings (maximum privacy)
      return await this.createDefaultPrivacySettings(walletAddress);

    } catch (error) {
      console.error('Error getting privacy settings:', error);
      return await this.createDefaultPrivacySettings(walletAddress);
    }
  }

  /**
   * Create default privacy settings (maximum privacy)
   */
  private async createDefaultPrivacySettings(walletAddress: string): Promise<PrivacySettings> {
    const now = new Date();
    const settings: PrivacySettings = {
      walletAddress,
      publicProfile: false,
      showFriends: false,
      showQuests: false,
      showGamingStats: false,
      showSocialActivity: false,
      showProfileViews: false,
      showTimeOnline: false,
      showOAuthConnections: false,
      createdAt: now,
      updatedAt: now
    };

    await this.savePrivacySettings(walletAddress, settings);
    return settings;
  }

  /**
   * Save privacy settings
   */
  private async savePrivacySettings(
    walletAddress: string,
    settings: Partial<PrivacySettings>
  ): Promise<void> {
    try {
      const existingSettings = await this.getPrivacySettings(walletAddress);
      
      const updatedSettings = {
        ...existingSettings,
        ...settings,
        updatedAt: new Date()
      };

      await client.models.PrivacySettings.create({
        walletAddress: updatedSettings.walletAddress,
        publicProfile: updatedSettings.publicProfile,
        showFriends: updatedSettings.showFriends,
        showQuests: updatedSettings.showQuests,
        showGamingStats: updatedSettings.showGamingStats,
        showSocialActivity: updatedSettings.showSocialActivity,
        showProfileViews: updatedSettings.showProfileViews,
        showTimeOnline: updatedSettings.showTimeOnline,
        showOAuthConnections: updatedSettings.showOAuthConnections,
        createdAt: updatedSettings.createdAt.toISOString(),
        updatedAt: updatedSettings.updatedAt.toISOString()
      });
    } catch (error) {
      console.error('Error saving privacy settings:', error);
      throw error;
    }
  }

  /**
   * Calculate privacy level
   */
  private calculatePrivacyLevel(settings: PrivacySettings): 'maximum' | 'high' | 'medium' | 'low' {
    const visibleSettings = [
      settings.showFriends,
      settings.showQuests,
      settings.showGamingStats,
      settings.showSocialActivity,
      settings.showProfileViews,
      settings.showTimeOnline,
      settings.showOAuthConnections
    ].filter(Boolean).length;

    if (visibleSettings === 0) return 'maximum';
    if (visibleSettings <= 2) return 'high';
    if (visibleSettings <= 4) return 'medium';
    return 'low';
  }

  /**
   * Get social data (mock implementations)
   */
  private async getFriendsCount(walletAddress: string): Promise<number> {
    return Math.floor(Math.random() * 100);
  }

  private async getQuestsCompleted(walletAddress: string): Promise<number> {
    return Math.floor(Math.random() * 50);
  }

  private async getGamingStats(walletAddress: string): Promise<any> {
    return {
      gamesPlayed: Math.floor(Math.random() * 20),
      achievements: Math.floor(Math.random() * 100),
      playTime: Math.floor(Math.random() * 1000)
    };
  }

  private async getSocialActivity(walletAddress: string): Promise<any[]> {
    return [];
  }

  private async getProfileViews(walletAddress: string): Promise<number> {
    return Math.floor(Math.random() * 1000);
  }

  private async getTimeOnline(walletAddress: string): Promise<number> {
    return Math.floor(Math.random() * 10000);
  }

  private async getOAuthConnections(walletAddress: string): Promise<OAuthConnectionData> {
    return {
      discord: {
        connected: Math.random() > 0.5,
        username: Math.random() > 0.5 ? 'user123' : undefined,
        avatar: Math.random() > 0.5 ? 'avatar_url' : undefined
      },
      google: {
        connected: Math.random() > 0.5,
        name: Math.random() > 0.5 ? 'John Doe' : undefined,
        email: Math.random() > 0.5 ? 'john@example.com' : undefined
      },
      twitch: {
        connected: Math.random() > 0.5,
        username: Math.random() > 0.5 ? 'streamer123' : undefined,
        displayName: Math.random() > 0.5 ? 'Streamer' : undefined
      }
    };
  }

  /**
   * Get privacy recommendations
   */
  public getPrivacyRecommendations(): string[] {
    return [
      'Keep profile private for maximum privacy',
      'Only show on-chain data (always public)',
      'Opt-in to social features gradually',
      'Review privacy settings regularly',
      'Use message signing for privacy changes'
    ];
  }
}

export default PrivacyFirstProfileService;
