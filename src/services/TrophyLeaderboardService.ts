/**
 * Trophy Leaderboard Service
 * 
 * Shows trophies minted and QP earned
 * People can see how much people have tipped trophies
 * Tracks trophy allocations and QP contributions
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import TrophyNFTService from './TrophyNFTService';
import QualityPointsService from './QualityPointsService';

const client = generateClient<Schema>();

export interface TrophyLeaderboardEntry {
  rank: number;
  userId: string;
  walletAddress: string;
  username?: string;
  trophiesMinted: number;
  trophiesReceived: number; // Trophies allocated/tipped to this user
  trophiesAllocated: number; // Trophies this user allocated to others
  totalQP: number;
  qpEarned: number;
  qpFromTrophies: number; // QP earned from trophy allocations
  totalTrophyValue: number; // Total QP value of all trophies
  change: number; // Rank change
}

export interface TrophyTipStats {
  userId: string;
  username?: string;
  trophiesReceived: number;
  totalTipValue: number; // Total QP value of received trophies
  topTippers: Array<{
    userId: string;
    username?: string;
    trophiesTipped: number;
    totalValue: number;
  }>;
}

export default class TrophyLeaderboardService {
  private static instance: TrophyLeaderboardService;
  private leaderboardCache: Map<string, TrophyLeaderboardEntry[]> = new Map();
  private cacheTimeout = 5 * 60 * 1000; // 5 minutes

  private constructor() {}

  public static getInstance(): TrophyLeaderboardService {
    if (!TrophyLeaderboardService.instance) {
      TrophyLeaderboardService.instance = new TrophyLeaderboardService();
    }
    return TrophyLeaderboardService.instance;
  }

  /**
   * Get trophy leaderboard
   * Shows trophies minted and QP earned
   */
  async getTrophyLeaderboard(
    sortBy: 'trophies' | 'qp' | 'received' | 'allocated' = 'trophies',
    limit: number = 50
  ): Promise<TrophyLeaderboardEntry[]> {
    try {
      const cacheKey = `trophy_leaderboard_${sortBy}_${limit}`;
      const cached = this.leaderboardCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const trophyService = TrophyNFTService.getInstance();
      const qpService = QualityPointsService.getInstance();

      // Get all users with trophies
      const { data: userTrophies } = await client.models.UserTrophy.list({
        limit: 10000,
      });

      // Get all trophy NFTs
      const allTrophyNFTs = Array.from(
        (trophyService as any).trophies?.values() || []
      );

      // Group by user
      const userStats: Map<string, TrophyLeaderboardEntry> = new Map();

      // Process minted trophies
      userTrophies?.forEach((ut: any) => {
        const userId = ut.userId;
        if (!userStats.has(userId)) {
          userStats.set(userId, {
            rank: 0,
            userId,
            walletAddress: '', // Would need to fetch
            trophiesMinted: 0,
            trophiesReceived: 0,
            trophiesAllocated: 0,
            totalQP: 0,
            qpEarned: 0,
            qpFromTrophies: 0,
            totalTrophyValue: 0,
            change: 0,
          });
        }

        const stats = userStats.get(userId)!;
        stats.trophiesMinted += 1;
        stats.totalTrophyValue += ut.points || 0;
      });

      // Process trophy NFTs (allocations, tips, trades)
      allTrophyNFTs.forEach((trophy: any) => {
        const ownerId = trophy.currentOwner; // Would need to map wallet to userId
        const allocations = trophy.allocations || [];

        allocations.forEach((alloc: any) => {
          // Trophies received
          if (!userStats.has(alloc.toUserId)) {
            userStats.set(alloc.toUserId, {
              rank: 0,
              userId: alloc.toUserId,
              walletAddress: '',
              trophiesMinted: 0,
              trophiesReceived: 0,
              trophiesAllocated: 0,
              totalQP: 0,
              qpEarned: 0,
              qpFromTrophies: 0,
              totalTrophyValue: 0,
              change: 0,
            });
          }

          const receiverStats = userStats.get(alloc.toUserId)!;
          receiverStats.trophiesReceived += 1;
          receiverStats.qpFromTrophies += trophy.qpUsed || 0;
          receiverStats.totalTrophyValue += trophy.qpUsed || 0;

          // Trophies allocated
          if (!userStats.has(alloc.fromUserId)) {
            userStats.set(alloc.fromUserId, {
              rank: 0,
              userId: alloc.fromUserId,
              walletAddress: '',
              trophiesMinted: 0,
              trophiesReceived: 0,
              trophiesAllocated: 0,
              totalQP: 0,
              qpEarned: 0,
              qpFromTrophies: 0,
              totalTrophyValue: 0,
              change: 0,
            });
          }

          const allocatorStats = userStats.get(alloc.fromUserId)!;
          allocatorStats.trophiesAllocated += 1;
        });
      });

      // Get QP for each user
      for (const [userId, stats] of userStats.entries()) {
        try {
          const userQP = await qpService.getUserQP(userId);
          stats.totalQP = userQP.manual + userQP.auto;
          stats.qpEarned = stats.totalQP;
        } catch (error) {
          console.error(`Error getting QP for user ${userId}:`, error);
        }
      }

      // Convert to array and sort
      const leaderboard = Array.from(userStats.values());

      // Sort by selected metric
      switch (sortBy) {
        case 'trophies':
          leaderboard.sort(
            (a, b) =>
              b.trophiesMinted - a.trophiesMinted ||
              b.totalTrophyValue - a.totalTrophyValue
          );
          break;
        case 'qp':
          leaderboard.sort(
            (a, b) => b.totalQP - a.totalQP || b.qpEarned - a.qpEarned
          );
          break;
        case 'received':
          leaderboard.sort(
            (a, b) =>
              b.trophiesReceived - a.trophiesReceived ||
              b.qpFromTrophies - a.qpFromTrophies
          );
          break;
        case 'allocated':
          leaderboard.sort(
            (a, b) => b.trophiesAllocated - a.trophiesAllocated
          );
          break;
      }

      // Assign ranks
      leaderboard.forEach((entry, index) => {
        entry.rank = index + 1;
      });

      const result = leaderboard.slice(0, limit);

      // Cache result
      this.leaderboardCache.set(cacheKey, result);
      setTimeout(() => this.leaderboardCache.delete(cacheKey), this.cacheTimeout);

      return result;
    } catch (error) {
      console.error('Error getting trophy leaderboard:', error);
      return [];
    }
  }

  /**
   * Get trophy tip stats for a user
   * Shows how much people have tipped trophies to this user
   */
  async getTrophyTipStats(userId: string): Promise<TrophyTipStats | null> {
    try {
      const trophyService = TrophyNFTService.getInstance();
      const trophiesReceived = trophyService.getTrophiesAllocatedTo(userId);

      const tipperMap = new Map<string, { count: number; totalValue: number }>();

      let totalTipValue = 0;

      trophiesReceived.forEach((trophy) => {
        const allocations = trophy.allocations || [];
        allocations
          .filter((a) => a.toUserId === userId)
          .forEach((alloc) => {
            const tipperId = alloc.fromUserId;
            if (!tipperMap.has(tipperId)) {
              tipperMap.set(tipperId, { count: 0, totalValue: 0 });
            }

            const tipper = tipperMap.get(tipperId)!;
            tipper.count += 1;
            tipper.totalValue += trophy.qpUsed || 0;
            totalTipValue += trophy.qpUsed || 0;
          });
      });

      const topTippers = Array.from(tipperMap.entries())
        .map(([tipperId, stats]) => ({
          userId: tipperId,
          username: undefined, // Would need to fetch
          trophiesTipped: stats.count,
          totalValue: stats.totalValue,
        }))
        .sort((a, b) => b.totalValue - a.totalValue)
        .slice(0, 10);

      return {
        userId,
        username: undefined, // Would need to fetch
        trophiesReceived: trophiesReceived.length,
        totalTipValue,
        topTippers,
      };
    } catch (error) {
      console.error('Error getting trophy tip stats:', error);
      return null;
    }
  }
}

