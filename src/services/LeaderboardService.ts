import { client } from '../aws-config';

export interface LeaderboardEntry {
  userId: string;
  userName: string;
  userAvatar?: string;
  value: number;
  count: number;
  rank: number;
  change: number; // rank change from previous period
  metadata?: any;
}

export interface LeaderboardData {
  period: '24H' | '7D' | '1M' | 'ALL';
  category: string;
  entries: LeaderboardEntry[];
  lastUpdated: string;
  totalParticipants: number;
  yourRank?: number;
  yourValue?: number;
}

export interface LeaderboardCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  metrics: string[];
  color: string;
}

class LeaderboardService {
  private static instance: LeaderboardService;
  
  private readonly LEADERBOARD_CATEGORIES: LeaderboardCategory[] = [
    {
      id: 'message',
      name: 'Message',
      description: 'Server activity and engagement',
      icon: 'chatbubbles',
      metrics: ['joins', 'messages', 'reactions'],
      color: '#3B82F6'
    },
    {
      id: 'playrate',
      name: 'Playrate',
      description: 'Py balance and play activity',
      icon: 'play-circle',
      metrics: ['total_py', 'times_played'],
      color: '#10B981'
    },
    {
      id: 'feed',
      name: 'Feed',
      description: 'Content sharing and engagement',
      icon: 'share',
      metrics: ['unique_feed', 'refeed', 'likes'],
      color: '#F59E0B'
    },
    {
      id: 'marketplace',
      name: 'Marketplace',
      description: 'Trading and commerce activity',
      icon: 'storefront',
      metrics: ['unique_views', 'sales', 'volume'],
      color: '#8B5CF6'
    },
    {
      id: 'dispenser',
      name: 'Dispenser',
      description: 'Token distribution and rewards',
      icon: 'gift',
      metrics: ['token_types', 'volume_dispensed'],
      color: '#EF4444'
    },
    {
      id: 'wallet',
      name: 'Wallet',
      description: 'Holdings and portfolio value',
      icon: 'wallet',
      metrics: ['holdings_value', 'dispenser_value'],
      color: '#06B6D4'
    },
    {
      id: 'watch',
      name: 'Watch',
      description: 'Video content consumption',
      icon: 'eye',
      metrics: ['unique_views', 'rewatch', 'stars'],
      color: '#84CC16'
    },
    {
      id: 'listen',
      name: 'Listen',
      description: 'Audio content consumption',
      icon: 'headset',
      metrics: ['unique_listeners', 'listens', 'stars'],
      color: '#F97316'
    },
    {
      id: 'learn',
      name: 'Learn',
      description: 'Educational progress and achievements',
      icon: 'school',
      metrics: ['ranks', 'quests', 'achievements'],
      color: '#EC4899'
    }
  ];

  private constructor() {}

  public static getInstance(): LeaderboardService {
    if (!LeaderboardService.instance) {
      LeaderboardService.instance = new LeaderboardService();
    }
    return LeaderboardService.instance;
  }

  /**
   * Get leaderboard categories
   */
  public getCategories(): LeaderboardCategory[] {
    return this.LEADERBOARD_CATEGORIES;
  }

  /**
   * Get leaderboard data for a specific category and period
   */
  public async getLeaderboard(
    categoryId: string,
    period: '24H' | '7D' | '1M' | 'ALL',
    userId?: string
  ): Promise<LeaderboardData> {
    try {
      const category = this.LEADERBOARD_CATEGORIES.find(c => c.id === categoryId);
      if (!category) {
        throw new Error('Invalid category');
      }

      const startDate = this.getStartDate(period);
      const entries = await this.getLeaderboardEntries(categoryId, startDate, period);
      
      // Add rank and change calculations
      const rankedEntries = this.calculateRanks(entries, period);
      
      // Find user's rank if userId provided
      let yourRank: number | undefined;
      let yourValue: number | undefined;
      if (userId) {
        const userEntry = rankedEntries.find(entry => entry.userId === userId);
        if (userEntry) {
          yourRank = userEntry.rank;
          yourValue = userEntry.value;
        }
      }

      return {
        period,
        category: category.name,
        entries: rankedEntries.slice(0, 100), // Top 100
        lastUpdated: new Date().toISOString(),
        totalParticipants: entries.length,
        yourRank,
        yourValue
      };
    } catch (error) {
      console.error('Error getting leaderboard:', error);
      return {
        period,
        category: 'Unknown',
        entries: [],
        lastUpdated: new Date().toISOString(),
        totalParticipants: 0
      };
    }
  }

  /**
   * Get leaderboard entries for a specific category
   */
  private async getLeaderboardEntries(
    categoryId: string,
    startDate: Date,
    period: string
  ): Promise<LeaderboardEntry[]> {
    try {
      switch (categoryId) {
        case 'message':
          return await this.getMessageLeaderboard(startDate);
        case 'playrate':
          return await this.getPlayrateLeaderboard(startDate);
        case 'feed':
          return await this.getFeedLeaderboard(startDate);
        case 'marketplace':
          return await this.getMarketplaceLeaderboard(startDate);
        case 'dispenser':
          return await this.getDispenserLeaderboard(startDate);
        case 'wallet':
          return await this.getWalletLeaderboard(startDate);
        case 'watch':
          return await this.getWatchLeaderboard(startDate);
        case 'listen':
          return await this.getListenLeaderboard(startDate);
        case 'learn':
          return await this.getLearnLeaderboard(startDate);
        default:
          return [];
      }
    } catch (error) {
      console.error(`Error getting ${categoryId} leaderboard:`, error);
      return [];
    }
  }

  /**
   * Get message leaderboard (joins, messages, reactions)
   */
  private async getMessageLeaderboard(startDate: Date): Promise<LeaderboardEntry[]> {
    try {
      const { data: activities } = await client.models.ServerActivity.list({
        filter: {
          timestamp: { ge: startDate.toISOString() }
        }
      });

      if (!activities) return [];

      const userStats = new Map<string, { joins: number; messages: number; reactions: number; userName: string }>();

      activities.forEach(activity => {
        const existing = userStats.get(activity.userId) || { joins: 0, messages: 0, reactions: 0, userName: activity.userName };
        
        if (activity.type === 'join') existing.joins++;
        else if (activity.type === 'message') existing.messages++;
        else if (activity.type === 'reaction') existing.reactions++;

        userStats.set(activity.userId, existing);
      });

      return Array.from(userStats.entries()).map(([userId, stats]) => ({
        userId,
        userName: stats.userName,
        value: stats.joins + stats.messages + stats.reactions,
        count: stats.joins + stats.messages + stats.reactions,
        rank: 0, // Will be calculated
        change: 0,
        metadata: {
          joins: stats.joins,
          messages: stats.messages,
          reactions: stats.reactions
        }
      }));
    } catch (error) {
      console.error('Error getting message leaderboard:', error);
      return [];
    }
  }

  /**
   * Get playrate leaderboard (Py balance, times played)
   */
  private async getPlayrateLeaderboard(startDate: Date): Promise<LeaderboardEntry[]> {
    try {
      const { data: pyBalances } = await client.models.PyBalance.list();
      const { data: playActivities } = await client.models.PlayActivity.list({
        filter: {
          timestamp: { ge: startDate.toISOString() }
        }
      });

      if (!pyBalances) return [];

      const playCounts = new Map<string, number>();
      playActivities?.forEach(activity => {
        const count = playCounts.get(activity.userId) || 0;
        playCounts.set(activity.userId, count + 1);
      });

      return pyBalances.map(balance => ({
        userId: balance.userId,
        userName: balance.userName,
        value: balance.balance,
        count: playCounts.get(balance.userId) || 0,
        rank: 0,
        change: 0,
        metadata: {
          pyBalance: balance.balance,
          timesPlayed: playCounts.get(balance.userId) || 0
        }
      }));
    } catch (error) {
      console.error('Error getting playrate leaderboard:', error);
      return [];
    }
  }

  /**
   * Get feed leaderboard (unique feed, refeed, likes)
   */
  private async getFeedLeaderboard(startDate: Date): Promise<LeaderboardEntry[]> {
    try {
      const { data: feedActivities } = await client.models.FeedActivity.list({
        filter: {
          timestamp: { ge: startDate.toISOString() }
        }
      });

      if (!feedActivities) return [];

      const userStats = new Map<string, { uniqueFeed: number; refeed: number; likes: number; userName: string }>();

      feedActivities.forEach(activity => {
        const existing = userStats.get(activity.userId) || { uniqueFeed: 0, refeed: 0, likes: 0, userName: activity.userName };
        
        if (activity.type === 'unique_feed') existing.uniqueFeed++;
        else if (activity.type === 'refeed') existing.refeed++;
        else if (activity.type === 'like') existing.likes++;

        userStats.set(activity.userId, existing);
      });

      return Array.from(userStats.entries()).map(([userId, stats]) => ({
        userId,
        userName: stats.userName,
        value: stats.uniqueFeed + stats.refeed + stats.likes,
        count: stats.uniqueFeed + stats.refeed + stats.likes,
        rank: 0,
        change: 0,
        metadata: {
          uniqueFeed: stats.uniqueFeed,
          refeed: stats.refeed,
          likes: stats.likes
        }
      }));
    } catch (error) {
      console.error('Error getting feed leaderboard:', error);
      return [];
    }
  }

  /**
   * Get marketplace leaderboard (unique views, sales, volume)
   */
  private async getMarketplaceLeaderboard(startDate: Date): Promise<LeaderboardEntry[]> {
    try {
      const { data: marketplaceActivities } = await client.models.MarketplaceActivity.list({
        filter: {
          timestamp: { ge: startDate.toISOString() }
        }
      });

      if (!marketplaceActivities) return [];

      const userStats = new Map<string, { uniqueViews: number; sales: number; volume: number; userName: string }>();

      marketplaceActivities.forEach(activity => {
        const existing = userStats.get(activity.userId) || { uniqueViews: 0, sales: 0, volume: 0, userName: activity.userName };
        
        if (activity.type === 'view') existing.uniqueViews++;
        else if (activity.type === 'sale') {
          existing.sales++;
          existing.volume += activity.amount || 0;
        }

        userStats.set(activity.userId, existing);
      });

      return Array.from(userStats.entries()).map(([userId, stats]) => ({
        userId,
        userName: stats.userName,
        value: stats.volume,
        count: stats.sales,
        rank: 0,
        change: 0,
        metadata: {
          uniqueViews: stats.uniqueViews,
          sales: stats.sales,
          volume: stats.volume
        }
      }));
    } catch (error) {
      console.error('Error getting marketplace leaderboard:', error);
      return [];
    }
  }

  /**
   * Get dispenser leaderboard (token types, volume dispensed)
   */
  private async getDispenserLeaderboard(startDate: Date): Promise<LeaderboardEntry[]> {
    try {
      const { data: dispenserActivities } = await client.models.DispenserActivity.list({
        filter: {
          timestamp: { ge: startDate.toISOString() }
        }
      });

      if (!dispenserActivities) return [];

      const userStats = new Map<string, { tokenTypes: Set<string>; volume: number; userName: string }>();

      dispenserActivities.forEach(activity => {
        const existing = userStats.get(activity.userId) || { tokenTypes: new Set(), volume: 0, userName: activity.userName };
        
        if (activity.tokenType) existing.tokenTypes.add(activity.tokenType);
        existing.volume += activity.amount || 0;

        userStats.set(activity.userId, existing);
      });

      return Array.from(userStats.entries()).map(([userId, stats]) => ({
        userId,
        userName: stats.userName,
        value: stats.volume,
        count: stats.tokenTypes.size,
        rank: 0,
        change: 0,
        metadata: {
          tokenTypes: Array.from(stats.tokenTypes),
          volume: stats.volume
        }
      }));
    } catch (error) {
      console.error('Error getting dispenser leaderboard:', error);
      return [];
    }
  }

  /**
   * Get wallet leaderboard (holdings value, dispenser value)
   */
  private async getWalletLeaderboard(startDate: Date): Promise<LeaderboardEntry[]> {
    try {
      const { data: walletBalances } = await client.models.WalletBalance.list();

      if (!walletBalances) return [];

      return walletBalances.map(balance => ({
        userId: balance.userId,
        userName: balance.userName,
        value: balance.totalValue,
        count: balance.assetCount,
        rank: 0,
        change: 0,
        metadata: {
          holdingsValue: balance.holdingsValue,
          dispenserValue: balance.dispenserValue,
          totalValue: balance.totalValue
        }
      }));
    } catch (error) {
      console.error('Error getting wallet leaderboard:', error);
      return [];
    }
  }

  /**
   * Get watch leaderboard (unique views, rewatch, stars)
   */
  private async getWatchLeaderboard(startDate: Date): Promise<LeaderboardEntry[]> {
    try {
      const { data: watchActivities } = await client.models.WatchActivity.list({
        filter: {
          timestamp: { ge: startDate.toISOString() }
        }
      });

      if (!watchActivities) return [];

      const userStats = new Map<string, { uniqueViews: number; rewatch: number; stars: number; userName: string }>();

      watchActivities.forEach(activity => {
        const existing = userStats.get(activity.userId) || { uniqueViews: 0, rewatch: 0, stars: 0, userName: activity.userName };
        
        if (activity.type === 'view') existing.uniqueViews++;
        else if (activity.type === 'rewatch') existing.rewatch++;
        else if (activity.type === 'star') existing.stars++;

        userStats.set(activity.userId, existing);
      });

      return Array.from(userStats.entries()).map(([userId, stats]) => ({
        userId,
        userName: stats.userName,
        value: stats.uniqueViews + stats.rewatch + stats.stars,
        count: stats.uniqueViews + stats.rewatch + stats.stars,
        rank: 0,
        change: 0,
        metadata: {
          uniqueViews: stats.uniqueViews,
          rewatch: stats.rewatch,
          stars: stats.stars
        }
      }));
    } catch (error) {
      console.error('Error getting watch leaderboard:', error);
      return [];
    }
  }

  /**
   * Get listen leaderboard (unique listeners, listens, stars)
   */
  private async getListenLeaderboard(startDate: Date): Promise<LeaderboardEntry[]> {
    try {
      const { data: listenActivities } = await client.models.ListenActivity.list({
        filter: {
          timestamp: { ge: startDate.toISOString() }
        }
      });

      if (!listenActivities) return [];

      const userStats = new Map<string, { uniqueListeners: number; listens: number; stars: number; userName: string }>();

      listenActivities.forEach(activity => {
        const existing = userStats.get(activity.userId) || { uniqueListeners: 0, listens: 0, stars: 0, userName: activity.userName };
        
        if (activity.type === 'listen') existing.listens++;
        else if (activity.type === 'star') existing.stars++;

        userStats.set(activity.userId, existing);
      });

      return Array.from(userStats.entries()).map(([userId, stats]) => ({
        userId,
        userName: stats.userName,
        value: stats.listens + stats.stars,
        count: stats.listens + stats.stars,
        rank: 0,
        change: 0,
        metadata: {
          uniqueListeners: stats.uniqueListeners,
          listens: stats.listens,
          stars: stats.stars
        }
      }));
    } catch (error) {
      console.error('Error getting listen leaderboard:', error);
      return [];
    }
  }

  /**
   * Get learn leaderboard (ranks, quests, achievements)
   */
  private async getLearnLeaderboard(startDate: Date): Promise<LeaderboardEntry[]> {
    try {
      const { data: learnActivities } = await client.models.LearnActivity.list({
        filter: {
          timestamp: { ge: startDate.toISOString() }
        }
      });

      if (!learnActivities) return [];

      const userStats = new Map<string, { ranks: number; quests: number; achievements: number; userName: string }>();

      learnActivities.forEach(activity => {
        const existing = userStats.get(activity.userId) || { ranks: 0, quests: 0, achievements: 0, userName: activity.userName };
        
        if (activity.type === 'rank') existing.ranks++;
        else if (activity.type === 'quest') existing.quests++;
        else if (activity.type === 'achievement') existing.achievements++;

        userStats.set(activity.userId, existing);
      });

      return Array.from(userStats.entries()).map(([userId, stats]) => ({
        userId,
        userName: stats.userName,
        value: stats.ranks + stats.quests + stats.achievements,
        count: stats.ranks + stats.quests + stats.achievements,
        rank: 0,
        change: 0,
        metadata: {
          ranks: stats.ranks,
          quests: stats.quests,
          achievements: stats.achievements
        }
      }));
    } catch (error) {
      console.error('Error getting learn leaderboard:', error);
      return [];
    }
  }

  /**
   * Calculate ranks and changes
   */
  private calculateRanks(entries: LeaderboardEntry[], period: string): LeaderboardEntry[] {
    // Sort by value descending
    const sorted = entries.sort((a, b) => b.value - a.value);
    
    // Assign ranks
    return sorted.map((entry, index) => ({
      ...entry,
      rank: index + 1,
      change: 0 // Would calculate based on previous period data
    }));
  }

  /**
   * Get start date for period
   */
  private getStartDate(period: '24H' | '7D' | '1M' | 'ALL'): Date {
    const now = new Date();
    
    switch (period) {
      case '24H':
        return new Date(now.getTime() - 24 * 60 * 60 * 1000);
      case '7D':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      case '1M':
        return new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      case 'ALL':
        return new Date(0);
      default:
        return new Date(0);
    }
  }
}

export default LeaderboardService;