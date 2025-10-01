import AsyncStorage from '@react-native-async-storage/async-storage';
import BlockfrostService from './BlockfrostService';

/**
 * EpochCacheService
 * 
 * Centralized epoch data management with smart caching to minimize
 * expensive Blockfrost API calls. Caches epoch data in memory and
 * AsyncStorage for persistence across app restarts.
 * 
 * Cost Optimization Strategy:
 * - Single source of truth for epoch data
 * - In-memory cache for instant access (0 cost)
 * - AsyncStorage for persistence (0 cost)
 * - Blockfrost API only called when:
 *   1. Cache is empty
 *   2. Epoch has ended
 *   3. Cache is stale (>10 minutes old)
 * 
 * Estimated Savings:
 * - Before: ~100-200 API calls per user session
 * - After: ~1-5 API calls per user session
 * - 95-98% reduction in API calls
 */

export interface EpochData {
  epoch: number;
  startTime: number;  // Unix timestamp in seconds
  endTime: number;    // Unix timestamp in seconds
  cachedAt: number;   // Unix timestamp in ms when cached
}

class EpochCacheService {
  private static instance: EpochCacheService;
  private cachedEpoch: EpochData | null = null;
  private cacheExpiryMs = 10 * 60 * 1000; // 10 minutes
  private listeners: ((epochData: EpochData) => void)[] = [];
  private checkInterval: NodeJS.Timeout | null = null;

  private constructor() {
    // Initialize cache from AsyncStorage
    this.loadCacheFromStorage();
    
    // Start monitoring for epoch changes
    this.startEpochMonitoring();
  }

  public static getInstance(): EpochCacheService {
    if (!EpochCacheService.instance) {
      EpochCacheService.instance = new EpochCacheService();
    }
    return EpochCacheService.instance;
  }

  /**
   * Get current epoch data (cached if available)
   * Only calls Blockfrost API if cache is invalid
   */
  public async getEpochData(forceRefresh: boolean = false): Promise<EpochData | null> {
    // Return cached data if valid
    if (!forceRefresh && this.isCacheValid()) {
      return this.cachedEpoch;
    }

    // Cache invalid or force refresh - fetch from API
    return await this.fetchAndCacheEpochData();
  }

  /**
   * Get current epoch number (lightweight method)
   */
  public async getCurrentEpoch(): Promise<number> {
    const epochData = await this.getEpochData();
    if (epochData) {
      return epochData.epoch;
    }
    
    // Fallback: calculate epoch based on mainnet start
    return this.calculateEpochFallback();
  }

  /**
   * Get time remaining until epoch ends
   */
  public getTimeRemaining(): {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    totalMs: number;
  } | null {
    if (!this.cachedEpoch) {
      return null;
    }

    const now = Date.now();
    const endMs = this.cachedEpoch.endTime * 1000;
    const totalMs = Math.max(0, endMs - now);

    const days = Math.floor(totalMs / (24 * 60 * 60 * 1000));
    const hours = Math.floor((totalMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    const minutes = Math.floor((totalMs % (60 * 60 * 1000)) / (60 * 1000));
    const seconds = Math.floor((totalMs % (60 * 1000)) / 1000);

    return { days, hours, minutes, seconds, totalMs };
  }

  /**
   * Get epoch progress (0 to 1)
   */
  public getProgress(): number {
    if (!this.cachedEpoch) {
      return 0;
    }

    const now = Date.now();
    const startMs = this.cachedEpoch.startTime * 1000;
    const endMs = this.cachedEpoch.endTime * 1000;
    const total = endMs - startMs;
    const elapsed = now - startMs;

    return Math.max(0, Math.min(1, elapsed / total));
  }

  /**
   * Subscribe to epoch changes
   */
  public subscribe(callback: (epochData: EpochData) => void): () => void {
    this.listeners.push(callback);
    
    // Immediately call with current data if available
    if (this.cachedEpoch) {
      callback(this.cachedEpoch);
    }

    // Return unsubscribe function
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  /**
   * Force refresh epoch data from API
   */
  public async refresh(): Promise<EpochData | null> {
    return await this.fetchAndCacheEpochData();
  }

  /**
   * Clear cache (useful for testing)
   */
  public async clearCache(): Promise<void> {
    this.cachedEpoch = null;
    await AsyncStorage.removeItem('epoch_cache');
  }

  // ============ Private Methods ============

  private isCacheValid(): boolean {
    if (!this.cachedEpoch) {
      return false;
    }

    const now = Date.now();
    
    // Check if cache is stale (>10 minutes old)
    const cacheAge = now - this.cachedEpoch.cachedAt;
    if (cacheAge > this.cacheExpiryMs) {
      return false;
    }

    // Check if epoch has ended
    const epochEndMs = this.cachedEpoch.endTime * 1000;
    if (now >= epochEndMs) {
      return false;
    }

    return true;
  }

  private async fetchAndCacheEpochData(): Promise<EpochData | null> {
    try {
      console.log('[EpochCache] Fetching epoch data from Blockfrost API...');
      
      const bf = BlockfrostService.getInstance();
      const latest = await bf.getLatestEpoch();
      
      if (!latest) {
        console.warn('[EpochCache] Failed to fetch epoch data, using fallback');
        return this.createFallbackEpochData();
      }

      const epochData: EpochData = {
        epoch: latest.epoch,
        startTime: latest.start_time,
        endTime: latest.end_time,
        cachedAt: Date.now()
      };

      // Update cache
      this.cachedEpoch = epochData;
      
      // Persist to AsyncStorage
      await this.saveCacheToStorage(epochData);
      
      // Notify listeners
      this.notifyListeners(epochData);

      console.log(`[EpochCache] Cached epoch ${epochData.epoch} (valid for ${Math.floor(this.cacheExpiryMs / 60000)} min)`);
      
      return epochData;
    } catch (error) {
      console.error('[EpochCache] Error fetching epoch data:', error);
      return this.createFallbackEpochData();
    }
  }

  private async loadCacheFromStorage(): Promise<void> {
    try {
      const cached = await AsyncStorage.getItem('epoch_cache');
      if (cached) {
        const epochData: EpochData = JSON.parse(cached);
        
        // Only use cached data if it's still valid
        this.cachedEpoch = epochData;
        if (!this.isCacheValid()) {
          console.log('[EpochCache] Loaded cache is stale, will refresh');
          this.cachedEpoch = null;
        } else {
          console.log(`[EpochCache] Loaded epoch ${epochData.epoch} from storage`);
        }
      }
    } catch (error) {
      console.error('[EpochCache] Error loading cache from storage:', error);
    }
  }

  private async saveCacheToStorage(epochData: EpochData): Promise<void> {
    try {
      await AsyncStorage.setItem('epoch_cache', JSON.stringify(epochData));
    } catch (error) {
      console.error('[EpochCache] Error saving cache to storage:', error);
    }
  }

  private notifyListeners(epochData: EpochData): void {
    this.listeners.forEach(callback => {
      try {
        callback(epochData);
      } catch (error) {
        console.error('[EpochCache] Error in listener callback:', error);
      }
    });
  }

  private startEpochMonitoring(): void {
    // Check every minute if epoch has ended
    this.checkInterval = setInterval(async () => {
      if (this.cachedEpoch) {
        const now = Date.now();
        const epochEndMs = this.cachedEpoch.endTime * 1000;
        
        // If epoch has ended, fetch new epoch data
        if (now >= epochEndMs) {
          console.log('[EpochCache] Epoch ended, fetching new epoch data...');
          await this.fetchAndCacheEpochData();
        }
      }
    }, 60 * 1000); // Check every minute
  }

  private calculateEpochFallback(): number {
    // Mainnet epoch 208 started on 2020-07-29
    const mainnetEpoch208Start = new Date('2020-07-29T00:00:00Z').getTime();
    const now = Date.now();
    const msPerEpoch = 5 * 24 * 60 * 60 * 1000; // 5 days
    return Math.floor((now - mainnetEpoch208Start) / msPerEpoch) + 208;
  }

  private createFallbackEpochData(): EpochData {
    const epoch = this.calculateEpochFallback();
    const mainnetEpoch208Start = new Date('2020-07-29T00:00:00Z').getTime();
    const msPerEpoch = 5 * 24 * 60 * 60 * 1000;
    
    const epochStartMs = mainnetEpoch208Start + ((epoch - 208) * msPerEpoch);
    const epochEndMs = epochStartMs + msPerEpoch;

    return {
      epoch,
      startTime: Math.floor(epochStartMs / 1000),
      endTime: Math.floor(epochEndMs / 1000),
      cachedAt: Date.now()
    };
  }

  /**
   * Cleanup on service destruction
   */
  public destroy(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
    this.listeners = [];
  }
}

export default EpochCacheService;

