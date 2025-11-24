/**
 * TabPopularityService
 * Tracks tab popularity for personalized and global ordering
 * - Logged-in users: Personalized counter based on their usage
 * - Non-logged-in users: Global most viewed counter
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export type MarketTab = 'all' | 'co' | 'py' | 'fun' | 'stocks' | 'ticker' | 'tickets' | 'marketplace' | 'cloud' | 'collab';

export interface TabViewRecord {
  tab: MarketTab;
  viewCount: number;
  lastViewed: Date;
  userId?: string; // undefined for global views
}

export interface TabPopularityData {
  personalized: Map<MarketTab, TabViewRecord>;
  global: Map<MarketTab, TabViewRecord>;
}

class TabPopularityService {
  private static instance: TabPopularityService;
  private popularityData: TabPopularityData = {
    personalized: new Map(),
    global: new Map(),
  };

  private readonly STORAGE_KEY_PERSONAL = 'tab_popularity_personal';
  private readonly STORAGE_KEY_GLOBAL = 'tab_popularity_global';

  private constructor() {
    this.loadPopularityData();
  }

  public static getInstance(): TabPopularityService {
    if (!TabPopularityService.instance) {
      TabPopularityService.instance = new TabPopularityService();
    }
    return TabPopularityService.instance;
  }

  /**
   * Record a tab view
   */
  async recordTabView(tab: MarketTab, userId?: string): Promise<void> {
    try {
      const now = new Date();
      
      if (userId) {
        // Personalized tracking for logged-in users
        const key = `${this.STORAGE_KEY_PERSONAL}_${userId}`;
        const personalData = await this.getPersonalPopularity(userId);
        
        const existing = personalData.get(tab);
        if (existing) {
          existing.viewCount += 1;
          existing.lastViewed = now;
        } else {
          personalData.set(tab, {
            tab,
            viewCount: 1,
            lastViewed: now,
            userId,
          });
        }
        
        await AsyncStorage.setItem(key, JSON.stringify(Array.from(personalData.entries())));
        this.popularityData.personalized = personalData;
      } else {
        // Global tracking for non-logged-in users
        const globalData = await this.getGlobalPopularity();
        
        const existing = globalData.get(tab);
        if (existing) {
          existing.viewCount += 1;
          existing.lastViewed = now;
        } else {
          globalData.set(tab, {
            tab,
            viewCount: 1,
            lastViewed: now,
          });
        }
        
        await AsyncStorage.setItem(this.STORAGE_KEY_GLOBAL, JSON.stringify(Array.from(globalData.entries())));
        this.popularityData.global = globalData;
      }
    } catch (error) {
      console.error('Error recording tab view:', error);
    }
  }

  /**
   * Get personalized popularity for a user
   */
  async getPersonalPopularity(userId: string): Promise<Map<MarketTab, TabViewRecord>> {
    try {
      const key = `${this.STORAGE_KEY_PERSONAL}_${userId}`;
      const stored = await AsyncStorage.getItem(key);
      
      if (stored) {
        const entries = JSON.parse(stored) as Array<[MarketTab, TabViewRecord]>;
        const map = new Map<MarketTab, TabViewRecord>();
        
        entries.forEach(([tab, record]) => {
          map.set(tab, {
            ...record,
            lastViewed: new Date(record.lastViewed),
          });
        });
        
        return map;
      }
    } catch (error) {
      console.error('Error loading personal popularity:', error);
    }
    
    return new Map();
  }

  /**
   * Get global popularity (for non-logged-in users)
   */
  async getGlobalPopularity(): Promise<Map<MarketTab, TabViewRecord>> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY_GLOBAL);
      
      if (stored) {
        const entries = JSON.parse(stored) as Array<[MarketTab, TabViewRecord]>;
        const map = new Map<MarketTab, TabViewRecord>();
        
        entries.forEach(([tab, record]) => {
          map.set(tab, {
            ...record,
            lastViewed: new Date(record.lastViewed),
          });
        });
        
        return map;
      }
    } catch (error) {
      console.error('Error loading global popularity:', error);
    }
    
    return new Map();
  }

  /**
   * Get ordered tabs by popularity
   */
  async getOrderedTabs(userId?: string): Promise<MarketTab[]> {
    try {
      let popularity: Map<MarketTab, TabViewRecord>;
      
      if (userId) {
        // Use personalized data for logged-in users
        popularity = await this.getPersonalPopularity(userId);
      } else {
        // Use global data for non-logged-in users
        popularity = await this.getGlobalPopularity();
      }

      // All possible tabs
      const allTabs: MarketTab[] = [
        'all',
        'co',
        'py',
        'fun',
        'ticker',
        'tickets',
        'marketplace',
        'stocks',
        'cloud',
        'collab',
      ];

      // Get all tabs with their view counts (including 0 views)
      const allTabsWithCounts: Array<[MarketTab, number]> = allTabs.map(tab => {
        const record = popularity.get(tab);
        return [tab, record?.viewCount || 0];
      });

      // Sort by view count (descending) - tabs with higher view counts first
      const sortedTabs = allTabsWithCounts
        .sort((a, b) => {
          // Primary sort: View count (descending)
          return b[1] - a[1];
        })
        .map(([tab]) => tab);

      return sortedTabs;
    } catch (error) {
      console.error('Error getting ordered tabs:', error);
      // Return empty array - let the UI handle loading/empty state
      return [];
    }
  }

  /**
   * Get tab view count
   */
  async getTabViewCount(tab: MarketTab, userId?: string): Promise<number> {
    try {
      let popularity: Map<MarketTab, TabViewRecord>;
      
      if (userId) {
        popularity = await this.getPersonalPopularity(userId);
      } else {
        popularity = await this.getGlobalPopularity();
      }

      const record = popularity.get(tab);
      return record?.viewCount || 0;
    } catch (error) {
      console.error('Error getting tab view count:', error);
      return 0;
    }
  }

  /**
   * Get all tabs with their view counts
   */
  async getTabsWithViewCounts(userId?: string): Promise<Array<{ tab: MarketTab; viewCount: number }>> {
    try {
      let popularity: Map<MarketTab, TabViewRecord>;
      
      if (userId) {
        popularity = await this.getPersonalPopularity(userId);
      } else {
        popularity = await this.getGlobalPopularity();
      }

      const allTabs: MarketTab[] = [
        'all',
        'co',
        'py',
        'fun',
        'ticker',
        'tickets',
        'marketplace',
        'stocks',
        'cloud',
        'collab',
      ];

      return allTabs.map(tab => {
        const record = popularity.get(tab);
        return {
          tab,
          viewCount: record?.viewCount || 0,
        };
      });
    } catch (error) {
      console.error('Error getting tabs with view counts:', error);
      return [];
    }
  }

  /**
   * Load popularity data on initialization
   */
  private async loadPopularityData(): Promise<void> {
    try {
      this.popularityData.global = await this.getGlobalPopularity();
    } catch (error) {
      console.error('Error loading popularity data:', error);
    }
  }

  /**
   * Reset popularity data (for testing or user preference reset)
   */
  async resetPopularity(userId?: string): Promise<void> {
    try {
      if (userId) {
        const key = `${this.STORAGE_KEY_PERSONAL}_${userId}`;
        await AsyncStorage.removeItem(key);
        this.popularityData.personalized.clear();
      } else {
        await AsyncStorage.removeItem(this.STORAGE_KEY_GLOBAL);
        this.popularityData.global.clear();
      }
    } catch (error) {
      console.error('Error resetting popularity:', error);
    }
  }
}

export default TabPopularityService.getInstance();

