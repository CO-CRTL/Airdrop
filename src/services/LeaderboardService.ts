import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import TrophyService from './TrophyService';
import SeasonService from './SeasonService';

const client = generateClient<Schema>();

export interface LeaderboardEntry {
  id: string;
  userId: string;
  username: string;
  rank: number;
  totalPy: number;
  trophies: number;
  connectDays: number;
  activeDays: number;
  platform?: string;
  avatar?: string;
  isCurrentUser: boolean;
  trophyPoints: number;
  lastActive: Date;
}

export interface LeaderboardOptions {
  type: 'global' | 'friends' | 'platform' | 'seasons';
  timeframe: 'daily' | 'weekly' | 'monthly' | 'all';
  limit?: number;
  platform?: string;
}

export interface LeaderboardStats {
  totalPlayers: number;
  averagePy: number;
  topTrophyHolder: string;
  mostActivePlatform: string;
}

export default class LeaderboardService {
  private static instance: LeaderboardService;
  private trophyService: TrophyService;
  private seasonService: SeasonService;

  private constructor() {
    this.trophyService = TrophyService.getInstance();
    this.seasonService = SeasonService.getInstance();
  }

  public static getInstance(): LeaderboardService {
    if (!LeaderboardService.instance) {
      LeaderboardService.instance = new LeaderboardService();
    }
    return LeaderboardService.instance;
  }

  /**
   * Get leaderboard data based on options
   */
  async getLeaderboard(options: LeaderboardOptions): Promise<LeaderboardEntry[]> {
    try {
      const user = await getCurrentUser();
      if (!user) throw new Error('User not authenticated');

      const limit = options.limit || 100;
      const startDate = this.getStartDate(options.timeframe);

      // Get all users with their stats
      const users = await this.getUsersWithStats(startDate, options.platform);
      
      // Calculate rankings
      const rankedUsers = this.calculateRankings(users, options.type, options.timeframe);
      
      // Get current user's data
      const currentUserId = user.userId;
      
      // Format leaderboard entries
      const leaderboard = rankedUsers.slice(0, limit).map((user, index) => ({
        id: user.userId,
        userId: user.userId,
        username: user.username || 'Anonymous',
        rank: index + 1,
        totalPy: user.totalPy,
        trophies: user.trophyCount,
        connectDays: user.connectDays,
        activeDays: user.activeDays,
        platform: user.primaryPlatform,
        avatar: user.avatar,
        isCurrentUser: user.userId === currentUserId,
        trophyPoints: user.trophyPoints,
        lastActive: new Date(user.lastActive || Date.now()),
      }));

      return leaderboard;
    } catch (error) {
      console.error('Error getting leaderboard:', error);
      return [];
    }
  }

  /**
   * Get leaderboard statistics
   */
  async getLeaderboardStats(options: LeaderboardOptions): Promise<LeaderboardStats> {
    try {
      const startDate = this.getStartDate(options.timeframe);
      const users = await this.getUsersWithStats(startDate, options.platform);

      const totalPlayers = users.length;
      const averagePy = users.length > 0 
        ? users.reduce((sum, user) => sum + user.totalPy, 0) / users.length 
        : 0;

      // Find top trophy holder
      const topTrophyHolder = users.reduce((top, user) => 
        user.trophyPoints > top.trophyPoints ? user : top, users[0] || { trophyPoints: 0, username: 'None' }
      ).username || 'None';

      // Find most active platform
      const platformCounts: { [key: string]: number } = {};
      users.forEach(user => {
        if (user.primaryPlatform) {
          platformCounts[user.primaryPlatform] = (platformCounts[user.primaryPlatform] || 0) + 1;
        }
      });
      const mostActivePlatform = Object.entries(platformCounts).reduce((top, [platform, count]) => 
        count > top.count ? { platform, count } : top, { platform: 'None', count: 0 }
      ).platform;

      return {
        totalPlayers,
        averagePy: Math.round(averagePy),
        topTrophyHolder,
        mostActivePlatform,
      };
    } catch (error) {
      console.error('Error getting leaderboard stats:', error);
      return {
        totalPlayers: 0,
        averagePy: 0,
        topTrophyHolder: 'None',
        mostActivePlatform: 'None',
      };
    }
  }

  /**
   * Get user's rank in leaderboard
   */
  async getUserRank(userId: string, options: LeaderboardOptions): Promise<number> {
    try {
      const leaderboard = await this.getLeaderboard(options);
      const userEntry = leaderboard.find(entry => entry.userId === userId);
      return userEntry?.rank || 0;
    } catch (error) {
      console.error('Error getting user rank:', error);
      return 0;
    }
  }

  /**
   * Get users with their statistics
   */
  private async getUsersWithStats(startDate: Date, platform?: string): Promise<any[]> {
    try {
      // Get all users
      const { data: users } = await client.models.User.list();
      if (!users) return [];

      // Get Py transactions for the period
      const { data: pyTransactions } = await client.models.PyTransaction.list({
        filter: {
          createdAt: { ge: startDate.toISOString() },
          type: { eq: 'earned' }
        },
      });

      // Get OAuth connections
      const { data: oauthConnections } = await client.models.OAuthConnection.list();

      // Get user trophies
      const { data: userTrophies } = await client.models.UserTrophy.list();

      // Get activity logs
      const { data: activityLogs } = await client.models.ActivityLog.list({
        filter: {
          createdAt: { ge: startDate.toISOString() }
        },
      });

      // Process users with their stats
      const usersWithStats = users.map(user => {
        const userPyTransactions = pyTransactions?.filter(tx => tx.userId === user.userId) || [];
        const userOAuthConnections = oauthConnections?.filter(conn => conn.userId === user.userId) || [];
        const userTrophyData = userTrophies?.filter(trophy => trophy.userId === user.userId) || [];
        const userActivityLogs = activityLogs?.filter(log => log.userId === user.userId) || [];

        const totalPy = userPyTransactions.reduce((sum, tx) => sum + (tx.amount || 0), 0);
        const trophyPoints = userTrophyData.reduce((sum, trophy) => sum + (trophy.points || 0), 0);
        
        // Calculate unique active days
        const uniqueDays = new Set(userActivityLogs.map(log => 
          new Date(log.createdAt || '').toDateString()
        )).size;

        // Get primary platform (most used)
        const platformCounts: { [key: string]: number } = {};
        userOAuthConnections.forEach(conn => {
          if (conn.provider) {
            platformCounts[conn.provider] = (platformCounts[conn.provider] || 0) + 1;
          }
        });
        const primaryPlatform = Object.entries(platformCounts).reduce((top, [platform, count]) => 
          count > top.count ? { platform, count } : top, { platform: undefined, count: 0 }
        ).platform;

        // Filter by platform if specified
        if (platform && primaryPlatform !== platform) {
          return null;
        }

        return {
          userId: user.userId,
          username: user.username || 'Anonymous',
          totalPy,
          trophyCount: userTrophyData.length,
          trophyPoints,
          connectDays: userOAuthConnections.length, // Simplified
          activeDays: uniqueDays,
          primaryPlatform,
          avatar: user.avatar,
          lastActive: userActivityLogs.length > 0 
            ? userActivityLogs[userActivityLogs.length - 1].createdAt 
            : user.createdAt,
        };
      }).filter(user => user !== null);

      return usersWithStats;
    } catch (error) {
      console.error('Error getting users with stats:', error);
      return [];
    }
  }

  /**
   * Calculate rankings based on criteria
   */
  private calculateRankings(users: any[], type: 'global' | 'friends' | 'platform'): any[] {
    // Sort by total Py earned (primary), then by trophy points (secondary)
    return users.sort((a, b) => {
      if (b.totalPy !== a.totalPy) {
        return b.totalPy - a.totalPy;
      }
      return b.trophyPoints - a.trophyPoints;
    });
  }

  /**
   * Get start date based on timeframe
   */
  private getStartDate(timeframe: 'daily' | 'weekly' | 'monthly' | 'all'): Date {
    const now = new Date();
    
    switch (timeframe) {
      case 'daily':
        return new Date(now.getFullYear(), now.getMonth(), now.getDate());
      case 'weekly':
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        return weekStart;
      case 'monthly':
        return new Date(now.getFullYear(), now.getMonth(), 1);
      case 'all':
        return new Date(0); // Beginning of time
      default:
        return new Date(0);
    }
  }

  /**
   * Update user's algorithm position based on trophies
   */
  async updateAlgorithmPosition(userId: string): Promise<number> {
    try {
      const trophyPoints = await this.trophyService.getUserTrophyPoints(userId);
      
      // Algorithm position is based on trophy points
      // Higher trophy points = better algorithm position
      const algorithmPosition = Math.max(1, 1000 - trophyPoints);
      
      // Update user's algorithm position in database
      await client.models.User.update({
        id: userId,
        algorithmPosition,
      });

      return algorithmPosition;
    } catch (error) {
      console.error('Error updating algorithm position:', error);
      return 1000; // Default position
    }
  }

  /**
   * Get platform-specific leaderboard
   */
  async getPlatformLeaderboard(platform: string, options: Omit<LeaderboardOptions, 'type' | 'platform'>): Promise<LeaderboardEntry[]> {
    return this.getLeaderboard({
      ...options,
      type: 'platform',
      platform,
    });
  }

  /**
   * Get friends leaderboard (users connected via OAuth)
   */
  async getFriendsLeaderboard(userId: string, options: Omit<LeaderboardOptions, 'type'>): Promise<LeaderboardEntry[]> {
    try {
      // Get user's OAuth connections to find friends
      const { data: userConnections } = await client.models.OAuthConnection.list({
        filter: { userId: { eq: userId } },
      });

      // For now, return global leaderboard
      // In a real implementation, you'd find friends through social connections
      return this.getLeaderboard({
        ...options,
        type: 'global',
      });
    } catch (error) {
      console.error('Error getting friends leaderboard:', error);
      return [];
    }
  }
}