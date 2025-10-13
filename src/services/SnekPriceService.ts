import TapToolsService from './TapToolsService';
import CoinbasePriceService from './CoinbasePriceService';

interface SnekPriceData {
  snekToUsd: number;
  usdToSnek: number;
  lastUpdated: string;
  source: string;
}

class SnekPriceService {
  private static instance: SnekPriceService;
  private tapToolsService = TapToolsService.getInstance();
  private coinbaseService = CoinbasePriceService.getInstance();
  private priceCache: SnekPriceData | null = null;
  private cacheExpiry: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  private constructor() {}

  public static getInstance(): SnekPriceService {
    if (!SnekPriceService.instance) {
      SnekPriceService.instance = new SnekPriceService();
    }
    return SnekPriceService.instance;
  }

  /**
   * Get current SNEK to USD exchange rate
   */
  public async getSnekToUsdRate(): Promise<number> {
    try {
      // Check cache first
      if (this.priceCache && Date.now() < this.cacheExpiry) {
        return this.priceCache.snekToUsd;
      }

      // Try Coinbase first, fallback to TapTools
      let snekPrice: number;
      let source: string;
      
      try {
        const coinbasePrice = await this.coinbaseService.getTokenPrice('SNEK');
        snekPrice = coinbasePrice.price;
        source = 'coinbase';
      } catch (error) {
        console.log('Coinbase SNEK price failed, falling back to TapTools');
        snekPrice = await this.tapToolsService.getSnekPrice();
        source = 'taptools';
      }

      // Cache the result
      this.priceCache = {
        snekToUsd: snekPrice,
        usdToSnek: 1 / snekPrice,
        lastUpdated: new Date().toISOString(),
        source: source
      };
      this.cacheExpiry = Date.now() + this.CACHE_DURATION;

      return snekPrice;
    } catch (error) {
      console.error('Error fetching SNEK price:', error);
      
      // Fallback to cached price or default
      if (this.priceCache) {
        return this.priceCache.snekToUsd;
      }
      
      // Default fallback rate
      return 0.00085;
    }
  }

  /**
   * Get current USD to SNEK exchange rate
   */
  public async getUsdToSnekRate(): Promise<number> {
    const snekToUsd = await this.getSnekToUsdRate();
    return 1 / snekToUsd;
  }

  /**
   * Calculate SNEK amount for a given USD price
   */
  public async calculateSnekAmount(usdAmount: number): Promise<number> {
    const usdToSnek = await this.getUsdToSnekRate();
    return usdAmount * usdToSnek;
  }

  /**
   * Calculate USD amount for a given SNEK amount
   */
  public async calculateUsdAmount(snekAmount: number): Promise<number> {
    const snekToUsd = await this.getSnekToUsdRate();
    return snekAmount * snekToUsd;
  }

  /**
   * Get comprehensive SNEK data from TapTools
   */
  public async getSnekData(): Promise<{
    price: number;
    priceChange24h: number;
    marketCap: number;
    volume24h: number;
    lastUpdated: string;
  }> {
    try {
      return await this.tapToolsService.getSnekData();
    } catch (error) {
      console.error('Error fetching SNEK data:', error);
      // Return fallback data
      return {
        price: 0.00085,
        priceChange24h: 0,
        marketCap: 120000000,
        volume24h: 1000000,
        lastUpdated: new Date().toISOString(),
      };
    }
  }

  /**
   * Get cached price data
   */
  public getCachedPriceData(): SnekPriceData | null {
    return this.priceCache;
  }

  /**
   * Force refresh price data
   */
  public async refreshPrice(): Promise<SnekPriceData> {
    this.cacheExpiry = 0; // Force refresh
    const rate = await this.getSnekToUsdRate();
    return this.priceCache!;
  }
}

export default SnekPriceService;
