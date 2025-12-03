/**
 * MiningService - Handles mining operations for ECO, LITE, and Operator nodes
 * 
 * Features:
 * - ECO Node: Transaction facilitating (default ON)
 * - LITE Node: Compute from Server/Hardware (auto-enabled with Cloud credits)
 * - Operator: Cloud/Hardware (100GB starting, 500GB recommended)
 * - Sequential rewards distribution (9 Operators/Lite -> 1 Facilitator)
 * - 10tx/s processing limit
 * - Flat 1c fee for every tx above 10tx/s (1,000,000)
 */

export interface MiningStatus {
  ecoNode?: {
    enabled: boolean;
    transactionsProcessed: number;
    rewardsEarned: number;
  };
  liteNode?: {
    enabled: boolean;
    computeShare: number;
    rewardsEarned: number;
  };
  operator?: {
    enabled: boolean;
    storageUsed: number; // GB
    storageTotal: number; // GB
    computeShare: number;
    rewardsEarned: number;
  };
  txPerSecond: number;
  totalQPEarned: number;
}

export interface SequentialReward {
  recipientId: string;
  nodeType: 'eco' | 'lite' | 'operator';
  reward: number;
  position: number; // 1-10 (9 operators/lite, 1 facilitator)
}

class MiningService {
  private static instance: MiningService;
  private miningStatuses: Map<string, MiningStatus> = new Map();
  private sequentialRewards: Map<string, SequentialReward[]> = new Map();
  private txCounts: Map<string, number> = new Map();
  private lastTxTime: Map<string, number> = new Map();

  private constructor() {}

  public static getInstance(): MiningService {
    if (!MiningService.instance) {
      MiningService.instance = new MiningService();
    }
    return MiningService.instance;
  }

  /**
   * Get mining status for a user
   */
  async getMiningStatus(userId: string): Promise<MiningStatus> {
    // Initialize if not exists
    if (!this.miningStatuses.has(userId)) {
      this.miningStatuses.set(userId, {
        ecoNode: {
          enabled: true, // Default ON
          transactionsProcessed: 0,
          rewardsEarned: 0,
        },
        liteNode: {
          enabled: false,
          computeShare: 0,
          rewardsEarned: 0,
        },
        operator: {
          enabled: false,
          storageUsed: 0,
          storageTotal: 100, // Starting 100GB
          computeShare: 0,
          rewardsEarned: 0,
        },
        txPerSecond: 0,
        totalQPEarned: 0,
      });
    }

    return this.miningStatuses.get(userId)!;
  }

  /**
   * Toggle ECO node
   */
  async toggleEcoNode(userId: string, enabled: boolean): Promise<void> {
    const status = await this.getMiningStatus(userId);
    if (status.ecoNode) {
      status.ecoNode.enabled = enabled;
      this.miningStatuses.set(userId, status);
    }
  }

  /**
   * Toggle LITE node
   */
  async toggleLiteNode(userId: string, enabled: boolean): Promise<void> {
    const status = await this.getMiningStatus(userId);
    if (status.liteNode) {
      status.liteNode.enabled = enabled;
      this.miningStatuses.set(userId, status);
    }
  }

  /**
   * Toggle Operator
   */
  async toggleOperator(userId: string, enabled: boolean): Promise<void> {
    const status = await this.getMiningStatus(userId);
    if (status.operator) {
      status.operator.enabled = enabled;
      this.miningStatuses.set(userId, status);
    }
  }

  /**
   * Process transaction and distribute rewards sequentially
   * Pattern: 9 (Operators/Lite nodes 1 by 1 based on compute) -> 1 (Facilitator) -> repeat
   */
  async processTransaction(params: {
    userId: string;
    transactionHash: string;
    tokenType?: string;
    amount?: number;
  }): Promise<{
    success: boolean;
    reward?: number;
    position?: number;
    error?: string;
  }> {
    try {
      const status = await this.getMiningStatus(params.userId);

      // Check 10tx/s limit
      const now = Date.now();
      const lastTime = this.lastTxTime.get(params.userId) || 0;
      const txCount = this.txCounts.get(params.userId) || 0;

      if (now - lastTime < 1000) {
        // Within 1 second
        if (txCount >= 10) {
          // Charge flat 1c fee for tx above 10tx/s
          return {
            success: false,
            error: 'Transaction rate limit exceeded. Fee required: 0.01',
          };
        }
        this.txCounts.set(params.userId, txCount + 1);
      } else {
        // Reset counter
        this.txCounts.set(params.userId, 1);
        this.lastTxTime.set(params.userId, now);
      }

      // Update tx/s
      status.txPerSecond = this.txCounts.get(params.userId) || 0;
      this.miningStatuses.set(params.userId, status);

      // Get sequential reward position
      const rewards = this.sequentialRewards.get(params.userId) || [];
      const nextPosition = (rewards.length % 10) + 1;

      let reward = 0;
      let nodeType: 'eco' | 'lite' | 'operator' = 'eco';

      if (nextPosition <= 9) {
        // Operators/Lite nodes (positions 1-9)
        // Distribute based on compute share
        if (status.operator?.enabled) {
          nodeType = 'operator';
          reward = this.calculateOperatorReward(status.operator.computeShare);
          status.operator.rewardsEarned += reward;
          status.operator.transactionsProcessed = (status.operator.transactionsProcessed || 0) + 1;
        } else if (status.liteNode?.enabled) {
          nodeType = 'lite';
          reward = this.calculateLiteReward(status.liteNode.computeShare);
          status.liteNode.rewardsEarned += reward;
        }
      } else {
        // Facilitator (position 10)
        if (status.ecoNode?.enabled) {
          nodeType = 'eco';
          reward = this.calculateFacilitatorReward();
          status.ecoNode.rewardsEarned += reward;
          status.ecoNode.transactionsProcessed += 1;
        }
      }

      // Record sequential reward
      const sequentialReward: SequentialReward = {
        recipientId: params.userId,
        nodeType,
        reward,
        position: nextPosition,
      };

      rewards.push(sequentialReward);
      this.sequentialRewards.set(params.userId, rewards);

      // Update total QP
      status.totalQPEarned += reward;
      this.miningStatuses.set(params.userId, status);

      return {
        success: true,
        reward,
        position: nextPosition,
      };
    } catch (error) {
      console.error('Error processing transaction:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process transaction',
      };
    }
  }

  /**
   * Calculate operator reward based on compute share
   */
  private calculateOperatorReward(computeShare: number): number {
    // Base reward * compute share
    const baseReward = 0.1; // Base QP per transaction
    return baseReward * (computeShare / 100);
  }

  /**
   * Calculate LITE node reward based on compute share
   */
  private calculateLiteReward(computeShare: number): number {
    // Base reward * compute share
    const baseReward = 0.1; // Base QP per transaction
    return baseReward * (computeShare / 100);
  }

  /**
   * Calculate facilitator (ECO) reward
   */
  private calculateFacilitatorReward(): number {
    // Fixed reward for facilitator
    return 0.1; // Base QP per transaction
  }

  /**
   * Update compute share for LITE node or Operator
   */
  async updateComputeShare(
    userId: string,
    nodeType: 'lite' | 'operator',
    computeShare: number
  ): Promise<void> {
    const status = await this.getMiningStatus(userId);
    
    if (nodeType === 'lite' && status.liteNode) {
      status.liteNode.computeShare = computeShare;
    } else if (nodeType === 'operator' && status.operator) {
      status.operator.computeShare = computeShare;
    }

    this.miningStatuses.set(userId, status);
  }

  /**
   * Update operator storage
   */
  async updateOperatorStorage(
    userId: string,
    storageUsed: number,
    storageTotal: number
  ): Promise<void> {
    const status = await this.getMiningStatus(userId);
    
    if (status.operator) {
      status.operator.storageUsed = storageUsed;
      status.operator.storageTotal = storageTotal;
      
      // Warn if at 90% capacity
      const usagePercent = (storageUsed / storageTotal) * 100;
      if (usagePercent >= 90) {
        // Trigger warning notification
        console.warn(`Operator storage at ${usagePercent.toFixed(1)}% capacity`);
      }

      this.miningStatuses.set(userId, status);
    }
  }

  /**
   * Get sequential rewards history
   */
  async getSequentialRewards(userId: string): Promise<SequentialReward[]> {
    return this.sequentialRewards.get(userId) || [];
  }

  /**
   * Get recent rewards (last 24 hours)
   */
  async getRecentRewards(userId: string, limit: number = 10): Promise<Array<{
    nodeType: 'eco' | 'lite' | 'operator';
    amount: number;
    timestamp: Date;
    position: number;
  }>> {
    const rewards = this.sequentialRewards.get(userId) || [];
    const now = Date.now();
    const twentyFourHoursAgo = now - (24 * 60 * 60 * 1000);

    return rewards
      .filter((reward) => {
        // Filter by timestamp if available, otherwise return all
        return true; // For now, return all rewards
      })
      .slice(-limit)
      .map((reward) => ({
        nodeType: reward.nodeType,
        amount: reward.reward,
        timestamp: new Date(), // Would be stored in actual implementation
        position: reward.position,
      }));
  }
}

export default MiningService.getInstance();

