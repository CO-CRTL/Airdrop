import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import BlockfrostService from './BlockfrostService';
import TapToolsService from './TapToolsService';

const client = generateClient<Schema>();

export interface AirdropStats {
  // Total platform statistics
  totalCoins: number;
  totalPolicyIds: number;
  adaValueAirdropped: number;
  uniquePlayers: number;
  totalClaims: number;
  
  // Token breakdown by policy ID
  tokenBreakdown: TokenBreakdown[];
  
  // Recent activity
  recentClaims: RecentClaim[];
  
  // Time-based data
  claimsThisWeek: number;
  claimsThisMonth: number;
  claimsAllTime: number;
  
  // Value metrics
  averageClaimValue: number;
  totalValueDistributed: number;
  
  // Last updated
  lastUpdated: string;
  dataSource: 'database' | 'blockfrost' | 'taptools' | 'fallback';
}

export interface TokenBreakdown {
  policyId: string;
  assetName: string;
  totalSupply: number;
  airdroppedAmount: number;
  remainingAmount: number;
  adaValue: number;
  claimCount: number;
  uniqueClaimers: number;
}

export interface RecentClaim {
  id: string;
  userId: string;
  amount: number;
  policyId: string;
  assetName: string;
  claimedAt: string;
  adaValue: number;
}

class AirdropStatsService {
  private static instance: AirdropStatsService;
  private cache: Map<string, AirdropStats> = new Map();
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

  public static getInstance(): AirdropStatsService {
    if (!AirdropStatsService.instance) {
      AirdropStatsService.instance = new AirdropStatsService();
    }
    return AirdropStatsService.instance;
  }

  /**
   * Get comprehensive airdrop statistics
   */
  public async getAirdropStats(): Promise<AirdropStats> {
    const cacheKey = 'airdrop_stats';
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    try {
      // Fetch data from multiple sources
      const [databaseStats, blockchainStats] = await Promise.all([
        this.fetchDatabaseStats(),
        this.fetchBlockchainStats()
      ]);

      const stats: AirdropStats = {
        totalCoins: databaseStats.totalCoins,
        totalPolicyIds: databaseStats.totalPolicyIds,
        adaValueAirdropped: databaseStats.adaValueAirdropped,
        uniquePlayers: databaseStats.uniquePlayers,
        totalClaims: databaseStats.totalClaims,
        tokenBreakdown: databaseStats.tokenBreakdown,
        recentClaims: databaseStats.recentClaims,
        claimsThisWeek: databaseStats.claimsThisWeek,
        claimsThisMonth: databaseStats.claimsThisMonth,
        claimsAllTime: databaseStats.claimsAllTime,
        averageClaimValue: databaseStats.averageClaimValue,
        totalValueDistributed: databaseStats.totalValueDistributed,
        lastUpdated: new Date().toISOString(),
        dataSource: 'database'
      };

      // Cache the result
      this.cache.set(cacheKey, stats);
      this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_DURATION);

      return stats;
    } catch (error) {
      console.error('Error fetching airdrop stats:', error);
      return this.getFallbackStats();
    }
  }

  /**
   * Fetch statistics from database
   */
  private async fetchDatabaseStats(): Promise<Partial<AirdropStats>> {
    try {
      // Get all airdrop claims
      const { data: claims } = await client.models.AirdropClaim.list();
      
      if (!claims || claims.length === 0) {
        return this.getEmptyStats();
      }

      // Calculate statistics
      const uniquePlayers = new Set(claims.map(c => c.userId)).size;
      const totalClaims = claims.length;
      
      // Get unique policy IDs
      const policyIds = new Set<string>();
      let totalCoins = 0;
      let adaValueAirdropped = 0;

      // Process claims to calculate totals
      const tokenMap = new Map<string, {
        policyId: string;
        assetName: string;
        totalAmount: number;
        claimCount: number;
        uniqueClaimers: Set<string>;
        adaValue: number;
      }>();

      for (const claim of claims) {
        // This would need to be enhanced based on your actual claim structure
        // For now, using placeholder calculations
        totalCoins += 1; // Placeholder - would need actual token amounts
        adaValueAirdropped += claim.totalFeeAda || 0;
        
        // Add to token breakdown (placeholder)
        const tokenKey = 'placeholder_policy_id';
        if (!tokenMap.has(tokenKey)) {
          tokenMap.set(tokenKey, {
            policyId: 'placeholder_policy_id',
            assetName: 'CO',
            totalAmount: 0,
            claimCount: 0,
            uniqueClaimers: new Set(),
            adaValue: 0
          });
        }
        
        const token = tokenMap.get(tokenKey)!;
        token.totalAmount += 1; // Placeholder
        token.claimCount += 1;
        token.uniqueClaimers.add(claim.userId);
        token.adaValue += claim.totalFeeAda || 0;
      }

      // Convert token map to array
      const tokenBreakdown: TokenBreakdown[] = Array.from(tokenMap.values()).map(token => ({
        policyId: token.policyId,
        assetName: token.assetName,
        totalSupply: 1000000, // Placeholder - would need actual supply data
        airdroppedAmount: token.totalAmount,
        remainingAmount: 1000000 - token.totalAmount, // Placeholder
        adaValue: token.adaValue,
        claimCount: token.claimCount,
        uniqueClaimers: token.uniqueClaimers.size
      }));

      // Calculate time-based statistics
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const claimsThisWeek = claims.filter(c => 
        c.claimedAt && new Date(c.claimedAt) >= oneWeekAgo
      ).length;

      const claimsThisMonth = claims.filter(c => 
        c.claimedAt && new Date(c.claimedAt) >= oneMonthAgo
      ).length;

      // Recent claims (last 10)
      const recentClaims: RecentClaim[] = claims
        .filter(c => c.claimedAt)
        .sort((a, b) => new Date(b.claimedAt!).getTime() - new Date(a.claimedAt!).getTime())
        .slice(0, 10)
        .map(claim => ({
          id: claim.id,
          userId: claim.userId,
          amount: 1, // Placeholder
          policyId: 'placeholder_policy_id',
          assetName: 'CO',
          claimedAt: claim.claimedAt!,
          adaValue: claim.totalFeeAda || 0
        }));

      return {
        totalCoins,
        totalPolicyIds: tokenBreakdown.length,
        adaValueAirdropped,
        uniquePlayers,
        totalClaims,
        tokenBreakdown,
        recentClaims,
        claimsThisWeek,
        claimsThisMonth,
        claimsAllTime: totalClaims,
        averageClaimValue: totalClaims > 0 ? adaValueAirdropped / totalClaims : 0,
        totalValueDistributed: adaValueAirdropped
      };
    } catch (error) {
      console.error('Error fetching database stats:', error);
      return this.getEmptyStats();
    }
  }

  /**
   * Fetch additional statistics from blockchain
   */
  private async fetchBlockchainStats(): Promise<Partial<AirdropStats>> {
    try {
      // This would fetch additional data from Blockfrost or TapTools
      // For now, returning empty object
      return {};
    } catch (error) {
      console.error('Error fetching blockchain stats:', error);
      return {};
    }
  }

  /**
   * Get empty stats for when no data is available
   */
  private getEmptyStats(): Partial<AirdropStats> {
    return {
      totalCoins: 0,
      totalPolicyIds: 0,
      adaValueAirdropped: 0,
      uniquePlayers: 0,
      totalClaims: 0,
      tokenBreakdown: [],
      recentClaims: [],
      claimsThisWeek: 0,
      claimsThisMonth: 0,
      claimsAllTime: 0,
      averageClaimValue: 0,
      totalValueDistributed: 0
    };
  }

  /**
   * Get fallback stats when all sources fail
   */
  private getFallbackStats(): AirdropStats {
    return {
      totalCoins: 0,
      totalPolicyIds: 0,
      adaValueAirdropped: 0,
      uniquePlayers: 0,
      totalClaims: 0,
      tokenBreakdown: [],
      recentClaims: [],
      claimsThisWeek: 0,
      claimsThisMonth: 0,
      claimsAllTime: 0,
      averageClaimValue: 0,
      totalValueDistributed: 0,
      lastUpdated: new Date().toISOString(),
      dataSource: 'fallback'
    };
  }

  /**
   * Get statistics for a specific policy ID
   */
  public async getPolicyStats(policyId: string): Promise<TokenBreakdown | null> {
    try {
      const stats = await this.getAirdropStats();
      return stats.tokenBreakdown.find(token => token.policyId === policyId) || null;
    } catch (error) {
      console.error('Error fetching policy stats:', error);
      return null;
    }
  }

  /**
   * Get recent claims for a specific user
   */
  public async getUserRecentClaims(userId: string, limit: number = 10): Promise<RecentClaim[]> {
    try {
      const { data: claims } = await client.models.AirdropClaim.list({
        filter: { userId: { eq: userId } }
      });

      if (!claims) return [];

      return claims
        .filter(c => c.claimedAt)
        .sort((a, b) => new Date(b.claimedAt!).getTime() - new Date(a.claimedAt!).getTime())
        .slice(0, limit)
        .map(claim => ({
          id: claim.id,
          userId: claim.userId,
          amount: 1, // Placeholder
          policyId: 'placeholder_policy_id',
          assetName: 'CO',
          claimedAt: claim.claimedAt!,
          adaValue: claim.totalFeeAda || 0
        }));
    } catch (error) {
      console.error('Error fetching user claims:', error);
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
  }
}

export default AirdropStatsService;
