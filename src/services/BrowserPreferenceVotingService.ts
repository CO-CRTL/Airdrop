/**
 * Browser Preference Voting Service
 * Tracks browser preferences as login methods
 * Shows real-time public stats and allows users to switch preferences
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import { getCurrentUser } from 'aws-amplify/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

const client = generateClient<Schema>();

export interface BrowserPreference {
  userId: string;
  browserId: string;
  setAt: Date;
  epoch?: number;
}

export interface BrowserVotingStats {
  totalVotes: number;
  byBrowser: Record<string, {
    browserId: string;
    votes: number;
    percentage: number;
    rank: number;
  }>;
  top5: Array<{
    browserId: string;
    votes: number;
    percentage: number;
  }>;
  userPreference?: string;
}

class BrowserPreferenceVotingService {
  private static instance: BrowserPreferenceVotingService;
  private readonly STORAGE_KEY = 'browser_preference_votes';

  private constructor() {}

  public static getInstance(): BrowserPreferenceVotingService {
    if (!BrowserPreferenceVotingService.instance) {
      BrowserPreferenceVotingService.instance = new BrowserPreferenceVotingService();
    }
    return BrowserPreferenceVotingService.instance;
  }

  /**
   * Set user's browser preference
   */
  async setBrowserPreference(userId: string, browserId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Get current epoch (5-day epochs)
      const epochService = await import('./RealTimeEpochService');
      const epochData = epochService.default.getInstance().getEpochData();
      const currentEpoch = epochData?.currentEpoch || 0;

      // Store preference
      const preference: BrowserPreference = {
        userId,
        browserId,
        setAt: new Date(),
        epoch: currentEpoch,
      };

      // Save to local storage first
      await AsyncStorage.setItem(`${this.STORAGE_KEY}_${userId}`, JSON.stringify(preference));

      // Try to save to backend (if OAuthConnection model supports it, or create new model)
      // For now, we'll use a local aggregation approach
      await this.updateBrowserVoteCount(browserId, 1);

      return { success: true };
    } catch (error) {
      console.error('Error setting browser preference:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set browser preference',
      };
    }
  }

  /**
   * Get user's current browser preference
   */
  async getUserPreference(userId: string): Promise<string | null> {
    try {
      const stored = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${userId}`);
      if (stored) {
        const preference: BrowserPreference = JSON.parse(stored);
        return preference.browserId;
      }
      return null;
    } catch (error) {
      console.error('Error getting user preference:', error);
      return null;
    }
  }

  /**
   * Get real-time browser voting stats
   */
  async getBrowserVotingStats(userId?: string): Promise<BrowserVotingStats> {
    try {
      // Get all preferences from storage (aggregated)
      const allPreferences = await this.getAllPreferences();
      
      // Count votes by browser
      const byBrowser: Record<string, number> = {};
      let totalVotes = 0;

      allPreferences.forEach((pref) => {
        if (!byBrowser[pref.browserId]) {
          byBrowser[pref.browserId] = 0;
        }
        byBrowser[pref.browserId] += 1;
        totalVotes += 1;
      });

      // Calculate percentages and rank
      const browserStats: Array<{ browserId: string; votes: number; percentage: number }> = [];
      
      Object.entries(byBrowser).forEach(([browserId, votes]) => {
        browserStats.push({
          browserId,
          votes,
          percentage: totalVotes > 0 ? (votes / totalVotes) * 100 : 0,
        });
      });

      // Sort by votes (descending)
      browserStats.sort((a, b) => b.votes - a.votes);

      // Get top 5
      const top5 = browserStats.slice(0, 5);

      // Build byBrowser record with rank
      const byBrowserWithRank: Record<string, {
        browserId: string;
        votes: number;
        percentage: number;
        rank: number;
      }> = {};

      browserStats.forEach((stat, index) => {
        byBrowserWithRank[stat.browserId] = {
          ...stat,
          rank: index + 1,
        };
      });

      // Get user preference if userId provided
      let userPreference: string | undefined;
      if (userId) {
        userPreference = await this.getUserPreference(userId) || undefined;
      }

      return {
        totalVotes,
        byBrowser: byBrowserWithRank,
        top5,
        userPreference,
      };
    } catch (error) {
      console.error('Error getting browser voting stats:', error);
      return {
        totalVotes: 0,
        byBrowser: {},
        top5: [],
        userPreference: userId ? await this.getUserPreference(userId) || undefined : undefined,
      };
    }
  }

  /**
   * Get all preferences (aggregated from storage)
   * In production, this would query a backend service
   */
  private async getAllPreferences(): Promise<BrowserPreference[]> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const preferenceKeys = keys.filter(key => key.startsWith(`${this.STORAGE_KEY}_`));
      
      const preferences: BrowserPreference[] = [];
      for (const key of preferenceKeys) {
        const stored = await AsyncStorage.getItem(key);
        if (stored) {
          preferences.push(JSON.parse(stored));
        }
      }
      
      return preferences;
    } catch (error) {
      console.error('Error getting all preferences:', error);
      return [];
    }
  }

  /**
   * Update browser vote count (local aggregation)
   */
  private async updateBrowserVoteCount(browserId: string, delta: number): Promise<void> {
    try {
      const statsKey = `${this.STORAGE_KEY}_stats`;
      const stored = await AsyncStorage.getItem(statsKey);
      const stats: Record<string, number> = stored ? JSON.parse(stored) : {};
      
      stats[browserId] = (stats[browserId] || 0) + delta;
      
      await AsyncStorage.setItem(statsKey, JSON.stringify(stats));
    } catch (error) {
      console.error('Error updating browser vote count:', error);
    }
  }

  /**
   * Get browser stats by epoch (for on-chain tracking)
   */
  async getBrowserStatsByEpoch(epoch: number): Promise<Record<string, number>> {
    try {
      const allPreferences = await this.getAllPreferences();
      const epochStats: Record<string, number> = {};

      allPreferences.forEach((pref) => {
        if (pref.epoch === epoch) {
          epochStats[pref.browserId] = (epochStats[pref.browserId] || 0) + 1;
        }
      });

      return epochStats;
    } catch (error) {
      console.error('Error getting browser stats by epoch:', error);
      return {};
    }
  }
}

export default BrowserPreferenceVotingService;

