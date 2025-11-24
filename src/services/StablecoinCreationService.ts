/**
 * Stablecoin Creation Service
 * 
 * Allows users to create their own stablecoins backed by various assets
 * Supports multiple stablecoins per brand, pegged to USD and other currencies
 * 
 * Features:
 * - 200% minimum backing to mint 100% of stablecoin
 * - 500% default backing
 * - Pools scale automatically - when price goes up, fills pool with infinite % and liquidates to reserve the peg
 * - Can mint more stablecoins whenever but must start with 200%
 * - Users choose backing coins (can be an index)
 * - Can name the coin, set fees, or start with own holdings
 * - Works with soulbound, co-signing, royalties, channeling, babel fees, discount and card
 */

export interface StablecoinConfig {
  id: string;
  name: string;
  symbol: string;
  creatorWallet: string;
  backingAssets: BackingAsset[];
  totalSupply: number;
  backingRatio: number; // Percentage (200% = 2.0, 500% = 5.0)
  pegCurrency: 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CNY' | 'other';
  mintedAt: string;
  policyId?: string; // Cardano policy ID
  certificateId?: string; // Certificate NFT ID for ownership proof
  metadata: {
    description?: string;
    website?: string;
    icon?: string;
    fees?: number; // Platform fees (optional)
  };
  pools: StablecoinPool[];
  isActive: boolean;
}

export interface BackingAsset {
  tokenSymbol: string;
  chain: 'cardano' | 'coti' | 'ergo' | 'ethereum' | 'other';
  amount: number;
  percentage: number; // Percentage of total backing
}

export interface StablecoinPool {
  poolId: string;
  tokenA: string; // The stablecoin
  tokenB: string; // Usually ADA or other native token
  apr: number;
  tvl: number;
  feeRate: number;
  volume24h: number;
  isActive: boolean;
  liquidationThreshold: number; // When to liquidate to maintain peg
}

export interface StablecoinMintParams {
  name: string;
  symbol: string;
  walletAddress: string;
  backingAssets: BackingAsset[];
  initialSupply: number;
  backingRatio?: number; // Default 500% (5.0)
  pegCurrency?: 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CNY' | 'other';
  metadata?: {
    description?: string;
    website?: string;
    icon?: string;
    fees?: number;
  };
}

export interface StablecoinMintResult {
  success: boolean;
  stablecoin?: StablecoinConfig;
  transactionHash?: string;
  error?: string;
}

class StablecoinCreationService {
  private static instance: StablecoinCreationService;
  private stablecoins: Map<string, StablecoinConfig> = new Map();
  private readonly MIN_BACKING_RATIO = 2.0; // 200% minimum
  private readonly DEFAULT_BACKING_RATIO = 5.0; // 500% default

  private constructor() {}

  public static getInstance(): StablecoinCreationService {
    if (!StablecoinCreationService.instance) {
      StablecoinCreationService.instance = new StablecoinCreationService();
    }
    return StablecoinCreationService.instance;
  }

  /**
   * Create a new stablecoin
   * Requires 200% minimum backing, defaults to 500%
   */
  async createStablecoin(params: StablecoinMintParams): Promise<StablecoinMintResult> {
    try {
      // Validate inputs
      if (!params.name || !params.symbol) {
        return { success: false, error: 'Name and symbol are required' };
      }

      if (params.initialSupply <= 0) {
        return { success: false, error: 'Initial supply must be greater than 0' };
      }

      if (!params.backingAssets || params.backingAssets.length === 0) {
        return { success: false, error: 'At least one backing asset is required' };
      }

      // Validate backing ratio
      const backingRatio = params.backingRatio || this.DEFAULT_BACKING_RATIO;
      if (backingRatio < this.MIN_BACKING_RATIO) {
        return { 
          success: false, 
          error: `Backing ratio must be at least ${this.MIN_BACKING_RATIO * 100}% (${this.MIN_BACKING_RATIO})` 
        };
      }

      // Validate backing assets total to 100%
      const totalPercentage = params.backingAssets.reduce((sum, asset) => sum + asset.percentage, 0);
      if (Math.abs(totalPercentage - 100) > 0.01) {
        return { success: false, error: 'Backing assets must total 100%' };
      }

      // Check if symbol already exists
      const existing = Array.from(this.stablecoins.values()).find(
        s => s.symbol.toUpperCase() === params.symbol.toUpperCase()
      );
      if (existing) {
        return { success: false, error: 'Symbol already exists' };
      }

      // Calculate required backing amounts
      const requiredBacking = params.initialSupply * backingRatio;
      const backingAssets = params.backingAssets.map(asset => ({
        ...asset,
        amount: (requiredBacking * asset.percentage) / 100
      }));

      // Create initial pools (usually with ADA)
      const pools: StablecoinPool[] = [
        {
          poolId: `pool_${params.symbol}_ada_${Date.now()}`,
          tokenA: params.symbol.toUpperCase(),
          tokenB: 'ADA',
          apr: 0,
          tvl: 0,
          feeRate: 0.3,
          volume24h: 0,
          isActive: true,
          liquidationThreshold: 0.95 // Liquidate if price drops below 95% of peg
        }
      ];

      // Create stablecoin record
      const stablecoinId = `stablecoin_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const stablecoin: StablecoinConfig = {
        id: stablecoinId,
        name: params.name,
        symbol: params.symbol.toUpperCase(),
        creatorWallet: params.walletAddress,
        backingAssets,
        totalSupply: params.initialSupply,
        backingRatio,
        pegCurrency: params.pegCurrency || 'USD',
        mintedAt: new Date().toISOString(),
        metadata: params.metadata || {},
        pools,
        isActive: true
      };

      // In production, this would:
      // 1. Lock backing assets in smart contract
      // 2. Mint stablecoin tokens on-chain
      // 3. Create initial liquidity pools
      // 4. Store metadata on-chain or IPFS
      // 5. Generate certificate NFT for ownership proof
      const transactionHash = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;

      this.stablecoins.set(stablecoinId, stablecoin);

      return {
        success: true,
        stablecoin,
        transactionHash
      };
    } catch (error) {
      console.error('Error creating stablecoin:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create stablecoin'
      };
    }
  }

  /**
   * Mint more of an existing stablecoin
   * Must maintain minimum 200% backing ratio
   */
  async mintMore(
    stablecoinId: string,
    amount: number,
    additionalBacking: BackingAsset[],
    walletAddress: string
  ): Promise<StablecoinMintResult> {
    try {
      const stablecoin = this.stablecoins.get(stablecoinId);
      if (!stablecoin) {
        return { success: false, error: 'Stablecoin not found' };
      }

      if (stablecoin.creatorWallet !== walletAddress) {
        return { success: false, error: 'Only creator can mint more' };
      }

      // Calculate new backing ratio
      const currentBacking = stablecoin.totalSupply * stablecoin.backingRatio;
      const newBacking = additionalBacking.reduce((sum, asset) => sum + asset.amount, 0);
      const newTotalSupply = stablecoin.totalSupply + amount;
      const newBackingRatio = (currentBacking + newBacking) / newTotalSupply;

      if (newBackingRatio < this.MIN_BACKING_RATIO) {
        return { 
          success: false, 
          error: `New backing ratio ${(newBackingRatio * 100).toFixed(2)}% is below minimum ${this.MIN_BACKING_RATIO * 100}%` 
        };
      }

      // Update stablecoin
      stablecoin.totalSupply = newTotalSupply;
      stablecoin.backingRatio = newBackingRatio;
      stablecoin.backingAssets = stablecoin.backingAssets.map(existing => {
        const additional = additionalBacking.find(a => a.tokenSymbol === existing.tokenSymbol && a.chain === existing.chain);
        return {
          ...existing,
          amount: existing.amount + (additional?.amount || 0)
        };
      });

      const transactionHash = `tx_mint_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;

      return {
        success: true,
        stablecoin,
        transactionHash
      };
    } catch (error) {
      console.error('Error minting more stablecoin:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint more'
      };
    }
  }

  /**
   * Update pool liquidity and handle automatic liquidation to maintain peg
   */
  async updatePoolLiquidity(
    stablecoinId: string,
    poolId: string,
    priceChange: number // Positive = price up, Negative = price down
  ): Promise<void> {
    try {
      const stablecoin = this.stablecoins.get(stablecoinId);
      if (!stablecoin) return;

      const pool = stablecoin.pools.find(p => p.poolId === poolId);
      if (!pool) return;

      // If price goes up significantly, add liquidity to maintain peg
      if (priceChange > 0.05) { // 5% increase
        // Fill pool with additional liquidity to bring price back to peg
        pool.tvl += pool.tvl * (priceChange * 2); // Scale liquidity
      }

      // If price drops below liquidation threshold, liquidate to maintain peg
      if (priceChange < -0.05 && pool.tvl > 0) {
        const liquidationAmount = pool.tvl * Math.abs(priceChange);
        pool.tvl = Math.max(0, pool.tvl - liquidationAmount);
        // In production, this would trigger actual liquidation on-chain
      }
    } catch (error) {
      console.error('Error updating pool liquidity:', error);
    }
  }

  /**
   * Get all stablecoins created by a wallet
   */
  getUserStablecoins(walletAddress: string): StablecoinConfig[] {
    return Array.from(this.stablecoins.values()).filter(
      s => s.creatorWallet === walletAddress
    );
  }

  /**
   * Get stablecoin by ID
   */
  getStablecoin(id: string): StablecoinConfig | undefined {
    return this.stablecoins.get(id);
  }

  /**
   * Get stablecoin by symbol
   */
  getStablecoinBySymbol(symbol: string): StablecoinConfig | undefined {
    return Array.from(this.stablecoins.values()).find(
      s => s.symbol.toUpperCase() === symbol.toUpperCase()
    );
  }

  /**
   * Get all available stablecoins
   */
  getAllStablecoins(): StablecoinConfig[] {
    return Array.from(this.stablecoins.values()).filter(s => s.isActive);
  }
}

export default StablecoinCreationService;

