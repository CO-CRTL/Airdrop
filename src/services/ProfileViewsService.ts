/**
 * Profile Views Service
 * 
 * Tracks total views and section-specific views
 * For wallet display sections
 */

import * as SecureStore from 'expo-secure-store';

export interface SectionViews {
  coins: number;
  nfts: number;
  credentials: number;
  referrals: number;
  barcodes: number;
  [key: string]: number;
}

class ProfileViewsService {
  private static instance: ProfileViewsService;
  private readonly STORAGE_KEY = 'profile_views';

  private constructor() {}

  public static getInstance(): ProfileViewsService {
    if (!ProfileViewsService.instance) {
      ProfileViewsService.instance = new ProfileViewsService();
    }
    return ProfileViewsService.instance;
  }

  /**
   * Track a section view
   */
  async trackSectionView(userId: string, sectionId: string): Promise<void> {
    try {
      const views = await this.getSectionViews(userId);
      views[sectionId] = (views[sectionId] || 0) + 1;
      await this.saveSectionViews(userId, views);
    } catch (error) {
      console.error('Error tracking section view:', error);
    }
  }

  /**
   * Get section views
   */
  async getSectionViews(userId: string): Promise<SectionViews> {
    try {
      const data = await SecureStore.getItemAsync(`${this.STORAGE_KEY}_${userId}`);
      if (!data) {
        return {
          coins: 0,
          nfts: 0,
          credentials: 0,
          referrals: 0,
          barcodes: 0,
        };
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting section views:', error);
      return {
        coins: 0,
        nfts: 0,
        credentials: 0,
        referrals: 0,
        barcodes: 0,
      };
    }
  }

  /**
   * Get total views
   */
  async getTotalViews(userId: string): Promise<number> {
    const views = await this.getSectionViews(userId);
    return Object.values(views).reduce((sum, count) => sum + count, 0);
  }

  /**
   * Save section views
   */
  private async saveSectionViews(userId: string, views: SectionViews): Promise<void> {
    try {
      await SecureStore.setItemAsync(
        `${this.STORAGE_KEY}_${userId}`,
        JSON.stringify(views)
      );
    } catch (error) {
      console.error('Error saving section views:', error);
    }
  }
}

export default ProfileViewsService;

