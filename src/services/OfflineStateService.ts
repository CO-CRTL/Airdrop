import { getCurrentUser } from 'aws-amplify/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import OnlineStatusService from './OnlineStatusService';
import MiningSystemService from './MiningSystemService';
import MiningComponentsService from './MiningComponentsService';

export interface OfflineState {
  isOffline: boolean;
  lastSyncTime: Date | null;
  cachedMiningData: any | null;
  cachedUserData: any | null;
  hasCachedData: boolean;
}

export interface FailedState {
  hasFailed: boolean;
  errorMessage: string;
  retryCount: number;
  lastRetryTime: Date | null;
}

class OfflineStateService {
  private static instance: OfflineStateService;
  private offlineState: OfflineState = {
    isOffline: false,
    lastSyncTime: null,
    cachedMiningData: null,
    cachedUserData: null,
    hasCachedData: false
  };
  private failedState: FailedState = {
    hasFailed: false,
    errorMessage: '',
    retryCount: 0,
    lastRetryTime: null
  };
  private retryAttempts = 0;
  private maxRetries = 3;
  private retryDelay = 5000; // 5 seconds

  private constructor() {}

  public static getInstance(): OfflineStateService {
    if (!OfflineStateService.instance) {
      OfflineStateService.instance = new OfflineStateService();
    }
    return OfflineStateService.instance;
  }

  // Check if app should work offline
  public async checkOfflineState(): Promise<OfflineState> {
    try {
      // Try to check online status first
      const onlineStatus = await OnlineStatusService.checkOnlineStatus();
      
      if (onlineStatus.canAccessMiningRates) {
        // We're online and can access data
        this.offlineState.isOffline = false;
        this.offlineState.lastSyncTime = new Date();
        this.failedState.hasFailed = false;
        this.failedState.retryCount = 0;
        
        // Cache current data for offline use
        await this.cacheCurrentData();
        
        return this.offlineState;
      } else {
        // We're offline or can't access mining rates
        this.offlineState.isOffline = true;
        
        // Try to load cached data
        await this.loadCachedData();
        
        return this.offlineState;
      }
    } catch (error) {
      console.error('Error checking offline state:', error);
      
      // Network error - go offline
      this.offlineState.isOffline = true;
      this.failedState.hasFailed = true;
      this.failedState.errorMessage = 'Unable to connect to server';
      this.failedState.retryCount++;
      this.failedState.lastRetryTime = new Date();
      
      // Try to load cached data
      await this.loadCachedData();
      
      return this.offlineState;
    }
  }

  // Cache current mining data for offline use
  private async cacheCurrentData(): Promise<void> {
    try {
      const user = await getCurrentUser();
      if (!user) return;

      const miningRates = MiningSystemService.getMiningRates();
      const miningSummary = await MiningComponentsService.getMiningSummary();
      
      const cachedData = {
        miningRates,
        miningSummary,
        timestamp: Date.now(),
        userId: user.userId
      };

      await AsyncStorage.setItem('cached_mining_data', JSON.stringify(cachedData));
      this.offlineState.cachedMiningData = cachedData;
      this.offlineState.hasCachedData = true;
      
      console.log('[OfflineState] Data cached successfully');
    } catch (error) {
      console.error('Error caching data:', error);
    }
  }

  // Load cached data for offline use
  private async loadCachedData(): Promise<void> {
    try {
      const cachedDataStr = await AsyncStorage.getItem('cached_mining_data');
      if (cachedDataStr) {
        const cachedData = JSON.parse(cachedDataStr);
        
        // Check if cache is not too old (24 hours)
        const cacheAge = Date.now() - cachedData.timestamp;
        const maxCacheAge = 24 * 60 * 60 * 1000; // 24 hours
        
        if (cacheAge < maxCacheAge) {
          this.offlineState.cachedMiningData = cachedData;
          this.offlineState.hasCachedData = true;
          this.offlineState.lastSyncTime = new Date(cachedData.timestamp);
          
          console.log('[OfflineState] Loaded cached data from', new Date(cachedData.timestamp));
        } else {
          console.log('[OfflineState] Cached data too old, clearing');
          await AsyncStorage.removeItem('cached_mining_data');
          this.offlineState.cachedMiningData = null;
          this.offlineState.hasCachedData = false;
        }
      }
    } catch (error) {
      console.error('Error loading cached data:', error);
      this.offlineState.cachedMiningData = null;
      this.offlineState.hasCachedData = false;
    }
  }

  // Get cached mining data
  public getCachedMiningData(): any | null {
    return this.offlineState.cachedMiningData;
  }

  // Check if we have valid cached data
  public hasValidCachedData(): boolean {
    return this.offlineState.hasCachedData && this.offlineState.cachedMiningData !== null;
  }

  // Get current offline state
  public getOfflineState(): OfflineState {
    return this.offlineState;
  }

  // Get current failed state
  public getFailedState(): FailedState {
    return this.failedState;
  }

  // Retry connection
  public async retryConnection(): Promise<boolean> {
    if (this.retryAttempts >= this.maxRetries) {
      console.log('[OfflineState] Max retries reached');
      return false;
    }

    this.retryAttempts++;
    
    try {
      // Wait before retry
      await new Promise(resolve => setTimeout(resolve, this.retryDelay));
      
      // Try to check online status again
      const onlineStatus = await OnlineStatusService.checkOnlineStatus();
      
      if (onlineStatus.canAccessMiningRates) {
        // Success - we're back online
        this.offlineState.isOffline = false;
        this.failedState.hasFailed = false;
        this.retryAttempts = 0;
        
        // Cache fresh data
        await this.cacheCurrentData();
        
        return true;
      } else {
        // Still offline
        this.failedState.retryCount++;
        this.failedState.lastRetryTime = new Date();
        return false;
      }
    } catch (error) {
      console.error('Error during retry:', error);
      this.failedState.retryCount++;
      this.failedState.lastRetryTime = new Date();
      return false;
    }
  }

  // Clear failed state
  public clearFailedState(): void {
    this.failedState.hasFailed = false;
    this.failedState.errorMessage = '';
    this.failedState.retryCount = 0;
    this.failedState.lastRetryTime = null;
    this.retryAttempts = 0;
  }

  // Force offline mode (for testing)
  public setOfflineMode(isOffline: boolean): void {
    this.offlineState.isOffline = isOffline;
  }

  // Clear all cached data
  public async clearCachedData(): Promise<void> {
    try {
      await AsyncStorage.removeItem('cached_mining_data');
      this.offlineState.cachedMiningData = null;
      this.offlineState.hasCachedData = false;
      this.offlineState.lastSyncTime = null;
    } catch (error) {
      console.error('Error clearing cached data:', error);
    }
  }
}

export default OfflineStateService.getInstance();
