import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * PY Trophy Calculation Service
 * 
 * Trophy Distribution System:
 * - Unlimited trophy minting, but QP issued capped at 1,000,000,000 per epoch (1000 trophies max)
 * - Each trophy = 1,000,000 QP (1M QP per trophy)
 * - Distribution based on soul-bound HP in corresponding epoch
 * - Cost: 0.0005 PY per total play in epoch / 5 (per day)
 * - 1 24-hour window (Main queue play) = 0.0005 PY
 * - Last epoch's unique window count represents cost for current epoch
 * - Windows are per-account internal clock (start from wallet's first sign)
 * - All plays within a 24-hour window are contained in that window
 * - Separate queues still generate 24-hour windows
 * - CO can be used instead of PY (frees PY for voting)
 */

export interface EpochPlayData {
  epoch: number;
  uniqueWindows: number; // Unique 24-hour windows in this epoch (from prior epoch determines cost)
  totalPlays: number; // Total plays across all windows in epoch
  playsPerDay: number; // Total plays / 5 (for cost calculation)
  costPerPlay: number; // 0.0005 PY per play
  totalCost: number; // (totalPlays / 5) * 0.0005 PY
  timestamp: string;
}

export interface TrophyDistributionResult {
  epoch: number;
  maxTrophies: number; // Max 1000 trophies (1B QP cap)
  maxQP: number; // 1,000,000,000 QP cap per epoch
  qpPerTrophy: number; // 1,000,000 QP per trophy
  yourSoulBoundHp: number; // Soul-bound HP in corresponding epoch
  totalSoulBoundHp: number; // Total soul-bound HP across all users in epoch
  yourQP: number; // Your share: (yourSoulBoundHp / totalSoulBoundHp) * 1B QP
  yourTrophies: number; // Your share: yourQP / 1M QP (capped at 1000)
  mintingCost: number; // Cost to mint: (totalPlaysPriorEpoch / 5) * 0.0005 PY
  uniqueWindowsPriorEpoch: number; // Last epoch's unique windows (determines cost)
  calculatedAt: string;
}

class PYTrophyCalculationService {
  private static instance: PYTrophyCalculationService;
  private readonly STORAGE_KEY = 'py_epoch_plays';
  private readonly PLAY_COST_PY = 0.0005; // 0.0005 PY per play
  private readonly DAYS_PER_EPOCH = 5; // 5 days per epoch
  private readonly MAX_QP_PER_EPOCH = 1000000000; // 1B QP cap per epoch
  private readonly QP_PER_TROPHY = 1000000; // 1M QP per trophy
  private readonly MAX_TROPHIES_PER_EPOCH = 1000; // Max 1000 trophies (1B QP / 1M QP)

  public static getInstance(): PYTrophyCalculationService {
    if (!PYTrophyCalculationService.instance) {
      PYTrophyCalculationService.instance = new PYTrophyCalculationService();
    }
    return PYTrophyCalculationService.instance;
  }

  /**
   * Record play for an epoch
   * Tracks total plays and unique windows (24-hour windows per account internal clock)
   * Windows are per-account internal clock starting from wallet's first sign
   */
  async recordPlay(
    epoch: number,
    walletAddress: string,
    windowId: string, // Unique window ID (account-specific 24h window)
    queueId: string // Queue ID (main queue or separate queue)
  ): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY}_${epoch}`;
      const data = await AsyncStorage.getItem(key);
      let epochData: EpochPlayData = data ? JSON.parse(data) : {
        epoch,
        uniqueWindows: 0,
        totalPlays: 0,
        playsPerDay: 0,
        costPerPlay: this.PLAY_COST_PY,
        totalCost: 0,
        timestamp: new Date().toISOString(),
      };

      // Track unique windows per epoch (set-based)
      // Each account has its own 24-hour windows starting from first sign
      const uniqueWindowsKey = `${this.STORAGE_KEY}_${epoch}_windows`;
      const windowsData = await AsyncStorage.getItem(uniqueWindowsKey);
      const uniqueWindows = windowsData ? new Set<string>(JSON.parse(windowsData)) : new Set<string>();
      
      // Add this window if not already tracked
      if (!uniqueWindows.has(windowId)) {
        uniqueWindows.add(windowId);
        epochData.uniqueWindows = uniqueWindows.size;
        await AsyncStorage.setItem(uniqueWindowsKey, JSON.stringify(Array.from(uniqueWindows)));
      }

      // Increment total plays
      epochData.totalPlays += 1;
      
      // Calculate cost: (totalPlays / 5) * 0.0005 PY
      epochData.playsPerDay = epochData.totalPlays / this.DAYS_PER_EPOCH;
      epochData.totalCost = epochData.playsPerDay * this.PLAY_COST_PY;

      await AsyncStorage.setItem(key, JSON.stringify(epochData));
    } catch (error) {
      console.error('Error recording play:', error);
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
   * Unlimited minting, but QP capped at 1B per epoch (1000 trophies max)
   * Distribution based on soul-bound HP in corresponding epoch
   * Cost determined by last epoch's unique window count
   */
  async calculateTrophyDistribution(
    userId: string,
    epoch: number,
    yourSoulBoundHp: number, // Soul-bound HP in this epoch
    totalSoulBoundHp: number // Total soul-bound HP across all users in this epoch
  ): Promise<TrophyDistributionResult> {
    try {
      const priorEpoch = epoch - 1;
      
      // Get prior epoch play data (unique windows determine cost)
      const priorEpochData = await this.getEpochPlayData(priorEpoch);
      const uniqueWindowsPriorEpoch = priorEpochData?.uniqueWindows || 0;
      const totalPlaysPriorEpoch = priorEpochData?.totalPlays || 0;
      
      // Calculate minting cost: (totalPlaysPriorEpoch / 5) * 0.0005 PY
      // Last epoch's unique windows represent cost for current epoch
      const mintingCost = (totalPlaysPriorEpoch / this.DAYS_PER_EPOCH) * this.PLAY_COST_PY;
      
      // Calculate your QP share: (yourSoulBoundHp / totalSoulBoundHp) * 1B QP
      const yourQP = totalSoulBoundHp > 0
        ? (yourSoulBoundHp / totalSoulBoundHp) * this.MAX_QP_PER_EPOCH
        : 0;
      
      // Calculate your trophy allocation: yourQP / 1M QP (capped at 1000)
      const yourTrophies = Math.min(
        Math.floor(yourQP / this.QP_PER_TROPHY),
        this.MAX_TROPHIES_PER_EPOCH
      );

      return {
        epoch,
        maxTrophies: this.MAX_TROPHIES_PER_EPOCH,
        maxQP: this.MAX_QP_PER_EPOCH,
        qpPerTrophy: this.QP_PER_TROPHY,
        yourSoulBoundHp,
        totalSoulBoundHp,
        yourQP,
        yourTrophies,
        mintingCost,
        uniqueWindowsPriorEpoch,
        calculatedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error calculating trophy distribution:', error);
      throw error;
    }
  }

  /**
   * Get minting cost for current epoch
   * Cost is determined by prior epoch's play data
   */
  async getMintingCostForEpoch(epoch?: number): Promise<number> {
    try {
      const targetEpoch = epoch || this.getCurrentEpoch();
      const priorEpoch = targetEpoch - 1;
      
      const priorEpochData = await this.getEpochPlayData(priorEpoch);
      const totalPlaysPriorEpoch = priorEpochData?.totalPlays || 0;
      
      // Cost: (totalPlaysPriorEpoch / 5) * 0.0005 PY
      return (totalPlaysPriorEpoch / this.DAYS_PER_EPOCH) * this.PLAY_COST_PY;
    } catch (error) {
      console.error('Error getting minting cost:', error);
      return this.PLAY_COST_PY; // Return base cost if error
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

