import { getCurrentUser } from 'aws-amplify/auth';
import { client } from '../aws-config';
import type { Schema } from '../../amplify/data/resource';

// Helper type for Amplify client models
type AmplifyClient = typeof client;

export interface OnlineStatus {
  isOnline: boolean;
  lastSeen: Date | null;
  canAccessMiningRates: boolean;
}

class OnlineStatusService {
  private static instance: OnlineStatusService;
  private onlineStatus: OnlineStatus | null = null;
  private statusCache: { [userId: string]: { status: OnlineStatus; timestamp: number } } = {};
  private CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache (optimized from 2 min)
  private globalStatsCache: { data: any; timestamp: number } | null = null;
  private GLOBAL_STATS_CACHE_DURATION = 10 * 60 * 1000; // 10 minutes for global stats

  private constructor() {}

  public static getInstance(): OnlineStatusService {
    if (!OnlineStatusService.instance) {
      OnlineStatusService.instance = new OnlineStatusService();
    }
    return OnlineStatusService.instance;
  }

  // Check if user is online and verified
  public async checkOnlineStatus(): Promise<OnlineStatus> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        return this.getDefaultOfflineStatus();
      }

      // Check cache first
      const now = Date.now();
      const cachedStatus = this.statusCache[user.userId];
      if (cachedStatus && (now - cachedStatus.timestamp) < this.CACHE_DURATION) {
        this.onlineStatus = cachedStatus.status;
        return cachedStatus.status;
      }

      // Check if user has completed mining verification today
      const today = new Date().toISOString().split('T')[0];
      const { data: miningVerifications } = await (client.models as any).MiningVerification.list({
        filter: {
          userId: { eq: user.userId },
          date: { eq: today },
          isVerified: { eq: true }
        }
      });

      const isVerified = miningVerifications.length > 0;
      const lastMinedAt = miningVerifications.length > 0 ? miningVerifications[0].verificationTime : undefined;

      // Check if user has been active recently (within last 5 minutes)
      let isOnline = false;
      if (lastMinedAt) {
        const lastMinedTime = new Date(lastMinedAt).getTime();
        const timeSinceLastMined = now - lastMinedTime;
        isOnline = timeSinceLastMined < (5 * 60 * 1000); // 5 minutes
      }

      // Get online count from global stats (with caching)
      const globalStats = await this.getGlobalStatsWithCache();
      const onlineCount = globalStats.length > 0 ? globalStats[0].totalNewUsers || 0 : 0;

      const status: OnlineStatus = {
        isOnline,
        lastSeen: lastMinedAt ? new Date(lastMinedAt) : null,
        canAccessMiningRates: isVerified // Only verified users can access mining rates
      };

      // Cache the status
      this.statusCache[user.userId] = {
        status,
        timestamp: now
      };

      this.onlineStatus = status;
      return status;
    } catch (error) {
      console.error('Error checking online status:', error);
      return this.getDefaultOfflineStatus();
    }
  }

  // Get current online status (cached)
  public getCurrentOnlineStatus(): OnlineStatus | null {
    return this.onlineStatus;
  }

  // Check if user can access mining rates
  public canAccessMiningRates(): boolean {
    return this.onlineStatus?.canAccessMiningRates || false;
  }

  // Update online status after mining
  public async updateStatusAfterMining(): Promise<void> {
    // Clear cache to force refresh
    const user = await getCurrentUser();
    if (user) {
      delete this.statusCache[user.userId];
    }
    
    // Refresh status
    await this.checkOnlineStatus();
  }

  // Get default offline status
  private getDefaultOfflineStatus(): OnlineStatus {
    return {
      isOnline: false,
      lastSeen: null,
      canAccessMiningRates: false
    };
  }

  // Clear cache (useful for logout)
  public clearCache(): void {
    this.statusCache = {};
    this.onlineStatus = null;
    this.globalStatsCache = null;
  }

  // Get global stats with caching (10-minute cache)
  private async getGlobalStatsWithCache(): Promise<any[]> {
    const now = Date.now();
    
    // Return cached data if valid
    if (this.globalStatsCache && 
        (now - this.globalStatsCache.timestamp) < this.GLOBAL_STATS_CACHE_DURATION) {
      return this.globalStatsCache.data;
    }

    // Fetch fresh data
    const globalStats = await ((client as any).models.GlobalStats.list({
      limit: 1
    })).then((result: any) => result.data);

    // Cache the result
    this.globalStatsCache = {
      data: globalStats,
      timestamp: now
    };

    console.log('[OnlineStatus] GlobalStats cached for 10 minutes');
    return globalStats;
  }
}

export default OnlineStatusService.getInstance();
