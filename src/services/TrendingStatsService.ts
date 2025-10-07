import { client } from '../aws-config';

export interface TrendingStat {
  id: string;
  type: 'joins' | 'messages' | 'reactions';
  serverId: string;
  serverName: string;
  count: number;
  rank: number;
  lastUpdated: string;
}

export interface TrendingStatsData {
  joins: TrendingStat[];
  messages: TrendingStat[];
  reactions: TrendingStat[];
  lastReset: string; // UTC timestamp when stats were last reset
}

class TrendingStatsService {
  private static instance: TrendingStatsService;
  private cache: TrendingStatsData | null = null;
  private cacheExpiry: number = 0;

  static getInstance(): TrendingStatsService {
    if (!TrendingStatsService.instance) {
      TrendingStatsService.instance = new TrendingStatsService();
    }
    return TrendingStatsService.instance;
  }

  // Check if we need to reset stats (every 00:00 UTC)
  private shouldResetStats(): boolean {
    const now = new Date();
    const utcNow = new Date(now.getTime() + (now.getTimezoneOffset() * 60000));
    const utcMidnight = new Date(utcNow);
    utcMidnight.setUTCHours(0, 0, 0, 0);
    
    const lastReset = this.cache?.lastReset ? new Date(this.cache.lastReset) : new Date(0);
    return lastReset < utcMidnight;
  }

  // Get trending stats for all three categories
  async getTrendingStats(): Promise<TrendingStatsData> {
    // Check cache first
    if (this.cache && Date.now() < this.cacheExpiry && !this.shouldResetStats()) {
      return this.cache;
    }

    try {
      // Reset stats if needed
      if (this.shouldResetStats()) {
        await this.resetDailyStats();
      }

      // Fetch current trending stats
      const [joins, messages, reactions] = await Promise.all([
        this.getTrendingJoins(),
        this.getTrendingMessages(),
        this.getTrendingReactions()
      ]);

      const data: TrendingStatsData = {
        joins,
        messages,
        reactions,
        lastReset: new Date().toISOString()
      };

      // Cache for 5 minutes
      this.cache = data;
      this.cacheExpiry = Date.now() + (5 * 60 * 1000);

      return data;
    } catch (error) {
      console.error('Error fetching trending stats:', error);
      throw error;
    }
  }

  // Get top 3 trending servers by joins today
  private async getTrendingJoins(): Promise<TrendingStat[]> {
    try {
      // TODO: Replace with real Discord API calls
      // For now, return mock data that varies by UTC day
      const utcDay = new Date().toISOString().split('T')[0];
      const daySeed = utcDay.split('-').join('');
      
      const mockJoins: TrendingStat[] = [
        {
          id: 'joins-1',
          type: 'joins',
          serverId: 'snek-official',
          serverName: 'Snek Official',
          count: Math.floor(Math.random() * 200) + 100,
          rank: 1,
          lastUpdated: new Date().toISOString()
        },
        {
          id: 'joins-2',
          type: 'joins',
          serverId: 'cardano-traders',
          serverName: 'Cardano Traders',
          count: Math.floor(Math.random() * 150) + 50,
          rank: 2,
          lastUpdated: new Date().toISOString()
        },
        {
          id: 'joins-3',
          type: 'joins',
          serverId: 'defi-cardano',
          serverName: 'DeFi on Cardano',
          count: Math.floor(Math.random() * 100) + 25,
          rank: 3,
          lastUpdated: new Date().toISOString()
        }
      ];

      return mockJoins.sort((a, b) => b.count - a.count).slice(0, 3);
    } catch (error) {
      console.error('Error fetching trending joins:', error);
      return [];
    }
  }

  // Get top 3 trending servers by messages today
  private async getTrendingMessages(): Promise<TrendingStat[]> {
    try {
      // TODO: Replace with real Discord API calls
      const mockMessages: TrendingStat[] = [
        {
          id: 'messages-1',
          type: 'messages',
          serverId: 'snek-official',
          serverName: 'Snek Official',
          count: Math.floor(Math.random() * 1000) + 500,
          rank: 1,
          lastUpdated: new Date().toISOString()
        },
        {
          id: 'messages-2',
          type: 'messages',
          serverId: 'cardano-traders',
          serverName: 'Cardano Traders',
          count: Math.floor(Math.random() * 800) + 300,
          rank: 2,
          lastUpdated: new Date().toISOString()
        },
        {
          id: 'messages-3',
          type: 'messages',
          serverId: 'defi-cardano',
          serverName: 'DeFi on Cardano',
          count: Math.floor(Math.random() * 600) + 200,
          rank: 3,
          lastUpdated: new Date().toISOString()
        }
      ];

      return mockMessages.sort((a, b) => b.count - a.count).slice(0, 3);
    } catch (error) {
      console.error('Error fetching trending messages:', error);
      return [];
    }
  }

  // Get top 3 trending servers by reactions today
  private async getTrendingReactions(): Promise<TrendingStat[]> {
    try {
      // TODO: Replace with real Discord API calls
      const mockReactions: TrendingStat[] = [
        {
          id: 'reactions-1',
          type: 'reactions',
          serverId: 'snek-official',
          serverName: 'Snek Official',
          count: Math.floor(Math.random() * 500) + 250,
          rank: 1,
          lastUpdated: new Date().toISOString()
        },
        {
          id: 'reactions-2',
          type: 'reactions',
          serverId: 'cardano-traders',
          serverName: 'Cardano Traders',
          count: Math.floor(Math.random() * 400) + 150,
          rank: 2,
          lastUpdated: new Date().toISOString()
        },
        {
          id: 'reactions-3',
          type: 'reactions',
          serverId: 'defi-cardano',
          serverName: 'DeFi on Cardano',
          count: Math.floor(Math.random() * 300) + 100,
          rank: 3,
          lastUpdated: new Date().toISOString()
        }
      ];

      return mockReactions.sort((a, b) => b.count - a.count).slice(0, 3);
    } catch (error) {
      console.error('Error fetching trending reactions:', error);
      return [];
    }
  }

  // Reset daily stats at 00:00 UTC
  private async resetDailyStats(): Promise<void> {
    try {
      // TODO: Implement real reset logic
      // This would involve:
      // 1. Storing yesterday's final stats
      // 2. Resetting counters to 0
      // 3. Updating lastReset timestamp
      console.log('Resetting daily trending stats at 00:00 UTC');
    } catch (error) {
      console.error('Error resetting daily stats:', error);
    }
  }

  // Record a join event
  async recordJoin(serverId: string, serverName: string): Promise<void> {
    try {
      // TODO: Implement real join tracking
      console.log(`Recording join for server: ${serverName} (${serverId})`);
    } catch (error) {
      console.error('Error recording join:', error);
    }
  }

  // Record a message event
  async recordMessage(serverId: string, serverName: string): Promise<void> {
    try {
      // TODO: Implement real message tracking
      console.log(`Recording message for server: ${serverName} (${serverId})`);
    } catch (error) {
      console.error('Error recording message:', error);
    }
  }

  // Record a reaction event
  async recordReaction(serverId: string, serverName: string): Promise<void> {
    try {
      // TODO: Implement real reaction tracking
      console.log(`Recording reaction for server: ${serverName} (${serverId})`);
    } catch (error) {
      console.error('Error recording reaction:', error);
    }
  }
}

export default TrendingStatsService;

export interface TrendingStat {
  id: string;
  type: 'joins' | 'messages' | 'reactions';
  serverId: string;
  serverName: string;
  count: number;
  rank: number;
  lastUpdated: string;
}

export interface TrendingStatsData {
  joins: TrendingStat[];
  messages: TrendingStat[];
  reactions: TrendingStat[];
  lastReset: string; // UTC timestamp when stats were last reset
}

class TrendingStatsService {
  private static instance: TrendingStatsService;
  private cache: TrendingStatsData | null = null;
  private cacheExpiry: number = 0;

  static getInstance(): TrendingStatsService {
    if (!TrendingStatsService.instance) {
      TrendingStatsService.instance = new TrendingStatsService();
    }
    return TrendingStatsService.instance;
  }

  // Check if we need to reset stats (every 00:00 UTC)
  private shouldResetStats(): boolean {
    const now = new Date();
    const utcNow = new Date(now.getTime() + (now.getTimezoneOffset() * 60000));
    const utcMidnight = new Date(utcNow);
    utcMidnight.setUTCHours(0, 0, 0, 0);
    
    const lastReset = this.cache?.lastReset ? new Date(this.cache.lastReset) : new Date(0);
    return lastReset < utcMidnight;
  }

  // Get trending stats for all three categories
  async getTrendingStats(): Promise<TrendingStatsData> {
    // Check cache first
    if (this.cache && Date.now() < this.cacheExpiry && !this.shouldResetStats()) {
      return this.cache;
    }

    try {
      // Reset stats if needed
      if (this.shouldResetStats()) {
        await this.resetDailyStats();
      }

      // Fetch current trending stats
      const [joins, messages, reactions] = await Promise.all([
        this.getTrendingJoins(),
        this.getTrendingMessages(),
        this.getTrendingReactions()
      ]);

      const data: TrendingStatsData = {
        joins,
        messages,
        reactions,
        lastReset: new Date().toISOString()
      };

      // Cache for 5 minutes
      this.cache = data;
      this.cacheExpiry = Date.now() + (5 * 60 * 1000);

      return data;
    } catch (error) {
      console.error('Error fetching trending stats:', error);
      throw error;
    }
  }

  // Get top 3 trending servers by joins today
  private async getTrendingJoins(): Promise<TrendingStat[]> {
    try {
      // TODO: Replace with real Discord API calls
      // For now, return mock data that varies by UTC day
      const utcDay = new Date().toISOString().split('T')[0];
      const daySeed = utcDay.split('-').join('');
      
      const mockJoins: TrendingStat[] = [
        {
          id: 'joins-1',
          type: 'joins',
          serverId: 'snek-official',
          serverName: 'Snek Official',
          count: Math.floor(Math.random() * 200) + 100,
          rank: 1,
          lastUpdated: new Date().toISOString()
        },
        {
          id: 'joins-2',
          type: 'joins',
          serverId: 'cardano-traders',
          serverName: 'Cardano Traders',
          count: Math.floor(Math.random() * 150) + 50,
          rank: 2,
          lastUpdated: new Date().toISOString()
        },
        {
          id: 'joins-3',
          type: 'joins',
          serverId: 'defi-cardano',
          serverName: 'DeFi on Cardano',
          count: Math.floor(Math.random() * 100) + 25,
          rank: 3,
          lastUpdated: new Date().toISOString()
        }
      ];

      return mockJoins.sort((a, b) => b.count - a.count).slice(0, 3);
    } catch (error) {
      console.error('Error fetching trending joins:', error);
      return [];
    }
  }

  // Get top 3 trending servers by messages today
  private async getTrendingMessages(): Promise<TrendingStat[]> {
    try {
      // TODO: Replace with real Discord API calls
      const mockMessages: TrendingStat[] = [
        {
          id: 'messages-1',
          type: 'messages',
          serverId: 'snek-official',
          serverName: 'Snek Official',
          count: Math.floor(Math.random() * 1000) + 500,
          rank: 1,
          lastUpdated: new Date().toISOString()
        },
        {
          id: 'messages-2',
          type: 'messages',
          serverId: 'cardano-traders',
          serverName: 'Cardano Traders',
          count: Math.floor(Math.random() * 800) + 300,
          rank: 2,
          lastUpdated: new Date().toISOString()
        },
        {
          id: 'messages-3',
          type: 'messages',
          serverId: 'defi-cardano',
          serverName: 'DeFi on Cardano',
          count: Math.floor(Math.random() * 600) + 200,
          rank: 3,
          lastUpdated: new Date().toISOString()
        }
      ];

      return mockMessages.sort((a, b) => b.count - a.count).slice(0, 3);
    } catch (error) {
      console.error('Error fetching trending messages:', error);
      return [];
    }
  }

  // Get top 3 trending servers by reactions today
  private async getTrendingReactions(): Promise<TrendingStat[]> {
    try {
      // TODO: Replace with real Discord API calls
      const mockReactions: TrendingStat[] = [
        {
          id: 'reactions-1',
          type: 'reactions',
          serverId: 'snek-official',
          serverName: 'Snek Official',
          count: Math.floor(Math.random() * 500) + 250,
          rank: 1,
          lastUpdated: new Date().toISOString()
        },
        {
          id: 'reactions-2',
          type: 'reactions',
          serverId: 'cardano-traders',
          serverName: 'Cardano Traders',
          count: Math.floor(Math.random() * 400) + 150,
          rank: 2,
          lastUpdated: new Date().toISOString()
        },
        {
          id: 'reactions-3',
          type: 'reactions',
          serverId: 'defi-cardano',
          serverName: 'DeFi on Cardano',
          count: Math.floor(Math.random() * 300) + 100,
          rank: 3,
          lastUpdated: new Date().toISOString()
        }
      ];

      return mockReactions.sort((a, b) => b.count - a.count).slice(0, 3);
    } catch (error) {
      console.error('Error fetching trending reactions:', error);
      return [];
    }
  }

  // Reset daily stats at 00:00 UTC
  private async resetDailyStats(): Promise<void> {
    try {
      // TODO: Implement real reset logic
      // This would involve:
      // 1. Storing yesterday's final stats
      // 2. Resetting counters to 0
      // 3. Updating lastReset timestamp
      console.log('Resetting daily trending stats at 00:00 UTC');
    } catch (error) {
      console.error('Error resetting daily stats:', error);
    }
  }

  // Record a join event
  async recordJoin(serverId: string, serverName: string): Promise<void> {
    try {
      // TODO: Implement real join tracking
      console.log(`Recording join for server: ${serverName} (${serverId})`);
    } catch (error) {
      console.error('Error recording join:', error);
    }
  }

  // Record a message event
  async recordMessage(serverId: string, serverName: string): Promise<void> {
    try {
      // TODO: Implement real message tracking
      console.log(`Recording message for server: ${serverName} (${serverId})`);
    } catch (error) {
      console.error('Error recording message:', error);
    }
  }

  // Record a reaction event
  async recordReaction(serverId: string, serverName: string): Promise<void> {
    try {
      // TODO: Implement real reaction tracking
      console.log(`Recording reaction for server: ${serverName} (${serverId})`);
    } catch (error) {
      console.error('Error recording reaction:', error);
    }
  }
}

export default TrendingStatsService;
