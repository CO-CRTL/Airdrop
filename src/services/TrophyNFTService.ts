/**
 * Trophy NFT Service
 * 
 * Trophies can be soulbound or have expiry
 * Depends on the contract
 * People can even send these to people and soulbound or set expiry on Trophies if they wanted
 */

export interface TrophyNFT {
  trophyId: string;
  nftId: string;
  // Trophy NFT is NOT soulbound by default (encouraging on-chain minting)
  soulBound: boolean; // Can be set to true if contract allows
  transferable: boolean; // Fully transferable (encouraging community participation)
  // Trophies can have expiry
  expiresAt?: Date;
  // Depends on the contract
  contractTerms: {
    allowsSoulBound: boolean;
    allowsExpiry: boolean;
    allowsTransfer: boolean;
  };
  mintedAt: string;
  transactionHash: string;
  // People can even send these to people
  currentOwner: string;
  originalMinter: string;
  // QP used to mint
  qpUsed: number;
  // Arbitrage value (forever system)
  arbitrageValue: {
    qp: number;
    trophy: number;
  };
}

export interface TrophyMintParams {
  walletAddress: string;
  qpUsed: number;
  // Trophies can be soulbound or have expiry
  binding?: 'soul_bound' | 'expiring' | 'standard';
  expiresAt?: Date;
  contractTerms: {
    allowsSoulBound: boolean;
    allowsExpiry: boolean;
    allowsTransfer: boolean;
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

      if (params.binding === 'expiring' && !params.contractTerms.allowsExpiry) {
        return {
          success: false,
          error: 'Contract does not allow expiry binding',
        };
      }

      // Mint trophy NFT (on-chain, fully transferable)
      const trophyId = `trophy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const nftId = `nft_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Execute on-chain mint
      const txHash = await this.executeMintTransaction({
        walletAddress: params.walletAddress,
        trophyId,
        nftId,
        qpUsed: params.qpUsed,
        binding: params.binding,
        expiresAt: params.expiresAt,
      });

      // Create trophy NFT
      const trophy: TrophyNFT = {
        trophyId,
        nftId,
        // Trophy NFT is NOT soulbound by default (encouraging on-chain minting)
        soulBound: params.binding === 'soul_bound',
        transferable: params.contractTerms.allowsTransfer,
        expiresAt: params.binding === 'expiring' ? params.expiresAt : undefined,
        contractTerms: params.contractTerms,
        mintedAt: new Date().toISOString(),
        transactionHash: txHash,
        currentOwner: params.walletAddress,
        originalMinter: params.walletAddress,
        qpUsed: params.qpUsed,
        arbitrageValue: {
          qp: params.qpUsed,
          trophy: params.qpUsed * 1.2, // Example: 20% premium
        },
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
   * Transfer trophy (people can even send these to people)
   */
  async transferTrophy(params: {
    trophyId: string;
    fromWallet: string;
    toWallet: string;
    // Can set soulbound or expiry on transfer
    setSoulBound?: boolean;
    setExpiry?: Date;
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

    // People can even send these to people and soulbound or set expiry on Trophies if they wanted
    if (params.setSoulBound && trophy.contractTerms.allowsSoulBound) {
      trophy.soulBound = true;
    }

    if (params.setExpiry && trophy.contractTerms.allowsExpiry) {
      trophy.expiresAt = params.setExpiry;
    }

    // Execute transfer transaction
    const txHash = await this.executeTransferTransaction({
      trophyId: params.trophyId,
      fromWallet: params.fromWallet,
      toWallet: params.toWallet,
    });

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
   */
  private async executeMintTransaction(params: {
    walletAddress: string;
    trophyId: string;
    nftId: string;
    qpUsed: number;
    binding?: 'soul_bound' | 'expiring' | 'standard';
    expiresAt?: Date;
  }): Promise<string> {
    // Implementation: Execute on-chain mint transaction
    // In production, this would:
    // 1. Mint trophy NFT on-chain
    // 2. Apply binding (soul-bound or expiry) if specified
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
   * Check if trophy is expired
   */
  isExpired(trophyId: string): boolean {
    const trophy = this.trophies.get(trophyId);
    if (!trophy || !trophy.expiresAt) return false;
    return new Date(trophy.expiresAt) < new Date();
  }
}

