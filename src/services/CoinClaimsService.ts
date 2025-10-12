import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface CoinClaimsStats {
  policyId: string;
  assetName: string;
  totalClaims: number;
  claimsToday: number;
  claimsThisWeek: number;
  claimsThisMonth: number;
  uniqueClaimers: number;
  totalValueDistributed: number;
  averageClaimValue: number;
  lastClaimAt: string | null;
  firstClaimAt: string | null;
  lastUpdated: string;
}

export interface ClaimActivity {
  id: string;
  userId: string;
  amount: number;
  claimedAt: string;
  adaValue: number;
  transactionHash?: string;
}

class CoinClaimsService {
  private static instance: CoinClaimsService;
  private cache: Map<string, CoinClaimsStats> = new Map();
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  public static getInstance(): CoinClaimsService {
    if (!CoinClaimsService.instance) {
      CoinClaimsService.instance = new CoinClaimsService();
    }
    return CoinClaimsService.instance;
  }

  /**
   * Get claims statistics for a specific coin/policy ID
   */
  public async getCoinClaimsStats(policyId: string): Promise<CoinClaimsStats> {
    const cacheKey = `coin_claims_${policyId}`;
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    try {
      const stats = await this.fetchCoinClaimsStats(policyId);
      
      // Cache the result
      this.cache.set(cacheKey, stats);
      this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_DURATION);

      return stats;
    } catch (error) {
      console.error(`Error fetching claims stats for ${policyId}:`, error);
      return this.getEmptyStats(policyId);
    }
  }

  /**
   * Get claims activity for a specific coin
   */
  public async getCoinClaimsActivity(
    policyId: string, 
    limit: number = 50
  ): Promise<ClaimActivity[]> {
    try {
      // This would need to be implemented based on your actual data structure
      // For now, returning placeholder data
      const { data: claims } = await client.models.AirdropClaim.list({
        limit,
        // Add filter for policy ID when available
      });

      if (!claims) return [];

      return claims
        .filter(claim => claim.claimedAt)
        .sort((a, b) => new Date(b.claimedAt!).getTime() - new Date(a.claimedAt!).getTime())
        .map(claim => ({
          id: claim.id,
          userId: claim.userId,
          amount: 1, // Placeholder - would need actual token amounts
          claimedAt: claim.claimedAt!,
          adaValue: claim.totalFeeAda || 0,
          transactionHash: claim.transactionHash || undefined
        }));
    } catch (error) {
      console.error(`Error fetching claims activity for ${policyId}:`, error);
      return [];
    }
  }

  /**
   * Get claims statistics for multiple coins
   */
  public async getMultipleCoinsClaimsStats(policyIds: string[]): Promise<Map<string, CoinClaimsStats>> {
    const statsMap = new Map<string, CoinClaimsStats>();
    
    // Fetch stats for all coins in parallel
    const promises = policyIds.map(async (policyId) => {
      const stats = await this.getCoinClaimsStats(policyId);
      statsMap.set(policyId, stats);
    });

    await Promise.all(promises);
    return statsMap;
  }

  /**
   * Get top claimed coins
   */
  public async getTopClaimedCoins(limit: number = 10): Promise<Array<CoinClaimsStats & { rank: number }>> {
    try {
      // This would need to be implemented based on your actual data structure
      // For now, returning placeholder data
      const { data: claims } = await client.models.AirdropClaim.list({
        limit: 1000 // Get more data to calculate top coins
      });

      if (!claims) return [];

      // Group claims by policy ID (placeholder implementation)
      const policyStats = new Map<string, {
        policyId: string;
        totalClaims: number;
        uniqueClaimers: Set<string>;
        totalValue: number;
      }>();

      for (const claim of claims) {
        const policyId = 'placeholder_policy_id'; // Would need actual policy ID from claim
        if (!policyStats.has(policyId)) {
          policyStats.set(policyId, {
            policyId,
            totalClaims: 0,
            uniqueClaimers: new Set(),
            totalValue: 0
          });
        }

        const stats = policyStats.get(policyId)!;
        stats.totalClaims += 1;
        stats.uniqueClaimers.add(claim.userId);
        stats.totalValue += claim.totalFeeAda || 0;
      }

      // Convert to array and sort by total claims
      const topCoins = Array.from(policyStats.values())
        .map(stats => ({
          policyId: stats.policyId,
          assetName: 'CO', // Placeholder
          totalClaims: stats.totalClaims,
          claimsToday: 0, // Would need to calculate
          claimsThisWeek: 0,
          claimsThisMonth: 0,
          uniqueClaimers: stats.uniqueClaimers.size,
          totalValueDistributed: stats.totalValue,
          averageClaimValue: stats.totalClaims > 0 ? stats.totalValue / stats.totalClaims : 0,
          lastClaimAt: null,
          firstClaimAt: null,
          lastUpdated: new Date().toISOString()
        }))
        .sort((a, b) => b.totalClaims - a.totalClaims)
        .slice(0, limit)
        .map((stats, index) => ({
          ...stats,
          rank: index + 1
        }));

      return topCoins;
    } catch (error) {
      console.error('Error fetching top claimed coins:', error);
      return [];
    }
  }

  /**
   * Verify that claims are instant (not gated to 00:00 UTC)
   */
  public async verifyInstantClaims(): Promise<{
    isInstant: boolean;
    lastClaimTime: string | null;
    currentTime: string;
    timeDifference: number | null;
    details: string;
  }> {
    try {
      const { data: claims } = await client.models.AirdropClaim.list({
        limit: 1,
        sortDirection: 'DESC'
      });

      if (!claims || claims.length === 0) {
        return {
          isInstant: true,
          lastClaimTime: null,
          currentTime: new Date().toISOString(),
          timeDifference: null,
          details: 'No claims found to verify'
        };
      }

      const lastClaim = claims[0];
      const lastClaimTime = lastClaim.claimedAt;
      const currentTime = new Date().toISOString();
      
      if (!lastClaimTime) {
        return {
          isInstant: true,
          lastClaimTime: null,
          currentTime,
          timeDifference: null,
          details: 'Last claim has no timestamp'
        };
      }

      const timeDifference = new Date(currentTime).getTime() - new Date(lastClaimTime).getTime();
      const isInstant = timeDifference < 24 * 60 * 60 * 1000; // Less than 24 hours

      return {
        isInstant,
        lastClaimTime,
        currentTime,
        timeDifference,
        details: isInstant 
          ? 'Claims are instant (not gated to 00:00 UTC)'
          : 'Claims may be gated to daily reset'
      };
    } catch (error) {
      console.error('Error verifying instant claims:', error);
      return {
        isInstant: false,
        lastClaimTime: null,
        currentTime: new Date().toISOString(),
        timeDifference: null,
        details: 'Error verifying claims timing'
      };
    }
  }

  /**
   * Fetch claims statistics from database
   */
  private async fetchCoinClaimsStats(policyId: string): Promise<CoinClaimsStats> {
    try {
      // This would need to be implemented based on your actual data structure
      // For now, returning placeholder data
      const { data: claims } = await client.models.AirdropClaim.list();

      if (!claims || claims.length === 0) {
        return this.getEmptyStats(policyId);
      }

      // Filter claims for this policy ID (placeholder implementation)
      const relevantClaims = claims; // Would filter by policy ID when available

      const totalClaims = relevantClaims.length;
      const uniqueClaimers = new Set(relevantClaims.map(c => c.userId)).size;
      const totalValueDistributed = relevantClaims.reduce((sum, c) => sum + (c.totalFeeAda || 0), 0);

      // Calculate time-based statistics
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const claimsToday = relevantClaims.filter(c => 
        c.claimedAt && new Date(c.claimedAt) >= today
      ).length;

      const claimsThisWeek = relevantClaims.filter(c => 
        c.claimedAt && new Date(c.claimedAt) >= oneWeekAgo
      ).length;

      const claimsThisMonth = relevantClaims.filter(c => 
        c.claimedAt && new Date(c.claimedAt) >= oneMonthAgo
      ).length;

      // Get first and last claim times
      const claimTimes = relevantClaims
        .filter(c => c.claimedAt)
        .map(c => new Date(c.claimedAt!))
        .sort((a, b) => a.getTime() - b.getTime());

      const firstClaimAt = claimTimes.length > 0 ? claimTimes[0].toISOString() : null;
      const lastClaimAt = claimTimes.length > 0 ? claimTimes[claimTimes.length - 1].toISOString() : null;

      return {
        policyId,
        assetName: 'CO', // Placeholder - would need actual asset name
        totalClaims,
        claimsToday,
        claimsThisWeek,
        claimsThisMonth,
        uniqueClaimers,
        totalValueDistributed,
        averageClaimValue: totalClaims > 0 ? totalValueDistributed / totalClaims : 0,
        lastClaimAt,
        firstClaimAt,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error(`Error fetching claims stats for ${policyId}:`, error);
      return this.getEmptyStats(policyId);
    }
  }

  /**
   * Get empty stats for when no data is available
   */
  private getEmptyStats(policyId: string): CoinClaimsStats {
    return {
      policyId,
      assetName: 'Unknown',
      totalClaims: 0,
      claimsToday: 0,
      claimsThisWeek: 0,
      claimsThisMonth: 0,
      uniqueClaimers: 0,
      totalValueDistributed: 0,
      averageClaimValue: 0,
      lastClaimAt: null,
      firstClaimAt: null,
      lastUpdated: new Date().toISOString()
    };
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

  /**
   * Get cache status
   */
  public getCacheStatus(): {
    cachedCoins: string[];
    cacheSize: number;
  } {
    return {
      cachedCoins: Array.from(this.cache.keys()),
      cacheSize: this.cache.size
    };
  }
}

export default CoinClaimsService;
