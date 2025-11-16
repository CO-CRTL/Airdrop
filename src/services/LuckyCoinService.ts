/**
 * LuckyCoinService - Lucky coin effect for wallet holdings
 * Toggle: Off/Lucky/Ticker
 * Displays as golden in Wallet Display and first asset in stack
 */

export type LuckyCoinMode = 'off' | 'lucky' | 'ticker';

export interface LuckyCoinConfig {
  userId: string;
  assetId: string;
  mode: LuckyCoinMode;
  assetClass: 'crypto' | 'stock' | 'etf' | 'futures' | 'currency' | 'commodity' | 'bond';
  loyaltyPoints?: number;
}

class LuckyCoinService {
  private static instance: LuckyCoinService;
  private luckyCoins: Map<string, LuckyCoinConfig> = new Map();

  public static getInstance(): LuckyCoinService {
    if (!LuckyCoinService.instance) {
      LuckyCoinService.instance = new LuckyCoinService();
    }
    return LuckyCoinService.instance;
  }

  /**
   * Set lucky coin for user
   * One coin can be lucky across all asset classes
   */
  public async setLuckyCoin(
    userId: string,
    assetId: string,
    mode: LuckyCoinMode,
    assetClass: LuckyCoinConfig['assetClass']
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const key = `${userId}:${assetId}`;
      this.luckyCoins.set(key, {
        userId,
        assetId,
        mode,
        assetClass,
        loyaltyPoints: 0,
      });

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set lucky coin',
      };
    }
  }

  /**
   * Get lucky coin for user
   */
  public getLuckyCoin(userId: string): LuckyCoinConfig | null {
    for (const [key, config] of this.luckyCoins.entries()) {
      if (config.userId === userId && config.mode !== 'off') {
        return config;
      }
    }
    return null;
  }

  /**
   * Get all lucky coins (for display)
   */
  public getAllLuckyCoins(): LuckyCoinConfig[] {
    return Array.from(this.luckyCoins.values()).filter(c => c.mode !== 'off');
  }

  /**
   * Update loyalty points for lucky coin
   */
  public async updateLoyalty(
    userId: string,
    assetId: string,
    points: number
  ): Promise<void> {
    const key = `${userId}:${assetId}`;
    const config = this.luckyCoins.get(key);
    if (config) {
      config.loyaltyPoints = (config.loyaltyPoints || 0) + points;
      this.luckyCoins.set(key, config);
    }
  }

  /**
   * Check if asset is lucky
   */
  public isLucky(userId: string, assetId: string): boolean {
    const key = `${userId}:${assetId}`;
    const config = this.luckyCoins.get(key);
    return config?.mode === 'lucky' || config?.mode === 'ticker';
  }
}

export default LuckyCoinService;

