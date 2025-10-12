import AsyncStorage from '@react-native-async-storage/async-storage';
import { client } from '../aws-config';

interface TickerData {
  id: string;
  symbol: string;
  votes: number;
  lastUpdated: string;
  marketType: 'all' | 'co' | 'py' | 'fun';
}

interface CachedTickerData {
  data: TickerData[];
  timestamp: number;
  ttl: number; // Time to live in milliseconds
}

class OptimizedTickerService {
  private static instance: OptimizedTickerService;
  private cache = new Map<string, CachedTickerData>();
  
  // Cost optimization: Different TTLs for different data types
  private readonly TTL = {
    LIVE: 30 * 1000,        // 30 seconds for live data
    CACHED: 5 * 60 * 1000,  // 5 minutes for cached data
    STALE: 15 * 60 * 1000,  // 15 minutes for stale data
  };
  
  // Rate limiting to prevent excessive API calls
  private readonly RATE_LIMITS = {
    MAX_REQUESTS_PER_MINUTE: 20,
    MAX_REQUESTS_PER_HOUR: 200,
  };
  
  private requestCounts = {
    minute: 0,
    hour: 0,
    lastMinuteReset: Date.now(),
    lastHourReset: Date.now(),
  };

  static getInstance(): OptimizedTickerService {
    if (!OptimizedTickerService.instance) {
      OptimizedTickerService.instance = new OptimizedTickerService();
    }
    return OptimizedTickerService.instance;
  }

  private constructor() {
    // Reset counters every minute
    setInterval(() => {
      this.requestCounts.minute = 0;
      this.requestCounts.lastMinuteReset = Date.now();
    }, 60 * 1000);
    
    // Reset counters every hour
    setInterval(() => {
      this.requestCounts.hour = 0;
      this.requestCounts.lastHourReset = Date.now();
    }, 60 * 60 * 1000);
  }

  private canMakeRequest(): boolean {
    const now = Date.now();
    
    // Reset counters if needed
    if (now - this.requestCounts.lastMinuteReset > 60 * 1000) {
      this.requestCounts.minute = 0;
      this.requestCounts.lastMinuteReset = now;
    }
    
    if (now - this.requestCounts.lastHourReset > 60 * 60 * 1000) {
      this.requestCounts.hour = 0;
      this.requestCounts.lastHourReset = now;
    }
    
    return (
      this.requestCounts.minute < this.RATE_LIMITS.MAX_REQUESTS_PER_MINUTE &&
      this.requestCounts.hour < this.RATE_LIMITS.MAX_REQUESTS_PER_HOUR
    );
  }

  private incrementRequestCount(): void {
    this.requestCounts.minute++;
    this.requestCounts.hour++;
  }

  private getCacheKey(marketType: string): string {
    return `ticker_data_${marketType}`;
  }

  private isDataStale(cachedData: CachedTickerData): boolean {
    const now = Date.now();
    const age = now - cachedData.timestamp;
    return age > cachedData.ttl;
  }

  private getOptimalTTL(marketType: string): number {
    // Different TTLs based on market type and activity
    switch (marketType) {
      case 'all':
        return this.TTL.LIVE; // Most active, needs frequent updates
      case 'co':
      case 'py':
        return this.TTL.CACHED; // Medium activity
      case 'fun':
        return this.TTL.STALE; // Least active
      default:
        return this.TTL.CACHED;
    }
  }

  async getTickerData(marketType: 'all' | 'co' | 'py' | 'fun'): Promise<TickerData[]> {
    const cacheKey = this.getCacheKey(marketType);
    const cachedData = this.cache.get(cacheKey);
    
    // Return cached data if it's still fresh
    if (cachedData && !this.isDataStale(cachedData)) {
      console.log(`📊 Returning cached ticker data for ${marketType}`);
      return cachedData.data;
    }
    
    // Check rate limits
    if (!this.canMakeRequest()) {
      console.warn('⚠️ Rate limit exceeded, returning stale data');
      return cachedData?.data || [];
    }
    
    try {
      this.incrementRequestCount();
      console.log(`🔄 Fetching fresh ticker data for ${marketType}`);
      
      // Fetch from database with optimized query
      const { data: tickers } = await client.models.TickerVote.list({
        filter: {
          marketType: { eq: marketType }
        },
        limit: 50, // Limit results to reduce data transfer
        sortDirection: 'DESC',
        sortField: 'votes'
      });
      
      const formattedData: TickerData[] = tickers.map(ticker => ({
        id: ticker.id,
        symbol: ticker.symbol,
        votes: ticker.votes || 0,
        lastUpdated: ticker.updatedAt || ticker.createdAt,
        marketType: ticker.marketType as 'all' | 'co' | 'py' | 'fun'
      }));
      
      // Cache the data with optimal TTL
      const ttl = this.getOptimalTTL(marketType);
      this.cache.set(cacheKey, {
        data: formattedData,
        timestamp: Date.now(),
        ttl
      });
      
      // Also cache in AsyncStorage for persistence
      await AsyncStorage.setItem(cacheKey, JSON.stringify({
        data: formattedData,
        timestamp: Date.now(),
        ttl
      }));
      
      return formattedData;
    } catch (error) {
      console.error('Error fetching ticker data:', error);
      
      // Return stale data if available
      if (cachedData) {
        console.log('📊 Returning stale cached data due to error');
        return cachedData.data;
      }
      
      return [];
    }
  }

  async loadCachedData(): Promise<void> {
    try {
      const marketTypes: ('all' | 'co' | 'py' | 'fun')[] = ['all', 'co', 'py', 'fun'];
      
      for (const marketType of marketTypes) {
        const cacheKey = this.getCacheKey(marketType);
        const cached = await AsyncStorage.getItem(cacheKey);
        
        if (cached) {
          const parsedData: CachedTickerData = JSON.parse(cached);
          this.cache.set(cacheKey, parsedData);
        }
      }
      
      console.log('📱 Loaded cached ticker data from storage');
    } catch (error) {
      console.error('Error loading cached data:', error);
    }
  }

  // Optimized vote submission with batching
  async submitVote(tickerId: string, marketType: 'all' | 'co' | 'py' | 'fun'): Promise<boolean> {
    try {
      // Update local cache immediately for instant feedback
      const cacheKey = this.getCacheKey(marketType);
      const cachedData = this.cache.get(cacheKey);
      
      if (cachedData) {
        const updatedData = cachedData.data.map(ticker => 
          ticker.id === tickerId 
            ? { ...ticker, votes: ticker.votes + 1, lastUpdated: new Date().toISOString() }
            : ticker
        );
        
        this.cache.set(cacheKey, {
          ...cachedData,
          data: updatedData
        });
      }
      
      // Submit to backend (this could be batched for better performance)
      await client.models.TickerVote.update({
        id: tickerId,
        votes: { increment: 1 }
      });
      
      return true;
    } catch (error) {
      console.error('Error submitting vote:', error);
      return false;
    }
  }

  // Get real-time stats for monitoring
  getStats(): {
    cacheSize: number;
    requestCounts: typeof this.requestCounts;
    canMakeRequest: boolean;
  } {
    return {
      cacheSize: this.cache.size,
      requestCounts: { ...this.requestCounts },
      canMakeRequest: this.canMakeRequest()
    };
  }
}

export default OptimizedTickerService;
