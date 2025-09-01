import { getCurrentUser } from 'aws-amplify/auth';
import type { Schema } from '../../amplify/data/resource';
import DynamoDBService from './DynamoDBService';
import ClickService from './ClickService';
import { client } from '../aws-config';

export interface DailyActivityData {
  stepsCount: number;
  clicksCount: number;
  date: string;
  isVerified: boolean;
  coEarned: number;
}

export interface UserActivityStats {
  totalSteps: number;
  totalClicks: number;
  totalCOEarned: number;
  dailySteps: number;
  dailyClicks: number;
  lastMined?: string;
}

export default class ActivityDataService {
  private static instance: ActivityDataService;
  private dynamoService: DynamoDBService;
  private clickService: typeof ClickService;

  private constructor() {
    this.dynamoService = DynamoDBService.getInstance();
    this.clickService = ClickService;
  }

  public static getInstance(): ActivityDataService {
    if (!ActivityDataService.instance) {
      ActivityDataService.instance = new ActivityDataService();
    }
    return ActivityDataService.instance;
  }

  /**
   * Get today's activity data for mining calculations
   */
  async getTodayActivityData(): Promise<DailyActivityData> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const today = new Date().toISOString().split('T')[0];
      
      // Get today's clicks from ClickService
      const todayClicks = await this.clickService.getUserClicks(user.userId);
      const todayClickCount = todayClicks.filter(click => {
        const clickDate = new Date(click.timestamp).toISOString().split('T')[0];
        return clickDate === today;
      }).length;

      // Get today's steps from ActivityStats
      const todaySteps = await this.getTodaySteps(user.userId, today);

      // Check if user has already mined today
      const hasMinedToday = await this.hasMinedToday(user.userId, today);

      return {
        stepsCount: todaySteps,
        clicksCount: todayClickCount,
        date: today,
        isVerified: hasMinedToday,
        coEarned: 0 // Will be calculated by reward service
      };
    } catch (error) {
      console.error('Error getting today\'s activity data:', error);
      return {
        stepsCount: 0,
        clicksCount: 0,
        date: new Date().toISOString().split('T')[0],
        isVerified: false,
        coEarned: 0
      };
    }
  }

  /**
   * Get today's step count from ActivityStats
   */
  private async getTodaySteps(userId: string, date: string): Promise<number> {
    try {
      const { data: activityStats } = await client.models.ActivityStats.list({
        filter: {
          userId: { eq: userId },
          date: { eq: date }
        }
      });

      if (activityStats && activityStats.length > 0) {
        return activityStats[0].dailySteps || 0;
      }

      return 0;
    } catch (error) {
      console.error('Error getting today\'s steps:', error);
      return 0;
    }
  }

  /**
   * Check if user has already mined today
   */
  private async hasMinedToday(userId: string, date: string): Promise<boolean> {
    try {
      const { data: miningVerifications } = await client.models.MiningVerification.list({
        filter: {
          userId: { eq: userId },
          date: { eq: date },
          isVerified: { eq: true }
        }
      });

      return miningVerifications && miningVerifications.length > 0;
    } catch (error) {
      console.error('Error checking if user mined today:', error);
      return false;
    }
  }

  /**
   * Get comprehensive user activity stats
   */
  async getUserActivityStats(): Promise<UserActivityStats> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Get user stats from DynamoDB
      const userStats = await this.dynamoService.getUserStats(user.userId);
      
      // Get today's activity data
      const todayData = await this.getTodayActivityData();

      return {
        totalSteps: userStats?.totalSteps || 0,
        totalClicks: userStats?.totalClicks || 0,
        totalCOEarned: userStats?.totalCOEarned || 0,
        dailySteps: todayData.stepsCount,
        dailyClicks: todayData.clicksCount,
        lastMined: userStats?.lastMined
      };
    } catch (error) {
      console.error('Error getting user activity stats:', error);
      return {
        totalSteps: 0,
        totalClicks: 0,
        totalCOEarned: 0,
        dailySteps: 0,
        dailyClicks: 0
      };
    }
  }

  /**
   * Update user's daily activity stats
   */
  async updateDailyActivityStats(
    userId: string, 
    date: string, 
    steps: number, 
    clicks: number, 
    coEarned: number
  ): Promise<boolean> {
    try {
      // Check if ActivityStats record exists for today
      const { data: existingStats } = await client.models.ActivityStats.list({
        filter: {
          userId: { eq: userId },
          date: { eq: date }
        }
      });

      if (existingStats && existingStats.length > 0) {
        // Update existing record
        await client.models.ActivityStats.update({
          id: existingStats[0].id,
          dailySteps: steps,
          dailyClicks: clicks,
          dailyCOEarned: coEarned
        });
      } else {
        // Create new record
        await client.models.ActivityStats.create({
          userId,
          date: new Date(date),
          dailySteps: steps,
          dailyClicks: clicks,
          dailyCOEarned: coEarned,
          onlineTime: 0
        });
      }

      return true;
    } catch (error) {
      console.error('Error updating daily activity stats:', error);
      return false;
    }
  }

  /**
   * Get user's mining history
   */
  async getMiningHistory(userId: string, limit: number = 30): Promise<DailyActivityData[]> {
    try {
      const { data: miningVerifications } = await client.models.MiningVerification.list({
        filter: {
          userId: { eq: userId }
        }
      });

      if (!miningVerifications) {
        return [];
      }

      return miningVerifications
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, limit)
        .map(record => ({
          stepsCount: record.stepsCount || 0,
          clicksCount: record.clicksCount || 0,
          date: record.date,
          isVerified: record.isVerified,
          coEarned: record.coEarned || 0
        }));
    } catch (error) {
      console.error('Error getting mining history:', error);
      return [];
    }
  }
}
