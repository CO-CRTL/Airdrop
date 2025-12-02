/**
 * Price Feed Service
 * 
 * Integrates with:
 * - Hyperliquid for coin prices
 * - Aster for coin prices
 * 
 * Provides real-time and historical price data for cryptocurrencies
 */

export interface PriceData {
  symbol: string;
  price: number;
  currency: string; // Usually USD
  change24h: number; // Percentage change
  volume24h?: number;
  marketCap?: number;
  high24h?: number;
  low24h?: number;
  timestamp: string;
  source: 'hyperliquid' | 'aster' | 'combined';
}

export interface PriceHistory {
  symbol: string;
  prices: Array<{
    price: number;
    timestamp: string;
  }>;
  timeframe: '1h' | '4h' | '1d' | '1w' | '1m';
}

export interface PriceFeedConfig {
  hyperliquidEnabled: boolean;
  asterEnabled: boolean;
  hyperliquidApiKey?: string;
  asterApiKey?: string;
  updateInterval?: number; // milliseconds
}

class PriceFeedService {
  private static instance: PriceFeedService;
  private config: PriceFeedConfig = {
    hyperliquidEnabled: false,
    asterEnabled: false,
  };
  private priceCache: Map<string, { data: PriceData; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 60000; // 1 minute

  private constructor() {}

  public static getInstance(): PriceFeedService {
    if (!PriceFeedService.instance) {
      PriceFeedService.instance = new PriceFeedService();
    }
    return PriceFeedService.instance;
  }

  /**
   * Configure price feed sources
   */
  configure(config: Partial<PriceFeedConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Enable Hyperliquid
   */
  enableHyperliquid(apiKey?: string): void {
    this.config.hyperliquidEnabled = true;
    if (apiKey) {
      this.config.hyperliquidApiKey = apiKey;
    }
  }

  /**
   * Enable Aster
   */
  enableAster(apiKey?: string): void {
    this.config.asterEnabled = true;
    if (apiKey) {
      this.config.asterApiKey = apiKey;
    }
  }

  /**
   * Get price for a symbol
   */
  async getPrice(symbol: string): Promise<PriceData | null> {
    try {
      // Check cache first
      const cached = this.priceCache.get(symbol.toUpperCase());
      if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
        return cached.data;
      }

      const prices: PriceData[] = [];

      // Get from Hyperliquid
      if (this.config.hyperliquidEnabled) {
        const hyperliquidPrice = await this.getHyperliquidPrice(symbol);
        if (hyperliquidPrice) {
          prices.push(hyperliquidPrice);
        }
      }

      // Get from Aster
      if (this.config.asterEnabled) {
        const asterPrice = await this.getAsterPrice(symbol);
        if (asterPrice) {
          prices.push(asterPrice);
        }
      }

      if (prices.length === 0) {
        return null;
      }

      // Combine prices (average if multiple sources)
      const combinedPrice = this.combinePrices(symbol, prices);

      // Update cache
      this.priceCache.set(symbol.toUpperCase(), {
        data: combinedPrice,
        timestamp: Date.now(),
      });

      return combinedPrice;
    } catch (error) {
      console.error('Error getting price:', error);
      return null;
    }
  }

  /**
   * Get prices for multiple symbols
   */
  async getPrices(symbols: string[]): Promise<Map<string, PriceData>> {
    const prices = new Map<string, PriceData>();

    const pricePromises = symbols.map(async symbol => {
      const price = await this.getPrice(symbol);
      if (price) {
        prices.set(symbol.toUpperCase(), price);
      }
    });

    await Promise.all(pricePromises);

    return prices;
  }

  /**
   * Get price history
   */
  async getPriceHistory(
    symbol: string,
    timeframe: PriceHistory['timeframe'] = '1d'
  ): Promise<PriceHistory | null> {
    try {
      const history: PriceHistory = {
        symbol: symbol.toUpperCase(),
        prices: [],
        timeframe,
      };

      // Get from Hyperliquid
      if (this.config.hyperliquidEnabled) {
        const hyperliquidHistory = await this.getHyperliquidHistory(symbol, timeframe);
        if (hyperliquidHistory) {
          history.prices.push(...hyperliquidHistory.prices);
        }
      }

      // Get from Aster
      if (this.config.asterEnabled) {
        const asterHistory = await this.getAsterHistory(symbol, timeframe);
        if (asterHistory) {
          history.prices.push(...asterHistory.prices);
        }
      }

      if (history.prices.length === 0) {
        return null;
      }

      // Sort by timestamp
      history.prices.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

      return history;
    } catch (error) {
      console.error('Error getting price history:', error);
      return null;
    }
  }

  /**
   * Get price from Hyperliquid
   */
  private async getHyperliquidPrice(symbol: string): Promise<PriceData | null> {
    try {
      // In production, would call actual Hyperliquid API
      // Example: https://api.hyperliquid.xyz/info
      
      // Mock data for demonstration
      return {
        symbol: symbol.toUpperCase(),
        price: Math.random() * 1000,
        currency: 'USD',
        change24h: (Math.random() - 0.5) * 10,
        volume24h: Math.random() * 1000000,
        timestamp: new Date().toISOString(),
        source: 'hyperliquid',
      };
    } catch (error) {
      console.error('Error getting Hyperliquid price:', error);
      return null;
    }
  }

  /**
   * Get price from Aster
   */
  private async getAsterPrice(symbol: string): Promise<PriceData | null> {
    try {
      // In production, would call actual Aster API
      
      // Mock data for demonstration
      return {
        symbol: symbol.toUpperCase(),
        price: Math.random() * 1000,
        currency: 'USD',
        change24h: (Math.random() - 0.5) * 10,
        volume24h: Math.random() * 1000000,
        timestamp: new Date().toISOString(),
        source: 'aster',
      };
    } catch (error) {
      console.error('Error getting Aster price:', error);
      return null;
    }
  }

  /**
   * Get price history from Hyperliquid
   */
  private async getHyperliquidHistory(
    symbol: string,
    timeframe: PriceHistory['timeframe']
  ): Promise<PriceHistory | null> {
    try {
      // In production, would call actual Hyperliquid API
      return {
        symbol: symbol.toUpperCase(),
        prices: [],
        timeframe,
      };
    } catch (error) {
      console.error('Error getting Hyperliquid history:', error);
      return null;
    }
  }

  /**
   * Get price history from Aster
   */
  private async getAsterHistory(
    symbol: string,
    timeframe: PriceHistory['timeframe']
  ): Promise<PriceHistory | null> {
    try {
      // In production, would call actual Aster API
      return {
        symbol: symbol.toUpperCase(),
        prices: [],
        timeframe,
      };
    } catch (error) {
      console.error('Error getting Aster history:', error);
      return null;
    }
  }

  /**
   * Combine prices from multiple sources
   */
  private combinePrices(symbol: string, prices: PriceData[]): PriceData {
    if (prices.length === 1) {
      return prices[0];
    }

    // Average prices from multiple sources
    const avgPrice = prices.reduce((sum, p) => sum + p.price, 0) / prices.length;
    const avgChange = prices.reduce((sum, p) => sum + p.change24h, 0) / prices.length;
    const avgVolume = prices.reduce((sum, p) => sum + (p.volume24h || 0), 0) / prices.length;

    return {
      symbol: symbol.toUpperCase(),
      price: avgPrice,
      currency: prices[0].currency,
      change24h: avgChange,
      volume24h: avgVolume,
      timestamp: new Date().toISOString(),
      source: 'combined',
    };
  }

  /**
   * Clear expired cache entries
   */
  clearExpiredCache(): void {
    const now = Date.now();
    for (const [symbol, cached] of this.priceCache.entries()) {
      if (now - cached.timestamp > this.CACHE_TTL) {
        this.priceCache.delete(symbol);
      }
    }
  }
}

export default PriceFeedService.getInstance();

