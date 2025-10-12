import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface BotStats {
  platform: 'discord' | 'slack' | 'whatsapp';
  totalBots: number;
  activeBots: number;
  totalPy: number;
  totalPlays: number;
  pyPerBot: number;
  playsPerBot: number;
  lastUpdated: string;
}

export interface TotalBotStats {
  totalBots: number;
  activeBots: number;
  totalPy: number;
  totalPlays: number;
  discordStats: BotStats;
  slackStats: BotStats;
  whatsappStats: BotStats;
  lastUpdated: string;
}

class BotStatsService {
  private static instance: BotStatsService;
  private cache: Map<string, BotStats> = new Map();
  private totalCache: TotalBotStats | null = null;
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  public static getInstance(): BotStatsService {
    if (!BotStatsService.instance) {
      BotStatsService.instance = new BotStatsService();
    }
    return BotStatsService.instance;
  }

  /**
   * Get stats for a specific platform
   */
  public async getPlatformStats(platform: 'discord' | 'slack' | 'whatsapp'): Promise<BotStats> {
    const cacheKey = `bot_stats_${platform}`;
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    try {
      const stats = await this.fetchPlatformStats(platform);
      
      // Cache the result
      this.cache.set(cacheKey, stats);
      this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_DURATION);

      return stats;
    } catch (error) {
      console.error(`Error fetching ${platform} stats:`, error);
      return this.getEmptyStats(platform);
    }
  }

  /**
   * Get total stats across all platforms
   */
  public async getTotalStats(): Promise<TotalBotStats> {
    const cacheKey = 'total_bot_stats';
    
    // Check cache first
    if (this.isCacheValid(cacheKey) && this.totalCache) {
      return this.totalCache;
    }

    try {
      const [discordStats, slackStats, whatsappStats] = await Promise.all([
        this.getPlatformStats('discord'),
        this.getPlatformStats('slack'),
        this.getPlatformStats('whatsapp')
      ]);

      const totalStats: TotalBotStats = {
        totalBots: discordStats.totalBots + slackStats.totalBots + whatsappStats.totalBots,
        activeBots: discordStats.activeBots + slackStats.activeBots + whatsappStats.activeBots,
        totalPy: discordStats.totalPy + slackStats.totalPy + whatsappStats.totalPy,
        totalPlays: discordStats.totalPlays + slackStats.totalPlays + whatsappStats.totalPlays,
        discordStats,
        slackStats,
        whatsappStats,
        lastUpdated: new Date().toISOString()
      };

      // Cache the result
      this.totalCache = totalStats;
      this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_DURATION);

      return totalStats;
    } catch (error) {
      console.error('Error fetching total stats:', error);
      return this.getEmptyTotalStats();
    }
  }

  /**
   * Fetch platform-specific stats from database
   */
  private async fetchPlatformStats(platform: 'discord' | 'slack' | 'whatsapp'): Promise<BotStats> {
    try {
      // This would fetch from your actual database
      // For now, returning mock data based on platform
      const mockData = this.getMockPlatformData(platform);
      
      return {
        platform,
        totalBots: mockData.totalBots,
        activeBots: mockData.activeBots,
        totalPy: mockData.totalPy,
        totalPlays: mockData.totalPlays,
        pyPerBot: mockData.totalBots > 0 ? mockData.totalPy / mockData.totalBots : 0,
        playsPerBot: mockData.totalBots > 0 ? mockData.totalPlays / mockData.totalBots : 0,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error(`Error fetching ${platform} stats:`, error);
      return this.getEmptyStats(platform);
    }
  }

  /**
   * Get mock data for platforms (defaults to 0)
   */
  private getMockPlatformData(platform: 'discord' | 'slack' | 'whatsapp'): {
    totalBots: number;
    activeBots: number;
    totalPy: number;
    totalPlays: number;
  } {
    // All platforms default to 0 for new installations
    return {
      totalBots: 0,
      activeBots: 0,
      totalPy: 0,
      totalPlays: 0
    };
  }

  /**
   * Get empty stats for a platform
   */
  private getEmptyStats(platform: 'discord' | 'slack' | 'whatsapp'): BotStats {
    return {
      platform,
      totalBots: 0,
      activeBots: 0,
      totalPy: 0,
      totalPlays: 0,
      pyPerBot: 0,
      playsPerBot: 0,
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Get empty total stats
   */
  private getEmptyTotalStats(): TotalBotStats {
    const emptyPlatformStats = this.getEmptyStats('discord');
    return {
      totalBots: 0,
      activeBots: 0,
      totalPy: 0,
      totalPlays: 0,
      discordStats: emptyPlatformStats,
      slackStats: { ...emptyPlatformStats, platform: 'slack' },
      whatsappStats: { ...emptyPlatformStats, platform: 'whatsapp' },
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Record Py earned for a platform
   */
  public async recordPyEarned(platform: 'discord' | 'slack' | 'whatsapp', amount: number): Promise<void> {
    try {
      await client.models.BotPyEarning.create({
        platform,
        amount,
        timestamp: new Date().toISOString()
      });
      
      // Clear cache to force refresh
      this.clearCache();
    } catch (error) {
      console.error(`Error recording Py earned for ${platform}:`, error);
    }
  }

  /**
   * Record play for a platform
   */
  public async recordPlay(platform: 'discord' | 'slack' | 'whatsapp', userId: string): Promise<void> {
    try {
      await client.models.BotPlay.create({
        platform,
        userId,
        timestamp: new Date().toISOString()
      });
      
      // Clear cache to force refresh
      this.clearCache();
    } catch (error) {
      console.error(`Error recording play for ${platform}:`, error);
    }
  }

  /**
   * Get platform ranking by Py
   */
  public async getPlatformRanking(): Promise<Array<{
    platform: 'discord' | 'slack' | 'whatsapp';
    rank: number;
    totalPy: number;
    totalPlays: number;
    averagePyPerPlay: number;
  }>> {
    try {
      const totalStats = await this.getTotalStats();
      
      const platforms = [
        {
          platform: 'discord' as const,
          totalPy: totalStats.discordStats.totalPy,
          totalPlays: totalStats.discordStats.totalPlays,
          averagePyPerPlay: totalStats.discordStats.totalPlays > 0 
            ? totalStats.discordStats.totalPy / totalStats.discordStats.totalPlays 
            : 0
        },
        {
          platform: 'slack' as const,
          totalPy: totalStats.slackStats.totalPy,
          totalPlays: totalStats.slackStats.totalPlays,
          averagePyPerPlay: totalStats.slackStats.totalPlays > 0 
            ? totalStats.slackStats.totalPy / totalStats.slackStats.totalPlays 
            : 0
        },
        {
          platform: 'whatsapp' as const,
          totalPy: totalStats.whatsappStats.totalPy,
          totalPlays: totalStats.whatsappStats.totalPlays,
          averagePyPerPlay: totalStats.whatsappStats.totalPlays > 0 
            ? totalStats.whatsappStats.totalPy / totalStats.whatsappStats.totalPlays 
            : 0
        }
      ];

      // Sort by total Py
      platforms.sort((a, b) => b.totalPy - a.totalPy);

      return platforms.map((platform, index) => ({
        ...platform,
        rank: index + 1
      }));
    } catch (error) {
      console.error('Error getting platform ranking:', error);
      return [];
    }
  }

  /**
   * Check if cache is still valid
   */
  private isCacheValid(key: string): boolean {
    const expiry = this.cacheExpiry.get(key);
    if (!expiry) return false;
    return Date.now() < expiry;
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
    this.cacheExpiry.clear();
    this.totalCache = null;
  }

  /**
   * Get cache status
   */
  public getCacheStatus(): {
    cachedPlatforms: string[];
    totalCached: boolean;
    cacheSize: number;
  } {
    return {
      cachedPlatforms: Array.from(this.cache.keys()),
      totalCached: !!this.totalCache,
      cacheSize: this.cache.size
    };
  }
}

export default BotStatsService;
