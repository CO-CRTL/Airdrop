/**
 * Pool Funding Service
 * 
 * Pools and validators are the pension funds of the future
 * They can fund:
 * - Stable coins (existing)
 * - Proposals (people can make offers in any coin)
 * - Content
 * - Infinite raiding (validator fees go straight to raids and queues)
 * - Vending machines (automation & payment - square)
 * - Buy pallet then hand to hand sale
 * - Humanoids (will be a huge product)
 * - Drop shipping (Shopify+Amazon) for parts, to then sell for production
 */

export interface PoolFundingTarget {
  id: string;
  type: 'stablecoin' | 'proposal' | 'content' | 'raid' | 'vending_machine' | 'pallet' | 'humanoid' | 'dropshipping';
  title: string;
  description: string;
  poolId: string;
  validatorId?: string; // If funded by validator
  targetAmount: number;
  currentAmount: number;
  currency: string; // Can be any coin
  status: 'active' | 'funded' | 'completed' | 'cancelled';
  createdAt: string;
  fundedAt?: string;
  metadata: PoolFundingMetadata;
}

export interface PoolFundingMetadata {
  // For proposals
  proposalId?: string;
  proposalChain?: string;
  offerCurrency?: string; // Any coin
  
  // For content
  contentId?: string;
  contentType?: string;
  creatorWallet?: string;
  
  // For raiding
  raidId?: string;
  queueId?: string;
  validatorFeeAllocation?: number; // % of validator fees to go to raids
  
  // For vending machines
  vendingMachineId?: string;
  squareIntegration?: boolean;
  automationEnabled?: boolean;
  
  // For pallets
  palletId?: string;
  handToHandSale?: boolean;
  originalBuyer?: string;
  
  // For humanoids
  humanoidModel?: string;
  productionStage?: string;
  
  // For dropshipping
  shopifyStoreId?: string;
  amazonIntegration?: boolean;
  partsList?: string[];
  productionTarget?: string;
}

export interface PoolFundingContribution {
  id: string;
  fundingTargetId: string;
  contributorWallet: string;
  amount: number;
  currency: string;
  contributedAt: string;
  transactionHash: string;
}

export interface PoolFundingStats {
  totalFunded: number;
  activeTargets: number;
  completedTargets: number;
  contributionsCount: number;
  topContributors: Array<{
    wallet: string;
    totalContributed: number;
  }>;
}

class PoolFundingService {
  private static instance: PoolFundingService;
  private fundingTargets: Map<string, PoolFundingTarget> = new Map();
  private contributions: Map<string, PoolFundingContribution[]> = new Map();
  private validatorFeeAllocations: Map<string, number> = new Map(); // validatorId -> % to raids

  private constructor() {}

  public static getInstance(): PoolFundingService {
    if (!PoolFundingService.instance) {
      PoolFundingService.instance = new PoolFundingService();
    }
    return PoolFundingService.instance;
  }

  /**
   * Create a new funding target
   */
  async createFundingTarget(params: {
    type: PoolFundingTarget['type'];
    title: string;
    description: string;
    poolId: string;
    validatorId?: string;
    targetAmount: number;
    currency: string;
    metadata: PoolFundingMetadata;
  }): Promise<{ success: boolean; target?: PoolFundingTarget; error?: string }> {
    try {
      const targetId = `funding_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const target: PoolFundingTarget = {
        id: targetId,
        type: params.type,
        title: params.title,
        description: params.description,
        poolId: params.poolId,
        validatorId: params.validatorId,
        targetAmount: params.targetAmount,
        currentAmount: 0,
        currency: params.currency,
        status: 'active',
        createdAt: new Date().toISOString(),
        metadata: params.metadata,
      };

      this.fundingTargets.set(targetId, target);
      this.contributions.set(targetId, []);

      // If validator fees should go to raids, set allocation
      if (params.type === 'raid' && params.validatorId && params.metadata.validatorFeeAllocation) {
        this.validatorFeeAllocations.set(params.validatorId, params.metadata.validatorFeeAllocation);
      }

      return { success: true, target };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create funding target',
      };
    }
  }

  /**
   * Contribute to a funding target
   */
  async contribute(params: {
    fundingTargetId: string;
    contributorWallet: string;
    amount: number;
    currency: string;
    transactionHash: string;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const target = this.fundingTargets.get(params.fundingTargetId);
      if (!target) {
        return { success: false, error: 'Funding target not found' };
      }

      if (target.status !== 'active') {
        return { success: false, error: 'Funding target is not active' };
      }

      // Add contribution
      const contribution: PoolFundingContribution = {
        id: `contrib_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        fundingTargetId: params.fundingTargetId,
        contributorWallet: params.contributorWallet,
        amount: params.amount,
        currency: params.currency,
        contributedAt: new Date().toISOString(),
        transactionHash: params.transactionHash,
      };

      const contributions = this.contributions.get(params.fundingTargetId) || [];
      contributions.push(contribution);
      this.contributions.set(params.fundingTargetId, contributions);

      // Update target amount (convert currency if needed)
      target.currentAmount += params.amount;

      // Check if target is reached
      if (target.currentAmount >= target.targetAmount) {
        target.status = 'funded';
        target.fundedAt = new Date().toISOString();
      }

      this.fundingTargets.set(params.fundingTargetId, target);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to contribute',
      };
    }
  }

  /**
   * Allocate validator fees to raids/queues
   * Validator fees go straight to raids and queues
   */
  async allocateValidatorFees(params: {
    validatorId: string;
    feeAmount: number;
    currency: string;
  }): Promise<{ success: boolean; allocated?: number; error?: string }> {
    try {
      const allocationPercent = this.validatorFeeAllocations.get(params.validatorId) || 100;
      const allocatedAmount = (params.feeAmount * allocationPercent) / 100;

      // Find active raid/queue funding targets for this validator
      const raidTargets = Array.from(this.fundingTargets.values()).filter(
        t => t.type === 'raid' && t.validatorId === params.validatorId && t.status === 'active'
      );

      if (raidTargets.length === 0) {
        return { success: false, error: 'No active raid targets for this validator' };
      }

      // Distribute fees across active raid targets
      const perTarget = allocatedAmount / raidTargets.length;
      
      for (const target of raidTargets) {
        target.currentAmount += perTarget;
        
        if (target.currentAmount >= target.targetAmount) {
          target.status = 'funded';
          target.fundedAt = new Date().toISOString();
        }
        
        this.fundingTargets.set(target.id, target);
      }

      return { success: true, allocated: allocatedAmount };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to allocate validator fees',
      };
    }
  }

  /**
   * Create proposal funding (people can make offers in any coin)
   */
  async createProposalFunding(params: {
    proposalId: string;
    proposalChain: string;
    poolId: string;
    targetAmount: number;
    offerCurrency: string; // Any coin
    title: string;
    description: string;
  }): Promise<{ success: boolean; target?: PoolFundingTarget; error?: string }> {
    return this.createFundingTarget({
      type: 'proposal',
      title: params.title,
      description: params.description,
      poolId: params.poolId,
      targetAmount: params.targetAmount,
      currency: params.offerCurrency,
      metadata: {
        proposalId: params.proposalId,
        proposalChain: params.proposalChain,
        offerCurrency: params.offerCurrency,
      },
    });
  }

  /**
   * Create content funding
   */
  async createContentFunding(params: {
    contentId: string;
    contentType: string;
    creatorWallet: string;
    poolId: string;
    targetAmount: number;
    currency: string;
    title: string;
    description: string;
  }): Promise<{ success: boolean; target?: PoolFundingTarget; error?: string }> {
    return this.createFundingTarget({
      type: 'content',
      title: params.title,
      description: params.description,
      poolId: params.poolId,
      targetAmount: params.targetAmount,
      currency: params.currency,
      metadata: {
        contentId: params.contentId,
        contentType: params.contentType,
        creatorWallet: params.creatorWallet,
      },
    });
  }

  /**
   * Create vending machine funding (automation & payment - square)
   */
  async createVendingMachineFunding(params: {
    vendingMachineId: string;
    poolId: string;
    targetAmount: number;
    currency: string;
    squareIntegration: boolean;
    automationEnabled: boolean;
    title: string;
    description: string;
  }): Promise<{ success: boolean; target?: PoolFundingTarget; error?: string }> {
    return this.createFundingTarget({
      type: 'vending_machine',
      title: params.title,
      description: params.description,
      poolId: params.poolId,
      targetAmount: params.targetAmount,
      currency: params.currency,
      metadata: {
        vendingMachineId: params.vendingMachineId,
        squareIntegration: params.squareIntegration,
        automationEnabled: params.automationEnabled,
      },
    });
  }

  /**
   * Create pallet funding (buy pallet then hand to hand sale)
   */
  async createPalletFunding(params: {
    palletId: string;
    poolId: string;
    targetAmount: number;
    currency: string;
    originalBuyer: string;
    handToHandSale: boolean;
    title: string;
    description: string;
  }): Promise<{ success: boolean; target?: PoolFundingTarget; error?: string }> {
    return this.createFundingTarget({
      type: 'pallet',
      title: params.title,
      description: params.description,
      poolId: params.poolId,
      targetAmount: params.targetAmount,
      currency: params.currency,
      metadata: {
        palletId: params.palletId,
        originalBuyer: params.originalBuyer,
        handToHandSale: params.handToHandSale,
      },
    });
  }

  /**
   * Create humanoid funding
   */
  async createHumanoidFunding(params: {
    poolId: string;
    targetAmount: number;
    currency: string;
    humanoidModel: string;
    productionStage: string;
    title: string;
    description: string;
  }): Promise<{ success: boolean; target?: PoolFundingTarget; error?: string }> {
    return this.createFundingTarget({
      type: 'humanoid',
      title: params.title,
      description: params.description,
      poolId: params.poolId,
      targetAmount: params.targetAmount,
      currency: params.currency,
      metadata: {
        humanoidModel: params.humanoidModel,
        productionStage: params.productionStage,
      },
    });
  }

  /**
   * Create dropshipping funding (Shopify+Amazon for parts, then sell for production)
   */
  async createDropshippingFunding(params: {
    poolId: string;
    targetAmount: number;
    currency: string;
    shopifyStoreId?: string;
    amazonIntegration: boolean;
    partsList: string[];
    productionTarget: string;
    title: string;
    description: string;
  }): Promise<{ success: boolean; target?: PoolFundingTarget; error?: string }> {
    return this.createFundingTarget({
      type: 'dropshipping',
      title: params.title,
      description: params.description,
      poolId: params.poolId,
      targetAmount: params.targetAmount,
      currency: params.currency,
      metadata: {
        shopifyStoreId: params.shopifyStoreId,
        amazonIntegration: params.amazonIntegration,
        partsList: params.partsList,
        productionTarget: params.productionTarget,
      },
    });
  }

  /**
   * Get funding targets for a pool
   */
  getPoolFundingTargets(poolId: string): PoolFundingTarget[] {
    return Array.from(this.fundingTargets.values()).filter(t => t.poolId === poolId);
  }

  /**
   * Get funding targets for a validator
   */
  getValidatorFundingTargets(validatorId: string): PoolFundingTarget[] {
    return Array.from(this.fundingTargets.values()).filter(t => t.validatorId === validatorId);
  }

  /**
   * Get contributions for a funding target
   */
  getContributions(fundingTargetId: string): PoolFundingContribution[] {
    return this.contributions.get(fundingTargetId) || [];
  }

  /**
   * Get funding stats
   */
  getFundingStats(poolId?: string): PoolFundingStats {
    const targets = poolId
      ? Array.from(this.fundingTargets.values()).filter(t => t.poolId === poolId)
      : Array.from(this.fundingTargets.values());

    const totalFunded = targets.reduce((sum, t) => sum + t.currentAmount, 0);
    const activeTargets = targets.filter(t => t.status === 'active').length;
    const completedTargets = targets.filter(t => t.status === 'funded' || t.status === 'completed').length;
    
    const allContributions = Array.from(this.contributions.values()).flat();
    const contributionsCount = allContributions.length;

    // Calculate top contributors
    const contributorMap = new Map<string, number>();
    allContributions.forEach(c => {
      const current = contributorMap.get(c.contributorWallet) || 0;
      contributorMap.set(c.contributorWallet, current + c.amount);
    });

    const topContributors = Array.from(contributorMap.entries())
      .map(([wallet, total]) => ({ wallet, totalContributed: total }))
      .sort((a, b) => b.totalContributed - a.totalContributed)
      .slice(0, 10);

    return {
      totalFunded,
      activeTargets,
      completedTargets,
      contributionsCount,
      topContributors,
    };
  }

  /**
   * Get funding target by ID
   */
  getFundingTarget(id: string): PoolFundingTarget | undefined {
    return this.fundingTargets.get(id);
  }
}

export default PoolFundingService.getInstance();

