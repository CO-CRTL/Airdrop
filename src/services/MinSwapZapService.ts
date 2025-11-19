/**
 * MinSwapZapService - MinSwap ZAP operations (ZAP-IN, Enhance, ZAP-OUT)
 * Uses MinSwap API directly (free tier available)
 * Note: ZAP operations are MinSwap-specific features, not DEX aggregator functions
 */

export interface MinSwapZapPool {
  poolId: string;
  tokenA: string;
  tokenB: string;
  apr: number;
  tvl: number;
  volume24h: number;
  feeRate: number;
}

export interface MinSwapZapQuote {
  tokenIn: string;
  tokenOut: string;
  amountIn: number;
  amountOut: number;
  lpTokensOut: number;
  apr: number;
  priceImpact: number;
  slippage: number;
  minAmountOut: number;
  poolId: string;
}

export interface MinSwapZapTransaction {
  id: string;
  type: 'zap_in' | 'zap_out' | 'enhance';
  poolId: string;
  tokenA: string;
  tokenB: string;
  amountA: number;
  amountB: number;
  lpTokens: number;
  txHash: string;
  status: 'pending' | 'confirmed' | 'failed';
  timestamp: string;
}

class MinSwapZapService {
  private static instance: MinSwapZapService;
  private readonly baseUrl = 'https://api.minswap.org'; // MinSwap API base
  private readonly zapEndpoint = '/zap'; // MinSwap ZAP endpoint

  private constructor() {}

  public static getInstance(): MinSwapZapService {
    if (!MinSwapZapService.instance) {
      MinSwapZapService.instance = new MinSwapZapService();
    }
    return MinSwapZapService.instance;
  }

  /**
   * Get available ZAP pools from MinSwap
   */
  public async getZapPools(): Promise<MinSwapZapPool[]> {
    try {
      const response = await fetch(`${this.baseUrl}/pools/zap`, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`MinSwap API error: ${response.status}`);
      }

      const data = await response.json();
      
      return (data.pools || []).map((pool: any) => ({
        poolId: pool.pool_id || pool.id,
        tokenA: pool.token_a || pool.tokenA,
        tokenB: pool.token_b || pool.tokenB,
        apr: parseFloat(pool.apr || 0),
        tvl: parseFloat(pool.tvl || 0),
        volume24h: parseFloat(pool.volume_24h || 0),
        feeRate: parseFloat(pool.fee_rate || 0.003) // Default 0.3%
      }));
    } catch (error) {
      console.error('Error fetching MinSwap ZAP pools:', error);
      return [];
    }
  }

  /**
   * Get ZAP-IN quote
   * ZAP-IN: Swap half of tokenIn for tokenOut, then add liquidity to pool
   */
  public async getZapInQuote(
    tokenIn: string,
    amountIn: number,
    poolId?: string
  ): Promise<MinSwapZapQuote | null> {
    try {
      // If poolId not provided, find best pool for this token
      if (!poolId) {
        const pools = await this.getZapPools();
        const pool = pools.find(p => 
          p.tokenA === tokenIn || p.tokenB === tokenIn
        );
        if (!pool) {
          throw new Error('No ZAP pool found for this token');
        }
        poolId = pool.poolId;
      }

      const response = await fetch(`${this.baseUrl}${this.zapEndpoint}/quote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          action: 'zap_in',
          token_in: tokenIn,
          amount_in: amountIn.toString(),
          pool_id: poolId
        })
      });

      if (!response.ok) {
        throw new Error(`MinSwap ZAP quote error: ${response.status}`);
      }

      const data = await response.json();

      return {
        tokenIn: data.token_in || tokenIn,
        tokenOut: data.token_out || '',
        amountIn,
        amountOut: parseFloat(data.amount_out || 0),
        lpTokensOut: parseFloat(data.lp_tokens_out || 0),
        apr: parseFloat(data.apr || 0),
        priceImpact: parseFloat(data.price_impact || 0),
        slippage: parseFloat(data.slippage || 0.005), // Default 0.5%
        minAmountOut: parseFloat(data.min_amount_out || 0),
        poolId: data.pool_id || poolId
      };
    } catch (error) {
      console.error('Error getting ZAP-IN quote:', error);
      return null;
    }
  }

  /**
   * Execute ZAP-IN transaction
   */
  public async executeZapIn(
    walletAddress: string,
    tokenIn: string,
    amountIn: number,
    slippage: number = 0.5,
    poolId?: string
  ): Promise<string> {
    try {
      const quote = await this.getZapInQuote(tokenIn, amountIn, poolId);
      if (!quote) {
        throw new Error('Failed to get ZAP-IN quote');
      }

      const response = await fetch(`${this.baseUrl}${this.zapEndpoint}/zap-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          wallet_address: walletAddress,
          token_in: tokenIn,
          amount_in: amountIn.toString(),
          pool_id: quote.poolId,
          slippage: slippage.toString(),
          min_lp_tokens: quote.lpTokensOut.toString()
        })
      });

      if (!response.ok) {
        throw new Error(`MinSwap ZAP-IN error: ${response.status}`);
      }

      const data = await response.json();
      return data.tx_hash || data.txHash || '';
    } catch (error) {
      console.error('Error executing ZAP-IN:', error);
      throw error;
    }
  }

  /**
   * Execute ENHANCE (reinvest rewards into pool)
   */
  public async executeEnhance(
    walletAddress: string,
    poolId: string,
    harvestedAmount: number
  ): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}${this.zapEndpoint}/enhance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          wallet_address: walletAddress,
          pool_id: poolId,
          harvested_amount: harvestedAmount.toString()
        })
      });

      if (!response.ok) {
        throw new Error(`MinSwap Enhance error: ${response.status}`);
      }

      const data = await response.json();
      return data.tx_hash || data.txHash || '';
    } catch (error) {
      console.error('Error executing Enhance:', error);
      throw error;
    }
  }

  /**
   * Get ZAP-OUT quote
   * ZAP-OUT: Remove liquidity and convert to single token
   */
  public async getZapOutQuote(
    poolId: string,
    lpTokens: number,
    tokenOut: string // Token to receive after ZAP-OUT
  ): Promise<MinSwapZapQuote | null> {
    try {
      const response = await fetch(`${this.baseUrl}${this.zapEndpoint}/zap-out/quote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          pool_id: poolId,
          lp_tokens: lpTokens.toString(),
          token_out: tokenOut
        })
      });

      if (!response.ok) {
        throw new Error(`MinSwap ZAP-OUT quote error: ${response.status}`);
      }

      const data = await response.json();

      return {
        tokenIn: data.token_in || '',
        tokenOut,
        amountIn: lpTokens,
        amountOut: parseFloat(data.amount_out || 0),
        lpTokensOut: 0, // Removing all LP tokens
        apr: parseFloat(data.apr || 0),
        priceImpact: parseFloat(data.price_impact || 0),
        slippage: parseFloat(data.slippage || 0.005),
        minAmountOut: parseFloat(data.min_amount_out || 0),
        poolId
      };
    } catch (error) {
      console.error('Error getting ZAP-OUT quote:', error);
      return null;
    }
  }

  /**
   * Execute ZAP-OUT transaction
   */
  public async executeZapOut(
    walletAddress: string,
    poolId: string,
    lpTokens: number,
    tokenOut: string,
    slippage: number = 0.5
  ): Promise<string> {
    try {
      const quote = await this.getZapOutQuote(poolId, lpTokens, tokenOut);
      if (!quote) {
        throw new Error('Failed to get ZAP-OUT quote');
      }

      const response = await fetch(`${this.baseUrl}${this.zapEndpoint}/zap-out`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          wallet_address: walletAddress,
          pool_id: poolId,
          lp_tokens: lpTokens.toString(),
          token_out: tokenOut,
          slippage: slippage.toString(),
          min_amount_out: quote.minAmountOut.toString()
        })
      });

      if (!response.ok) {
        throw new Error(`MinSwap ZAP-OUT error: ${response.status}`);
      }

      const data = await response.json();
      return data.tx_hash || data.txHash || '';
    } catch (error) {
      console.error('Error executing ZAP-OUT:', error);
      throw error;
    }
  }

  /**
   * Get user's ZAP positions from MinSwap
   */
  public async getUserPositions(walletAddress: string): Promise<MinSwapZapPool[]> {
    try {
      const response = await fetch(`${this.baseUrl}/positions/${walletAddress}`, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`MinSwap positions error: ${response.status}`);
      }

      const data = await response.json();
      
      return (data.positions || []).map((pos: any) => ({
        poolId: pos.pool_id || pos.poolId,
        tokenA: pos.token_a || pos.tokenA,
        tokenB: pos.token_b || pos.tokenB,
        apr: parseFloat(pos.apr || 0),
        tvl: parseFloat(pos.tvl || 0),
        volume24h: parseFloat(pos.volume_24h || 0),
        feeRate: parseFloat(pos.fee_rate || 0.003)
      }));
    } catch (error) {
      console.error('Error fetching user positions:', error);
      return [];
    }
  }

  /**
   * Check if MinSwap ZAP is available for a token
   */
  public async isTokenEligibleForZap(token: string): Promise<boolean> {
    try {
      const pools = await this.getZapPools();
      return pools.some(pool => pool.tokenA === token || pool.tokenB === token);
    } catch (error) {
      console.error('Error checking ZAP eligibility:', error);
      return false;
    }
  }
}

export default MinSwapZapService;

