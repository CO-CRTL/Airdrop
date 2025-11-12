/**
 * OAuth Leaderboard Service
 * 
 * Persistent OAuth provider leaderboard that doesn't reset
 * Shows OAuth providers ranked by connections/usage
 * Placed at top of leaderboard - shows cumulative stats
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface OAuthProviderRank {
  providerId: string;
  providerName: string;
  totalConnections: number;
  last24hConnections: number;
  last7dConnections: number;
  last30dConnections: number;
  allTimeConnections: number;
  popularityRank: number;
  percentageOfTotal: number;
  growthRate: number; // Percentage growth
  isVerified: boolean;
  lastUpdated: Date;
}

export interface OAuthLeaderboardEntry {
  rank: number;
  provider: OAuthProviderRank;
  change: number; // Rank change from previous period
}

export default class OAuthLeaderboardService {
  private static instance: OAuthLeaderboardService;
  private leaderboardCache: Map<string, OAuthLeaderboardEntry[]> = new Map();
  private cacheTimeout = 5 * 60 * 1000; // 5 minutes

  private constructor() {}

  public static getInstance(): OAuthLeaderboardService {
    if (!OAuthLeaderboardService.instance) {
      OAuthLeaderboardService.instance = new OAuthLeaderboardService();
    }
    return OAuthLeaderboardService.instance;
  }

  /**
   * Get OAuth provider leaderboard (non-reset, cumulative)
   * Shows providers ranked by total connections
   */
  async getOAuthLeaderboard(limit: number = 50): Promise<OAuthLeaderboardEntry[]> {
    try {
      const cacheKey = `leaderboard_${limit}`;
      const cached = this.leaderboardCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const connections = await client.models.OAuthConnection.list({
        limit: 10000,
      });

      const now = Date.now();
      const last24h = now - 24 * 60 * 60 * 1000;
      const last7d = now - 7 * 24 * 60 * 60 * 1000;
      const last30d = now - 30 * 24 * 60 * 60 * 1000;

      const byProvider: Record<string, OAuthProviderRank> = {};

      connections.data?.forEach((conn) => {
        const provider = conn.provider || 'unknown';
        if (!byProvider[provider]) {
          byProvider[provider] = {
            providerId: provider,
            providerName: provider,
            totalConnections: 0,
            last24hConnections: 0,
            last7dConnections: 0,
            last30dConnections: 0,
            allTimeConnections: 0,
            popularityRank: 0,
            percentageOfTotal: 0,
            growthRate: 0,
            isVerified: true,
            lastUpdated: new Date(),
          };
        }

        const connectedAt = new Date(conn.connectedAt).getTime();
        byProvider[provider].allTimeConnections += 1;
        byProvider[provider].totalConnections += 1;

        if (connectedAt >= last24h) {
          byProvider[provider].last24hConnections += 1;
        }
        if (connectedAt >= last7d) {
          byProvider[provider].last7dConnections += 1;
        }
        if (connectedAt >= last30d) {
          byProvider[provider].last30dConnections += 1;
        }
      });

      // Calculate total connections
      const totalConnections = Object.values(byProvider).reduce(
        (sum, p) => sum + p.allTimeConnections,
        0
      );

      // Calculate percentages and growth rates
      const providerArray = Object.values(byProvider).map((provider) => {
        provider.percentageOfTotal =
          totalConnections > 0
            ? (provider.allTimeConnections / totalConnections) * 100
            : 0;

        // Calculate growth rate (7d vs 30d)
        const previousPeriod = provider.last30dConnections - provider.last7dConnections;
        provider.growthRate =
          previousPeriod > 0
            ? ((provider.last7dConnections - previousPeriod) / previousPeriod) * 100
            : 0;

        return provider;
      });

      // Sort by all-time connections (descending)
      providerArray.sort((a, b) => b.allTimeConnections - a.allTimeConnections);

      // Assign ranks
      providerArray.forEach((provider, index) => {
        provider.popularityRank = index + 1;
      });

      // Create leaderboard entries
      const leaderboard: OAuthLeaderboardEntry[] = providerArray
        .slice(0, limit)
        .map((provider, index) => ({
          rank: index + 1,
          provider,
          change: 0, // Would need historical data to calculate
        }));

      // Cache result
      this.leaderboardCache.set(cacheKey, leaderboard);
      setTimeout(() => this.leaderboardCache.delete(cacheKey), this.cacheTimeout);

      return leaderboard;
    } catch (error) {
      console.error('Error getting OAuth leaderboard:', error);
      return [];
    }
  }

  /**
   * Get top OAuth providers (for display at top of leaderboard)
   */
  async getTopOAuthProviders(limit: number = 10): Promise<OAuthProviderRank[]> {
    const leaderboard = await this.getOAuthLeaderboard(limit);
    return leaderboard.map((entry) => entry.provider);
  }

  /**
   * Get OAuth provider stats
   */
  async getProviderStats(providerId: string): Promise<OAuthProviderRank | null> {
    const leaderboard = await this.getOAuthLeaderboard(100);
    const entry = leaderboard.find((e) => e.provider.providerId === providerId);
    return entry?.provider || null;
  }
}

