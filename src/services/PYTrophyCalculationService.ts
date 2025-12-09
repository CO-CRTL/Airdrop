import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * PY Trophy Calculation Service
 * 
 * Trophy Distribution System:
 * - 1000 trophies (1M QP equivalent) issued each epoch
 * - Distribution based on YourHp/TotalHp ratio
 * - TotalHp = 1,000,000 QP + X PY
 * - X PY = unique wallet plays per window across prior epoch
 * - Each play = 0.0005 PY
 * - CO can be used instead of PY (frees PY for voting)
 */

export interface EpochPlayData {
  epoch: number;
  uniqueWallets: number; // Unique wallets that played in this epoch
  totalPlays: number; // Total plays across all windows in epoch
  pyFromPlays: number; // uniqueWallets * 0.0005 PY
  timestamp: string;
}

export interface TrophyDistributionResult {
  epoch: number;
  totalTrophies: number; // Always 1000 trophies (1M QP equivalent)
  totalHp: number; // 1M QP + X PY (from prior epoch)
  pyContribution: number; // X PY from prior epoch unique wallets
  uniqueWalletsPriorEpoch: number;
  yourHp: number;
  yourTrophies: number; // YourHp/TotalHp * 1000
  calculatedAt: string;
}

class PYTrophyCalculationService {
  private static instance: PYTrophyCalculationService;
  private readonly STORAGE_KEY = 'py_epoch_plays';
  private readonly PLAY_COST_PY = 0.0005; // Each play = 0.0005 PY
  private readonly TROPHIES_PER_EPOCH = 1000; // 1000 trophies per epoch
  private readonly QP_PER_TROPHY = 1000000; // 1M QP per trophy
  private readonly TOTAL_QP_BASE = 1000000; // 1M QP base for TotalHp

  public static getInstance(): PYTrophyCalculationService {
    if (!PYTrophyCalculationService.instance) {
      PYTrophyCalculationService.instance = new PYTrophyCalculationService();
    }
    return PYTrophyCalculationService.instance;
  }

  /**
   * Record unique wallet play for an epoch
   * Tracks unique wallets per window across the epoch
   */
  async recordWalletPlay(epoch: number, walletAddress: string, windowNumber: number): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY}_${epoch}`;
      const data = await AsyncStorage.getItem(key);
      let epochData: EpochPlayData = data ? JSON.parse(data) : {
        epoch,
        uniqueWallets: 0,
        totalPlays: 0,
        pyFromPlays: 0,
        timestamp: new Date().toISOString(),
      };

      // Track unique wallets per epoch (set-based)
      const uniqueWalletsKey = `${this.STORAGE_KEY}_${epoch}_wallets`;
      const walletsData = await AsyncStorage.getItem(uniqueWalletsKey);
      const uniqueWallets = walletsData ? new Set<string>(JSON.parse(walletsData)) : new Set<string>();
      
      if (!uniqueWallets.has(walletAddress)) {
        uniqueWallets.add(walletAddress);
        epochData.uniqueWallets = uniqueWallets.size;
        epochData.totalPlays += 1;
        epochData.pyFromPlays = epochData.uniqueWallets * this.PLAY_COST_PY;
        
        await AsyncStorage.setItem(uniqueWalletsKey, JSON.stringify(Array.from(uniqueWallets)));
      } else {
        epochData.totalPlays += 1;
      }

      await AsyncStorage.setItem(key, JSON.stringify(epochData));
    } catch (error) {
      console.error('Error recording wallet play:', error);
      throw error;
    }
  }

  /**
   * Get play data for a specific epoch
   */
  async getEpochPlayData(epoch: number): Promise<EpochPlayData | null> {
    try {
      const key = `${this.STORAGE_KEY}_${epoch}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting epoch play data:', error);
      return null;
    }
  }

  /**
   * Get current epoch number
   * Uses Cardano epoch calculation (5 days per epoch)
   */
  getCurrentEpoch(): number {
    // Cardano epoch 0 started on September 23, 2017 at 21:44:51 UTC
    const cardanoEpoch0Start = new Date('2017-09-23T21:44:51Z').getTime();
    const epochDurationMs = 5 * 24 * 60 * 60 * 1000; // 5 days
    const timeSinceEpoch0 = Date.now() - cardanoEpoch0Start;
    return Math.floor(timeSinceEpoch0 / epochDurationMs);
  }

  /**
   * Calculate trophy distribution for current epoch
   * 1000 trophies (1M QP equivalent) distributed based on YourHp/TotalHp
   * TotalHp = 1M QP + X PY (X = unique wallets * 0.0005 PY from prior epoch)
   */
  async calculateTrophyDistribution(
    userId: string,
    yourHp: number
  ): Promise<TrophyDistributionResult> {
    try {
      const currentEpoch = this.getCurrentEpoch();
      const priorEpoch = currentEpoch - 1;
      
      // Get prior epoch play data (unique wallets)
      const priorEpochData = await this.getEpochPlayData(priorEpoch);
      const uniqueWalletsPriorEpoch = priorEpochData?.uniqueWallets || 0;
      const pyContribution = uniqueWalletsPriorEpoch * this.PLAY_COST_PY; // X PY
      
      // Calculate TotalHp = 1M QP + X PY
      const totalHp = this.TOTAL_QP_BASE + pyContribution;
      
      // Calculate your trophy share: YourHp/TotalHp * 1000 trophies
      const yourTrophies = totalHp > 0 
        ? (yourHp / totalHp) * this.TROPHIES_PER_EPOCH
        : 0;

      return {
        epoch: currentEpoch,
        totalTrophies: this.TROPHIES_PER_EPOCH,
        totalHp,
        pyContribution,
        uniqueWalletsPriorEpoch,
        yourHp,
        yourTrophies,
        calculatedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error calculating trophy distribution:', error);
      throw error;
    }
  }

  /**
   * Get total HP for current epoch (for display/leaderboard)
   */
  async getTotalHpForEpoch(epoch?: number): Promise<number> {
    try {
      const targetEpoch = epoch || this.getCurrentEpoch();
      const priorEpoch = targetEpoch - 1;
      
      const priorEpochData = await this.getEpochPlayData(priorEpoch);
      const uniqueWalletsPriorEpoch = priorEpochData?.uniqueWallets || 0;
      const pyContribution = uniqueWalletsPriorEpoch * this.PLAY_COST_PY;
      
      return this.TOTAL_QP_BASE + pyContribution;
    } catch (error) {
      console.error('Error getting total HP:', error);
      return this.TOTAL_QP_BASE; // Return base QP if error
    }
  }

  /**
   * Get play history for multiple epochs
   */
  async getPlayHistory(startEpoch: number, endEpoch: number): Promise<EpochPlayData[]> {
    try {
      const history: EpochPlayData[] = [];
      
      for (let epoch = startEpoch; epoch <= endEpoch; epoch++) {
        const epochData = await this.getEpochPlayData(epoch);
        if (epochData) {
          history.push(epochData);
        }
      }
      
      return history.sort((a, b) => a.epoch - b.epoch);
    } catch (error) {
      console.error('Error getting play history:', error);
      return [];
    }
  }

  /**
   * Calculate CO equivalent for trophy minting
   * CO can be used instead of PY (frees PY for voting)
   */
  async calculateCOEquivalentForTrophy(pyAmount: number = 0.0005): Promise<number> {
    try {
      // Get current CO/ADA price (would fetch from price service in production)
      // For now, using placeholder - would need real-time price data
      const coPriceInAda = 1.0; // Placeholder
      const pyPriceInAda = 1.0; // Placeholder
      
      // Calculate CO equivalent: (PY amount * PY price) / CO price
      return (pyAmount * pyPriceInAda) / coPriceInAda;
    } catch (error) {
      console.error('Error calculating CO equivalent:', error);
      return pyAmount; // Fallback to PY amount
    }
  }
}

export default PYTrophyCalculationService;

