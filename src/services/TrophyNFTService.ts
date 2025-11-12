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
  qpUsed: number;
  // Trophies can be soulbound (but don't expire)
  binding?: 'soul_bound' | 'standard';
  // expiresAt removed - trophies don't expire
  contractTerms: {
    allowsSoulBound: boolean;
    allowsTransfer: boolean;
    // allowsExpiry removed - trophies don't expire
  };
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
   * Mint trophy NFT
   * Check-in then at mint it's on-chain, fully transferable
   * Trophies don't expire - permanent on-chain assets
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

      // Mint trophy NFT (on-chain, fully transferable, permanent)
      const trophyId = `trophy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const nftId = `nft_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Execute on-chain mint
      const txHash = await this.executeMintTransaction({
        walletAddress: params.walletAddress,
        trophyId,
        nftId,
        qpUsed: params.qpUsed,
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
        qpUsed: params.qpUsed,
        arbitrageValue: {
          qp: params.qpUsed,
          trophy: params.qpUsed * 1.2, // Example: 20% premium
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

