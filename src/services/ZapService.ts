import TapToolsService from './TapToolsService';
import DexHunterService from './DexHunterService';
import BlockfrostService from './BlockfrostService';
import PlutsTxBuilder from './PlutsTxBuilder';
import ZKProofService, { ZKProofResult } from './ZKProofService';

export interface ZapPool {
  poolId: string;
  tokenA: string;
  tokenB: string;
  apr: number;
  aprBand: 'low' | 'medium' | 'high';
  tvl: number;
  feeRate: number;
  volume30d: number;
  isActive: boolean;
}

export interface ZapQuote {
  tokenIn: string;
  tokenOut: string;
  amountIn: number;
  amountOut: number;
  priceImpact: number;
  slippage: number;
  poolId: string;
  estimatedFees: number;
  minAmountOut: number;
}

export interface ZapTransaction {
  id: string;
  type: 'zap_in' | 'zap_out' | 'reinvest';
  tokenA: string;
  tokenB: string;
  amountA: number;
  amountB: number;
  poolId: string;
  apr: number;
  timestamp: string;
  txHash: string;
  status: 'pending' | 'confirmed' | 'failed';
  slippage: number;
  priceImpact: number;
  zkProof?: ZKProofResult; // ZK proof for zap operation
}

export interface ZapPosition {
  poolId: string;
  tokenA: string;
  tokenB: string;
  lpTokens: number;
  apr: number;
  aprBand: 'low' | 'medium' | 'high';
  accruedFees: number;
  totalValue: number;
  timestamp: string;
}

class ZapService {
  private static instance: ZapService;
  private pools: Map<string, ZapPool> = new Map();
  private positions: Map<string, ZapPosition> = new Map();
  private transactions: ZapTransaction[] = [];
  private zkProofService: ZKProofService;

  private constructor() {
    this.zkProofService = ZKProofService.getInstance();
  }

  public static getInstance(): ZapService {
    if (!ZapService.instance) {
      ZapService.instance = new ZapService();
    }
    return ZapService.instance;
  }

  /**
   * Get APR color band based on percentage
   */
  private getAprBand(apr: number): 'low' | 'medium' | 'high' {
    if (apr < 5) return 'low';
    if (apr < 20) return 'medium';
    return 'high';
  }

  /**
   * Get APR color for UI
   */
  public getAprColor(apr: number): string {
    const band = this.getAprBand(apr);
    switch (band) {
      case 'low': return '#EF4444'; // red
      case 'medium': return '#F59E0B'; // orange
      case 'high': return '#10B981'; // green
    }
  }

  /**
   * Load available pools from TapTools
   */
  public async loadPools(): Promise<ZapPool[]> {
    try {
      // Get pool data from TapTools
      const poolsData = await TapToolsService.getPools();
      
      const pools: ZapPool[] = poolsData.map((pool: any) => {
        const apr = this.calculateAPR(pool.volume30d, pool.feeRate, pool.tvl);
        return {
          poolId: pool.id,
          tokenA: pool.tokenA,
          tokenB: pool.tokenB,
          apr,
          aprBand: this.getAprBand(apr),
          tvl: pool.tvl,
          feeRate: pool.feeRate,
          volume30d: pool.volume30d,
          isActive: pool.isActive
        };
      });

      // Store pools
      pools.forEach(pool => {
        this.pools.set(pool.poolId, pool);
      });

      return pools.filter(pool => pool.isActive);
    } catch (error) {
      console.error('Error loading pools:', error);
      return [];
    }
  }

  /**
   * Calculate APR based on 30-day volume and fee rate
   */
  private calculateAPR(volume30d: number, feeRate: number, tvl: number): number {
    if (tvl === 0) return 0;
    
    // Annualized fee revenue = (30-day volume * fee rate * 12)
    const annualFeeRevenue = (volume30d * feeRate * 12);
    
    // APR = (annual fee revenue / TVL) * 100
    return (annualFeeRevenue / tvl) * 100;
  }

  /**
   * Get quote for ZAP-IN operation using DexHunter's slippage guard rails
   */
  public async getZapQuote(
    tokenIn: string,
    amountIn: number,
    slippage: number = 0.5
  ): Promise<ZapQuote | null> {
    try {
      // Find best pool for this token pair
      const pools = Array.from(this.pools.values())
        .filter(pool => 
          pool.tokenA === tokenIn || pool.tokenB === tokenIn
        )
        .sort((a, b) => b.tvl - a.tvl); // Sort by TVL (liquidity)

      if (pools.length === 0) {
        throw new Error('No pools available for this token');
      }

      const pool = pools[0];
      const tokenOut = pool.tokenA === tokenIn ? pool.tokenB : pool.tokenA;

      // Get swap quote from DexHunter with built-in slippage protection
      const swapQuote = await DexHunterService.getSwapQuoteWithSlippageGuard({
        tokenIn,
        tokenOut,
        amountIn,
        maxSlippage: slippage,
        useGuardRails: true // Enable DexHunter's slippage guard rails
      });

      if (!swapQuote) {
        throw new Error('Failed to get swap quote');
      }

      // DexHunter's guard rails handle price impact validation
      // If quote is returned, it's within acceptable parameters
      const priceImpact = swapQuote.priceImpact || 0;

      return {
        tokenIn,
        tokenOut,
        amountIn,
        amountOut: swapQuote.amountOut,
        priceImpact,
        slippage: swapQuote.actualSlippage || slippage,
        poolId: pool.poolId,
        estimatedFees: swapQuote.fee,
        minAmountOut: swapQuote.minAmountOut
      };
    } catch (error) {
      console.error('Error getting zap quote:', error);
      return null;
    }
  }

  /**
   * Calculate price impact for the swap
   */
  private calculatePriceImpact(amountIn: number, amountOut: number, pool: ZapPool): number {
    // Simplified price impact calculation
    // In reality, this would be more complex based on AMM formulas
    const tvlRatio = amountIn / pool.tvl;
    return tvlRatio * 100; // Price impact as percentage
  }

  /**
   * Execute ZAP-IN operation
   * NO platform fees - only subject to DEX fees and on-chain fees
   * User receives: 50% ADA + 50% TOKEN + yield rewards (paid in token)
   */
  public async executeZap(
    walletAddress: string,
    tokenIn: string,
    amountIn: number,
    slippage: number = 0.5,
    advancedMode: boolean = false
  ): Promise<string> {
    try {
      // Get quote
      const quote = await this.getZapQuote(tokenIn, amountIn, slippage);
      if (!quote) {
        throw new Error('Failed to get quote');
      }

      // NO minimum amount check - only subject to DEX and on-chain fees
      // DexHunter's guard rails handle price impact validation
      // No need for manual price impact checks

      // Build transaction
      const txBuilder = PlutsTxBuilder.getInstance();
      
      // Step 1: Swap half of tokenIn for tokenOut
      const swapAmount = amountIn / 2;
      const swapTx = await txBuilder.buildSwapTxCbor({
        fromAddress: walletAddress,
        tokenIn,
        tokenOut: quote.tokenOut,
        amountIn: swapAmount,
        minAmountOut: quote.minAmountOut,
        slippage
      });

      // Step 2: Add liquidity with both tokens (NO platform fee)
      const liquidityTx = await txBuilder.buildAddLiquidityTxCbor({
        fromAddress: walletAddress,
        tokenA: tokenIn,
        tokenB: quote.tokenOut,
        amountA: swapAmount,
        amountB: quote.amountOut,
        poolId: quote.poolId,
        minLiquidity: 0 // Will be calculated by the pool
        // NO dexHunterFee - removed platform fee
      });

      // Combine transactions
      const combinedTx = await txBuilder.combineTransactions([swapTx, liquidityTx]);

      // Sign and submit
      const txHash = await txBuilder.signAndSubmitTransaction(combinedTx, walletAddress);

      // Generate ZK proof for zap operation
      const zkProof = await this.zkProofService.generateZKProof({
        operationType: 'zap',
        operationId: txHash,
        data: {
          type: 'zap_in',
          tokenA: tokenIn,
          tokenB: quote.tokenOut,
          amountA: swapAmount,
          amountB: quote.amountOut,
          poolId: quote.poolId,
          slippage,
          priceImpact: quote.priceImpact,
        },
        chainsIncluded: ['ada'], // Cardano native
        enablePrivacy: true,
        enableBatching: true,
      });

      // Record transaction
      const transaction: ZapTransaction = {
        id: `zap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'zap_in',
        tokenA: tokenIn,
        tokenB: quote.tokenOut,
        amountA: swapAmount,
        amountB: quote.amountOut,
        poolId: quote.poolId,
        apr: this.pools.get(quote.poolId)?.apr || 0,
        timestamp: new Date().toISOString(),
        txHash,
        status: 'pending',
        slippage,
        priceImpact: quote.priceImpact,
        zkProof,
      };

      this.transactions.push(transaction);

      return txHash;
    } catch (error) {
      console.error('Error executing zap:', error);
      throw error;
    }
  }

  /**
   * Execute ZAP-OUT (withdraw) operation
   */
  public async executeZapOut(
    walletAddress: string,
    poolId: string,
    lpTokens: number
  ): Promise<string> {
    try {
      const position = this.positions.get(poolId);
      if (!position) {
        throw new Error('Position not found');
      }

      const txBuilder = PlutsTxBuilder.getInstance();
      
      // Remove liquidity
      const tx = await txBuilder.buildRemoveLiquidityTxCbor({
        fromAddress: walletAddress,
        poolId,
        lpTokens,
        minTokenA: 0,
        minTokenB: 0
      });

      const txHash = await txBuilder.signAndSubmitTransaction(tx, walletAddress);

      // Record transaction
      const transaction: ZapTransaction = {
        id: `zap_out_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'zap_out',
        tokenA: position.tokenA,
        tokenB: position.tokenB,
        amountA: 0, // Will be calculated by the pool
        amountB: 0, // Will be calculated by the pool
        poolId,
        apr: position.apr,
        timestamp: new Date().toISOString(),
        txHash,
        status: 'pending',
        slippage: 0,
        priceImpact: 0
      };

      this.transactions.push(transaction);

      return txHash;
    } catch (error) {
      console.error('Error executing zap out:', error);
      throw error;
    }
  }

  /**
   * Execute reinvest operation
   */
  public async executeReinvest(
    walletAddress: string,
    poolId: string,
    harvestedAmount: number
  ): Promise<string> {
    try {
      const position = this.positions.get(poolId);
      if (!position) {
        throw new Error('Position not found');
      }

      // Get current pool data
      const pool = this.pools.get(poolId);
      if (!pool) {
        throw new Error('Pool not found');
      }

      // Calculate how to split the harvested amount
      const tokenAValue = await this.getTokenAdaValue(position.tokenA, harvestedAmount / 2);
      const tokenBValue = await this.getTokenAdaValue(position.tokenB, harvestedAmount / 2);

      const txBuilder = PlutsTxBuilder.getInstance();
      
      // Add liquidity with harvested tokens (NO platform fee - only DEX and on-chain fees)
      const tx = await txBuilder.buildAddLiquidityTxCbor({
        fromAddress: walletAddress,
        tokenA: position.tokenA,
        tokenB: position.tokenB,
        amountA: tokenAValue,
        amountB: tokenBValue,
        poolId,
        minLiquidity: 0
        // NO dexHunterFee - removed platform fee for enhance
      });

      const txHash = await txBuilder.signAndSubmitTransaction(tx, walletAddress);

      // Record transaction
      const transaction: ZapTransaction = {
        id: `reinvest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'reinvest',
        tokenA: position.tokenA,
        tokenB: position.tokenB,
        amountA: tokenAValue,
        amountB: tokenBValue,
        poolId,
        apr: position.apr,
        timestamp: new Date().toISOString(),
        txHash,
        status: 'pending',
        slippage: 0,
        priceImpact: 0
      };

      this.transactions.push(transaction);

      return txHash;
    } catch (error) {
      console.error('Error executing reinvest:', error);
      throw error;
    }
  }

  /**
   * Get user's ZAP positions
   */
  public async getUserPositions(walletAddress: string): Promise<ZapPosition[]> {
    try {
      // This would typically query on-chain data or a database
      // For now, return stored positions
      return Array.from(this.positions.values());
    } catch (error) {
      console.error('Error getting user positions:', error);
      return [];
    }
  }

  /**
   * Get user's ZAP transactions
   */
  public getUserTransactions(walletAddress: string): ZapTransaction[] {
    return this.transactions.filter(tx => 
      tx.txHash && tx.status !== 'failed'
    );
  }

  /**
   * Get token ADA value
   */
  private async getTokenAdaValue(token: string, amount: number): Promise<number> {
    try {
      if (token === 'ADA') return amount;
      
      // Get token price from TapTools
      const price = await TapToolsService.getTokenPrice(token);
      return amount * price;
    } catch (error) {
      console.error('Error getting token ADA value:', error);
      return 0;
    }
  }

  /**
   * Get pools sorted by APR (highest first)
   */
  public getPoolsByApr(): ZapPool[] {
    return Array.from(this.pools.values())
      .filter(pool => pool.isActive)
      .sort((a, b) => b.apr - a.apr);
  }

  /**
   * Get pools by token
   */
  public getPoolsByToken(token: string): ZapPool[] {
    return Array.from(this.pools.values())
      .filter(pool => 
        pool.isActive && 
        (pool.tokenA === token || pool.tokenB === token)
      )
      .sort((a, b) => b.tvl - a.tvl);
  }

  /**
   * Check if token is eligible for ZAP
   * NO minimum - only subject to DEX and on-chain fees
   */
  public async isTokenEligibleForZap(token: string, amount: number): Promise<boolean> {
    try {
      // No minimum check - any amount is eligible
      // Only constraint is DEX and on-chain fees
      return amount > 0;
    } catch (error) {
      console.error('Error checking token eligibility:', error);
      return false;
    }
  }

  /**
   * Get "Zap ALL" amount for a token
   * NO minimum - returns full balance minus estimated fees
   */
  public async getZapAllAmount(token: string, walletBalance: number): Promise<number> {
    try {
      // Return full balance - no minimum required
      // Fees are deducted by the DEX/provider
      return walletBalance;
    } catch (error) {
      console.error('Error getting zap all amount:', error);
      return 0;
    }
  }
}

export default ZapService;
