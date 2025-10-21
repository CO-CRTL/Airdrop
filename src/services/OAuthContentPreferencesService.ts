import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import ContentRecommendationEngine from './ContentRecommendationEngine';

const client = generateClient<Schema>();

export interface OAuthContentPreferences {
  userId: string;
  platformPreferences: {
    [platformId: string]: {
      enabled: boolean;
      weight: number; // 0-1, affects algorithm ranking
      categories: string[];
      lastUpdated: Date;
    };
  };
  globalPreferences: {
    feed: {
      enabled: boolean;
      categories: string[];
      parentalControl: boolean;
    };
    watch: {
      enabled: boolean;
      categories: string[];
      parentalControl: boolean;
    };
    listen: {
      enabled: boolean;
      categories: string[];
      parentalControl: boolean;
    };
    learn: {
      enabled: boolean;
      categories: string[];
      parentalControl: boolean;
    };
  };
  algorithmSettings: {
    useOAuthData: boolean;
    platformWeightMultiplier: number; // 1.0 = normal, >1.0 = boost OAuth platforms
    trophyBoost: boolean;
    socialSignals: boolean;
  };
  lastUpdated: Date;
}

export interface PlatformContentData {
  platformId: string;
  platformName: string;
  contentTypes: string[];
  engagementScore: number;
  userActivity: number;
  lastUsed: Date;
}

export default class OAuthContentPreferencesService {
  private static instance: OAuthContentPreferencesService;
  private recommendationEngine: ContentRecommendationEngine;

  private constructor() {
    this.recommendationEngine = ContentRecommendationEngine.getInstance();
  }

  public static getInstance(): OAuthContentPreferencesService {
    if (!OAuthContentPreferencesService.instance) {
      OAuthContentPreferencesService.instance = new OAuthContentPreferencesService();
    }
    return OAuthContentPreferencesService.instance;
  }

  /**
   * Get user's OAuth content preferences
   */
  async getOAuthContentPreferences(userId: string): Promise<OAuthContentPreferences> {
    try {
      const { data: preferences } = await client.models.OAuthContentPreferences.list({
        filter: { userId: { eq: userId } },
        limit: 1,
      });

      if (preferences && preferences.length > 0) {
        return this.convertToOAuthContentPreferences(preferences[0]);
      }

      // Initialize default preferences
      return this.initializeOAuthContentPreferences(userId);
    } catch (error) {
      console.error('Error getting OAuth content preferences:', error);
      return this.initializeOAuthContentPreferences(userId);
    }
  }

  /**
   * Update OAuth content preferences
   */
  async updateOAuthContentPreferences(
    userId: string,
    preferences: OAuthContentPreferences
  ): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      if (!user) throw new Error('User not authenticated');

      // Update in database
      await client.models.OAuthContentPreferences.create({
        userId: preferences.userId,
        platformPreferences: JSON.stringify(preferences.platformPreferences),
        globalPreferences: JSON.stringify(preferences.globalPreferences),
        algorithmSettings: JSON.stringify(preferences.algorithmSettings),
        lastUpdated: preferences.lastUpdated.toISOString(),
      });

      // Update algorithm with new preferences
      await this.updateAlgorithmWithPreferences(userId, preferences);

      return true;
    } catch (error) {
      console.error('Error updating OAuth content preferences:', error);
      return false;
    }
  }

  /**
   * Toggle platform content preferences
   */
  async togglePlatformPreference(
    userId: string,
    platformId: string,
    enabled: boolean,
    weight?: number
  ): Promise<boolean> {
    try {
      const preferences = await this.getOAuthContentPreferences(userId);
      
      if (!preferences.platformPreferences[platformId]) {
        preferences.platformPreferences[platformId] = {
          enabled,
          weight: weight || 1.0,
          categories: [],
          lastUpdated: new Date(),
        };
      } else {
        preferences.platformPreferences[platformId].enabled = enabled;
        if (weight !== undefined) {
          preferences.platformPreferences[platformId].weight = weight;
        }
        preferences.platformPreferences[platformId].lastUpdated = new Date();
      }

      preferences.lastUpdated = new Date();
      return await this.updateOAuthContentPreferences(userId, preferences);
    } catch (error) {
      console.error('Error toggling platform preference:', error);
      return false;
    }
  }

  /**
   * Update platform categories
   */
  async updatePlatformCategories(
    userId: string,
    platformId: string,
    categories: string[]
  ): Promise<boolean> {
    try {
      const preferences = await this.getOAuthContentPreferences(userId);
      
      if (!preferences.platformPreferences[platformId]) {
        preferences.platformPreferences[platformId] = {
          enabled: true,
          weight: 1.0,
          categories,
          lastUpdated: new Date(),
        };
      } else {
        preferences.platformPreferences[platformId].categories = categories;
        preferences.platformPreferences[platformId].lastUpdated = new Date();
      }

      preferences.lastUpdated = new Date();
      return await this.updateOAuthContentPreferences(userId, preferences);
    } catch (error) {
      console.error('Error updating platform categories:', error);
      return false;
    }
  }

  /**
   * Get platform content data for algorithm
   */
  async getPlatformContentData(userId: string): Promise<PlatformContentData[]> {
    try {
      const preferences = await this.getOAuthContentPreferences(userId);
      const platformData: PlatformContentData[] = [];

      for (const [platformId, platformPref] of Object.entries(preferences.platformPreferences)) {
        if (platformPref.enabled) {
          // Get platform activity data
          const activityData = await this.getPlatformActivityData(userId, platformId);
          
          platformData.push({
            platformId,
            platformName: this.getPlatformName(platformId),
            contentTypes: platformPref.categories,
            engagementScore: activityData.engagementScore,
            userActivity: activityData.userActivity,
            lastUsed: activityData.lastUsed,
          });
        }
      }

      return platformData;
    } catch (error) {
      console.error('Error getting platform content data:', error);
      return [];
    }
  }

  /**
   * Calculate algorithm boost for OAuth platforms
   */
  async calculateOAuthAlgorithmBoost(
    userId: string,
    platformId: string
  ): Promise<number> {
    try {
      const preferences = await this.getOAuthContentPreferences(userId);
      const platformPref = preferences.platformPreferences[platformId];

      if (!platformPref || !platformPref.enabled) {
        return 0;
      }

      // Base weight from user preference
      let boost = platformPref.weight;

      // Apply algorithm settings multiplier
      if (preferences.algorithmSettings.useOAuthData) {
        boost *= preferences.algorithmSettings.platformWeightMultiplier;
      }

      // Get platform activity data for additional boost
      const activityData = await this.getPlatformActivityData(userId, platformId);
      const activityBoost = Math.min(activityData.userActivity * 0.1, 0.5); // Max 50% boost from activity

      boost += activityBoost;

      return Math.min(boost, 2.0); // Cap at 2x boost
    } catch (error) {
      console.error('Error calculating OAuth algorithm boost:', error);
      return 0;
    }
  }

  /**
   * Update algorithm with OAuth preferences
   */
  private async updateAlgorithmWithPreferences(
    userId: string,
    preferences: OAuthContentPreferences
  ): Promise<void> {
    try {
      // This would integrate with the ContentRecommendationEngine
      // to update the algorithm based on OAuth preferences
      
      const platformData = await this.getPlatformContentData(userId);
      
      // Update algorithm weights based on OAuth data
      for (const platform of platformData) {
        const boost = await this.calculateOAuthAlgorithmBoost(userId, platform.platformId);
        // This would call a method on ContentRecommendationEngine to update platform weights
        console.log(`Updated algorithm boost for ${platform.platformName}: ${boost}x`);
      }
    } catch (error) {
      console.error('Error updating algorithm with preferences:', error);
    }
  }

  /**
   * Get platform activity data
   */
  private async getPlatformActivityData(
    userId: string,
    platformId: string
  ): Promise<{
    engagementScore: number;
    userActivity: number;
    lastUsed: Date;
  }> {
    try {
      // Get OAuth connection data
      const { data: oauthConnections } = await client.models.OAuthConnection.list({
        filter: {
          userId: { eq: userId },
          provider: { eq: platformId },
        },
      });

      if (!oauthConnections || oauthConnections.length === 0) {
        return {
          engagementScore: 0,
          userActivity: 0,
          lastUsed: new Date(0),
        };
      }

      // Get activity logs for this platform
      const { data: activityLogs } = await client.models.ActivityLog.list({
        filter: {
          userId: { eq: userId },
          platform: { eq: platformId },
        },
        sortDirection: 'DESC',
        limit: 100,
      });

      const recentActivity = activityLogs?.filter(log => {
        const logDate = new Date(log.createdAt || '');
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        return logDate > weekAgo;
      }) || [];

      const engagementScore = Math.min(recentActivity.length / 10, 1.0); // Max 1.0
      const userActivity = recentActivity.length;
      const lastUsed = activityLogs && activityLogs.length > 0 
        ? new Date(activityLogs[0].createdAt || '')
        : new Date(0);

      return {
        engagementScore,
        userActivity,
        lastUsed,
      };
    } catch (error) {
      console.error('Error getting platform activity data:', error);
      return {
        engagementScore: 0,
        userActivity: 0,
        lastUsed: new Date(0),
      };
    }
  }

  /**
   * Get platform name from ID
   */
  private getPlatformName(platformId: string): string {
    const platformNames: { [key: string]: string } = {
      'google': 'Google',
      'discord': 'Discord',
      'github': 'GitHub',
      'linkedin': 'LinkedIn',
      'twitter': 'Twitter',
      'facebook': 'Facebook',
      'instagram': 'Instagram',
      'youtube': 'YouTube',
      'twitch': 'Twitch',
      'tiktok': 'TikTok',
      'spotify': 'Spotify',
      'netflix': 'Netflix',
    };
    return platformNames[platformId] || platformId;
  }

  /**
   * Initialize default OAuth content preferences
   */
  private initializeOAuthContentPreferences(userId: string): OAuthContentPreferences {
    return {
      userId,
      platformPreferences: {},
      globalPreferences: {
        feed: {
          enabled: true,
          categories: ['all'],
          parentalControl: false,
        },
        watch: {
          enabled: true,
          categories: ['all'],
          parentalControl: false,
        },
        listen: {
          enabled: true,
          categories: ['all'],
          parentalControl: false,
        },
        learn: {
          enabled: true,
          categories: ['all'],
          parentalControl: false,
        },
      },
      algorithmSettings: {
        useOAuthData: true,
        platformWeightMultiplier: 1.2, // 20% boost for OAuth platforms
        trophyBoost: true,
        socialSignals: true,
      },
      lastUpdated: new Date(),
    };
  }

  /**
   * Convert database record to OAuthContentPreferences
   */
  private convertToOAuthContentPreferences(dbRecord: any): OAuthContentPreferences {
    return {
      userId: dbRecord.userId,
      platformPreferences: JSON.parse(dbRecord.platformPreferences || '{}'),
      globalPreferences: JSON.parse(dbRecord.globalPreferences || '{}'),
      algorithmSettings: JSON.parse(dbRecord.algorithmSettings || '{}'),
      lastUpdated: new Date(dbRecord.lastUpdated),
    };
  }

  /**
   * Get OAuth platforms that affect algorithm
   */
  async getAlgorithmAffectingPlatforms(userId: string): Promise<string[]> {
    try {
      const preferences = await this.getOAuthContentPreferences(userId);
      return Object.entries(preferences.platformPreferences)
        .filter(([_, pref]) => pref.enabled && pref.weight > 0)
        .map(([platformId, _]) => platformId);
    } catch (error) {
      console.error('Error getting algorithm affecting platforms:', error);
      return [];
    }
  }

  /**
   * Reset OAuth preferences to default
   */
  async resetOAuthPreferences(userId: string): Promise<boolean> {
    try {
      const defaultPreferences = this.initializeOAuthContentPreferences(userId);
      return await this.updateOAuthContentPreferences(userId, defaultPreferences);
    } catch (error) {
      console.error('Error resetting OAuth preferences:', error);
      return false;
    }
  }
}
