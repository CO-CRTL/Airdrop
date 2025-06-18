import { Storage } from 'aws-amplify';
import { Auth } from 'aws-amplify';
import { isConfigured } from '../aws-config';

export interface DailyDataPackage {
  userId: string;
  date: string;
  steps: number;
  clicks: number;
  miningVerified: boolean;
  rewardCalculation: any; // From RewardCalculationService
  timestamp: string;
  deviceInfo?: {
    platform: string;
    version: string;
  };
}

export interface SettlementBatch {
  batchId: string;
  timestamp: string;
  users: DailyDataPackage[];
  totalUsers: number;
  totalRewards: number;
  onlineUsersWindow: number;
}

class S3StorageService {
  private static instance: S3StorageService;

  private constructor() {}

  public static getInstance(): S3StorageService {
    if (!S3StorageService.instance) {
      S3StorageService.instance = new S3StorageService();
    }
    return S3StorageService.instance;
  }

  private validateStorageConfig(): void {
    if (!isConfigured) {
      throw new Error('AWS Amplify is not properly configured. Please check your environment variables.');
    }
    
    // Check if we have a bucket name configured
    const bucket = process.env.EXPO_PUBLIC_S3_BUCKET_NAME || process.env.S3_BUCKET_NAME;
    if (!bucket) {
      throw new Error('S3 bucket name is not configured. Please set EXPO_PUBLIC_S3_BUCKET_NAME environment variable.');
    }
  }

  /**
   * Store daily user data to S3 for later settlement
   */
  public async storeDailyData(data: DailyDataPackage): Promise<string> {
    try {
      this.validateStorageConfig();
      
      const user = await Auth.currentAuthenticatedUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const key = `daily-data/${data.date}/${data.userId}.json`;
      
      const result = await Storage.put(key, JSON.stringify(data), {
        level: 'protected',
        contentType: 'application/json',
        metadata: {
          userId: data.userId,
          date: data.date,
          verified: data.miningVerified.toString(),
          timestamp: data.timestamp
        }
      });

      console.log('Daily data stored to S3:', key);
      return key;
    } catch (error) {
      console.error('Error storing daily data to S3:', error);
      throw error;
    }
  }

  /**
   * Retrieve daily data for a specific user and date
   */
  public async getDailyData(userId: string, date: string): Promise<DailyDataPackage | null> {
    try {
      const key = `daily-data/${date}/${userId}.json`;
      
      const result = await Storage.get(key, { 
        level: 'protected',
        download: true 
      });

      if (result.Body) {
        const data = JSON.parse(result.Body.toString());
        return data as DailyDataPackage;
      }

      return null;
    } catch (error) {
      console.error('Error retrieving daily data from S3:', error);
      return null;
    }
  }

  /**
   * List all users who have data for a specific date (used by Lambda)
   */
  public async listUsersForDate(date: string): Promise<string[]> {
    try {
      const result = await Storage.list(`daily-data/${date}/`, {
        level: 'protected'
      });

      const userIds = result.results?.map(item => {
        const filename = item.key?.split('/').pop();
        return filename?.replace('.json', '') || '';
      }).filter(Boolean) || [];

      return userIds;
    } catch (error) {
      console.error('Error listing users for date:', error);
      return [];
    }
  }

  /**
   * Store settlement batch data (used by Lambda before on-chain settlement)
   */
  public async storeSettlementBatch(batch: SettlementBatch): Promise<string> {
    try {
      const key = `settlement-batches/${batch.timestamp}/${batch.batchId}.json`;
      
      const result = await Storage.put(key, JSON.stringify(batch), {
        level: 'public',
        contentType: 'application/json',
        metadata: {
          batchId: batch.batchId,
          timestamp: batch.timestamp,
          totalUsers: batch.totalUsers.toString(),
          totalRewards: batch.totalRewards.toString()
        }
      });

      console.log('Settlement batch stored to S3:', key);
      return key;
    } catch (error) {
      console.error('Error storing settlement batch to S3:', error);
      throw error;
    }
  }

  /**
   * Get settlement batch data
   */
  public async getSettlementBatch(batchId: string, timestamp: string): Promise<SettlementBatch | null> {
    try {
      const key = `settlement-batches/${timestamp}/${batchId}.json`;
      
      const result = await Storage.get(key, { 
        level: 'public',
        download: true 
      });

      if (result.Body) {
        const data = JSON.parse(result.Body.toString());
        return data as SettlementBatch;
      }

      return null;
    } catch (error) {
      console.error('Error retrieving settlement batch from S3:', error);
      return null;
    }
  }

  /**
   * Store user data locally before daily settlement
   */
  public async storeLocalData(userId: string, data: any): Promise<boolean> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const key = `local-data/${today}/${userId}.json`;
      
      await Storage.put(key, JSON.stringify({
        ...data,
        timestamp: new Date().toISOString(),
        localStored: true
      }), {
        level: 'private',
        contentType: 'application/json'
      });

      return true;
    } catch (error) {
      console.error('Error storing local data:', error);
      return false;
    }
  }

  /**
   * Clean up old data (retention policy)
   */
  public async cleanupOldData(daysToKeep: number = 30): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
      
      // This would typically trigger a Lambda function for bulk cleanup
      console.log(`Cleanup requested for data older than ${cutoffDate.toISOString()}`);
      
      // TODO: Implement cleanup logic or trigger Lambda
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }
}

export default S3StorageService.getInstance(); 