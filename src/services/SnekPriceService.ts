interface SnekPriceData {
  snekToGbp: number;
  gbpToSnek: number;
  lastUpdated: string;
  source: string;
}

class SnekPriceService {
  private static instance: SnekPriceService;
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
   * Get current SNEK to GBP exchange rate
   */
  public async getSnekToGbpRate(): Promise<number> {
    try {
      // Check cache first
      if (this.priceCache && Date.now() < this.cacheExpiry) {
        return this.priceCache.snekToGbp;
      }

      // Fetch from CoinGecko (SNEK is listed there)
      const snekPrice = await this.fetchFromCoinGecko();

      // Cache the result
      this.priceCache = {
        snekToGbp: snekPrice,
        gbpToSnek: 1 / snekPrice,
        lastUpdated: new Date().toISOString(),
        source: 'coingecko'
      };
      this.cacheExpiry = Date.now() + this.CACHE_DURATION;

      return snekPrice;
    } catch (error) {
      console.error('Error fetching SNEK price:', error);
      
      // Fallback to cached price or default
      if (this.priceCache) {
        return this.priceCache.snekToGbp;
      }
      
      // Default fallback rate (example: £0.0001 per SNEK)
      return 0.0001;
    }
  }

  /**
   * Get current GBP to SNEK exchange rate
   */
  public async getGbpToSnekRate(): Promise<number> {
    const snekToGbp = await this.getSnekToGbpRate();
    return 1 / snekToGbp;
  }

  /**
   * Calculate SNEK amount for a given GBP price
   */
  public async calculateSnekAmount(gbpAmount: number): Promise<number> {
    const gbpToSnek = await this.getGbpToSnekRate();
    return gbpAmount * gbpToSnek;
  }

  /**
   * Calculate GBP amount for a given SNEK amount
   */
  public async calculateGbpAmount(snekAmount: number): Promise<number> {
    const snekToGbp = await this.getSnekToGbpRate();
    return snekAmount * snekToGbp;
  }

  /**
   * Fetch price from CoinGecko API
   */
  private async fetchFromCoinGecko(): Promise<number> {
    try {
      const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=snek&vs_currencies=gbp');
      const data = await response.json();
      return data.snek.gbp;
    } catch (error) {
      console.error('CoinGecko SNEK API error:', error);
      throw error;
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
    const rate = await this.getSnekToGbpRate();
    return this.priceCache!;
  }
}

export default SnekPriceService;
