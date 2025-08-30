import { uploadData, getUrl, remove, list } from 'aws-amplify/storage';
import { getCurrentUser } from 'aws-amplify/auth';
import { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export interface DailyDataPackage {
  userId: string;
  date: string;
  steps: number;
  clicks: number;
  miningVerified: boolean;
  rewardCalculation?: any;
  timestamp: string;
  deviceInfo: {
    platform: 'mobile' | 'web';
    version: string;
  };
}

export interface SettlementBatch {
  batchId: string;
  timestamp: string;
  users: any[];
  totalUsers: number;
  totalRewards: number;
  onlineUsersWindow: number;
}

export default class S3StorageService {
  private static instance: S3StorageService;
  private s3Client: S3Client;

  private constructor() {
    this.s3Client = new S3Client({ region: 'us-east-1' });
  }

  public static getInstance(): S3StorageService {
    if (!S3StorageService.instance) {
      S3StorageService.instance = new S3StorageService();
    }
    return S3StorageService.instance;
  }

  async storeDailyData(data: DailyDataPackage): Promise<boolean> {
    try {
      // Get current user to verify authentication
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const key = `daily-data/${data.userId}/${data.date}.json`;
      const dataString = JSON.stringify(data);

      await uploadData({
        key,
        data: dataString,
        options: {
        contentType: 'application/json',
          accessLevel: 'private'
        }
      });

      console.log(`Daily data stored for user ${data.userId} on ${data.date}`);
      return true;
    } catch (error) {
      console.error('Failed to store daily data:', error);
      return false;
    }
  }

  async getDailyData(userId: string, date: string): Promise<DailyDataPackage | null> {
    try {
      // Get current user to verify authentication
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const key = `daily-data/${userId}/${date}.json`;
      
      try {
        const url = await getUrl({
          key,
          options: {
            accessLevel: 'private',
            validateObjectExistence: true
          }
        });

        const response = await fetch(url.url);
        if (!response.ok) {
          return null;
        }

        const data = await response.json();
        return data as DailyDataPackage;
      } catch (error) {
        // File doesn't exist
        return null;
      }
    } catch (error) {
      console.error('Failed to get daily data:', error);
      return null;
    }
  }

  async storeSettlementBatch(batch: SettlementBatch): Promise<boolean> {
    try {
      // Get current user to verify authentication
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const key = `settlements/${batch.batchId}.json`;
      const dataString = JSON.stringify(batch);

      await uploadData({
        key,
        data: dataString,
        options: {
          contentType: 'application/json',
          accessLevel: 'private'
        }
      });

      console.log(`Settlement batch stored: ${batch.batchId}`);
      return true;
    } catch (error) {
      console.error('Failed to store settlement batch:', error);
      return false;
    }
  }

  async getSettlementBatch(batchId: string): Promise<SettlementBatch | null> {
    try {
      // Get current user to verify authentication
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const key = `settlements/${batchId}.json`;
      
      try {
        const url = await getUrl({
          key,
          options: {
            accessLevel: 'private',
            validateObjectExistence: true
          }
        });

        const response = await fetch(url.url);
        if (!response.ok) {
          return null;
        }

        const data = await response.json();
        return data as SettlementBatch;
      } catch (error) {
        // File doesn't exist
        return null;
      }
    } catch (error) {
      console.error('Failed to get settlement batch:', error);
      return null;
    }
  }

  async listUsersForDate(date: string): Promise<string[]> {
    try {
      // Get current user to verify authentication
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const prefix = `daily-data/`;
      
      try {
        const result = await list({
          prefix,
          options: {
            accessLevel: 'private'
          }
        });

        const userIds = result.results?.map(item => {
          const key = item.key;
          if (key && key.includes(`/${date}.json`)) {
            const parts = key.split('/');
            return parts[1]; // userId is the second part
          }
          return null;
        }).filter(Boolean) as string[];

        return [...new Set(userIds)]; // Remove duplicates
      } catch (error) {
        console.error('Failed to list users for date:', error);
        return [];
      }
    } catch (error) {
      console.error('Failed to list users for date:', error);
      return [];
    }
  }

  async deleteDailyData(userId: string, date: string): Promise<boolean> {
    try {
      // Get current user to verify authentication
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const key = `daily-data/${userId}/${date}.json`;

      await remove({
        key,
        options: {
          accessLevel: 'private'
        }
      });

      console.log(`Daily data deleted for user ${userId} on ${date}`);
      return true;
    } catch (error) {
      console.error('Failed to delete daily data:', error);
      return false;
    }
  }

  async deleteSettlementBatch(batchId: string): Promise<boolean> {
    try {
      // Get current user to verify authentication
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const key = `settlements/${batchId}.json`;

      await remove({
        key,
        options: {
          accessLevel: 'private'
        }
      });

      console.log(`Settlement batch deleted: ${batchId}`);
      return true;
    } catch (error) {
      console.error('Failed to delete settlement batch:', error);
      return false;
    }
  }
}

export default S3StorageService.getInstance(); 