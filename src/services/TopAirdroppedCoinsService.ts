/**
 * Top Airdropped Coins Service
 * 
 * Tracks top airdropped coins for Gold, Silver, Bronze trophy slots
 * Based on ADA value airdropped each epoch
 */

export interface TopAirdroppedCoin {
  rank: 1 | 2 | 3; // Gold, Silver, Bronze
  coinId: string;
  coinSymbol: string;
  coinName: string;
  adaValueAirdropped: number; // Total ADA airdropped this epoch
  volumeAirdropped: number; // Volume airdropped
  chatId?: string; // Associated chat ID
  trophySlot: 'gold' | 'silver' | 'bronze';
}

class TopAirdroppedCoinsService {
  private static instance: TopAirdroppedCoinsService;
  private topCoins: TopAirdroppedCoin[] = [];

  private constructor() {}

  public static getInstance(): TopAirdroppedCoinsService {
    if (!TopAirdroppedCoinsService.instance) {
      TopAirdroppedCoinsService.instance = new TopAirdroppedCoinsService();
    }
    return TopAirdroppedCoinsService.instance;
  }

  /**
   * Get top 3 airdropped coins for current epoch
   * Based on ADA value airdropped each epoch
   */
  async getTop3AirdroppedCoins(): Promise<TopAirdroppedCoin[]> {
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
      const batches = await queueService.getRecentBatches(100); // Get recent batches

      // Group by coin and calculate total ADA airdropped this epoch
      const coinStats = new Map<string, {
        coinId: string;
        coinSymbol: string;
        coinName: string;
        totalAda: number;
        totalVolume: number;
      }>();

      for (const batch of batches) {
        // Check if batch is from current epoch
        const batchEpoch = this.getEpochFromDate(batch.createdAt);
        if (batchEpoch !== currentEpoch.epoch) continue;

        // Process tokens in batch
        for (const token of batch.tokens) {
          const coinId = token.policyId || token.symbol;
          const adaValue = batch.chainDistribution.cardano.amount || 0;
          
          if (!coinStats.has(coinId)) {
            coinStats.set(coinId, {
              coinId,
              coinSymbol: token.symbol,
              coinName: token.name,
              totalAda: 0,
              totalVolume: 0,
            });
          }

          const stats = coinStats.get(coinId)!;
          stats.totalAda += adaValue;
          stats.totalVolume += token.quantity;
        }
      }

      // Sort by total ADA airdropped (descending)
      const sortedCoins = Array.from(coinStats.values())
        .sort((a, b) => b.totalAda - a.totalAda)
        .slice(0, 3); // Top 3

      // Map to trophy slots
      const topCoins: TopAirdroppedCoin[] = sortedCoins.map((coin, index) => {
        const rank = (index + 1) as 1 | 2 | 3;
        const trophySlot = rank === 1 ? 'gold' : rank === 2 ? 'silver' : 'bronze';
        
        return {
          rank,
          coinId: coin.coinId,
          coinSymbol: coin.coinSymbol,
          coinName: coin.coinName,
          adaValueAirdropped: coin.totalAda,
          volumeAirdropped: coin.totalVolume,
          trophySlot,
        };
      });

      this.topCoins = topCoins;
      return topCoins;
    } catch (error) {
      console.error('Error getting top 3 airdropped coins:', error);
      return [];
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
        // Fallback: estimate epoch from date
        // Cardano epoch 0 started September 23, 2017
        const epoch0Start = new Date('2017-09-23T21:44:51Z').getTime();
        const daysSinceEpoch0 = (date.getTime() - epoch0Start) / (1000 * 60 * 60 * 24);
        return Math.floor(daysSinceEpoch0 / 5); // 5 days per epoch
      }

      // Calculate epoch from epoch data
      const epochStart = epochData.startTime * 1000; // Convert to ms
      const daysSinceEpochStart = (date.getTime() - epochStart) / (1000 * 60 * 60 * 24);
      return epochData.epoch + Math.floor(daysSinceEpochStart / 5);
    } catch (error) {
      console.error('Error calculating epoch from date:', error);
      return 0;
    }
  }

  /**
   * Get chat ID for a coin (creates or gets existing chat)
   */
  async getChatIdForCoin(coinId: string): Promise<string | null> {
    try {
      // In production, this would create/get chat for coin
      // For now, return coin-based chat ID
      return `chat_coin_${coinId}`;
    } catch (error) {
      console.error('Error getting chat ID for coin:', error);
      return null;
    }
  }
}

export default TopAirdroppedCoinsService;

