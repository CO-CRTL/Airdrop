import { client } from '../aws-config';
import type { Schema } from '../../amplify/data/resource';

export interface DispenserToken {
  id: string;
  name: string;
  symbol: string;
  amount: number;
  adaValue: number;
  percentage: number;
  change24h: number;
  change7d: number;
  change1m: number;
  totalDispensed: number;
  lastDispensed: Date;
  tokenImage?: string;
}

export interface TopDispenserTokens {
  tokens: DispenserToken[];
  timePeriod: string;
  lastUpdated: Date;
  totalTokensDispensed: number;
}

export type TimePeriod = '1D' | '7D' | '1M' | 'ALL';

class DispenserTokensService {
  private static instance: DispenserTokensService;
  private cachedTokens: Map<TimePeriod, TopDispenserTokens> = new Map();
  private lastFetchTime: Map<TimePeriod, number> = new Map();
  private readonly CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

  private constructor() {}

  public static getInstance(): DispenserTokensService {
    if (!DispenserTokensService.instance) {
      DispenserTokensService.instance = new DispenserTokensService();
    }
    return DispenserTokensService.instance;
  }

  /**
   * Get top dispenser tokens for a specific time period (Pure Donation System - 0% Platform Fees)
   */
  public async getTopDispenserTokens(timePeriod: TimePeriod): Promise<TopDispenserTokens> {
    const now = Date.now();
    const lastFetch = this.lastFetchTime.get(timePeriod) || 0;
    
    // Return cached data if still valid
    if (this.cachedTokens.has(timePeriod) && (now - lastFetch) < this.CACHE_DURATION) {
      return this.cachedTokens.get(timePeriod)!;
    }

    try {
      const tokens = await this.fetchTopDispenserTokens(timePeriod);
      this.cachedTokens.set(timePeriod, tokens);
      this.lastFetchTime.set(timePeriod, now);
      return tokens;
    } catch (error) {
      console.error('Error fetching top dispenser tokens:', error);
      // Return cached data if available, otherwise return empty data
      return this.cachedTokens.get(timePeriod) || this.getEmptyTokens(timePeriod);
    }
  }

  /**
   * Fetch top dispenser tokens from database
   */
  private async fetchTopDispenserTokens(timePeriod: TimePeriod): Promise<TopDispenserTokens> {
    const dateFilter = this.getDateFilter(timePeriod);
    
    try {
      // Try authenticated model first
      const { data: settlements } = await client.models.DailySettlement.list({
        filter: dateFilter
      });

      const totalTokensDispensed = settlements.reduce((sum, settlement) => 
        sum + (settlement.totalCOEarned || 0), 0
      );

      const mockTokens = this.generateMockTokens(timePeriod, totalTokensDispensed);

      return {
        tokens: mockTokens,
        timePeriod,
        lastUpdated: new Date(),
        totalTokensDispensed
      };
    } catch (error) {
      // Fallback unauth: use Blockfrost popular assets as a stand-in IF configured
      try {
        const BlockfrostService = require('./BlockfrostService').default;
        const bf = BlockfrostService.getInstance ? BlockfrostService.getInstance() : BlockfrostService;
        const hasKey = !!((globalThis as any)?.BLOCKFROST_API_KEY || (globalThis as any)?.ENV?.BLOCKFROST_API_KEY || (typeof process !== 'undefined' && (process as any).env?.BLOCKFROST_API_KEY));
        if (!hasKey) {
          return this.getEmptyTokens(timePeriod);
        }
        const assets = await bf.getTopDispensedTokens(10);
        const tokens = assets.map((a: any, idx: number) => ({
          id: a.unit || String(idx),
          name: a.metadata?.name || a.name || 'Token',
          symbol: a.metadata?.ticker || '',
          amount: Number(a.quantity || 0),
          adaValue: 0,
          percentage: 0,
          change24h: 0,
          change7d: 0,
          change1m: 0,
          totalDispensed: Number(a.quantity || 0),
          lastDispensed: new Date(),
          tokenImage: undefined,
        }));
        return {
          tokens,
          timePeriod,
          lastUpdated: new Date(),
          totalTokensDispensed: tokens.reduce((sum, t) => sum + (t.totalDispensed || 0), 0)
        };
      } catch (fallbackErr) {
        console.error('Dispenser fallback failed:', fallbackErr);
        return this.getEmptyTokens(timePeriod);
      }
    }
  }

  /**
   * Generate mock tokens for demonstration
   * In production, this would fetch from actual dispenser data
   */
  private generateMockTokens(timePeriod: TimePeriod, totalDispensed: number): DispenserToken[] {
    const baseTokens = [
      {
        id: '1',
        name: 'Cardano',
        symbol: 'ADA',
        amount: 0,
        adaValue: 0,
        percentage: 0,
        change24h: 0,
        change7d: 0,
        change1m: 0,
        totalDispensed: 0,
        lastDispensed: new Date(),
        tokenImage: 'https://cryptologos.cc/logos/cardano-ada-logo.png'
      },
      {
        id: '2',
        name: 'Snek',
        symbol: 'SNEK',
        amount: 0,
        adaValue: 0,
        percentage: 0,
        change24h: 0,
        change7d: 0,
        change1m: 0,
        totalDispensed: 0,
        lastDispensed: new Date(),
        tokenImage: 'https://snek.io/logo.png'
      },
      {
        id: '3',
        name: 'CO Token',
        symbol: 'CO',
        amount: 0,
        adaValue: 0,
        percentage: 0,
        change24h: 0,
        change7d: 0,
        change1m: 0,
        totalDispensed: 0,
        lastDispensed: new Date(),
        tokenImage: 'https://co-app.com/logo.png'
      },
      {
        id: '4',
        name: 'Hosky',
        symbol: 'HOSKY',
        amount: 0,
        adaValue: 0,
        percentage: 0,
        change24h: 0,
        change7d: 0,
        change1m: 0,
        totalDispensed: 0,
        lastDispensed: new Date(),
        tokenImage: 'https://hosky.io/logo.png'
      },
      {
        id: '5',
        name: 'MinSwap',
        symbol: 'MIN',
        amount: 0,
        adaValue: 0,
        percentage: 0,
        change24h: 0,
        change7d: 0,
        change1m: 0,
        totalDispensed: 0,
        lastDispensed: new Date(),
        tokenImage: 'https://minswap.org/logo.png'
      }
    ];

    // Calculate mock amounts based on time period and total dispensed
    const timeMultiplier = this.getTimeMultiplier(timePeriod);
    const totalAmount = totalDispensed * timeMultiplier;

    return baseTokens.map((token, index) => {
      const amount = Math.floor(totalAmount * (0.3 - index * 0.05)); // Decreasing amounts
      const percentage = totalAmount > 0 ? (amount / totalAmount) * 100 : 0;
      
      // Calculate ADA value based on token type and amount
      let adaValue = 0;
      if (token.symbol === 'ADA') {
        adaValue = amount; // ADA amount = ADA value
      } else if (token.symbol === 'SNEK') {
        adaValue = amount * 0.0001; // SNEK to ADA conversion (example rate)
      } else if (token.symbol === 'CO') {
        adaValue = amount * 0.001; // CO to ADA conversion (example rate)
      } else {
        adaValue = amount * 0.00001; // Other tokens to ADA conversion (example rate)
      }
      
      return {
        ...token,
        amount,
        adaValue,
        percentage,
        change24h: this.generateRandomChange(),
        change7d: this.generateRandomChange(),
        change1m: this.generateRandomChange(),
        totalDispensed: amount,
        lastDispensed: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000)
      };
    }).sort((a, b) => b.adaValue - a.adaValue);
  }

  /**
   * Get time multiplier for different periods
   */
  private getTimeMultiplier(timePeriod: TimePeriod): number {
    switch (timePeriod) {
      case '1D': return 0.1;
      case '7D': return 0.5;
      case '1M': return 1.0;
      case 'ALL': return 2.0;
      default: return 0.1;
    }
  }

  /**
   * Generate random percentage change
   */
  private generateRandomChange(): number {
    return Math.random() * 20 - 10; // -10% to +10%
  }

  /**
   * Get date filter for time period
   */
  private getDateFilter(timePeriod: TimePeriod): any {
    const now = new Date();
    let startDate: Date;

    switch (timePeriod) {
      case '1D':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7D':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '1M':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'ALL':
        return {}; // No date filter for all time
      default:
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    return {
      date: {
        gte: startDate.toISOString().split('T')[0]
      }
    };
  }

  /**
   * Get empty tokens for error cases
   */
  private getEmptyTokens(timePeriod: TimePeriod): TopDispenserTokens {
    return {
      tokens: [],
      timePeriod,
      lastUpdated: new Date(),
      totalTokensDispensed: 0
    };
  }

  /**
   * Clear cache for a specific time period
   */
  public clearCache(timePeriod?: TimePeriod): void {
    if (timePeriod) {
      this.cachedTokens.delete(timePeriod);
      this.lastFetchTime.delete(timePeriod);
    } else {
      this.cachedTokens.clear();
      this.lastFetchTime.clear();
    }
  }

  /**
   * Force refresh tokens for a specific time period
   */
  public async refreshTokens(timePeriod: TimePeriod): Promise<TopDispenserTokens> {
    this.clearCache(timePeriod);
    return await this.getTopDispenserTokens(timePeriod);
  }
}

export default DispenserTokensService.getInstance();
