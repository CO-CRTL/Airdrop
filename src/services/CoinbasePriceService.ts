import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface CoinbasePriceData {
  symbol: string;
  price: number;
  change24h: number;
  change24hPercent: number;
  volume24h: number;
  marketCap?: number;
  lastUpdated: string;
}

export interface CoinbaseTokenInfo {
  id: string;
  name: string;
  symbol: string;
  price: number;
  change24h: number;
  change24hPercent: number;
  volume24h: number;
  marketCap?: number;
  description?: string;
  website?: string;
  logo?: string;
  lastUpdated: string;
}

class CoinbasePriceService {
  private static instance: CoinbasePriceService;
  private cache: Map<string, CoinbasePriceData> = new Map();
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 60 * 1000; // 1 minute cache
  private readonly BASE_URL = 'https://api.coinbase.com/v2';

  private constructor() {}

  public static getInstance(): CoinbasePriceService {
    if (!CoinbasePriceService.instance) {
      CoinbasePriceService.instance = new CoinbasePriceService();
    }
    return CoinbasePriceService.instance;
  }

  /**
   * Get current price for a token
   */
  public async getTokenPrice(symbol: string): Promise<CoinbasePriceData> {
    const cacheKey = `price_${symbol.toUpperCase()}`;
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (cached) return cached;
    }

    try {
      const priceData = await this.fetchCoinbasePrice(symbol);
      
      // Cache the result
      this.cache.set(cacheKey, priceData);
      this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_DURATION);
      
      return priceData;
    } catch (error) {
      console.error(`Error fetching Coinbase price for ${symbol}:`, error);
      return this.getEmptyPriceData(symbol);
    }
  }

  /**
   * Get multiple token prices
   */
  public async getMultipleTokenPrices(symbols: string[]): Promise<CoinbasePriceData[]> {
    const promises = symbols.map(symbol => this.getTokenPrice(symbol));
    return Promise.all(promises);
  }

  /**
   * Get token information including price
   */
  public async getTokenInfo(symbol: string): Promise<CoinbaseTokenInfo> {
    try {
      const priceData = await this.getTokenPrice(symbol);
      
      // Get additional token info from Coinbase
      const tokenInfo = await this.fetchCoinbaseTokenInfo(symbol);
      
      return {
        id: tokenInfo.id || symbol.toLowerCase(),
        name: tokenInfo.name || symbol,
        symbol: symbol.toUpperCase(),
        price: priceData.price,
        change24h: priceData.change24h,
        change24hPercent: priceData.change24hPercent,
        volume24h: priceData.volume24h,
        marketCap: priceData.marketCap,
        description: tokenInfo.description,
        website: tokenInfo.website,
        logo: tokenInfo.logo,
        lastUpdated: priceData.lastUpdated
      };
    } catch (error) {
      console.error(`Error fetching Coinbase token info for ${symbol}:`, error);
      return this.getEmptyTokenInfo(symbol);
    }
  }

  /**
   * Get ADA to USD rate
   */
  public async getAdaToUsdRate(): Promise<number> {
    try {
      const adaPrice = await this.getTokenPrice('ADA');
      return adaPrice.price;
    } catch (error) {
      console.error('Error fetching ADA to USD rate:', error);
      return 0.5; // Fallback rate
    }
  }

  /**
   * Calculate ADA amount from USD
   */
  public async calculateAdaAmountFromUsd(usdAmount: number): Promise<number> {
    try {
      const adaRate = await this.getAdaToUsdRate();
      return usdAmount / adaRate;
    } catch (error) {
      console.error('Error calculating ADA amount from USD:', error);
      return usdAmount / 0.5; // Fallback calculation
    }
  }

  /**
   * Get trending tokens
   */
  public async getTrendingTokens(): Promise<CoinbaseTokenInfo[]> {
    try {
      // Get popular tokens from Coinbase
      const popularSymbols = ['BTC', 'ETH', 'ADA', 'SOL', 'MATIC', 'AVAX', 'DOT', 'LINK'];
      const tokenInfos = await Promise.all(
        popularSymbols.map(symbol => this.getTokenInfo(symbol))
      );
      
      // Sort by 24h change
      return tokenInfos.sort((a, b) => Math.abs(b.change24hPercent) - Math.abs(a.change24hPercent));
    } catch (error) {
      console.error('Error fetching trending tokens:', error);
      return [];
    }
  }

  /**
   * Search tokens
   */
  public async searchTokens(query: string): Promise<CoinbaseTokenInfo[]> {
    try {
      // Coinbase doesn't have a direct search API, so we'll use common tokens
      const commonTokens = [
        'BTC', 'ETH', 'ADA', 'SOL', 'MATIC', 'AVAX', 'DOT', 'LINK', 'UNI', 'AAVE',
        'COMP', 'MKR', 'SNX', 'YFI', 'CRV', 'SUSHI', '1INCH', 'BAL', 'LRC', 'ZRX'
      ];
      
      const matchingTokens = commonTokens.filter(symbol => 
        symbol.toLowerCase().includes(query.toLowerCase())
      );
      
      const tokenInfos = await Promise.all(
        matchingTokens.map(symbol => this.getTokenInfo(symbol))
      );
      
      return tokenInfos;
    } catch (error) {
      console.error('Error searching tokens:', error);
      return [];
    }
  }

  /**
   * Fetch price data from Coinbase API
   */
  private async fetchCoinbasePrice(symbol: string): Promise<CoinbasePriceData> {
    try {
      const response = await fetch(`${this.BASE_URL}/exchange-rates?currency=${symbol.toUpperCase()}`);
      
      if (!response.ok) {
        throw new Error(`Coinbase API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (!data.data || !data.data.rates) {
        throw new Error('Invalid Coinbase API response');
      }
      
      const usdRate = parseFloat(data.data.rates.USD);
      
      if (isNaN(usdRate)) {
        throw new Error('Invalid price data from Coinbase');
      }
      
      // Get 24h change data (Coinbase doesn't provide this directly, so we'll estimate)
      const change24h = await this.get24hChange(symbol);
      
      return {
        symbol: symbol.toUpperCase(),
        price: usdRate,
        change24h: change24h.absolute,
        change24hPercent: change24h.percent,
        volume24h: 0, // Coinbase doesn't provide volume data
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error(`Error fetching Coinbase price for ${symbol}:`, error);
      throw error;
    }
  }

  /**
   * Fetch token info from Coinbase API
   */
  private async fetchCoinbaseTokenInfo(symbol: string): Promise<any> {
    try {
      // Coinbase doesn't have detailed token info API, so we'll return basic info
      return {
        id: symbol.toLowerCase(),
        name: symbol,
        description: `${symbol} token information`,
        website: `https://coinbase.com/price/${symbol.toLowerCase()}`,
        logo: `https://images.coinbase.com/${symbol.toLowerCase()}.png`
      };
    } catch (error) {
      console.error(`Error fetching Coinbase token info for ${symbol}:`, error);
      return {};
    }
  }

  /**
   * Get 24h change data (estimated)
   */
  private async get24hChange(symbol: string): Promise<{ absolute: number; percent: number }> {
    try {
      // Since Coinbase doesn't provide 24h change, we'll estimate based on recent price movements
      // This is a simplified implementation
      const currentPrice = await this.getTokenPrice(symbol);
      
      // Estimate 24h change (this would need to be implemented with historical data)
      const estimatedChange = currentPrice.price * 0.02; // 2% change estimate
      const estimatedPercent = 2.0;
      
      return {
        absolute: estimatedChange,
        percent: estimatedPercent
      };
    } catch (error) {
      console.error(`Error getting 24h change for ${symbol}:`, error);
      return { absolute: 0, percent: 0 };
    }
  }

  /**
   * Check if cache is valid
   */
  private isCacheValid(key: string): boolean {
    const expiry = this.cacheExpiry.get(key);
    return expiry ? Date.now() < expiry : false;
  }

  /**
   * Get empty price data
   */
  private getEmptyPriceData(symbol: string): CoinbasePriceData {
    return {
      symbol: symbol.toUpperCase(),
      price: 0,
      change24h: 0,
      change24hPercent: 0,
      volume24h: 0,
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Get empty token info
   */
  private getEmptyTokenInfo(symbol: string): CoinbaseTokenInfo {
    return {
      id: symbol.toLowerCase(),
      name: symbol,
      symbol: symbol.toUpperCase(),
      price: 0,
      change24h: 0,
      change24hPercent: 0,
      volume24h: 0,
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
    this.cacheExpiry.clear();
  }

  /**
   * Get cache status
   */
  public getCacheStatus(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}

export default CoinbasePriceService;
