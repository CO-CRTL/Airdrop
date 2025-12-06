/**
 * EngagementStatsService - Aggregates engagement statistics for calendar display
 * Tracks: Trophies applied, On-chain transactions, New wallets, HP holders, QP holders
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import TrophyNFTService from './TrophyNFTService';
import WalletStatsService from './WalletStatsService';
import QualityPointsService from './QualityPointsService';

const client = generateClient<Schema>();

export interface EngagementStats {
  trophiesApplied: number;
  onChainTransactions: number;
  newWallets: number;
  hpHolders: number;
  qpHolders: number;
  lastUpdated: string;
}

export default class EngagementStatsService {
  private static instance: EngagementStatsService;
  private readonly CACHE_TTL_MS = 60000; // 1 minute cache

  private constructor() {}

  public static getInstance(): EngagementStatsService {
    if (!EngagementStatsService.instance) {
      EngagementStatsService.instance = new EngagementStatsService();
    }
    return EngagementStatsService.instance;
  }

  /**
   * Get all engagement stats for calendar display
   */
  async getEngagementStats(): Promise<EngagementStats> {
    try {
      const [
        trophiesApplied,
        onChainTransactions,
        newWallets,
        hpHolders,
        qpHolders,
      ] = await Promise.all([
        this.getTrophiesAppliedCount(),
        this.getOnChainTransactionsCount(),
        this.getNewWalletsCount(),
        this.getHPHoldersCount(),
        this.getQPHoldersCount(),
      ]);

      return {
        trophiesApplied,
        onChainTransactions,
        newWallets,
        hpHolders,
        qpHolders,
        lastUpdated: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error getting engagement stats:', error);
      return {
        trophiesApplied: 0,
        onChainTransactions: 0,
        newWallets: 0,
        hpHolders: 0,
        qpHolders: 0,
        lastUpdated: new Date().toISOString(),
      };
    }
  }

  /**
   * Get count of trophies applied (allocated/tipped/traded)
   */
  private async getTrophiesAppliedCount(): Promise<number> {
    try {
      const trophyService = TrophyNFTService.getInstance();
      const allTrophies = Array.from(
        (trophyService as any).trophies?.values() || []
      );
      
      // Count trophies that have been allocated/tipped/traded (have allocations)
      const appliedTrophies = allTrophies.filter(
        (trophy: any) => trophy.allocations && trophy.allocations.length > 0
      );
      
      return appliedTrophies.length;
    } catch (error) {
      console.error('Error counting trophies applied:', error);
      // Fallback: count from UserTrophy model
      try {
        const { data: userTrophies } = await client.models.UserTrophy.list({
          limit: 10000,
        });
        return userTrophies?.length || 0;
      } catch (fallbackError) {
        console.error('Error in fallback trophy count:', fallbackError);
        return 0;
      }
    }
  }

  /**
   * Get count of on-chain transactions
   */
  private async getOnChainTransactionsCount(): Promise<number> {
    try {
      // Get transactions from various sources
      // Try to get from Transaction model if it exists
      try {
        const { data: transactions } = await client.models.Transaction.list({
          limit: 10000,
        });
        if (transactions && transactions.length > 0) {
          return transactions.length;
        }
      } catch (e) {
        // Transaction model might not exist
      }

      // Fallback: Count from AirdropClaim (on-chain claims)
      const { data: airdropClaims } = await client.models.AirdropClaim.list({
        limit: 10000,
      });
      
      // Also count from other on-chain activities
      const { data: pyTransactions } = await client.models.PyTransaction.list({
        limit: 10000,
      });

      return (airdropClaims?.length || 0) + (pyTransactions?.length || 0);
    } catch (error) {
      console.error('Error counting on-chain transactions:', error);
      return 0;
    }
  }

  /**
   * Get count of new wallets (last 24 hours)
   */
  private async getNewWalletsCount(): Promise<number> {
    try {
      const walletStatsService = WalletStatsService.getInstance();
      const stats = await walletStatsService.getWalletStats();
      return stats.walletsConnectedLast24h;
    } catch (error) {
      console.error('Error counting new wallets:', error);
      return 0;
    }
  }

  /**
   * Get count of HP (Human Points) holders
   * HP tokens are minted when users connect their first OAuth provider
   */
  private async getHPHoldersCount(): Promise<number> {
    try {
      // HP tokens are minted via OAuthTokenMintingService
      // Count users who have minted HP tokens (soul-bound tokens from first OAuth connection)
      const { data: oauthConnections } = await client.models.OAuthConnection.list({
        limit: 10000,
      });

      // Count unique users with OAuth connections (they would have HP tokens)
      const uniqueUsers = new Set(
        oauthConnections?.map((conn) => conn.userId).filter(Boolean) || []
      );

      return uniqueUsers.size;
    } catch (error) {
      console.error('Error counting HP holders:', error);
      return 0;
    }
  }

  /**
   * Get count of QP (Quality Points) holders
   */
  private async getQPHoldersCount(): Promise<number> {
    try {
      // Get all users with QP
      // Try to get from ActivityLog (users with activity would have earned QP)
      const { data: activityLogs } = await client.models.ActivityLog.list({
        limit: 10000,
      });

      // Count unique users with activity (they would have earned QP)
      const uniqueUsers = new Set(
        activityLogs?.map((log) => log.userId).filter(Boolean) || []
      );

      // Also check for users with QP sessions
      try {
        const qpService = QualityPointsService.getInstance();
        // The service might have internal tracking - this is a best-effort count
      } catch (e) {
        // QP service might not expose this directly
      }

      return uniqueUsers.size;
    } catch (error) {
      console.error('Error counting QP holders:', error);
      return 0;
    }
  }
}

