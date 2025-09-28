import { client } from '../aws-config';
import type { Schema } from '../../amplify/data/resource';

export interface OnChainStats {
  walletsCreated: number;
  adaFees: number;
  claims: number;
  tokensDispensed: number;
  snekBurnt: number;
  coBurnt: number;
  snekSupply: number;
  snekHolders: number;
  snekVolume: number;
}

export interface OnlineStats {
  verifications: number;
  totalSteps: number;
  totalClicks: number;
  announcements: number;
  circleOfTrusts: number;
  coSupply: number;
}

export interface PlatformStats {
  onChain: OnChainStats;
  online: OnlineStats;
  lastUpdated: Date;
}

export type TimePeriod = '1D' | '7D' | '1M' | 'ALL';

class PlatformStatsService {
  private static instance: PlatformStatsService;
  private cachedStats: Map<TimePeriod, PlatformStats> = new Map();
  private lastFetchTime: Map<TimePeriod, number> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  private constructor() {}

  public static getInstance(): PlatformStatsService {
    if (!PlatformStatsService.instance) {
      PlatformStatsService.instance = new PlatformStatsService();
    }
    return PlatformStatsService.instance;
  }

  /**
   * Get platform stats for a specific time period
   */
  public async getPlatformStats(timePeriod: TimePeriod): Promise<PlatformStats> {
    const now = Date.now();
    const lastFetch = this.lastFetchTime.get(timePeriod) || 0;
    
    // Return cached data if still valid
    if (this.cachedStats.has(timePeriod) && (now - lastFetch) < this.CACHE_DURATION) {
      return this.cachedStats.get(timePeriod)!;
    }

    try {
      const stats = await this.fetchPlatformStats(timePeriod);
      this.cachedStats.set(timePeriod, stats);
      this.lastFetchTime.set(timePeriod, now);
      return stats;
    } catch (error) {
      console.error('Error fetching platform stats:', error);
      // Return cached data if available, otherwise return empty stats
      return this.cachedStats.get(timePeriod) || this.getEmptyStats();
    }
  }

  /**
   * Fetch platform stats from database
   */
  private async fetchPlatformStats(timePeriod: TimePeriod): Promise<PlatformStats> {
    const dateFilter = this.getDateFilter(timePeriod);
    
    // Fetch on-chain stats
    const onChainStats = await this.fetchOnChainStats(dateFilter);
    
    // Fetch online stats
    const onlineStats = await this.fetchOnlineStats(dateFilter);

    return {
      onChain: onChainStats,
      online: onlineStats,
      lastUpdated: new Date()
    };
  }

  /**
   * Fetch on-chain statistics
   */
  private async fetchOnChainStats(dateFilter: any): Promise<OnChainStats> {
    try {
      // Fetch global stats (mock data for now)
      const latestGlobalStats = {
        totalNewUsers: 0,
        snekBurned: 0,
        coDispensed: 0,
        totalPlatformCO: 0,
        dailyPlatformClicks: 0,
      };

      // Fetch settlement data for the time period (mock data for now)
      const settlements: any[] = [];

      // Calculate aggregated values
      const totalAdaFees = settlements.reduce((sum, settlement) => 
        sum + (settlement.totalPoolAda || 0), 0
      );

      const totalTokensDispensed = settlements.reduce((sum, settlement) => 
        sum + (settlement.totalCOEarned || 0), 0
      );

      const totalClaims = settlements.reduce((sum, settlement) => 
        sum + (settlement.totalUsers || 0), 0
      );

      return {
        walletsCreated: latestGlobalStats.totalNewUsers || 0,
        adaFees: totalAdaFees,
        claims: totalClaims,
        tokensDispensed: totalTokensDispensed,
        snekBurnt: latestGlobalStats.snekBurned || 0,
        coBurnt: 0, // This would need to be tracked separately
        snekSupply: 0, // This would need to be fetched from blockchain
        snekHolders: 0, // This would need to be fetched from blockchain
        snekVolume: 0, // This would need to be fetched from blockchain
      };
    } catch (error) {
      console.error('Error fetching on-chain stats:', error);
      return this.getEmptyOnChainStats();
    }
  }

  /**
   * Fetch online statistics (only settled data)
   */
  private async fetchOnlineStats(dateFilter: any): Promise<OnlineStats> {
    try {
      // Fetch mining verifications for the time period (mock data for now)
      const verifications: any[] = [];

      // Fetch activity stats for the time period (mock data for now)
      const activityStats: any[] = [];

      // Calculate settled data (only what correlates with CO rewards)
      const settledSteps = activityStats.reduce((sum, stat) => 
        sum + Math.floor((stat.totalSteps || 0) / 1000) * 1000, 0
      );

      const settledClicks = activityStats.reduce((sum, stat) => 
        sum + Math.floor((stat.totalClicks || 0) / 1000) * 1000, 0
      );

      // Fetch circle of trust data (mock data for now)
      const circleOfTrusts = 0;

      // Calculate CO supply from settled mining
      const coSupply = verifications.reduce((sum, verification) => 
        sum + (verification.coEarned || 0), 0
      );

      return {
        verifications: verifications.length,
        totalSteps: settledSteps,
        totalClicks: settledClicks,
        announcements: 0, // This would need to be tracked separately
        circleOfTrusts,
        coSupply
      };
    } catch (error) {
      console.error('Error fetching online stats:', error);
      return this.getEmptyOnlineStats();
    }
  }

  /**
   * Get date filter for time period
   */
  private getDateFilter(timePeriod: TimePeriod): any {
    const now = new Date();
    let startDate: Date;

    switch (timePeriod) {
      case '1D':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7D':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '1M':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'ALL':
        return {}; // No date filter for all time
      default:
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    return {
      date: {
        gte: startDate.toISOString().split('T')[0]
      }
    };
  }

  /**
   * Get empty stats for error cases
   */
  private getEmptyStats(): PlatformStats {
    return {
      onChain: this.getEmptyOnChainStats(),
      online: this.getEmptyOnlineStats(),
      lastUpdated: new Date()
    };
  }

  private getEmptyOnChainStats(): OnChainStats {
    return {
      walletsCreated: 0,
      adaFees: 0,
      claims: 0,
      tokensDispensed: 0,
      snekBurnt: 0,
      coBurnt: 0,
      snekSupply: 0,
      snekHolders: 0,
      snekVolume: 0,
    };
  }

  private getEmptyOnlineStats(): OnlineStats {
    return {
      verifications: 0,
      totalSteps: 0,
      totalClicks: 0,
      announcements: 0,
      circleOfTrusts: 0,
      coSupply: 0,
    };
  }

  /**
   * Clear cache for a specific time period
   */
  public clearCache(timePeriod?: TimePeriod): void {
    if (timePeriod) {
      this.cachedStats.delete(timePeriod);
      this.lastFetchTime.delete(timePeriod);
    } else {
      this.cachedStats.clear();
      this.lastFetchTime.clear();
    }
  }

  /**
   * Force refresh stats for a specific time period
   */
  public async refreshStats(timePeriod: TimePeriod): Promise<PlatformStats> {
    this.clearCache(timePeriod);
    return await this.getPlatformStats(timePeriod);
  }
}

export default PlatformStatsService.getInstance();
