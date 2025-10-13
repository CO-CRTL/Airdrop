import CoinbasePriceService from './CoinbasePriceService';

interface AdaPriceData {
  adaToUsd: number;
  usdToAda: number;
  lastUpdated: string;
  source: string;
}

class AdaPriceService {
  private static instance: AdaPriceService;
  private priceCache: AdaPriceData | null = null;
  private cacheExpiry: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  private coinbaseService: CoinbasePriceService;

  private constructor() {
    this.coinbaseService = CoinbasePriceService.getInstance();
  }

  public static getInstance(): AdaPriceService {
    if (!AdaPriceService.instance) {
      AdaPriceService.instance = new AdaPriceService();
    }
    return AdaPriceService.instance;
  }

  /**
   * Get current ADA to USD exchange rate
   */
  public async getAdaToUsdRate(): Promise<number> {
    try {
      // Check cache first
      if (this.priceCache && Date.now() < this.cacheExpiry) {
        return this.priceCache.adaToUsd;
      }

      // Fetch from Coinbase API
      const adaPrice = await this.coinbaseService.getTokenPrice('ADA');
      
      // Cache the result
      this.priceCache = {
        adaToUsd: adaPrice.price,
        usdToAda: 1 / adaPrice.price,
        lastUpdated: adaPrice.lastUpdated,
        source: 'coinbase'
      };
      this.cacheExpiry = Date.now() + this.CACHE_DURATION;

      return adaPrice.price;
    } catch (error) {
      console.error('Error fetching ADA price from Coinbase:', error);
      
      // Fallback to cached price or default
      if (this.priceCache) {
        return this.priceCache.adaToUsd;
      }
      
      // Default fallback rate (example: $0.50 per ADA)
      return 0.50;
    }
  }

  /**
   * Get current USD to ADA exchange rate
   */
  public async getUsdToAdaRate(): Promise<number> {
    const adaToUsd = await this.getAdaToUsdRate();
    return 1 / adaToUsd;
  }

  /**
   * Calculate ADA amount for a given USD price
   */
  public async calculateAdaAmountFromUsd(usdAmount: number): Promise<number> {
    const usdToAda = await this.getUsdToAdaRate();
    return usdAmount * usdToAda;
  }

  /**
   * Calculate USD amount for a given ADA amount
   */
  public async calculateUsdAmountFromAda(adaAmount: number): Promise<number> {
    const adaToUsd = await this.getAdaToUsdRate();
    return adaAmount * adaToUsd;
  }

  /**
   * Get current ADA to GBP exchange rate (legacy method for compatibility)
   */
  public async getAdaToGbpRate(): Promise<number> {
    // Convert USD to GBP using approximate rate (1 USD = 0.8 GBP)
    const adaToUsd = await this.getAdaToUsdRate();
    return adaToUsd * 0.8;
  }

  /**
   * Get current GBP to ADA exchange rate (legacy method for compatibility)
   */
  public async getGbpToAdaRate(): Promise<number> {
    const adaToGbp = await this.getAdaToGbpRate();
    return 1 / adaToGbp;
  }

  /**
   * Calculate ADA amount for a given GBP price (legacy method for compatibility)
   */
  public async calculateAdaAmount(gbpAmount: number): Promise<number> {
    const gbpToAda = await this.getGbpToAdaRate();
    return gbpAmount * gbpToAda;
  }

  /**
   * Calculate GBP amount for a given ADA amount (legacy method for compatibility)
   */
  public async calculateGbpAmount(adaAmount: number): Promise<number> {
    const adaToGbp = await this.getAdaToGbpRate();
    return adaAmount * adaToGbp;
  }

  /**
   * Get cached price data
   */
  public getCachedPriceData(): AdaPriceData | null {
    return this.priceCache;
  }

  /**
   * Force refresh price data
   */
  public async refreshPrice(): Promise<AdaPriceData> {
    this.cacheExpiry = 0; // Force refresh
    const rate = await this.getAdaToGbpRate();
    return this.priceCache!;
  }
}

export default AdaPriceService;
