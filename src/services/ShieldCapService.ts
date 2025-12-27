/**
 * Shield Cap Service
 * 
 * Manages shield cap system with bulletpoint (circle) progression:
 * - Max bulletpoint (circle) next to Shield cap gives +1 per window
 * - 100 flat rate cap per play window with perm levels when cloud/on-chain rent is added
 * - Levels give +1 once reaching the cap with the max cap at 1000
 * - Coin levels applied to shield when reaching the 100 level cap
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import RealTimeEpochService from './RealTimeEpochService';

export interface ShieldCapData {
  walletAddress: string;
  currentCap: number; // Current shield cap (starts at 100)
  maxBulletpoints: number; // Max bulletpoints (circles) achieved
  currentBulletpoints: number; // Current bulletpoints in this window
  level: number; // Permanent level (increases cap by +1 per level)
  coinLevel: number; // Coin level (applied when reaching 100 level cap)
  currentWindow: number; // Current play window ID
  windowsPlayed: number; // Total windows played
  lastWindowReset: Date; // Last time window was reset
  cloudRentEnabled: boolean; // Whether cloud/on-chain rent is enabled
  onChainRentEnabled: boolean;
  lastUpdated: Date;
}

export interface WindowPlayData {
  windowId: number;
  walletAddress: string;
  playsInWindow: number;
  bulletpointsEarned: number;
  startedAt: Date;
  endedAt?: Date;
}

class ShieldCapService {
  private static instance: ShieldCapService;
  private readonly STORAGE_KEY_PREFIX = 'shield_cap_';
  private readonly WINDOW_KEY_PREFIX = 'shield_window_';
  private readonly BASE_CAP = 100; // Flat rate cap per play window
  private readonly MAX_CAP = 1000; // Maximum cap possible
  private readonly LEVEL_CAP_THRESHOLD = 100; // Level at which coin levels apply
  private readonly WINDOW_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

  private constructor() {}

  public static getInstance(): ShieldCapService {
    if (!ShieldCapService.instance) {
      ShieldCapService.instance = new ShieldCapService();
    }
    return ShieldCapService.instance;
  }

  /**
   * Get current shield cap data for a wallet
   */
  public async getShieldCap(walletAddress: string): Promise<ShieldCapData> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}${walletAddress}`;
      const data = await AsyncStorage.getItem(key);

      if (data) {
        const capData: ShieldCapData = JSON.parse(data);
        capData.lastWindowReset = new Date(capData.lastWindowReset);
        capData.lastUpdated = new Date(capData.lastUpdated);
        
        // Check if window needs reset
        await this.checkWindowReset(capData);
        
        return capData;
      }

      // Create default shield cap data
      const defaultCap: ShieldCapData = {
        walletAddress,
        currentCap: this.BASE_CAP,
        maxBulletpoints: 0,
        currentBulletpoints: 0,
        level: 0,
        coinLevel: 0,
        currentWindow: 1,
        windowsPlayed: 0,
        lastWindowReset: new Date(),
        cloudRentEnabled: false,
        onChainRentEnabled: false,
        lastUpdated: new Date(),
      };

      await this.saveShieldCap(defaultCap);
      return defaultCap;
    } catch (error) {
      console.error('Error getting shield cap:', error);
      // Return default on error
      return {
        walletAddress,
        currentCap: this.BASE_CAP,
        maxBulletpoints: 0,
        currentBulletpoints: 0,
        level: 0,
        coinLevel: 0,
        currentWindow: 1,
        windowsPlayed: 0,
        lastWindowReset: new Date(),
        cloudRentEnabled: false,
        onChainRentEnabled: false,
        lastUpdated: new Date(),
      };
    }
  }

  /**
   * Check if window needs reset and reset if necessary
   */
  private async checkWindowReset(capData: ShieldCapData): Promise<void> {
    const now = Date.now();
    const lastReset = capData.lastWindowReset.getTime();
    const timeSinceReset = now - lastReset;

    if (timeSinceReset >= this.WINDOW_DURATION_MS) {
      // Reset window
      capData.currentBulletpoints = 0;
      capData.currentWindow += 1;
      capData.windowsPlayed += 1;
      capData.lastWindowReset = new Date();
      capData.lastUpdated = new Date();

      // Recalculate cap based on level and rent status
      capData.currentCap = this.calculateCap(capData);

      await this.saveShieldCap(capData);
    }
  }

  /**
   * Calculate current cap based on level, coin level, and rent status
   */
  private calculateCap(capData: ShieldCapData): number {
    let cap = this.BASE_CAP;

    // Add level bonus (+1 per level)
    cap += capData.level;

    // Add coin level bonus when reaching level 100 threshold
    if (capData.level >= this.LEVEL_CAP_THRESHOLD) {
      cap += capData.coinLevel;
    }

    // Add bulletpoint bonus (+1 per max bulletpoint achieved)
    cap += capData.maxBulletpoints;

    // Cap at maximum
    return Math.min(cap, this.MAX_CAP);
  }

  /**
   * Add bulletpoint (circle) - max gives +1 per window
   */
  public async addBulletpoint(walletAddress: string): Promise<{
    success: boolean;
    newBulletpoints: number;
    newCap?: number;
    error?: string;
  }> {
    try {
      const capData = await this.getShieldCap(walletAddress);

      // Check if already at max for this window
      const currentCap = this.calculateCap(capData);
      if (capData.currentBulletpoints >= currentCap) {
        return {
          success: false,
          newBulletpoints: capData.currentBulletpoints,
          error: 'Shield cap reached for this window',
        };
      }

      // Add bulletpoint
      capData.currentBulletpoints += 1;

      // Update max bulletpoints if this is a new max
      if (capData.currentBulletpoints > capData.maxBulletpoints) {
        capData.maxBulletpoints = capData.currentBulletpoints;
      }

      // Recalculate cap (max bulletpoints affect cap)
      capData.currentCap = this.calculateCap(capData);
      capData.lastUpdated = new Date();

      await this.saveShieldCap(capData);

      return {
        success: true,
        newBulletpoints: capData.currentBulletpoints,
        newCap: capData.currentCap,
      };
    } catch (error) {
      console.error('Error adding bulletpoint:', error);
      return {
        success: false,
        newBulletpoints: 0,
        error: error instanceof Error ? error.message : 'Failed to add bulletpoint',
      };
    }
  }

  /**
   * Level up - increases cap by +1 per level
   */
  public async levelUp(walletAddress: string): Promise<{
    success: boolean;
    newLevel: number;
    newCap: number;
    error?: string;
  }> {
    try {
      const capData = await this.getShieldCap(walletAddress);

      capData.level += 1;
      capData.currentCap = this.calculateCap(capData);
      capData.lastUpdated = new Date();

      await this.saveShieldCap(capData);

      return {
        success: true,
        newLevel: capData.level,
        newCap: capData.currentCap,
      };
    } catch (error) {
      console.error('Error leveling up:', error);
      return {
        success: false,
        newLevel: 0,
        newCap: this.BASE_CAP,
        error: error instanceof Error ? error.message : 'Failed to level up',
      };
    }
  }

  /**
   * Add coin level - applied when reaching level 100 cap
   */
  public async addCoinLevel(walletAddress: string, amount: number = 1): Promise<{
    success: boolean;
    newCoinLevel: number;
    newCap: number;
    error?: string;
  }> {
    try {
      const capData = await this.getShieldCap(walletAddress);

      if (capData.level < this.LEVEL_CAP_THRESHOLD) {
        return {
          success: false,
          newCoinLevel: capData.coinLevel,
          newCap: capData.currentCap,
          error: `Must reach level ${this.LEVEL_CAP_THRESHOLD} before coin levels apply`,
        };
      }

      capData.coinLevel += amount;
      capData.currentCap = this.calculateCap(capData);
      capData.lastUpdated = new Date();

      await this.saveShieldCap(capData);

      return {
        success: true,
        newCoinLevel: capData.coinLevel,
        newCap: capData.currentCap,
      };
    } catch (error) {
      console.error('Error adding coin level:', error);
      return {
        success: false,
        newCoinLevel: 0,
        newCap: this.BASE_CAP,
        error: error instanceof Error ? error.message : 'Failed to add coin level',
      };
    }
  }

  /**
   * Enable cloud/on-chain rent - enables permanent levels
   */
  public async enableRent(
    walletAddress: string,
    rentType: 'cloud' | 'onchain' | 'both'
  ): Promise<{
    success: boolean;
    cloudRentEnabled: boolean;
    onChainRentEnabled: boolean;
    error?: string;
  }> {
    try {
      const capData = await this.getShieldCap(walletAddress);

      if (rentType === 'cloud' || rentType === 'both') {
        capData.cloudRentEnabled = true;
      }
      if (rentType === 'onchain' || rentType === 'both') {
        capData.onChainRentEnabled = true;
      }

      capData.lastUpdated = new Date();
      await this.saveShieldCap(capData);

      return {
        success: true,
        cloudRentEnabled: capData.cloudRentEnabled,
        onChainRentEnabled: capData.onChainRentEnabled,
      };
    } catch (error) {
      console.error('Error enabling rent:', error);
      return {
        success: false,
        cloudRentEnabled: false,
        onChainRentEnabled: false,
        error: error instanceof Error ? error.message : 'Failed to enable rent',
      };
    }
  }

  /**
   * Record play in current window
   */
  public async recordPlay(walletAddress: string): Promise<{
    success: boolean;
    playsInWindow: number;
    error?: string;
  }> {
    try {
      const capData = await this.getShieldCap(walletAddress);
      const windowData = await this.getWindowData(walletAddress, capData.currentWindow);

      windowData.playsInWindow += 1;
      await this.saveWindowData(windowData);

      return {
        success: true,
        playsInWindow: windowData.playsInWindow,
      };
    } catch (error) {
      console.error('Error recording play:', error);
      return {
        success: false,
        playsInWindow: 0,
        error: error instanceof Error ? error.message : 'Failed to record play',
      };
    }
  }

  /**
   * Get window data
   */
  private async getWindowData(walletAddress: string, windowId: number): Promise<WindowPlayData> {
    try {
      const key = `${this.WINDOW_KEY_PREFIX}${walletAddress}_${windowId}`;
      const data = await AsyncStorage.getItem(key);

      if (data) {
        const windowData: WindowPlayData = JSON.parse(data);
        windowData.startedAt = new Date(windowData.startedAt);
        if (windowData.endedAt) {
          windowData.endedAt = new Date(windowData.endedAt);
        }
        return windowData;
      }

      // Create new window data
      return {
        windowId,
        walletAddress,
        playsInWindow: 0,
        bulletpointsEarned: 0,
        startedAt: new Date(),
      };
    } catch (error) {
      console.error('Error getting window data:', error);
      return {
        windowId,
        walletAddress,
        playsInWindow: 0,
        bulletpointsEarned: 0,
        startedAt: new Date(),
      };
    }
  }

  /**
   * Save window data
   */
  private async saveWindowData(windowData: WindowPlayData): Promise<void> {
    try {
      const key = `${this.WINDOW_KEY_PREFIX}${windowData.walletAddress}_${windowData.windowId}`;
      await AsyncStorage.setItem(key, JSON.stringify(windowData));
    } catch (error) {
      console.error('Error saving window data:', error);
    }
  }

  /**
   * Save shield cap data
   */
  private async saveShieldCap(capData: ShieldCapData): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}${capData.walletAddress}`;
      await AsyncStorage.setItem(key, JSON.stringify(capData));
    } catch (error) {
      console.error('Error saving shield cap:', error);
    }
  }

  /**
   * Get shield cap display info
   */
  public async getShieldCapDisplay(walletAddress: string): Promise<{
    currentCap: number;
    currentBulletpoints: number;
    maxBulletpoints: number;
    level: number;
    coinLevel: number;
    remainingBulletpoints: number;
    windowProgress: number; // Percentage of window used
  }> {
    const capData = await this.getShieldCap(walletAddress);
    const currentCap = this.calculateCap(capData);
    const remainingBulletpoints = Math.max(0, currentCap - capData.currentBulletpoints);
    const windowProgress = currentCap > 0 ? (capData.currentBulletpoints / currentCap) * 100 : 0;

    return {
      currentCap,
      currentBulletpoints: capData.currentBulletpoints,
      maxBulletpoints: capData.maxBulletpoints,
      level: capData.level,
      coinLevel: capData.coinLevel,
      remainingBulletpoints,
      windowProgress,
    };
  }
}

export default ShieldCapService;





