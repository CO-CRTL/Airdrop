/**
 * Market Spinning Service
 * 
 * Spinning up new markets on existing data
 * Further backing up and making immutable history
 * Burn and Sweep links to old chains metadata
 * When time might or might not come depending on ERG and ADA
 */

export interface MarketSpinUp {
  marketId: string;
  chainId: string;
  existingData: {
    sourceChain: string;
    sourceData: any; // Existing data from other chains
    dataHash: string;
  };
  // Spinning up new markets on existing data
  newMarket: {
    marketId: string;
    dataSource: string; // Links to existing data
    immutableHistory: boolean; // Further backing up
    createdAt: Date;
  };
  // Burn and Sweep links to old chains metadata
  burnAndSweep: {
    oldChainMetadata: string;
    linkToOldChain: string;
    // When time might or might not come depending on ERG and ADA
    conditionalLink: boolean;
    ergCondition?: number; // ERG threshold
    adaCondition?: number; // ADA threshold
  };
  status: 'spinning' | 'active' | 'paused' | 'archived';
}

export interface SpinUpResult {
  success: boolean;
  marketId?: string;
  transactionHash?: string;
  error?: string;
}

export default class MarketSpinningService {
  private static instance: MarketSpinningService;
  private markets: Map<string, MarketSpinUp> = new Map();
  private burnAndSweepService: BurnAndSweepService;

  private constructor() {
    this.burnAndSweepService = BurnAndSweepService.getInstance();
  }

  public static getInstance(): MarketSpinningService {
    if (!MarketSpinningService.instance) {
      MarketSpinningService.instance = new MarketSpinningService();
    }
    return MarketSpinningService.instance;
  }

  /**
   * Spin up new market on existing data
   * Spinning up new markets on existing data, further backing up and making immutable history
   */
  async spinUpMarket(params: {
    chainId: string;
    existingData: {
      sourceChain: string;
      sourceData: any;
    };
    burnAndSweep?: {
      oldChainMetadata: string;
      linkToOldChain: string;
      conditionalLink: boolean;
      ergCondition?: number;
      adaCondition?: number;
    };
  }): Promise<SpinUpResult> {
    try {
      const marketId = `market_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Hash existing data
      const dataHash = await this.hashData(params.existingData.sourceData);

      // Create burn and sweep metadata (handles NFT images from other chains)
      let burnAndSweepMetadata;
      if (params.burnAndSweep) {
        const burnSweepResult = await this.burnAndSweepService.createBurnAndSweep({
          sourceChain: params.existingData.sourceChain,
          targetChain: params.chainId,
          oldChainMetadata: params.burnAndSweep.oldChainMetadata,
          linkToOldChain: params.burnAndSweep.linkToOldChain,
          conditionalLink: params.burnAndSweep.conditionalLink,
          ergCondition: params.burnAndSweep.ergCondition,
          adaCondition: params.burnAndSweep.adaCondition,
          nftImages: params.existingData.sourceData?.nftImages || [],
        });
        
        if (burnSweepResult.success && burnSweepResult.metadata) {
          burnAndSweepMetadata = {
            oldChainMetadata: burnSweepResult.metadata.oldChainMetadata,
            linkToOldChain: burnSweepResult.metadata.linkToOldChain,
            conditionalLink: burnSweepResult.metadata.conditionalLink,
            ergCondition: burnSweepResult.metadata.ergCondition,
            adaCondition: burnSweepResult.metadata.adaCondition,
          };
        }
      }

      // Spin up new market
      const market: MarketSpinUp = {
        marketId,
        chainId: params.chainId,
        existingData: {
          sourceChain: params.existingData.sourceChain,
          sourceData: params.existingData.sourceData,
          dataHash,
        },
        newMarket: {
          marketId,
          dataSource: params.existingData.sourceChain,
          immutableHistory: true, // Further backing up
          createdAt: new Date(),
        },
        burnAndSweep: burnAndSweepMetadata || {
          oldChainMetadata: '',
          linkToOldChain: '',
          conditionalLink: false,
        },
        status: 'spinning',
      };

      // Execute spin-up transaction
      const txHash = await this.executeSpinUpTransaction({
        marketId,
        chainId: params.chainId,
        dataHash,
      });

      market.status = 'active';
      this.markets.set(marketId, market);

      return {
        success: true,
        marketId,
        transactionHash: txHash,
      };
    } catch (error) {
      console.error('Error spinning up market:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to spin up market',
      };
    }
  }

  /**
   * Check burn and sweep conditions
   * When time might or might not come depending on ERG and ADA
   */
  async checkBurnAndSweepConditions(marketId: string, currentErg: number, currentAda: number): Promise<{
    shouldLink: boolean;
    reason: string;
  } {
    const market = this.markets.get(marketId);
    if (!market || !market.burnAndSweep.conditionalLink) {
      return {
        shouldLink: false,
        reason: 'No conditional link configured',
      };
    }

    const { ergCondition, adaCondition } = market.burnAndSweep;

    // When time might or might not come depending on ERG and ADA
    if (ergCondition && currentErg < ergCondition) {
      return {
        shouldLink: false,
        reason: `ERG condition not met: ${currentErg} < ${ergCondition}`,
      };
    }

    if (adaCondition && currentAda < adaCondition) {
      return {
        shouldLink: false,
        reason: `ADA condition not met: ${currentAda} < ${adaCondition}`,
      };
    }

    return {
      shouldLink: true,
      reason: 'All conditions met',
    };
  }

  /**
   * Hash data for immutable history
   */
  private async hashData(data: any): Promise<string> {
    // Implementation: Hash data for immutable history
    // In production, this would use a cryptographic hash
    
    const dataString = JSON.stringify(data);
    return `hash_${dataString.length}_${Date.now()}`;
  }

  /**
   * Execute spin-up transaction
   */
  private async executeSpinUpTransaction(params: {
    marketId: string;
    chainId: string;
    dataHash: string;
  }): Promise<string> {
    // Implementation: Execute on-chain spin-up transaction
    // In production, this would:
    // 1. Create new market on-chain
    // 2. Link to existing data
    // 3. Make immutable history
    // 4. Return transaction hash
    
    return `spinup_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get market by ID
   */
  getMarket(marketId: string): MarketSpinUp | undefined {
    return this.markets.get(marketId);
  }

  /**
   * Get all markets
   */
  getAllMarkets(): MarketSpinUp[] {
    return Array.from(this.markets.values());
  }

  /**
   * Get markets by chain
   */
  getMarketsByChain(chainId: string): MarketSpinUp[] {
    return Array.from(this.markets.values()).filter(
      m => m.chainId === chainId
    );
  }
}

