interface AdaPriceData {
  adaToGbp: number;
  gbpToAda: number;
  lastUpdated: string;
  source: string;
}

class AdaPriceService {
  private static instance: AdaPriceService;
  private priceCache: AdaPriceData | null = null;
  private cacheExpiry: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  private constructor() {}

  public static getInstance(): AdaPriceService {
    if (!AdaPriceService.instance) {
      AdaPriceService.instance = new AdaPriceService();
    }
    return AdaPriceService.instance;
  }

  /**
   * Get current ADA to GBP exchange rate
   */
  public async getAdaToGbpRate(): Promise<number> {
    try {
      // Check cache first
      if (this.priceCache && Date.now() < this.cacheExpiry) {
        return this.priceCache.adaToGbp;
      }

      // Fetch from multiple sources for reliability
      const pricePromises = [
        this.fetchFromCoinGecko(),
        this.fetchFromCoinCap(),
        this.fetchFromCryptoCompare()
      ];

      const results = await Promise.allSettled(pricePromises);
      const successfulResults = results
        .filter((result): result is PromiseFulfilledResult<number> => 
          result.status === 'fulfilled' && typeof result.value === 'number')
        .map(result => result.value);

      if (successfulResults.length === 0) {
        throw new Error('All price sources failed');
      }

      // Use average of successful results
      const averageRate = successfulResults.reduce((sum, rate) => sum + rate, 0) / successfulResults.length;

      // Cache the result
      this.priceCache = {
        adaToGbp: averageRate,
        gbpToAda: 1 / averageRate,
        lastUpdated: new Date().toISOString(),
        source: 'multiple'
      };
      this.cacheExpiry = Date.now() + this.CACHE_DURATION;

      return averageRate;
    } catch (error) {
      console.error('Error fetching ADA price:', error);
      
      // Fallback to cached price or default
      if (this.priceCache) {
        return this.priceCache.adaToGbp;
      }
      
      // Default fallback rate (example: £0.40 per ADA)
      return 0.40;
    }
  }

  /**
   * Get current GBP to ADA exchange rate
   */
  public async getGbpToAdaRate(): Promise<number> {
    const adaToGbp = await this.getAdaToGbpRate();
    return 1 / adaToGbp;
  }

  /**
   * Calculate ADA amount for a given GBP price
   */
  public async calculateAdaAmount(gbpAmount: number): Promise<number> {
    const gbpToAda = await this.getGbpToAdaRate();
    return gbpAmount * gbpToAda;
  }

  /**
   * Calculate GBP amount for a given ADA amount
   */
  public async calculateGbpAmount(adaAmount: number): Promise<number> {
    const adaToGbp = await this.getAdaToGbpRate();
    return adaAmount * adaToGbp;
  }

  /**
   * Fetch price from CoinGecko API
   */
  private async fetchFromCoinGecko(): Promise<number> {
    try {
      const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=cardano&vs_currencies=gbp');
      const data = await response.json();
      return data.cardano.gbp;
    } catch (error) {
      console.error('CoinGecko API error:', error);
      throw error;
    }
  }

  /**
   * Fetch price from CoinCap API
   */
  private async fetchFromCoinCap(): Promise<number> {
    try {
      const response = await fetch('https://api.coincap.io/v2/assets/cardano');
      const data = await response.json();
      const usdPrice = parseFloat(data.data.priceUsd);
      
      // Convert USD to GBP (simplified - in production, use real USD/GBP rate)
      const usdToGbp = 0.79; // Example rate
      return usdPrice * usdToGbp;
    } catch (error) {
      console.error('CoinCap API error:', error);
      throw error;
    }
  }

  /**
   * Fetch price from CryptoCompare API
   */
  private async fetchFromCryptoCompare(): Promise<number> {
    try {
      const response = await fetch('https://min-api.cryptocompare.com/data/price?fsym=ADA&tsyms=GBP');
      const data = await response.json();
      return data.GBP;
    } catch (error) {
      console.error('CryptoCompare API error:', error);
      throw error;
    }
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
