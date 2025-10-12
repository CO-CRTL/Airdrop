import AsyncStorage from '@react-native-async-storage/async-storage';

interface EpochData {
  currentEpoch: number;
  epochStartTime: number;
  epochDuration: number; // in milliseconds
  lastUpdated: number;
  isLive: boolean;
}

interface EpochTimerCallbacks {
  onEpochChange?: (epoch: number) => void;
  onProgressUpdate?: (progress: number, timeRemaining: number) => void;
  onEpochEnd?: () => void;
}

class RealTimeEpochService {
  private static instance: RealTimeEpochService;
  private epochData: EpochData | null = null;
  private timer: NodeJS.Timeout | null = null;
  private callbacks: EpochTimerCallbacks = {};
  private readonly EPOCH_DURATION_MS = 5 * 24 * 60 * 60 * 1000; // 5 days in milliseconds
  private readonly CACHE_KEY = 'cardano_epoch_data';
  private readonly CACHE_DURATION = 60 * 60 * 1000; // 1 hour cache

  static getInstance(): RealTimeEpochService {
    if (!RealTimeEpochService.instance) {
      RealTimeEpochService.instance = new RealTimeEpochService();
    }
    return RealTimeEpochService.instance;
  }

  private constructor() {
    this.initializeEpochData();
  }

  /**
   * Initialize epoch data from cache or calculate from known epoch
   */
  private async initializeEpochData(): Promise<void> {
    try {
      // Try to load from cache first
      const cached = await AsyncStorage.getItem(this.CACHE_KEY);
      if (cached) {
        const parsed: EpochData = JSON.parse(cached);
        const now = Date.now();
        
        // Check if cache is still valid (less than 1 hour old)
        if (now - parsed.lastUpdated < this.CACHE_DURATION) {
          this.epochData = parsed;
          this.startTimer();
          return;
        }
      }

      // Calculate epoch data from known reference point
      await this.calculateEpochFromReference();
    } catch (error) {
      console.error('Error initializing epoch data:', error);
      // Fallback to estimated epoch
      await this.estimateEpochData();
    }
  }

  /**
   * Calculate epoch from known reference point
   * Cardano epoch 0 started on September 23, 2017 at 21:44:51 UTC
   */
  private async calculateEpochFromReference(): Promise<void> {
    try {
      // Known reference: Epoch 0 started on September 23, 2017 at 21:44:51 UTC
      const epoch0Start = new Date('2017-09-23T21:44:51Z').getTime();
      const now = Date.now();
      
      // Calculate current epoch
      const timeSinceEpoch0 = now - epoch0Start;
      const currentEpoch = Math.floor(timeSinceEpoch0 / this.EPOCH_DURATION_MS);
      
      // Calculate epoch start time
      const epochStartTime = epoch0Start + (currentEpoch * this.EPOCH_DURATION_MS);
      
      this.epochData = {
        currentEpoch,
        epochStartTime,
        epochDuration: this.EPOCH_DURATION_MS,
        lastUpdated: now,
        isLive: true
      };

      // Cache the data
      await this.cacheEpochData();
      this.startTimer();
    } catch (error) {
      console.error('Error calculating epoch from reference:', error);
      await this.estimateEpochData();
    }
  }

  /**
   * Fallback: Estimate epoch data
   */
  private async estimateEpochData(): Promise<void> {
    // Conservative estimate based on current date
    const now = Date.now();
    const estimatedEpoch = 500; // Conservative estimate
    const estimatedEpochStart = now - (now % this.EPOCH_DURATION_MS);
    
    this.epochData = {
      currentEpoch: estimatedEpoch,
      epochStartTime: estimatedEpochStart,
      epochDuration: this.EPOCH_DURATION_MS,
      lastUpdated: now,
      isLive: false
    };

    await this.cacheEpochData();
    this.startTimer();
  }

  /**
   * Start the real-time timer
   */
  private startTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }

    this.timer = setInterval(() => {
      this.updateEpochProgress();
    }, 1000); // Update every second
  }

  /**
   * Update epoch progress and check for epoch changes
   */
  private updateEpochProgress(): void {
    if (!this.epochData) return;

    const now = Date.now();
    const timeSinceEpochStart = now - this.epochData.epochStartTime;
    
    // Check if we need to advance to next epoch
    if (timeSinceEpochStart >= this.epochData.epochDuration) {
      this.advanceToNextEpoch();
      return;
    }

    // Calculate progress (0 to 1)
    const progress = timeSinceEpochStart / this.epochData.epochDuration;
    const timeRemaining = this.epochData.epochDuration - timeSinceEpochStart;

    // Notify callbacks
    this.callbacks.onProgressUpdate?.(progress, timeRemaining);
  }

  /**
   * Advance to next epoch
   */
  private async advanceToNextEpoch(): Promise<void> {
    if (!this.epochData) return;

    const oldEpoch = this.epochData.currentEpoch;
    this.epochData.currentEpoch += 1;
    this.epochData.epochStartTime += this.epochData.epochDuration;
    this.epochData.lastUpdated = Date.now();

    // Cache updated data
    await this.cacheEpochData();

    // Notify callbacks
    this.callbacks.onEpochChange?.(this.epochData.currentEpoch);
    this.callbacks.onEpochEnd?.();

    console.log(`Epoch advanced from ${oldEpoch} to ${this.epochData.currentEpoch}`);
  }

  /**
   * Cache epoch data
   */
  private async cacheEpochData(): Promise<void> {
    if (!this.epochData) return;

    try {
      await AsyncStorage.setItem(this.CACHE_KEY, JSON.stringify(this.epochData));
    } catch (error) {
      console.error('Error caching epoch data:', error);
    }
  }

  /**
   * Get current epoch information
   */
  getCurrentEpoch(): number {
    return this.epochData?.currentEpoch || 0;
  }

  /**
   * Get epoch progress (0 to 1)
   */
  getEpochProgress(): number {
    if (!this.epochData) return 0;

    const now = Date.now();
    const timeSinceEpochStart = now - this.epochData.epochStartTime;
    return Math.min(timeSinceEpochStart / this.epochData.epochDuration, 1);
  }

  /**
   * Get time remaining in current epoch (milliseconds)
   */
  getTimeRemaining(): number {
    if (!this.epochData) return 0;

    const now = Date.now();
    const timeSinceEpochStart = now - this.epochData.epochStartTime;
    return Math.max(this.epochData.epochDuration - timeSinceEpochStart, 0);
  }

  /**
   * Get days remaining in current epoch
   */
  getDaysRemaining(): number {
    const timeRemaining = this.getTimeRemaining();
    return Math.ceil(timeRemaining / (24 * 60 * 60 * 1000));
  }

  /**
   * Get hours remaining in current epoch
   */
  getHoursRemaining(): number {
    const timeRemaining = this.getTimeRemaining();
    return Math.ceil(timeRemaining / (60 * 60 * 1000));
  }

  /**
   * Get formatted time remaining string
   */
  getFormattedTimeRemaining(): string {
    const days = this.getDaysRemaining();
    const hours = this.getHoursRemaining();
    
    if (days > 1) {
      return `${days} days remaining`;
    } else if (hours > 1) {
      return `${hours} hours remaining`;
    } else {
      const minutes = Math.ceil(this.getTimeRemaining() / (60 * 1000));
      return `${minutes} minutes remaining`;
    }
  }

  /**
   * Check if epoch data is live (not estimated)
   */
  isLive(): boolean {
    return this.epochData?.isLive || false;
  }

  /**
   * Set callbacks for epoch events
   */
  setCallbacks(callbacks: EpochTimerCallbacks): void {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  /**
   * Force refresh epoch data (useful for manual sync)
   */
  async refreshEpochData(): Promise<void> {
    await this.calculateEpochFromReference();
  }

  /**
   * Get epoch statistics
   */
  getStats(): {
    currentEpoch: number;
    progress: number;
    timeRemaining: number;
    isLive: boolean;
    lastUpdated: number;
  } {
    return {
      currentEpoch: this.getCurrentEpoch(),
      progress: this.getEpochProgress(),
      timeRemaining: this.getTimeRemaining(),
      isLive: this.isLive(),
      lastUpdated: this.epochData?.lastUpdated || 0
    };
  }

  /**
   * Cleanup timer
   */
  destroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

export default RealTimeEpochService;
