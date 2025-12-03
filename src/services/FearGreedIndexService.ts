/**
 * FearGreedIndexService - Provides fear & greed index data
 * 
 * Features:
 * - Global fear/greed index per market class (all, co, py, fun, etc.)
 * - Per-coin fear/greed index (with fallback to global)
 * - Caching for performance
 * - Extensible for real API integration
 */

export type MarketClass = 'all' | 'co' | 'py' | 'fun' | 'stocks' | 'tickets' | 'marketplace';

export interface FearGreedValue {
  score: number; // 0-100
  label: 'Extreme Fear' | 'Fear' | 'Neutral' | 'Greed' | 'Extreme Greed';
}

interface CachedValue {
  value: FearGreedValue;
  timestamp: number;
}

class FearGreedIndexService {
  private static instance: FearGreedIndexService;
  private cache: Map<string, CachedValue> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  private constructor() {}

  static getInstance(): FearGreedIndexService {
    if (!FearGreedIndexService.instance) {
      FearGreedIndexService.instance = new FearGreedIndexService();
    }
    return FearGreedIndexService.instance;
  }

  /**
   * Get global fear/greed index for a market class
   */
  async getGlobalForClass(marketClass: MarketClass): Promise<FearGreedValue> {
    const cacheKey = `global_${marketClass}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.value;
    }

    // TODO: Replace with real API call to fear & greed index API
    // For now, generate mock data based on market class
    const value: FearGreedValue = this.generateMockGlobalValue(marketClass);

    this.cache.set(cacheKey, { value, timestamp: Date.now() });
    return value;
  }

  /**
   * Get fear/greed index for a specific coin
   * Returns null if coin-specific data is not available (should fallback to global)
   */
  async getForCoin(coinId: string, coinSymbol?: string): Promise<FearGreedValue | null> {
    const cacheKey = `coin_${coinId}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.value;
    }

    // TODO: Compute per-coin score from:
    // - Volatility metrics
    // - Volume changes
    // - Orderbook depth
    // - Social sentiment
    // - Price momentum
    
    // For now, return null to fallback to global
    // In production, you might want to:
    // 1. Check if coin has enough data for accurate calculation
    // 2. Return coin-specific value if available
    // 3. Return null to use global fallback
    
    return null;
  }

  /**
   * Generate mock global value for a market class
   * TODO: Replace with real API integration
   */
  private generateMockGlobalValue(marketClass: MarketClass): FearGreedValue {
    // Mock values that vary by market class
    const baseScores: Record<MarketClass, number> = {
      'all': 65,
      'co': 70,
      'py': 60,
      'fun': 75,
      'stocks': 55,
      'tickets': 50,
      'marketplace': 65,
    };

    const baseScore = baseScores[marketClass] || 50;
    // Add some randomness to simulate real-time changes
    const score = Math.max(0, Math.min(100, baseScore + (Math.random() * 10 - 5)));

    let label: FearGreedValue['label'];
    if (score < 25) {
      label = 'Extreme Fear';
    } else if (score < 45) {
      label = 'Fear';
    } else if (score < 55) {
      label = 'Neutral';
    } else if (score < 75) {
      label = 'Greed';
    } else {
      label = 'Extreme Greed';
    }

    return { score: Math.round(score), label };
  }

  /**
   * Clear cache (useful for testing or forced refresh)
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Clear cache for a specific key
   */
  clearCacheFor(key: string): void {
    this.cache.delete(key);
  }
}

export default FearGreedIndexService;



