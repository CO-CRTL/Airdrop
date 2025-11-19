/**
 * UniversalRaidingService
 * Comprehensive raiding system for:
 * - OAuth signups
 * - Custom widget pages
 * - Predictions (with per-person rate and minimum prediction, no one-side allocation)
 * - Chains (newer/older versions, chain metrics)
 * - Minted backups (Stars + Raid)
 */

export type RaidTargetType = 
  | 'oauth_signup'
  | 'custom_widget'
  | 'prediction'
  | 'chain'
  | 'minted_backup'
  | 'on_chain_action';

export type OnChainActionType = 
  | 'mint'
  | 'barter'
  | 'auction'
  | 'offer'
  | 'stable_coin_creation'
  | 'chain_metrics'; // For direct chain raiding (inflated metrics)

export interface RaidTarget {
  id: string;
  type: RaidTargetType;
  userId: string;
  title: string;
  description?: string;
  url?: string;
  metadata?: {
    // OAuth signup
    oauthProvider?: string;
    signupCount?: number;
    
    // Custom widget
    widgetId?: string;
    pageId?: string;
    communityUrl?: string;
    shopUrl?: string;
    
    // Prediction
    predictionId?: string;
    perPersonRate?: number;
    minimumPrediction?: number;
    totalRaided?: number;
    yesRaided?: number;
    noRaided?: number;
    
    // Chain
    chainId?: string;
    chainVersion?: string;
    chainMetrics?: {
      transactions?: number;
      activeUsers?: number;
      totalValue?: number;
      upgradeAvailable?: boolean;
    };
    
    // Minted backup
    backupId?: string;
    mintHash?: string;
    chain?: string;
    insightValue?: string;
    
    // On-chain action
    actionType?: OnChainActionType;
    actionId?: string;
    discountPercentage?: number;
    discountAmount?: number;
    isInflated?: boolean; // true if raiding for metrics (everyone can see it's inflated)
    realGrowthAction?: boolean; // true if raiding for real growth (Mint, Barter, etc.)
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface RaidAction {
  id: string;
  userId: string;
  targetId: string;
  targetType: RaidTargetType;
  action: 'star' | 'raid';
  metadata?: {
    // Prediction-specific
    side?: 'yes' | 'no';
    amount?: number;
    
    // Chain-specific
    versionPreference?: 'newer' | 'older' | 'current';
    
    // On-chain action specific
    actionType?: OnChainActionType;
    discountApplied?: number;
    onChainTxHash?: string;
  };
  createdAt: Date;
}

export interface RaidStats {
  targetId: string;
  stars: number;
  raids: number;
  uniqueRaiders: number;
  lastRaidedAt?: Date;
  // Prediction-specific
  yesRaids?: number;
  noRaids?: number;
  totalRaidedAmount?: number;
}

class UniversalRaidingService {
  private static instance: UniversalRaidingService;
  private raidTargets: Map<string, RaidTarget> = new Map();
  private raidActions: Map<string, RaidAction[]> = new Map(); // targetId -> actions
  private raidStats: Map<string, RaidStats> = new Map(); // targetId -> stats

  private constructor() {}

  public static getInstance(): UniversalRaidingService {
    if (!UniversalRaidingService.instance) {
      UniversalRaidingService.instance = new UniversalRaidingService();
    }
    return UniversalRaidingService.instance;
  }

  /**
   * Register a raid target
   */
  async registerRaidTarget(target: Omit<RaidTarget, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ success: boolean; targetId?: string; error?: string }> {
    try {
      // Validation based on type
      if (target.type === 'prediction') {
        if (!target.metadata?.predictionId) {
          return { success: false, error: 'Prediction ID required' };
        }
        if (!target.metadata.perPersonRate || target.metadata.perPersonRate <= 0) {
          return { success: false, error: 'Per-person rate must be greater than 0' };
        }
        if (!target.metadata.minimumPrediction || target.metadata.minimumPrediction <= 0) {
          return { success: false, error: 'Minimum prediction must be greater than 0' };
        }
      }

      const targetId = `raid_${target.type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const now = new Date();

      const raidTarget: RaidTarget = {
        id: targetId,
        ...target,
        createdAt: now,
        updatedAt: now,
      };

      this.raidTargets.set(targetId, raidTarget);
      this.raidStats.set(targetId, {
        targetId,
        stars: 0,
        raids: 0,
        uniqueRaiders: 0,
      });

      return { success: true, targetId };
    } catch (error) {
      console.error('Error registering raid target:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to register raid target',
      };
    }
  }

  /**
   * Star a raid target
   */
  async starTarget(userId: string, targetId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const target = this.raidTargets.get(targetId);
      if (!target) {
        return { success: false, error: 'Raid target not found' };
      }

      // Check if user already starred
      const actions = this.raidActions.get(targetId) || [];
      const existingStar = actions.find(a => a.userId === userId && a.action === 'star');
      if (existingStar) {
        return { success: false, error: 'Already starred' };
      }

      const starAction: RaidAction = {
        id: `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        targetId,
        targetType: target.type,
        action: 'star',
        createdAt: new Date(),
      };

      actions.push(starAction);
      this.raidActions.set(targetId, actions);

      // Update stats
      const stats = this.raidStats.get(targetId) || { targetId, stars: 0, raids: 0, uniqueRaiders: 0 };
      stats.stars += 1;
      this.raidStats.set(targetId, stats);

      return { success: true };
    } catch (error) {
      console.error('Error starring target:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to star target',
      };
    }
  }

  /**
   * Raid a target
   */
  async raidTarget(
    userId: string,
    targetId: string,
    metadata?: RaidAction['metadata']
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const target = this.raidTargets.get(targetId);
      if (!target) {
        return { success: false, error: 'Raid target not found' };
      }

      // Type-specific validation
      if (target.type === 'prediction') {
        const validation = this.validatePredictionRaid(target, userId, metadata);
        if (!validation.success) {
          return validation;
        }
      }

      const raidAction: RaidAction = {
        id: `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        targetId,
        targetType: target.type,
        action: 'raid',
        metadata,
        createdAt: new Date(),
      };

      const actions = this.raidActions.get(targetId) || [];
      actions.push(raidAction);
      this.raidActions.set(targetId, actions);

      // Update stats
      const stats = this.raidStats.get(targetId) || { targetId, stars: 0, raids: 0, uniqueRaiders: 0 };
      stats.raids += 1;
      stats.lastRaidedAt = new Date();
      
      // Count unique raiders
      const uniqueRaiders = new Set(actions.filter(a => a.action === 'raid').map(a => a.userId));
      stats.uniqueRaiders = uniqueRaiders.size;

      // Prediction-specific stats
      if (target.type === 'prediction' && metadata?.side) {
        if (metadata.side === 'yes') {
          stats.yesRaids = (stats.yesRaids || 0) + 1;
        } else {
          stats.noRaids = (stats.noRaids || 0) + 1;
        }
        if (metadata.amount) {
          stats.totalRaidedAmount = (stats.totalRaidedAmount || 0) + metadata.amount;
        }
      }

      this.raidStats.set(targetId, stats);

      // Update target metadata
      if (target.type === 'prediction') {
        target.metadata = {
          ...target.metadata,
          totalRaided: stats.totalRaidedAmount || 0,
          yesRaided: stats.yesRaids || 0,
          noRaided: stats.noRaids || 0,
        };
        target.updatedAt = new Date();
        this.raidTargets.set(targetId, target);
      }

      // Apply on-chain discount for on-chain actions
      if (target.type === 'on_chain_action' && target.metadata?.actionType) {
        const discountResult = await this.applyOnChainDiscount(target, raidAction);
        if (discountResult.success && discountResult.txHash) {
          raidAction.metadata = {
            ...raidAction.metadata,
            discountApplied: discountResult.discountAmount,
            onChainTxHash: discountResult.txHash,
          };
          // Update the action with discount info
          const actions = this.raidActions.get(targetId) || [];
          const actionIndex = actions.findIndex(a => a.id === raidAction.id);
          if (actionIndex >= 0) {
            actions[actionIndex] = raidAction;
            this.raidActions.set(targetId, actions);
          }
        }
      }

      return { success: true };
    } catch (error) {
      console.error('Error raiding target:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to raid target',
      };
    }
  }

  /**
   * Validate prediction raid (per-person rate, minimum, no one-side allocation)
   */
  private validatePredictionRaid(
    target: RaidTarget,
    userId: string,
    metadata?: RaidAction['metadata']
  ): { success: boolean; error?: string } {
    if (!target.metadata?.perPersonRate || !target.metadata?.minimumPrediction) {
      return { success: false, error: 'Prediction raid configuration missing' };
    }

    if (!metadata?.side) {
      return { success: false, error: 'Must specify side (yes or no)' };
    }

    if (!metadata.amount || metadata.amount < target.metadata.minimumPrediction) {
      return {
        success: false,
        error: `Amount must be at least ${target.metadata.minimumPrediction}`,
      };
    }

    // Check per-person rate limit
    const actions = this.raidActions.get(target.id) || [];
    const userRaids = actions.filter(a => a.userId === userId && a.action === 'raid');
    const userTotalRaided = userRaids.reduce((sum, a) => sum + (a.metadata?.amount || 0), 0);
    
    if (userTotalRaided + (metadata.amount || 0) > target.metadata.perPersonRate) {
      return {
        success: false,
        error: `Per-person rate limit exceeded. Maximum: ${target.metadata.perPersonRate}`,
      };
    }

    // Check one-side allocation prevention
    const stats = this.raidStats.get(target.id);
    if (stats) {
      const yesRaids = stats.yesRaids || 0;
      const noRaids = stats.noRaids || 0;
      
      // Prevent allocating all raids to one side if there's already imbalance
      if (metadata.side === 'yes' && noRaids === 0 && yesRaids > 0) {
        return {
          success: false,
          error: 'Cannot allocate all raids to one side. Please raid the other side first.',
        };
      }
      if (metadata.side === 'no' && yesRaids === 0 && noRaids > 0) {
        return {
          success: false,
          error: 'Cannot allocate all raids to one side. Please raid the other side first.',
        };
      }
    }

    return { success: true };
  }

  /**
   * Get raid stats for a target
   */
  async getRaidStats(targetId: string): Promise<RaidStats | null> {
    return this.raidStats.get(targetId) || null;
  }

  /**
   * Get raid targets by type
   */
  async getRaidTargets(type?: RaidTargetType, userId?: string): Promise<RaidTarget[]> {
    let targets = Array.from(this.raidTargets.values());

    if (type) {
      targets = targets.filter(t => t.type === type);
    }

    if (userId) {
      targets = targets.filter(t => t.userId === userId);
    }

    return targets.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  /**
   * Get user's raid actions
   */
  async getUserRaidActions(userId: string, targetType?: RaidTargetType): Promise<RaidAction[]> {
    const allActions: RaidAction[] = [];
    
    for (const actions of this.raidActions.values()) {
      allActions.push(...actions.filter(a => a.userId === userId));
    }

    if (targetType) {
      return allActions.filter(a => a.targetType === targetType);
    }

    return allActions;
  }

  /**
   * Apply on-chain discount via raiding
   * Raiding applies discounts on-chain for specific actions
   * Can be used for:
   * - Direct chain metrics (inflated, everyone can see)
   * - Real growth actions (Mint, Barter, Auction, Offer, Stable coin creation)
   */
  private async applyOnChainDiscount(
    target: RaidTarget,
    raidAction: RaidAction
  ): Promise<{ success: boolean; discountAmount?: number; txHash?: string; error?: string }> {
    try {
      if (!target.metadata?.actionType) {
        return { success: false, error: 'Action type not specified' };
      }

      // Raiding's direct effect: makes anything that costs go down in price
      // The cost (to give others rewards) is inverse to the price
      // No percentage - this is set by people and allocated to what they choose
      // No middle man fees - it's 1:1 and EUTXO allows this to lots of people once the raid is complete
      
      const stats = this.raidStats.get(target.id);
      const raidCount = stats?.raids || 0;
      
      // Inverse price calculation: more raids = lower price
      // Price reduction is inverse to raid count (not percentage-based)
      // Each raid contributes to lowering the price directly
      // The cost to give rewards is inverse to the price
      const basePrice = target.metadata?.discountAmount || 100; // Original price
      
      // Inverse relationship: price = basePrice / (1 + raidCount * inverseFactor)
      // This means more raids = lower price (inverse relationship)
      const inverseFactor = 0.1; // Factor determining how much each raid reduces price
      const newPrice = basePrice / (1 + raidCount * inverseFactor);
      const priceReduction = basePrice - newPrice;
      
      // Real growth actions get more impact
      let impactMultiplier = 1.0;
      if (target.metadata.realGrowthAction) {
        impactMultiplier = 1.5; // Real growth actions get 50% more impact
      }

      const finalPriceReduction = priceReduction * impactMultiplier;
      const finalPrice = Math.max(basePrice - finalPriceReduction, basePrice * 0.1); // Minimum 10% of original

      // Mark if inflated (chain metrics only)
      const isInflated = target.metadata.isInflated || 
                        (target.metadata.actionType === 'chain_metrics');

      // Apply inverse price reduction on-chain via EUTXO
      // 1:1 relationship, no middle man fees
      // EUTXO allows this to lots of people once the raid is complete
      const txHash = await this.executeInversePriceRaid({
        targetId: target.id,
        actionType: target.metadata.actionType,
        actionId: target.metadata.actionId,
        originalPrice: basePrice,
        newPrice: finalPrice,
        priceReduction: finalPriceReduction,
        raidCount,
        userId: raidAction.userId,
        isInflated,
        realGrowthAction: target.metadata.realGrowthAction,
      });

      // Update target metadata with new price
      target.metadata = {
        ...target.metadata,
        originalPrice: basePrice,
        currentPrice: finalPrice,
        priceReduction: finalPriceReduction,
        raidCount,
        isInflated,
      };
      target.updatedAt = new Date();
      this.raidTargets.set(target.id, target);

      return {
        success: true,
        discountAmount: finalPriceReduction,
        txHash,
      };
    } catch (error) {
      console.error('Error applying on-chain discount:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to apply discount',
      };
    }
  }

  /**
   * Execute inverse price raid on-chain via EUTXO
   * 1:1 relationship, no middle man fees
   * EUTXO allows this to lots of people once the raid is complete
   */
  private async executeInversePriceRaid(params: {
    targetId: string;
    actionType: OnChainActionType;
    actionId?: string;
    originalPrice: number;
    newPrice: number;
    priceReduction: number;
    raidCount: number;
    userId: string;
    isInflated: boolean;
    realGrowthAction?: boolean;
  }): Promise<string> {
    // In production, this would:
    // 1. Build EUTXO transaction with inverse price reduction
    // 2. Allocate rewards 1:1 (no middle man fees)
    // 3. EUTXO allows this to lots of people once the raid is complete
    // 4. Submit transaction to chain
    // 5. Return transaction hash

    const raidMetadata = {
      targetId: params.targetId,
      actionType: params.actionType,
      actionId: params.actionId,
      originalPrice: params.originalPrice,
      newPrice: params.newPrice,
      priceReduction: params.priceReduction,
      raidCount: params.raidCount,
      isInflated: params.isInflated,
      realGrowthAction: params.realGrowthAction,
      appliedAt: new Date().toISOString(),
      appliedBy: params.userId,
      mechanism: 'inverse_price_1to1_eutxo', // 1:1, no middle man, EUTXO
    };

    // Placeholder - would use actual EUTXO transaction building
    return `raid_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Register on-chain action for raiding
   */
  async registerOnChainActionRaid(params: {
    userId: string;
    actionType: OnChainActionType;
    actionId: string;
    title: string;
    description?: string;
    discountPercentage?: number;
    isInflated?: boolean;
    realGrowthAction?: boolean;
  }): Promise<{ success: boolean; targetId?: string; error?: string }> {
    return this.registerRaidTarget({
      type: 'on_chain_action',
      userId: params.userId,
      title: params.title,
      description: params.description,
      metadata: {
        actionType: params.actionType,
        actionId: params.actionId,
        discountPercentage: params.discountPercentage,
        isInflated: params.isInflated || params.actionType === 'chain_metrics',
        realGrowthAction: params.realGrowthAction || 
          (params.actionType !== 'chain_metrics'),
      },
    });
  }

  /**
   * Check if user can raid (has capability)
   */
  async canRaid(userId: string, targetId: string): Promise<boolean> {
    // Check if user has raiding capability (from ComponentStarsRaidingService)
    const ComponentStarsRaidingService = (await import('./ComponentStarsRaidingService')).default;
    const canRaid = await ComponentStarsRaidingService.getInstance().canRaid(userId, 50);
    return canRaid;
  }
}

export default UniversalRaidingService.getInstance();

