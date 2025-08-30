import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/api';
import { DynamoDBClient, PutItemCommand, GetItemCommand, UpdateItemCommand, ScanCommand } from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';
import { defineFunction } from '@aws-amplify/backend';
import AdService from '../../src/services/AdService';

interface UserBalance {
  userId: string;
  coBalance: number;
  lastMined: string;
  totalMined: number;
}

interface MiningResult {
  success: boolean;
  coEarned: number;
  newBalance: number;
  error?: string;
}

class MiningService {
  private static instance: MiningService;
  private readonly MINING_REWARD = 1.0; // CO per successful ad watch

  private constructor() {}

  public static getInstance(): MiningService {
    if (!MiningService.instance) {
      MiningService.instance = new MiningService();
    }
    return MiningService.instance;
  }

  /**
   * Core mining flow: Watch ad → Verify → Earn CO
   */
  public async mine(): Promise<MiningResult> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        return { success: false, coEarned: 0, newBalance: 0, error: 'Not authenticated' };
      }

      // Check if user already mined today
      const canMine = await this.canMineToday(user.username);
      if (!canMine) {
        return { success: false, coEarned: 0, newBalance: 0, error: 'Already mined today' };
      }

      // Show ad for verification
      const adService = AdService.getInstance();
      const adWatched = await adService.showRewardedAd();
      
      if (!adWatched) {
        return { success: false, coEarned: 0, newBalance: 0, error: 'Ad verification failed' };
      }

      // Award CO tokens
      const result = await this.awardCoins(user.username, this.MINING_REWARD);
      
      if (result.success) {
        console.log(`Mining successful: +${this.MINING_REWARD} CO`);
        return {
          success: true,
          coEarned: this.MINING_REWARD,
          newBalance: result.newBalance,
        };
      } else {
        return { success: false, coEarned: 0, newBalance: 0, error: result.error };
      }
    } catch (error) {
      console.error('Mining failed:', error);
      return { success: false, coEarned: 0, newBalance: 0, error: 'Mining failed' };
    }
  }

  /**
   * Get user's current CO balance
   */
  public async getBalance(): Promise<number> {
    try {
      const user = await getCurrentUser();
      if (!user) return 0;

             const dynamoClient = new DynamoDBClient({ region: 'us-east-1' });
       const result = await dynamoClient.send(new GetItemCommand({
         TableName: 'Users',
         Key: marshall({ id: user.username })
       }));

       const userData = unmarshall(result.Item);
       return userData.coBalance || 0;
    } catch (error) {
      console.error('Failed to get balance:', error);
      return 0;
    }
  }

  /**
   * Check if user can mine today (once per day limit)
   */
  private async canMineToday(userId: string): Promise<boolean> {
    try {
      const today = new Date().toISOString().split('T')[0];
      
             const dynamoClient = new DynamoDBClient({ region: 'us-east-1' });
       const result = await dynamoClient.send(new GetItemCommand({
         TableName: 'Users',
         Key: marshall({ id: userId })
       }));

       const lastMined = unmarshall(result.Item)?.lastMined;
      if (!lastMined) return true;

      const lastMinedDate = new Date(lastMined).toISOString().split('T')[0];
      return lastMinedDate !== today;
    } catch (error) {
      console.error('Failed to check mining status:', error);
      return false;
    }
  }

  /**
   * Award CO coins to user and update balance
   */
  private async awardCoins(userId: string, amount: number): Promise<{success: boolean, newBalance: number, error?: string}> {
    try {
      const now = new Date().toISOString();
      
             const dynamoClient = new DynamoDBClient({ region: 'us-east-1' });
       const result = await dynamoClient.send(new UpdateItemCommand({
         TableName: 'Users',
         Key: marshall({ id: userId }),
         UpdateExpression: 'SET #coBalance = #coBalance + :amount, #totalMined = #totalMined + :amount, #lastMined = :now',
         ExpressionAttributeNames: {
           '#coBalance': 'coBalance',
           '#totalMined': 'totalMined',
           '#lastMined': 'lastMined'
         },
         ExpressionAttributeValues: marshall({
           ':amount': amount,
           ':now': now
         })
       }));

       const newBalance = result.Attributes?.coBalance || 0;
      
      return { success: true, newBalance };
    } catch (error) {
      console.error('Failed to award coins:', error);
      return { success: false, newBalance: 0, error: 'Database update failed' };
    }
  }

  /**
   * Get user's mining stats
   */
  public async getStats(): Promise<{balance: number, totalMined: number, lastMined: string | null}> {
    try {
      const user = await getCurrentUser();
      if (!user) return { balance: 0, totalMined: 0, lastMined: null };

             const dynamoClient = new DynamoDBClient({ region: 'us-east-1' });
       const result = await dynamoClient.send(new GetItemCommand({
         TableName: 'Users',
         Key: marshall({ id: user.username })
       }));

       const userData = unmarshall(result.Item);
       return {
         balance: userData.coBalance || 0,
         totalMined: userData.totalMined || 0,
         lastMined: userData.lastMined || null
       };
    } catch (error) {
      console.error('Failed to get stats:', error);
      return { balance: 0, totalMined: 0, lastMined: null };
    }
  }
}

export default MiningService; 