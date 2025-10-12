import AsyncStorage from '@react-native-async-storage/async-storage';

export interface OfflineData {
  lastSync: string;
  data: any;
  version: string;
}

export interface SyncStatus {
  isOnline: boolean;
  lastSync: string;
  pendingChanges: number;
  syncInProgress: boolean;
}

class OfflineService {
  private static instance: OfflineService;
  private isOnline: boolean = true;
  private syncInProgress: boolean = false;
  private pendingChanges: number = 0;
  private lastSync: string = new Date().toISOString();

  // Cache keys for different data types
  private readonly CACHE_KEYS = {
    BOT_STATS: 'offline_bot_stats',
    WIDGET_STATS: 'offline_widget_stats',
    PRICING_TIERS: 'offline_pricing_tiers',
    PLATFORM_COMPATIBILITY: 'offline_platform_compatibility',
    USER_PREFERENCES: 'offline_user_preferences',
    SNEK_BURN_DATA: 'offline_snek_burn_data'
  };

  public static getInstance(): OfflineService {
    if (!OfflineService.instance) {
      OfflineService.instance = new OfflineService();
    }
    return OfflineService.instance;
  }

  /**
   * Initialize offline service
   */
  public async initialize(): Promise<void> {
    try {
      // Check network status
      this.isOnline = await this.checkNetworkStatus();
      
      // Load cached data
      await this.loadCachedData();
      
      // Set up network listeners
      this.setupNetworkListeners();
      
      console.log('Offline service initialized:', {
        isOnline: this.isOnline,
        lastSync: this.lastSync
      });
    } catch (error) {
      console.error('Error initializing offline service:', error);
    }
  }

  /**
   * Check if app is online
   */
  public isAppOnline(): boolean {
    return this.isOnline;
  }

  /**
   * Get sync status
   */
  public getSyncStatus(): SyncStatus {
    return {
      isOnline: this.isOnline,
      lastSync: this.lastSync,
      pendingChanges: this.pendingChanges,
      syncInProgress: this.syncInProgress
    };
  }

  /**
   * Cache data for offline use
   */
  public async cacheData(key: string, data: any): Promise<void> {
    try {
      const offlineData: OfflineData = {
        lastSync: new Date().toISOString(),
        data,
        version: '1.0.0'
      };

      await AsyncStorage.setItem(key, JSON.stringify(offlineData));
      console.log(`Data cached for offline use: ${key}`);
    } catch (error) {
      console.error(`Error caching data for ${key}:`, error);
    }
  }

  /**
   * Retrieve cached data
   */
  public async getCachedData(key: string): Promise<any | null> {
    try {
      const cached = await AsyncStorage.getItem(key);
      if (!cached) return null;

      const offlineData: OfflineData = JSON.parse(cached);
      
      // Check if data is still valid (24 hours)
      const dataAge = Date.now() - new Date(offlineData.lastSync).getTime();
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours

      if (dataAge > maxAge) {
        console.log(`Cached data for ${key} is too old, returning null`);
        return null;
      }

      return offlineData.data;
    } catch (error) {
      console.error(`Error retrieving cached data for ${key}:`, error);
      return null;
    }
  }

  /**
   * Sync data when online
   */
  public async syncData(): Promise<void> {
    if (!this.isOnline || this.syncInProgress) {
      return;
    }

    try {
      this.syncInProgress = true;
      console.log('Starting data sync...');

      // Sync different data types
      await Promise.all([
        this.syncBotStats(),
        this.syncWidgetStats(),
        this.syncPricingTiers(),
        this.syncPlatformCompatibility(),
        this.syncSnekBurnData()
      ]);

      this.lastSync = new Date().toISOString();
      this.pendingChanges = 0;
      
      console.log('Data sync completed successfully');
    } catch (error) {
      console.error('Error during data sync:', error);
    } finally {
      this.syncInProgress = false;
    }
  }

  /**
   * Handle offline data operations
   */
  public async handleOfflineOperation<T>(
    operation: () => Promise<T>,
    cacheKey: string,
    fallbackData?: T
  ): Promise<T> {
    try {
      if (this.isOnline) {
        // Online - execute operation and cache result
        const result = await operation();
        await this.cacheData(cacheKey, result);
        return result;
      } else {
        // Offline - return cached data or fallback
        const cachedData = await this.getCachedData(cacheKey);
        if (cachedData) {
          console.log(`Using cached data for ${cacheKey}`);
          return cachedData;
        }
        
        if (fallbackData) {
          console.log(`Using fallback data for ${cacheKey}`);
          return fallbackData;
        }
        
        throw new Error(`No cached or fallback data available for ${cacheKey}`);
      }
    } catch (error) {
      console.error(`Error in offline operation for ${cacheKey}:`, error);
      
      // Try to return cached data as last resort
      const cachedData = await this.getCachedData(cacheKey);
      if (cachedData) {
        return cachedData;
      }
      
      throw error;
    }
  }

  /**
   * Check network status
   */
  private async checkNetworkStatus(): Promise<boolean> {
    try {
      // This would implement actual network checking
      // For now, assuming online
      return true;
    } catch (error) {
      console.error('Error checking network status:', error);
      return false;
    }
  }

  /**
   * Set up network listeners
   */
  private setupNetworkListeners(): void {
    // This would set up actual network listeners
    // For now, using a simple interval check
    setInterval(async () => {
      const wasOnline = this.isOnline;
      this.isOnline = await this.checkNetworkStatus();
      
      if (!wasOnline && this.isOnline) {
        console.log('Network connection restored, syncing data...');
        await this.syncData();
      } else if (wasOnline && !this.isOnline) {
        console.log('Network connection lost, switching to offline mode');
      }
    }, 30000); // Check every 30 seconds
  }

  /**
   * Load cached data on initialization
   */
  private async loadCachedData(): Promise<void> {
    try {
      // Load last sync time
      const lastSyncData = await AsyncStorage.getItem('last_sync');
      if (lastSyncData) {
        this.lastSync = lastSyncData;
      }

      // Load pending changes count
      const pendingChangesData = await AsyncStorage.getItem('pending_changes');
      if (pendingChangesData) {
        this.pendingChanges = parseInt(pendingChangesData) || 0;
      }
    } catch (error) {
      console.error('Error loading cached data:', error);
    }
  }

  /**
   * Sync bot stats
   */
  private async syncBotStats(): Promise<void> {
    try {
      // This would sync with the actual bot stats service
      console.log('Syncing bot stats...');
    } catch (error) {
      console.error('Error syncing bot stats:', error);
    }
  }

  /**
   * Sync widget stats
   */
  private async syncWidgetStats(): Promise<void> {
    try {
      // This would sync with the actual widget stats service
      console.log('Syncing widget stats...');
    } catch (error) {
      console.error('Error syncing widget stats:', error);
    }
  }

  /**
   * Sync pricing tiers
   */
  private async syncPricingTiers(): Promise<void> {
    try {
      // This would sync with the actual pricing service
      console.log('Syncing pricing tiers...');
    } catch (error) {
      console.error('Error syncing pricing tiers:', error);
    }
  }

  /**
   * Sync platform compatibility
   */
  private async syncPlatformCompatibility(): Promise<void> {
    try {
      // This would sync with the actual platform service
      console.log('Syncing platform compatibility...');
    } catch (error) {
      console.error('Error syncing platform compatibility:', error);
    }
  }

  /**
   * Sync SNEK burn data
   */
  private async syncSnekBurnData(): Promise<void> {
    try {
      // This would sync with the actual SNEK burn data service
      console.log('Syncing SNEK burn data...');
    } catch (error) {
      console.error('Error syncing SNEK burn data:', error);
    }
  }

  /**
   * Clear all cached data
   */
  public async clearCache(): Promise<void> {
    try {
      const keys = Object.values(this.CACHE_KEYS);
      await AsyncStorage.multiRemove(keys);
      console.log('All cached data cleared');
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  /**
   * Get cache size
   */
  public async getCacheSize(): Promise<number> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      return keys.length;
    } catch (error) {
      console.error('Error getting cache size:', error);
      return 0;
    }
  }
}

export default OfflineService;
