/**
 * HPService - Handles HP (Horsepower) system replacing MINE
 * 
 * Features:
 * - 746 Watts = 1 HP
 * - HP determines QP every Epoch
 * - On-chain transactions generate 0.1 HP per transaction
 * - Matter Threads: +20% boosted HP rate based on moving average every 20 Epochs
 * - Watts display: W -> KW -> MW as figure increases (auto-formatting)
 * - No electricity denomination selector - always Watts
 */

export interface HPData {
  userId: string;
  totalHP: number;
  totalWatts: number;
  qpFromHP: number;
  matterThreadsBoost: number; // 0-20% based on moving average
  epoch: number;
  lastUpdated: Date;
}

export interface TransactionHP {
  transactionHash: string;
  hpEarned: number; // 0.1 HP per transaction
  timestamp: Date;
}

class HPService {
  private static instance: HPService;
  private hpData: Map<string, HPData> = new Map();
  private transactionHP: Map<string, TransactionHP[]> = new Map(); // userId -> transactions
  private matterThreadsHistory: Map<string, number[]> = new Map(); // userId -> HP history for moving average

  private readonly WATTS_PER_HP = 746;
  private readonly HP_PER_TRANSACTION = 0.1;
  private readonly MATTER_THREADS_BOOST_PERCENT = 20;
  private readonly MOVING_AVERAGE_EPOCHS = 20;

  private constructor() {}

  public static getInstance(): HPService {
    if (!HPService.instance) {
      HPService.instance = new HPService();
    }
    return HPService.instance;
  }

  /**
   * Convert Watts to HP
   */
  wattsToHP(watts: number): number {
    return watts / this.WATTS_PER_HP;
  }

  /**
   * Convert HP to Watts
   */
  hpToWatts(hp: number): number {
    return hp * this.WATTS_PER_HP;
  }

  /**
   * Format Watts display: W -> KW -> MW as figure increases
   */
  formatWatts(watts: number): string {
    if (watts >= 1000000) {
      // Megawatts
      return `${(watts / 1000000).toFixed(2)} MW`;
    } else if (watts >= 1000) {
      // Kilowatts
      return `${(watts / 1000).toFixed(2)} KW`;
    } else {
      // Watts
      return `${watts.toFixed(2)} W`;
    }
  }

  /**
   * Get HP data for a user
   */
  async getHPData(userId: string): Promise<HPData> {
    if (!this.hpData.has(userId)) {
      this.hpData.set(userId, {
        userId,
        totalHP: 0,
        totalWatts: 0,
        qpFromHP: 0,
        matterThreadsBoost: 0,
        epoch: 0,
        lastUpdated: new Date(),
      });
    }

    return this.hpData.get(userId)!;
  }

  /**
   * Add Watts to user's HP
   */
  async addWatts(userId: string, watts: number): Promise<void> {
    const data = await this.getHPData(userId);
    data.totalWatts += watts;
    data.totalHP = this.wattsToHP(data.totalWatts);
    data.lastUpdated = new Date();
    this.hpData.set(userId, data);
  }

  /**
   * Record on-chain transaction and generate HP
   */
  async recordTransaction(params: {
    userId: string;
    transactionHash: string;
  }): Promise<void> {
    const hpEarned = this.HP_PER_TRANSACTION;
    
    const transactionHP: TransactionHP = {
      transactionHash: params.transactionHash,
      hpEarned,
      timestamp: new Date(),
    };

    const transactions = this.transactionHP.get(params.userId) || [];
    transactions.push(transactionHP);
    this.transactionHP.set(params.userId, transactions);

    // Update HP data
    const data = await this.getHPData(params.userId);
    data.totalHP += hpEarned;
    data.totalWatts = this.hpToWatts(data.totalHP);
    data.lastUpdated = new Date();
    this.hpData.set(params.userId, data);
  }

  /**
   * Calculate Matter Threads boost based on moving average
   */
  async calculateMatterThreadsBoost(userId: string, currentEpoch: number): Promise<number> {
    const history = this.matterThreadsHistory.get(userId) || [];
    
    // Add current HP to history
    const data = await this.getHPData(userId);
    history.push(data.totalHP);
    
    // Keep only last 20 epochs
    if (history.length > this.MOVING_AVERAGE_EPOCHS) {
      history.shift();
    }
    
    this.matterThreadsHistory.set(userId, history);

    // Calculate moving average
    if (history.length < this.MOVING_AVERAGE_EPOCHS) {
      return 0; // No boost until we have enough data
    }

    const average = history.reduce((sum, hp) => sum + hp, 0) / history.length;
    const current = data.totalHP;
    
    // Boost is +20% if current is above average, otherwise normal rate
    if (current > average) {
      return this.MATTER_THREADS_BOOST_PERCENT;
    } else {
      return 0;
    }
  }

  /**
   * Calculate QP from HP for current epoch
   */
  async calculateQPFromHP(userId: string, epoch: number): Promise<number> {
    const data = await this.getHPData(userId);
    
    // Calculate Matter Threads boost
    const boost = await this.calculateMatterThreadsBoost(userId, epoch);
    data.matterThreadsBoost = boost;
    
    // Base QP from HP
    const baseQP = data.totalHP;
    
    // Apply boost
    const boostedQP = baseQP * (1 + boost / 100);
    
    data.qpFromHP = boostedQP;
    data.epoch = epoch;
    this.hpData.set(userId, data);

    return boostedQP;
  }

  /**
   * Get transaction HP history
   */
  async getTransactionHP(userId: string): Promise<TransactionHP[]> {
    return this.transactionHP.get(userId) || [];
  }
}

export default HPService.getInstance();

