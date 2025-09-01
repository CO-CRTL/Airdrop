import { getCurrentUser } from 'aws-amplify/auth';
import { client } from '../aws-config';

export interface GlobalStats {
  snekBurned: number;
  coDispensed: number;
  totalNewUsers: number;
  totalPlatformCO: number;
  dailyPlatformClicks: number;
  lastUpdated: string;
}

export default class GlobalStatsService {
  private static instance: GlobalStatsService;
  private cache: GlobalStats | null = null;
  private lastFetch: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  private constructor() {}

  public static getInstance(): GlobalStatsService {
    if (!GlobalStatsService.instance) {
      GlobalStatsService.instance = new GlobalStatsService();
    }
    return GlobalStatsService.instance;
  }

  /**
   * Get current global platform statistics
   */
  async getGlobalStats(): Promise<GlobalStats> {
    try {
      // Check cache first
      const now = Date.now();
      if (this.cache && (now - this.lastFetch) < this.CACHE_DURATION) {
        return this.cache;
      }

      // Fetch from database
      const { data: globalStats } = await client.models.GlobalStats.list({
        limit: 1
      });

      if (globalStats && globalStats.length > 0) {
        const stats = globalStats[0];
        this.cache = {
          snekBurned: stats.snekBurned || 0,
          coDispensed: stats.coDispensed || 0,
          totalNewUsers: stats.totalNewUsers || 0,
          totalPlatformCO: stats.totalPlatformCO || 0,
          dailyPlatformClicks: stats.dailyPlatformClicks || 0,
          lastUpdated: stats.lastUpdated || new Date().toISOString()
        };
        this.lastFetch = now;
        return this.cache;
      }

      // Return default stats if none exist
      const defaultStats: GlobalStats = {
        snekBurned: 0,
        coDispensed: 0,
        totalNewUsers: 0,
        totalPlatformCO: 0,
        dailyPlatformClicks: 0,
        lastUpdated: new Date().toISOString()
      };

      this.cache = defaultStats;
      this.lastFetch = now;
      return defaultStats;
    } catch (error) {
      console.error('Error fetching global stats:', error);
      
      // Return cached data if available, otherwise defaults
      if (this.cache) {
        return this.cache;
      }

      return {
        snekBurned: 0,
        coDispensed: 0,
        totalNewUsers: 0,
        totalPlatformCO: 0,
        dailyPlatformClicks: 0,
        lastUpdated: new Date().toISOString()
      };
    }
  }

  /**
   * Update global platform statistics
   */
  async updateGlobalStats(updates: Partial<GlobalStats>): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Get current stats
      const currentStats = await this.getGlobalStats();
      
      // Update with new values
      const updatedStats = {
        ...currentStats,
        ...updates,
        lastUpdated: new Date().toISOString()
      };

      // Create or update global stats record
      const { data: existingStats } = await client.models.GlobalStats.list({
        limit: 1
      });

      if (existingStats && existingStats.length > 0) {
        await client.models.GlobalStats.update({
          id: existingStats[0].id,
          ...updatedStats
        });
      } else {
        await client.models.GlobalStats.create({
          id: 'global-stats',
          ...updatedStats
        });
      }

      // Update cache
      this.cache = updatedStats;
      this.lastFetch = Date.now();

      return true;
    } catch (error) {
      console.error('Error updating global stats:', error);
      return false;
    }
  }

  /**
   * Increment specific global stats
   */
  async incrementStats(increments: {
    snekBurned?: number;
    coDispensed?: number;
    totalNewUsers?: number;
    totalPlatformCO?: number;
    dailyPlatformClicks?: number;
  }): Promise<boolean> {
    try {
      const currentStats = await this.getGlobalStats();
      
      const updates: Partial<GlobalStats> = {};
      
      if (increments.snekBurned) {
        updates.snekBurned = currentStats.snekBurned + increments.snekBurned;
      }
      if (increments.coDispensed) {
        updates.coDispensed = currentStats.coDispensed + increments.coDispensed;
      }
      if (increments.totalNewUsers) {
        updates.totalNewUsers = currentStats.totalNewUsers + increments.totalNewUsers;
      }
      if (increments.totalPlatformCO) {
        updates.totalPlatformCO = currentStats.totalPlatformCO + increments.totalPlatformCO;
      }
      if (increments.dailyPlatformClicks) {
        updates.dailyPlatformClicks = currentStats.dailyPlatformClicks + increments.dailyPlatformClicks;
      }

      return await this.updateGlobalStats(updates);
    } catch (error) {
      console.error('Error incrementing global stats:', error);
      return false;
    }
  }

  /**
   * Reset daily platform clicks (called by daily scheduler)
   */
  async resetDailyPlatformClicks(): Promise<boolean> {
    try {
      const currentStats = await this.getGlobalStats();
      return await this.updateGlobalStats({
        dailyPlatformClicks: 0
      });
    } catch (error) {
      console.error('Error resetting daily platform clicks:', error);
      return false;
    }
  }

  /**
   * Get new users count from real-time data
   */
  async getNewUsersCount(): Promise<number> {
    try {
      // Count users who have been active in the last 24 hours
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      const { data: recentActivity } = await client.models.ActivityStats.list({
        filter: {
          date: { gte: yesterday.toISOString().split('T')[0] }
        }
      });

      return recentActivity ? recentActivity.length : 0;
    } catch (error) {
      console.error('Error getting new users count:', error);
      return 0;
    }
  }
}
