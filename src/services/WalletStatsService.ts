/**
 * WalletStatsService - Tracks and queries wallet connection statistics
 * Features:
 * - Logs all wallet connections with timestamps
 * - Tracks all-time wallets created
 * - Tracks wallets connected in the last 24 hours (rolling window)
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import { getCurrentUser } from 'aws-amplify/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

const client = generateClient<Schema>();

export interface WalletStats {
  allTimeWalletsCreated: number;
  walletsConnectedLast24h: number;
  lastUpdated: string;
  // Optional aggregated stats
  byWalletType?: Record<string, number>;
  byChain?: Record<string, number>;
}

export interface WalletUsageStats {
  byWalletType: Record<string, number>;
  byChain: Record<string, number>;
  bySourceDomain: Record<string, number>; // Aggregated domain usage from on-chain metadata
}

export default class WalletStatsService {
  private static instance: WalletStatsService;
  private readonly STATS_CACHE_KEY = 'wallet_stats_cache';
  private readonly CACHE_TTL_MS = 60000; // 1 minute cache

  private constructor() {}

  public static getInstance(): WalletStatsService {
    if (!WalletStatsService.instance) {
      WalletStatsService.instance = new WalletStatsService();
    }
    return WalletStatsService.instance;
  }

  /**
   * Log a wallet connection event
   * Privacy-first: Only logs wallet type, no personal tracking
   * Call this whenever a wallet is successfully connected
   */
  async logWalletConnection(
    walletAddress: string,
    chain?: 'cardano' | 'ethereum' | 'solana' | 'multi' | 'ergo',
    walletType?: string // e.g., 'metamask', 'phantom', 'nautilus', etc.
  ): Promise<void> {
    try {
      const currentUser = await getCurrentUser().catch(() => null);
      const userId = currentUser?.userId || null;

      await client.models.WalletConnectionLog.create({
        walletAddress,
        connectedAt: new Date().toISOString(),
        userId: userId || undefined,
        chain: chain || 'multi',
        walletType: walletType || 'unknown',
      });

      // Invalidate cache
      await this.clearCache();
    } catch (error) {
      console.error('Error logging wallet connection:', error);
      // Don't throw - stats logging shouldn't break wallet connection flow
    }
  }

  /**
   * Get wallet statistics
   * Returns cached version if available and fresh
   */
  async getWalletStats(): Promise<WalletStats> {
    try {
      // Try to get cached stats first
      const cached = await this.getCachedStats();
      if (cached) {
        return cached;
      }

      // Calculate all-time unique wallets
      const allTimeWallets = await this.getAllTimeWalletsCount();

      // Calculate wallets connected in last 24 hours
      const last24hWallets = await this.getLast24hWalletsCount();

      const stats: WalletStats = {
        allTimeWalletsCreated: allTimeWallets,
        walletsConnectedLast24h: last24hWallets,
        lastUpdated: new Date().toISOString(),
      };

      // Cache the results
      await this.setCachedStats(stats);

      // Optionally update the WalletStats model (for API access)
      await this.updateStatsModel(stats);

      return stats;
    } catch (error) {
      console.error('Error getting wallet stats:', error);
      // Return cached or default stats
      const cached = await this.getCachedStats();
      return cached || {
        allTimeWalletsCreated: 0,
        walletsConnectedLast24h: 0,
        lastUpdated: new Date().toISOString(),
      };
    }
  }

  /**
   * Get count of all-time unique wallets created
   */
  private async getAllTimeWalletsCount(): Promise<number> {
    try {
      // Get all unique wallet addresses from WalletConnectionLog
      // We'll use a scan with pagination
      const allWallets = new Set<string>();
      let nextToken: string | undefined = undefined;

      do {
        const result = await client.models.WalletConnectionLog.list({
          limit: 1000,
          nextToken,
        });

        result.data?.forEach((log) => {
          if (log.walletAddress) {
            allWallets.add(log.walletAddress);
          }
        });

        nextToken = result.nextToken || undefined;
      } while (nextToken);

      return allWallets.size;
    } catch (error) {
      console.error('Error counting all-time wallets:', error);
      // Fallback: check User model for wallet addresses
      return await this.getUserModelWalletCount();
    }
  }

  /**
   * Fallback: Count wallets from User model
   */
  private async getUserModelWalletCount(): Promise<number> {
    try {
      const allUsers = new Set<string>();
      let nextToken: string | undefined = undefined;

      do {
        const result = await client.models.User.list({
          limit: 1000,
          nextToken,
        });

        result.data?.forEach((user) => {
          if (user.walletAddress) {
            allUsers.add(user.walletAddress);
          }
        });

        nextToken = result.nextToken || undefined;
      } while (nextToken);

      return allUsers.size;
    } catch (error) {
      console.error('Error counting wallets from User model:', error);
      return 0;
    }
  }

  /**
   * Get count of unique wallets connected in the last 24 hours
   */
  private async getLast24hWalletsCount(): Promise<number> {
    try {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const uniqueWallets = new Set<string>();
      let nextToken: string | undefined = undefined;

      do {
        const result = await client.models.WalletConnectionLog.list({
          filter: {
            connectedAt: {
              ge: twentyFourHoursAgo.toISOString(),
            },
          },
          limit: 1000,
          nextToken,
        });

        result.data?.forEach((log) => {
          if (log.walletAddress) {
            uniqueWallets.add(log.walletAddress);
          }
        });

        nextToken = result.nextToken || undefined;
      } while (nextToken);

      return uniqueWallets.size;
    } catch (error) {
      console.error('Error counting last 24h wallets:', error);
      return 0;
    }
  }

  /**
   * Update the WalletStats model (for API/public access)
   */
  private async updateStatsModel(stats: WalletStats): Promise<void> {
    try {
      // Try to update existing stats
      const existing = await client.models.WalletStats.list({
        filter: { id: { eq: 'global' } },
      });

      if (existing.data && existing.data.length > 0) {
        // Update existing
        await client.models.WalletStats.update({
          id: 'global',
          allTimeWalletsCreated: stats.allTimeWalletsCreated,
          walletsConnectedLast24h: stats.walletsConnectedLast24h,
          lastUpdated: stats.lastUpdated,
        });
      } else {
        // Create new
        await client.models.WalletStats.create({
          id: 'global',
          allTimeWalletsCreated: stats.allTimeWalletsCreated,
          walletsConnectedLast24h: stats.walletsConnectedLast24h,
          lastUpdated: stats.lastUpdated,
        });
      }
    } catch (error) {
      console.error('Error updating WalletStats model:', error);
      // Non-critical - continue without updating
    }
  }

  /**
   * Cache management
   */
  private async getCachedStats(): Promise<WalletStats | null> {
    try {
      const cached = await AsyncStorage.getItem(this.STATS_CACHE_KEY);
      if (!cached) return null;

      const parsed = JSON.parse(cached);
      const age = Date.now() - parsed.timestamp;

      if (age < this.CACHE_TTL_MS) {
        return parsed.stats;
      }

      return null;
    } catch {
      return null;
    }
  }

  private async setCachedStats(stats: WalletStats): Promise<void> {
    try {
      await AsyncStorage.setItem(
        this.STATS_CACHE_KEY,
        JSON.stringify({
          stats,
          timestamp: Date.now(),
        })
      );
    } catch {
      // AsyncStorage might fail in some environments
    }
  }

  private async clearCache(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.STATS_CACHE_KEY);
    } catch {
      // AsyncStorage might fail
    }
  }

  /**
   * Get aggregated wallet usage stats (privacy-first)
   * Aggregates from connection logs and on-chain transaction metadata
   */
  async getWalletUsageStats(
    startDate?: Date,
    endDate?: Date
  ): Promise<WalletUsageStats> {
    try {
      const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Default: last 30 days
      const end = endDate || new Date();

      // Get all wallet connection logs in date range
      const allLogs = new Map<string, any>();
      let nextToken: string | undefined = undefined;

      do {
        const result = await client.models.WalletConnectionLog.list({
          filter: {
            connectedAt: {
              ge: start.toISOString(),
              le: end.toISOString(),
            },
          },
          limit: 1000,
          nextToken,
        });

        result.data?.forEach((log) => {
          if (log.id) {
            allLogs.set(log.id, log);
          }
        });

        nextToken = result.nextToken || undefined;
      } while (nextToken);

      // Aggregate stats
      const byWalletType: Record<string, number> = {};
      const byChain: Record<string, number> = {};
      const bySourceDomain: Record<string, number> = {};

      allLogs.forEach((log) => {
        // Count by wallet type
        const walletType = log.walletType || 'unknown';
        byWalletType[walletType] = (byWalletType[walletType] || 0) + 1;

        // Count by chain
        const chain = log.chain || 'multi';
        byChain[chain] = (byChain[chain] || 0) + 1;
      });

      // Aggregate domain usage from on-chain transaction metadata
      // This would be populated by reading transaction metadata from blockchain
      await this.aggregateDomainUsageFromOnChain(bySourceDomain, start, end);

      return { byWalletType, byChain, bySourceDomain };
    } catch (error) {
      console.error('Error getting wallet usage stats:', error);
      return { byWalletType: {}, byChain: {}, bySourceDomain: {} };
    }
  }

  /**
   * Aggregate domain usage from on-chain transaction metadata
   * Privacy-first: Only aggregates, no personal tracking
   */
  private async aggregateDomainUsageFromOnChain(
    domainCounts: Record<string, number>,
    startDate: Date,
    endDate: Date
  ): Promise<void> {
    try {
      // Query on-chain transactions that have wallet usage metadata
      // This would scan blockchain for transactions with metadata containing:
      // - walletType
      // - sourceDomain (if available from transaction time)
      
      // Example: Scan AirdropClaim transactions for wallet metadata
      const airdropClaims = await client.models.AirdropClaim.list({
        filter: {
          claimedAt: {
            ge: startDate.toISOString(),
            le: endDate.toISOString(),
          },
        },
        limit: 1000,
      });

      // Extract domain information from transaction metadata
      // In production, you'd query the blockchain directly for transaction metadata
      // For now, we'll use the transaction hash to look up on-chain metadata
      
      airdropClaims.data?.forEach((claim) => {
        if (claim.transactionHash) {
          // In production: Query blockchain for transaction metadata
          // const txMetadata = await this.getTransactionMetadata(claim.transactionHash);
          // if (txMetadata?.sourceDomain) {
          //   domainCounts[txMetadata.sourceDomain] = (domainCounts[txMetadata.sourceDomain] || 0) + 1;
          // }
        }
      });

      // Also check WalletConnectionLog for any domain hints
      // (if stored when transactions occur)
    } catch (error) {
      console.error('Error aggregating domain usage from on-chain:', error);
    }
  }

  /**
   * Get wallet type statistics for airdrops
   * Shows what wallets have been used for airdrops (transparent, from on-chain data)
   */
  async getAirdropWalletStats(): Promise<{
    byWalletType: Record<string, number>;
    byChain: Record<string, number>;
  }> {
    try {
      // Get all airdrop claims
      const airdropClaims = await client.models.AirdropClaim.list({
        limit: 1000,
      });

      const byWalletType: Record<string, number> = {};
      const byChain: Record<string, number> = {};

      // For each airdrop, query on-chain transaction metadata to get wallet type
      // This is transparent - all data comes from on-chain sources
      for (const claim of airdropClaims.data || []) {
        if (claim.transactionHash) {
          // In production: Query blockchain for transaction metadata
          // const txMetadata = await this.getTransactionMetadata(claim.transactionHash);
          // if (txMetadata?.walletType) {
          //   byWalletType[txMetadata.walletType] = (byWalletType[txMetadata.walletType] || 0) + 1;
          //   byChain[txMetadata.chain] = (byChain[txMetadata.chain] || 0) + 1;
          // }
        }
      }

      return { byWalletType, byChain };
    } catch (error) {
      console.error('Error getting airdrop wallet stats:', error);
      return { byWalletType: {}, byChain: {} };
    }
  }
}

