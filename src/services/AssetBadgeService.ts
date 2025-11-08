/**
 * Asset Badge Service
 * 
 * Manages badges for coins and NFTs
 * Badges can refer to:
 * - Favorite collections
 * - Coin/stocks charts
 * - Credentials
 * 
 * Subscription badges appear below
 */

import * as SecureStore from 'expo-secure-store';

export type BadgeType = 'collection' | 'chart' | 'credential';

export interface AssetBadge {
  assetId: string;
  assetType: 'coin' | 'nft' | 'stock';
  badges: Array<{
    type: BadgeType;
    label: string;
    icon: string;
    color?: string;
  }>;
}

class AssetBadgeService {
  private static instance: AssetBadgeService;
  private readonly STORAGE_KEY = 'asset_badges';

  private constructor() {}

  public static getInstance(): AssetBadgeService {
    if (!AssetBadgeService.instance) {
      AssetBadgeService.instance = new AssetBadgeService();
    }
    return AssetBadgeService.instance;
  }

  /**
   * Add badge to asset
   */
  async addBadge(
    userId: string,
    assetId: string,
    assetType: 'coin' | 'nft' | 'stock',
    badge: {
      type: BadgeType;
      label: string;
      icon: string;
      color?: string;
    }
  ): Promise<boolean> {
    try {
      const badges = await this.getAssetBadges(userId);
      const assetBadge = badges.find(b => b.assetId === assetId) || {
        assetId,
        assetType,
        badges: [],
      };

      // Check if badge already exists
      if (!assetBadge.badges.some(b => b.type === badge.type && b.label === badge.label)) {
        assetBadge.badges.push(badge);
      }

      // Update or add asset badge
      const index = badges.findIndex(b => b.assetId === assetId);
      if (index >= 0) {
        badges[index] = assetBadge;
      } else {
        badges.push(assetBadge);
      }

      await this.saveAssetBadges(userId, badges);
      return true;
    } catch (error) {
      console.error('Error adding asset badge:', error);
      return false;
    }
  }

  /**
   * Remove badge from asset
   */
  async removeBadge(
    userId: string,
    assetId: string,
    badgeType: BadgeType,
    badgeLabel: string
  ): Promise<boolean> {
    try {
      const badges = await this.getAssetBadges(userId);
      const assetBadge = badges.find(b => b.assetId === assetId);
      
      if (assetBadge) {
        assetBadge.badges = assetBadge.badges.filter(
          b => !(b.type === badgeType && b.label === badgeLabel)
        );
        await this.saveAssetBadges(userId, badges);
      }
      
      return true;
    } catch (error) {
      console.error('Error removing asset badge:', error);
      return false;
    }
  }

  /**
   * Get badges for asset
   */
  async getAssetBadges(userId: string): Promise<AssetBadge[]> {
    try {
      const data = await SecureStore.getItemAsync(`${this.STORAGE_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting asset badges:', error);
      return [];
    }
  }

  /**
   * Get badges for specific asset
   */
  async getBadgesForAsset(userId: string, assetId: string): Promise<AssetBadge | null> {
    const badges = await this.getAssetBadges(userId);
    return badges.find(b => b.assetId === assetId) || null;
  }

  /**
   * Save asset badges
   */
  private async saveAssetBadges(userId: string, badges: AssetBadge[]): Promise<void> {
    try {
      await SecureStore.setItemAsync(
        `${this.STORAGE_KEY}_${userId}`,
        JSON.stringify(badges)
      );
    } catch (error) {
      console.error('Error saving asset badges:', error);
    }
  }
}

export default AssetBadgeService;

