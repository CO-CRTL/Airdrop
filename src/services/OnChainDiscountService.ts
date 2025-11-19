/**
 * OnChainDiscountService
 * Applies on-chain discounts via raiding
 * 
 * Raiding can:
 * 1. Apply discounts directly to chains for metrics (inflated, everyone can see)
 * 2. Drive real growth with specific on-chain actions:
 *    - Mint
 *    - Barter
 *    - Auction
 *    - Offer
 *    - Stable coin creation
 *    - Any on-chain action
 */

export type DiscountActionType = 
  | 'mint'
  | 'barter'
  | 'auction'
  | 'offer'
  | 'stable_coin_creation'
  | 'chain_metrics';

export interface OnChainDiscount {
  id: string;
  targetId: string;
  actionType: DiscountActionType;
  actionId?: string;
  discountPercentage: number;
  discountAmount?: number;
  isInflated: boolean; // true if raiding for metrics (everyone can see it's inflated)
  realGrowthAction: boolean; // true if raiding for real growth
  appliedAt: Date;
  appliedBy: string;
  transactionHash: string;
  chain: 'cardano' | 'ergo' | 'both';
  metadata?: {
    originalAmount?: number;
    discountedAmount?: number;
    raidCount?: number;
  };
}

export interface ApplyDiscountParams {
  targetId: string;
  actionType: DiscountActionType;
  actionId?: string;
  userId: string;
  walletAddress: string;
  originalAmount: number;
  chain: 'cardano' | 'ergo' | 'both';
  raidCount: number;
  isInflated?: boolean;
  realGrowthAction?: boolean;
}

class OnChainDiscountService {
  private static instance: OnChainDiscountService;
  private discounts: Map<string, OnChainDiscount> = new Map();

  private constructor() {}

  public static getInstance(): OnChainDiscountService {
    if (!OnChainDiscountService.instance) {
      OnChainDiscountService.instance = new OnChainDiscountService();
    }
    return OnChainDiscountService.instance;
  }

  /**
   * Apply on-chain discount via raiding
   */
  async applyDiscount(params: ApplyDiscountParams): Promise<{
    success: boolean;
    discount?: OnChainDiscount;
    txHash?: string;
    error?: string;
  }> {
    try {
      // Calculate discount based on raid count
      const baseDiscount = Math.min(params.raidCount * 0.5, 50); // 0.5% per raid, max 50%
      
      // Real growth actions get higher discount
      let discountMultiplier = 1.0;
      if (params.realGrowthAction) {
        discountMultiplier = 1.5; // 50% more discount for real growth actions
      }

      const discountPercentage = Math.min(baseDiscount * discountMultiplier, 50);
      const discountAmount = (params.originalAmount * discountPercentage) / 100;
      const discountedAmount = params.originalAmount - discountAmount;

      // Execute on-chain discount transaction
      const txHash = await this.executeDiscountTransaction({
        actionType: params.actionType,
        actionId: params.actionId,
        discountPercentage,
        discountAmount,
        originalAmount: params.originalAmount,
        walletAddress: params.walletAddress,
        chain: params.chain,
        isInflated: params.isInflated || params.actionType === 'chain_metrics',
      });

      const discount: OnChainDiscount = {
        id: `discount_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        targetId: params.targetId,
        actionType: params.actionType,
        actionId: params.actionId,
        discountPercentage,
        discountAmount,
        isInflated: params.isInflated || params.actionType === 'chain_metrics',
        realGrowthAction: params.realGrowthAction || params.actionType !== 'chain_metrics',
        appliedAt: new Date(),
        appliedBy: params.userId,
        transactionHash: txHash,
        chain: params.chain,
        metadata: {
          originalAmount: params.originalAmount,
          discountedAmount,
          raidCount: params.raidCount,
        },
      };

      this.discounts.set(discount.id, discount);

      return {
        success: true,
        discount,
        txHash,
      };
    } catch (error) {
      console.error('Error applying discount:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to apply discount',
      };
    }
  }

  /**
   * Execute discount transaction on-chain
   */
  private async executeDiscountTransaction(params: {
    actionType: DiscountActionType;
    actionId?: string;
    discountPercentage: number;
    discountAmount: number;
    originalAmount: number;
    walletAddress: string;
    chain: 'cardano' | 'ergo' | 'both';
    isInflated: boolean;
  }): Promise<string> {
    // In production, this would:
    // 1. Build on-chain transaction with discount metadata
    // 2. For real growth actions: Apply discount to the specific action (Mint, Barter, etc.)
    // 3. For chain metrics: Mark as inflated in chain metadata (everyone can see it's inflated)
    // 4. Submit transaction to chain
    // 5. Return transaction hash

    const discountMetadata = {
      actionType: params.actionType,
      actionId: params.actionId,
      discountPercentage: params.discountPercentage,
      discountAmount: params.discountAmount,
      originalAmount: params.originalAmount,
      isInflated: params.isInflated,
      appliedAt: new Date().toISOString(),
    };

    // Placeholder - would use actual on-chain transaction building
    // For Cardano: Would use CardanoBlockchainService
    // For Ergo: Would use ErgoBlockchainService
    return `discount_tx_${params.chain}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get discount for an action
   */
  async getDiscountForAction(actionId: string, actionType: DiscountActionType): Promise<OnChainDiscount | null> {
    const discounts = Array.from(this.discounts.values())
      .filter(d => d.actionId === actionId && d.actionType === actionType)
      .sort((a, b) => b.appliedAt.getTime() - a.appliedAt.getTime());
    
    return discounts[0] || null;
  }

  /**
   * Get all discounts for a user
   */
  async getUserDiscounts(userId: string): Promise<OnChainDiscount[]> {
    return Array.from(this.discounts.values())
      .filter(d => d.appliedBy === userId)
      .sort((a, b) => b.appliedAt.getTime() - a.appliedAt.getTime());
  }

  /**
   * Check if action has active discount
   */
  async hasActiveDiscount(actionId: string, actionType: DiscountActionType): Promise<boolean> {
    const discount = await this.getDiscountForAction(actionId, actionType);
    return discount !== null;
  }
}

export default OnChainDiscountService.getInstance();

