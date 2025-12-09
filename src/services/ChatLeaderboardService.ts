/**
 * Chat Leaderboard Service
 * 
 * ADA value from ranks shows volume airdropped each epoch
 * Earning them Hype (train) and also a spot on the Chat leaderboard
 */

export interface ChatLeaderboardEntry {
  rank: number;
  coinId: string;
  coinSymbol: string;
  coinName: string;
  adaValueAirdropped: number; // Volume airdropped this epoch
  hypeTrainTime: number; // Hype train time in seconds
  chatId: string;
  level: number; // Permanent level from COPY tab
}

export interface HypeTrainData {
  coinId: string;
  hypeTime: number; // Total hype time in seconds
  airdrops: number;
  buys: number;
  burns: number;
  totalTransactions: number;
  newHolders: number;
}

class ChatLeaderboardService {
  private static instance: ChatLeaderboardService;
  private leaderboard: ChatLeaderboardEntry[] = [];

  private constructor() {}

  public static getInstance(): ChatLeaderboardService {
    if (!ChatLeaderboardService.instance) {
      ChatLeaderboardService.instance = new ChatLeaderboardService();
    }
    return ChatLeaderboardService.instance;
  }

  /**
   * Get chat leaderboard based on ADA value airdropped per epoch
   * Ranks show volume airdropped each epoch earning Hype train and Chat leaderboard spot
   */
  async getChatLeaderboard(limit: number = 10): Promise<ChatLeaderboardEntry[]> {
    try {
      // Get current epoch
      const EpochCacheService = (await import('./EpochCacheService')).default;
      const epochService = EpochCacheService.getInstance();
      const currentEpoch = await epochService.getEpochData();
      
      if (!currentEpoch) {
        return [];
      }

      // Get airdrop data for current epoch
      const FairAirdropQueueService = (await import('./FairAirdropQueueService')).default;
      const queueService = FairAirdropQueueService.getInstance();
      const batches = await queueService.getRecentBatches(100);

      // Get permanent levels from COPY tab
      const CopyTradingService = (await import('./CopyTradingService')).default;
      const copyService = CopyTradingService.getInstance();

      // Group by coin and calculate stats
      const coinStats = new Map<string, {
        coinId: string;
        coinSymbol: string;
        coinName: string;
        adaValueAirdropped: number;
        hypeTrainData: HypeTrainData;
        level: number;
      }>();

      for (const batch of batches) {
        const batchEpoch = this.getEpochFromDate(batch.createdAt);
        if (batchEpoch !== currentEpoch.epoch) continue;

        for (const token of batch.tokens) {
          const coinId = token.policyId || token.symbol;
          const adaValue = batch.chainDistribution.cardano.amount || 0;
          
          if (!coinStats.has(coinId)) {
            coinStats.set(coinId, {
              coinId,
              coinSymbol: token.symbol,
              coinName: token.name,
              adaValueAirdropped: 0,
              hypeTrainData: {
                coinId,
                hypeTime: 0,
                airdrops: 0,
                buys: 0,
                burns: 0,
                totalTransactions: 0,
                newHolders: 0,
              },
              level: 0,
            });
          }

          const stats = coinStats.get(coinId)!;
          stats.adaValueAirdropped += adaValue;
          stats.hypeTrainData.airdrops += batch.recipients.length;
          stats.hypeTrainData.totalTransactions += 1;
        }
      }

      // Calculate hype train for each coin
      for (const [coinId, stats] of coinStats.entries()) {
        stats.hypeTrainData.hypeTime = this.calculateHypeTrainTime(stats.hypeTrainData);
        
        // Get permanent level from COPY tab
        // In production, this would fetch from COPY tab data
        stats.level = await this.getPermanentLevel(coinId);
      }

      // Sort by ADA value airdropped (descending)
      const sortedCoins = Array.from(coinStats.values())
        .sort((a, b) => b.adaValueAirdropped - a.adaValueAirdropped)
        .slice(0, limit);

      // Create leaderboard entries
      const leaderboard: ChatLeaderboardEntry[] = sortedCoins.map((coin, index) => ({
        rank: index + 1,
        coinId: coin.coinId,
        coinSymbol: coin.coinSymbol,
        coinName: coin.coinName,
        adaValueAirdropped: coin.adaValueAirdropped,
        hypeTrainTime: coin.hypeTrainData.hypeTime,
        chatId: `chat_coin_${coin.coinId}`,
        level: coin.level,
      }));

      this.leaderboard = leaderboard;
      return leaderboard;
    } catch (error) {
      console.error('Error getting chat leaderboard:', error);
      return [];
    }
  }

  /**
   * Calculate hype train time based on interactions
   * Uses the HYPE TRAIN calculation formula
   */
  private calculateHypeTrainTime(data: HypeTrainData): number {
    // HYPE TRAIN calculation:
    // Airdrop recipients: 0-1 ADA = 0.1s, 10+ ADA = 1s
    // Buytrains: 0-1 ADA = 1s, 10+ ADA = 10s
    // Burntrains: 0-1 ADA = 3s, 10+ ADA = 30s
    // For: 0-1 ADA = 1s, 10+ ADA = 10s
    // Real: 0-1 ADA = 1s, 10+ ADA = 10s, 100+ ADA = 100s
    // Add 0 both sides of equation each time
    // Unique Holder multiplier (2x)
    // Every 24 hours divide by 2 (50%)

    let totalTime = 0;

    // Airdrops
    const airdropTime = data.airdrops * (data.adaValueAirdropped >= 10 ? 1 : 0.1);
    totalTime += airdropTime;

    // Buys
    const buyTime = data.buys * (data.adaValueAirdropped >= 10 ? 10 : 1);
    totalTime += buyTime;

    // Burns
    const burnTime = data.burns * (data.adaValueAirdropped >= 10 ? 30 : 3);
    totalTime += burnTime;

    // Apply Unique Holder multiplier (2x)
    totalTime *= 2;

    // Apply 24-hour decay (50% reduction)
    const hoursSinceStart = 24; // Would calculate actual hours
    const decayFactor = Math.pow(0.5, Math.floor(hoursSinceStart / 24));
    totalTime *= decayFactor;

    return Math.floor(totalTime);
  }

  /**
   * Get permanent level from COPY tab
   */
  private async getPermanentLevel(coinId: string): Promise<number> {
    try {
      // In production, this would fetch from COPY tab of Coin markets
      // For now, return 0 as placeholder
      return 0;
    } catch (error) {
      console.error('Error getting permanent level:', error);
      return 0;
    }
  }

  /**
   * Get epoch number from date
   */
  private getEpochFromDate(date: Date): number {
    try {
      const EpochCacheService = (await import('./EpochCacheService')).default;
      const epochService = EpochCacheService.getInstance();
      const epochData = epochService.getEpochData();
      
      if (!epochData) {
        const epoch0Start = new Date('2017-09-23T21:44:51Z').getTime();
        const daysSinceEpoch0 = (date.getTime() - epoch0Start) / (1000 * 60 * 60 * 24);
        return Math.floor(daysSinceEpoch0 / 5);
      }

      const epochStart = epochData.startTime * 1000;
      const daysSinceEpochStart = (date.getTime() - epochStart) / (1000 * 60 * 60 * 24);
      return epochData.epoch + Math.floor(daysSinceEpochStart / 5);
    } catch (error) {
      console.error('Error calculating epoch from date:', error);
      return 0;
    }
  }
}

export default ChatLeaderboardService;

