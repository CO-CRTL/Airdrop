import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface UserStats {
  totalClicks: number;
  totalSteps: number;
  lastMined?: string;
  totalCOEarned: number;
}

export default class DynamoDBService {
  private static instance: DynamoDBService;

  private constructor() {}

  public static getInstance(): DynamoDBService {
    if (!DynamoDBService.instance) {
      DynamoDBService.instance = new DynamoDBService();
    }
    return DynamoDBService.instance;
  }

  async getUserStats(userId: string): Promise<UserStats | null> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Get user data from Amplify
      const { data: userData } = await client.models.User.get({ id: userId });
      
      if (userData) {
        return {
          totalClicks: userData.totalClicks || 0,
          totalSteps: userData.totalSteps || 0,
          totalCOEarned: userData.totalCOEarned || 0
        };
      }

      return null;
    } catch (error) {
      console.error('Error fetching user stats:', error);
      return null;
    }
  }

  async updateUserStats(userId: string, stats: Partial<UserStats>): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Update user data in Amplify
      await client.models.User.update({
        id: userId,
        totalClicks: stats.totalClicks,
        totalSteps: stats.totalSteps,
        totalCOEarned: stats.totalCOEarned
      });

      return true;
    } catch (error) {
      console.error('Error updating user stats:', error);
      return false;
    }
  }

  async createActivityStats(userId: string, stats: {
    dailyClicks: number;
    dailySteps: number;
    dailyCOEarned: number;
    onlineTime: number;
  }): Promise<boolean> {
    try {
      await client.models.ActivityStats.create({
        userId,
        date: new Date().toISOString().split('T')[0], // YYYY-MM-DD format
        dailyClicks: stats.dailyClicks,
        dailySteps: stats.dailySteps,
        dailyCOEarned: stats.dailyCOEarned,
        onlineTime: stats.onlineTime
      });

      return true;
    } catch (error) {
      console.error('Error creating activity stats:', error);
      return false;
    }
  }

  async createMiningSession(userId: string, sessionData: {
    startTime: string;
    endTime?: string;
    clicks: number;
    steps: number;
    coEarned: number;
    isActive: boolean;
  }): Promise<boolean> {
    try {
      await client.models.MiningSession.create({
        userId,
        startTime: sessionData.startTime,
        endTime: sessionData.endTime,
        clicks: sessionData.clicks,
        steps: sessionData.steps,
        coEarned: sessionData.coEarned,
        isActive: sessionData.isActive
      });

      return true;
    } catch (error) {
      console.error('Error creating mining session:', error);
      return false;
    }
  }
}
