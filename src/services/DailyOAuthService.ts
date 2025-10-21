import AsyncStorage from '@react-native-async-storage/async-storage';

export interface DailyOAuthRecord {
  date: string; // YYYY-MM-DD format
  providers: string[];
  count: number;
}

export interface OAuthLimitStatus {
  canAddOAuth: boolean;
  remainingToday: number;
  lastAdded?: Date;
  todayCount: number;
  maxPerDay: number;
}

export default class DailyOAuthService {
  private static instance: DailyOAuthService;
  private readonly DAILY_OAUTH_KEY = 'daily_oauth_records';
  private readonly MAX_OAUTH_PER_DAY = -1; // Unlimited OAuth connections per day (Guilds removed from rewards)

  private constructor() {}

  public static getInstance(): DailyOAuthService {
    if (!DailyOAuthService.instance) {
      DailyOAuthService.instance = new DailyOAuthService();
    }
    return DailyOAuthService.instance;
  }

  /**
   * Check if user can add a new OAuth method today
   */
  async canAddOAuthToday(): Promise<OAuthLimitStatus> {
    try {
      const today = this.getTodayString();
      const records = await this.getDailyRecords();
      const todayRecord = records.find(r => r.date === today);

      const todayCount = todayRecord ? todayRecord.count : 0;
      const canAddOAuth = this.MAX_OAUTH_PER_DAY === -1 || todayCount < this.MAX_OAUTH_PER_DAY;
      const remainingToday = this.MAX_OAUTH_PER_DAY === -1 ? -1 : Math.max(0, this.MAX_OAUTH_PER_DAY - todayCount);
      
      const lastAdded = todayRecord && todayRecord.providers.length > 0 
        ? new Date(todayRecord.date) 
        : undefined;

      return {
        canAddOAuth,
        remainingToday,
        lastAdded,
        todayCount,
        maxPerDay: this.MAX_OAUTH_PER_DAY
      };
    } catch (error) {
      console.error('Error checking OAuth limit:', error);
      return {
        canAddOAuth: true, // Always allow if unlimited
        remainingToday: -1,
        todayCount: 0,
        maxPerDay: this.MAX_OAUTH_PER_DAY
      };
    }
  }

  /**
   * Record a new OAuth method addition
   */
  async recordOAuthAddition(provider: string): Promise<{ success: boolean; error?: string }> {
    try {
      const canAdd = await this.canAddOAuthToday();
      if (!canAdd.canAddOAuth) {
        return {
          success: false,
          error: 'Daily OAuth limit reached.'
        };
      }

      const today = this.getTodayString();
      const records = await this.getDailyRecords();
      const todayRecordIndex = records.findIndex(r => r.date === today);

      if (todayRecordIndex >= 0) {
        // Update existing record
        records[todayRecordIndex].providers.push(provider);
        records[todayRecordIndex].count += 1;
      } else {
        // Create new record
        records.push({
          date: today,
          providers: [provider],
          count: 1
        });
      }

      await this.saveDailyRecords(records);

      return { success: true };
    } catch (error) {
      console.error('Error recording OAuth addition:', error);
      return {
        success: false,
        error: 'Failed to record OAuth addition'
      };
    }
  }

  /**
   * Get OAuth providers added today
   */
  async getTodayOAuthProviders(): Promise<string[]> {
    try {
      const today = this.getTodayString();
      const records = await this.getDailyRecords();
      const todayRecord = records.find(r => r.date === today);
      
      return todayRecord ? todayRecord.providers : [];
    } catch (error) {
      console.error('Error getting today OAuth providers:', error);
      return [];
    }
  }

  /**
   * Get OAuth providers added on a specific date
   */
  async getOAuthProvidersForDate(date: string): Promise<string[]> {
    try {
      const records = await this.getDailyRecords();
      const record = records.find(r => r.date === date);
      
      return record ? record.providers : [];
    } catch (error) {
      console.error('Error getting OAuth providers for date:', error);
      return [];
    }
  }

  /**
   * Get daily OAuth records for the last N days
   */
  async getRecentOAuthRecords(days: number = 7): Promise<DailyOAuthRecord[]> {
    try {
      const records = await this.getDailyRecords();
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      const cutoffString = this.formatDate(cutoffDate);

      return records.filter(record => record.date >= cutoffString);
    } catch (error) {
      console.error('Error getting recent OAuth records:', error);
      return [];
    }
  }

  /**
   * Get OAuth addition statistics
   */
  async getOAuthStatistics(): Promise<{
    totalAdded: number;
    thisWeek: number;
    thisMonth: number;
    streak: number;
    mostUsedProvider: string | null;
  }> {
    try {
      const records = await this.getDailyRecords();
      
      // Calculate totals
      const totalAdded = records.reduce((sum, record) => sum + record.count, 0);
      
      // This week
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const weekAgoString = this.formatDate(weekAgo);
      const thisWeek = records
        .filter(record => record.date >= weekAgoString)
        .reduce((sum, record) => sum + record.count, 0);
      
      // This month
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      const monthAgoString = this.formatDate(monthAgo);
      const thisMonth = records
        .filter(record => record.date >= monthAgoString)
        .reduce((sum, record) => sum + record.count, 0);
      
      // Streak calculation
      const streak = this.calculateStreak(records);
      
      // Most used provider
      const providerCounts: { [key: string]: number } = {};
      records.forEach(record => {
        record.providers.forEach(provider => {
          providerCounts[provider] = (providerCounts[provider] || 0) + 1;
        });
      });
      
      const mostUsedProvider = Object.keys(providerCounts).reduce((a, b) => 
        providerCounts[a] > providerCounts[b] ? a : b, null
      );

      return {
        totalAdded,
        thisWeek,
        thisMonth,
        streak,
        mostUsedProvider
      };
    } catch (error) {
      console.error('Error getting OAuth statistics:', error);
      return {
        totalAdded: 0,
        thisWeek: 0,
        thisMonth: 0,
        streak: 0,
        mostUsedProvider: null
      };
    }
  }

  /**
   * Check if a specific provider was added today
   */
  async wasProviderAddedToday(provider: string): Promise<boolean> {
    try {
      const todayProviders = await this.getTodayOAuthProviders();
      return todayProviders.includes(provider);
    } catch (error) {
      console.error('Error checking if provider was added today:', error);
      return false;
    }
  }

  /**
   * Get next available date for OAuth addition
   */
  async getNextAvailableDate(): Promise<Date> {
    try {
      const canAdd = await this.canAddOAuthToday();
      if (canAdd.canAddOAuth) {
        return new Date(); // Can add today
      }
      
      // Return tomorrow
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      return tomorrow;
    } catch (error) {
      console.error('Error getting next available date:', error);
      return new Date();
    }
  }

  /**
   * Reset daily OAuth records (for testing or admin purposes)
   */
  async resetDailyRecords(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.DAILY_OAUTH_KEY);
    } catch (error) {
      console.error('Error resetting daily records:', error);
    }
  }

  /**
   * Clean up old records (keep only last 30 days)
   */
  async cleanupOldRecords(): Promise<void> {
    try {
      const records = await this.getDailyRecords();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const cutoffString = this.formatDate(thirtyDaysAgo);
      
      const recentRecords = records.filter(record => record.date >= cutoffString);
      await this.saveDailyRecords(recentRecords);
    } catch (error) {
      console.error('Error cleaning up old records:', error);
    }
  }

  // Helper methods
  private async getDailyRecords(): Promise<DailyOAuthRecord[]> {
    try {
      const recordsJson = await AsyncStorage.getItem(this.DAILY_OAUTH_KEY);
      return recordsJson ? JSON.parse(recordsJson) : [];
    } catch (error) {
      console.error('Error getting daily records:', error);
      return [];
    }
  }

  private async saveDailyRecords(records: DailyOAuthRecord[]): Promise<void> {
    try {
      await AsyncStorage.setItem(this.DAILY_OAUTH_KEY, JSON.stringify(records));
    } catch (error) {
      console.error('Error saving daily records:', error);
      throw error;
    }
  }

  private getTodayString(): string {
    return this.formatDate(new Date());
  }

  private formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  private calculateStreak(records: DailyOAuthRecord[]): number {
    if (records.length === 0) return 0;
    
    // Sort records by date (newest first)
    const sortedRecords = records.sort((a, b) => b.date.localeCompare(a.date));
    
    let streak = 0;
    let currentDate = new Date();
    
    for (const record of sortedRecords) {
      const recordDate = new Date(record.date);
      const daysDiff = Math.floor((currentDate.getTime() - recordDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysDiff === streak) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else {
        break;
      }
    }
    
    return streak;
  }
}
