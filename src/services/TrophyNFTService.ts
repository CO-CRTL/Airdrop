/**
 * Trophy NFT Service
 * 
 * Trophies and QP don't expire - coins and NFTs are on-chain
 * People can interact with them just like any other on-chain coin/NFT via the platform
 * People can send these to people (tipping, trading, allocation)
 * Trophies can be soulbound (depends on contract)
 */

export interface TrophyNFT {
  trophyId: string;
  nftId: string;
  // Trophy NFT is NOT soulbound by default (encouraging on-chain minting)
  soulBound: boolean; // Can be set to true if contract allows
  transferable: boolean; // Fully transferable (encouraging community participation)
  // Trophies DON'T expire - permanent on-chain assets
  // expiresAt removed - trophies are permanent
  // Depends on the contract
  contractTerms: {
    allowsSoulBound: boolean;
    allowsTransfer: boolean;
    // allowsExpiry removed - trophies don't expire
  };
  mintedAt: string;
  transactionHash: string;
  // People can send these to people (tipping, trading, allocation)
  currentOwner: string;
  originalMinter: string;
  // QP used to mint (doesn't expire)
  qpUsed: number;
  // Arbitrage value (forever system)
  arbitrageValue: {
    qp: number;
    trophy: number;
  };
  // Allocation tracking - who allocated this trophy to whom
  allocations?: Array<{
    fromUserId: string;
    toUserId: string;
    allocatedAt: Date;
    reason?: string; // 'tip', 'raid', 'vote', 'trade', 'allocation'
  }>;
}

export interface TrophyMintParams {
  walletAddress: string;
  userId: string;
  epoch: number; // Epoch for trophy distribution
  yourSoulBoundHp: number; // Soul-bound HP in corresponding epoch
  totalSoulBoundHp: number; // Total soul-bound HP across all users in epoch
  paymentMethod: 'py' | 'co'; // PY or CO (CO frees PY for voting)
  // Trophies can be soulbound (but don't expire)
  binding?: 'soul_bound' | 'standard';
  // expiresAt removed - trophies don't expire
  contractTerms: {
    allowsSoulBound: boolean;
    allowsTransfer: boolean;
    // allowsExpiry removed - trophies don't expire
  };
  // Cost determined by prior epoch: (totalPlaysPriorEpoch / 5) * 0.0005 PY
}

export interface TrophyMintResult {
  success: boolean;
  trophyId?: string;
  nftId?: string;
  transactionHash?: string;
  error?: string;
}

export default class TrophyNFTService {
  private static instance: TrophyNFTService;
  private trophies: Map<string, TrophyNFT> = new Map();

  private constructor() {}

  public static getInstance(): TrophyNFTService {
    if (!TrophyNFTService.instance) {
      TrophyNFTService.instance = new TrophyNFTService();
    }
    return TrophyNFTService.instance;
  }

  /**
   * Calculate trophy distribution for a user
   * Unlimited minting, but QP capped at 1B per epoch (1000 trophies max)
   * Distribution based on soul-bound HP in corresponding epoch
   */
  async calculateUserTrophyDistribution(
    userId: string,
    walletAddress: string,
    epoch: number,
    yourSoulBoundHp: number, // Soul-bound HP in this epoch
    totalSoulBoundHp: number // Total soul-bound HP across all users in this epoch
  ): Promise<{ 
    yourTrophies: number; 
    maxTrophies: number; 
    yourQP: number; 
    maxQP: number;
    mintingCost: number;
  }> {
    try {
      const PYTrophyCalculationService = (await import('./PYTrophyCalculationService')).default;
      const pyTrophyService = PYTrophyCalculationService.getInstance();
      const result = await pyTrophyService.calculateTrophyDistribution(
        userId,
        epoch,
        yourSoulBoundHp,
        totalSoulBoundHp
      );
      
      return {
        yourTrophies: result.yourTrophies,
        maxTrophies: result.maxTrophies,
        yourQP: result.yourQP,
        maxQP: result.maxQP,
        mintingCost: result.mintingCost,
      };
    } catch (error) {
      console.error('Error calculating trophy distribution:', error);
      return {
        yourTrophies: 0,
        maxTrophies: 1000,
        yourQP: 0,
        maxQP: 1000000000,
        mintingCost: 0.0005,
      };
    }
  }

  /**
   * Calculate trophy cost per play window
   * Base cost + 0.0005 per play window, scaled by prior epoch
   * Note: Trophy calculation is now based on PY circulating supply (0.0005 per PY averaged across 5 epochs)
   */
  private calculateTrophyCost(
    baseCost: number,
    playWindowNumber: number = 0,
    priorEpochMultiplier: number = 1.0
  ): number {
    const playWindowCost = baseCost + (playWindowNumber * 0.0005);
    return playWindowCost * priorEpochMultiplier;
  }

  /**
   * Get prior epoch multiplier for trophy pricing
   * Scales trophy cost based on prior epoch activity
   */
  private async getPriorEpochMultiplier(): Promise<number> {
    try {
      // Get prior epoch data from EpochCacheService
      const EpochCacheService = (await import('./EpochCacheService')).default;
      const epochService = EpochCacheService.getInstance();
      const currentEpoch = await epochService.getEpochData();
      
      if (!currentEpoch) {
        return 1.0; // Default multiplier if epoch data unavailable
      }

      const priorEpoch = currentEpoch.epoch - 1;
      
      // Calculate multiplier based on prior epoch activity
      // This would typically query prior epoch mint activity
      // For now, return a base multiplier that can be adjusted
      // Higher activity in prior epoch = higher multiplier
      return 1.0; // Base multiplier, can be adjusted based on prior epoch data
    } catch (error) {
      console.error('Error getting prior epoch multiplier:', error);
      return 1.0; // Default multiplier on error
    }
  }

  /**
   * Mint trophy NFT
   * Check-in then at mint it's on-chain, fully transferable
   * Trophies don't expire - permanent on-chain assets
   * Trophy calculation: 0.0005 trophies per PY (circulating supply averaged across 5 epochs)
   */
  async mintTrophy(params: TrophyMintParams): Promise<TrophyMintResult> {
    try {
      // Validate contract terms
      if (params.binding === 'soul_bound' && !params.contractTerms.allowsSoulBound) {
        return {
          success: false,
          error: 'Contract does not allow soul-bound binding',
        };
      }

      // Trophies don't expire - no expiry validation needed

      // Calculate trophy distribution: Unlimited minting, QP capped at 1B per epoch
      // Distribution based on soul-bound HP in corresponding epoch
      const trophyDistribution = await this.calculateUserTrophyDistribution(
        params.userId,
        params.walletAddress,
        params.epoch,
        params.yourSoulBoundHp,
        params.totalSoulBoundHp
      );

      // Minting cost determined by prior epoch: (totalPlaysPriorEpoch / 5) * 0.0005 PY
      let finalCost = trophyDistribution.mintingCost;
      
      // Get CO equivalent if using CO payment (frees PY for voting)
      if (params.paymentMethod === 'co') {
        try {
          const PYTrophyCalculationService = (await import('./PYTrophyCalculationService')).default;
          const pyTrophyService = PYTrophyCalculationService.getInstance();
          finalCost = await pyTrophyService.calculateCOEquivalentForTrophy(finalCost);
        } catch (error) {
          console.error('Error calculating CO equivalent:', error);
          // Fallback to PY if CO calculation fails
        }
      }

      // Your trophy allocation based on soul-bound HP ratio
      // QP share: (yourSoulBoundHp / totalSoulBoundHp) * 1B QP
      // Trophy allocation: yourQP / 1M QP (capped at 1000)
      const yourTrophyAllocation = trophyDistribution.yourTrophies;

      // Mint trophy NFT (on-chain, fully transferable, permanent)
      const trophyId = `trophy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const nftId = `nft_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Execute on-chain mint
      // Payment: 0.0005 PY per play (or CO equivalent if using CO)
      // Trophy allocation: YourHp/TotalHp * 1000 trophies
      const txHash = await this.executeMintTransaction({
        walletAddress: params.walletAddress,
        trophyId,
        nftId,
        qpUsed: yourTrophyAllocation * this.QP_PER_TROPHY, // QP equivalent (1M QP per trophy)
        paymentMethod: params.paymentMethod, // PY or CO
        paymentAmount: finalCost, // 0.0005 PY or CO equivalent
        binding: params.binding,
        // expiresAt removed - trophies don't expire
      });

      // Create trophy NFT (permanent, no expiry)
      const trophy: TrophyNFT = {
        trophyId,
        nftId,
        // Trophy NFT is NOT soulbound by default (encouraging on-chain minting)
        soulBound: params.binding === 'soul_bound',
        transferable: params.contractTerms.allowsTransfer,
        // expiresAt removed - trophies don't expire
        contractTerms: {
          allowsSoulBound: params.contractTerms.allowsSoulBound,
          allowsTransfer: params.contractTerms.allowsTransfer,
        },
        mintedAt: new Date().toISOString(),
        transactionHash: txHash,
        currentOwner: params.walletAddress,
        originalMinter: params.walletAddress,
        qpUsed: yourTrophyAllocation * this.QP_PER_TROPHY, // QP equivalent (1M QP per trophy)
        arbitrageValue: {
          qp: yourTrophyAllocation * this.QP_PER_TROPHY, // 1M QP per trophy
          trophy: yourTrophyAllocation, // Trophy count (YourHp/TotalHp * 1000)
        },
        allocations: [], // Track allocations
      };

      this.trophies.set(trophyId, trophy);

      return {
        success: true,
        trophyId,
        nftId,
        transactionHash: txHash,
      };
    } catch (error) {
      console.error('Error minting trophy:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint trophy',
      };
    }
  }

  /**
   * Transfer trophy (people can send these to people)
   * Used for tipping, trading, allocation
   */
  async transferTrophy(params: {
    trophyId: string;
    fromWallet: string;
    toWallet: string;
    fromUserId?: string;
    toUserId?: string;
    reason?: 'tip' | 'raid' | 'vote' | 'trade' | 'allocation' | 'swap' | 'barter' | 'auction';
    // Can set soulbound on transfer (but trophies don't expire)
    setSoulBound?: boolean;
    // setExpiry removed - trophies don't expire
  }): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    const trophy = this.trophies.get(params.trophyId);
    if (!trophy) {
      return {
        success: false,
        error: 'Trophy not found',
      };
    }

    if (trophy.currentOwner !== params.fromWallet) {
      return {
        success: false,
        error: 'Not the owner',
      };
    }

    if (!trophy.transferable) {
      return {
        success: false,
        error: 'Trophy is not transferable',
      };
    }

    // People can send these to people and set soulbound if they want
    if (params.setSoulBound && trophy.contractTerms.allowsSoulBound) {
      trophy.soulBound = true;
    }

    // Trophies don't expire - no expiry setting

    // Execute transfer transaction
    const txHash = await this.executeTransferTransaction({
      trophyId: params.trophyId,
      fromWallet: params.fromWallet,
      toWallet: params.toWallet,
    });

    // Track allocation if user IDs provided
    if (params.fromUserId && params.toUserId) {
      if (!trophy.allocations) {
        trophy.allocations = [];
      }
      trophy.allocations.push({
        fromUserId: params.fromUserId,
        toUserId: params.toUserId,
        allocatedAt: new Date(),
        reason: params.reason || 'allocation',
      });
    }

    // Update trophy
    trophy.currentOwner = params.toWallet;
    this.trophies.set(params.trophyId, trophy);

    return {
      success: true,
      transactionHash: txHash,
    };
  }

  /**
   * Execute mint transaction (on-chain)
   * Trophies are permanent - no expiry
   */
  private async executeMintTransaction(params: {
    walletAddress: string;
    trophyId: string;
    nftId: string;
    qpUsed: number;
    binding?: 'soul_bound' | 'standard';
    // expiresAt removed - trophies don't expire
  }): Promise<string> {
    // Implementation: Execute on-chain mint transaction
    // In production, this would:
    // 1. Mint trophy NFT on-chain (permanent, no expiry)
    // 2. Apply binding (soul-bound) if specified
    // 3. Return transaction hash
    
    return `trophy_mint_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Execute transfer transaction
   */
  private async executeTransferTransaction(params: {
    trophyId: string;
    fromWallet: string;
    toWallet: string;
  }): Promise<string> {
    // Implementation: Execute on-chain transfer transaction
    // In production, this would:
    // 1. Transfer trophy NFT on-chain
    // 2. Return transaction hash
    
    return `trophy_transfer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get trophy by ID
   */
  getTrophy(trophyId: string): TrophyNFT | undefined {
    return this.trophies.get(trophyId);
  }

  /**
   * Get trophies by owner
   */
  getTrophiesByOwner(walletAddress: string): TrophyNFT[] {
    return Array.from(this.trophies.values()).filter(
      t => t.currentOwner === walletAddress
    );
  }

  /**
   * Allocate trophy to another user/brand
   * Creates unprecedented collaboration - users can allocate trophies to others
   */
  async allocateTrophy(params: {
    trophyId: string;
    fromUserId: string;
    toUserId: string;
    fromWallet: string;
    toWallet: string;
    reason?: string;
  }): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    return this.transferTrophy({
      trophyId: params.trophyId,
      fromWallet: params.fromWallet,
      toWallet: params.toWallet,
      fromUserId: params.fromUserId,
      toUserId: params.toUserId,
      reason: 'allocation',
    });
  }

  /**
   * Tip trophy (send/receive)
   */
  async tipTrophy(params: {
    trophyId: string;
    fromUserId: string;
    toUserId: string;
    fromWallet: string;
    toWallet: string;
    type: 'send' | 'receive' | 'raid' | 'vote';
  }): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    return this.transferTrophy({
      trophyId: params.trophyId,
      fromWallet: params.fromWallet,
      toWallet: params.toWallet,
      fromUserId: params.fromUserId,
      toUserId: params.toUserId,
      reason: params.type === 'send' ? 'tip' : params.type === 'receive' ? 'tip' : params.type,
    });
  }

  /**
   * Trade trophy (swap, barter, auction)
   */
  async tradeTrophy(params: {
    trophyId: string;
    fromUserId: string;
    toUserId: string;
    fromWallet: string;
    toWallet: string;
    type: 'swap' | 'barter' | 'auction';
  }): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    return this.transferTrophy({
      trophyId: params.trophyId,
      fromWallet: params.fromWallet,
      toWallet: params.toWallet,
      fromUserId: params.fromUserId,
      toUserId: params.toUserId,
      reason: params.type,
    });
  }

  /**
   * Get trophies allocated to a user
   */
  getTrophiesAllocatedTo(userId: string): TrophyNFT[] {
    return Array.from(this.trophies.values()).filter(
      t => t.allocations?.some(a => a.toUserId === userId)
    );
  }

  /**
   * Get trophies allocated by a user
   */
  getTrophiesAllocatedBy(userId: string): TrophyNFT[] {
    return Array.from(this.trophies.values()).filter(
      t => t.allocations?.some(a => a.fromUserId === userId)
    );
  }

  /**
   * Trophies don't expire - this method is deprecated but kept for compatibility
   */
  isExpired(trophyId: string): boolean {
    // Trophies don't expire - always return false
    return false;
  }
}

