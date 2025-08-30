import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/api';
import { DynamoDBClient, PutItemCommand, GetItemCommand, UpdateItemCommand, ScanCommand } from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';
import { defineFunction } from '@aws-amplify/backend';

export interface SettlementData {
  userId: string;
  amount: number;
  type: 'daily' | 'bonus' | 'referral';
  timestamp: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
}

export interface SettlementResult {
  success: boolean;
  settlementId?: string;
  error?: string;
}

export default class SettlementOrchestratorService {
  private static instance: SettlementOrchestratorService;
  private dynamoClient: DynamoDBClient;

  private constructor() {
    this.dynamoClient = new DynamoDBClient({ region: 'us-east-1' });
  }

  public static getInstance(): SettlementOrchestratorService {
    if (!SettlementOrchestratorService.instance) {
      SettlementOrchestratorService.instance = new SettlementOrchestratorService();
    }
    return SettlementOrchestratorService.instance;
  }

  async prepareDailyData(steps: number, clicks: number, adWatched: boolean): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Calculate daily rewards
      const stepReward = Math.floor(steps / 1000); // 1 CO per 1000 steps
      const clickReward = Math.floor(clicks / 10); // 1 CO per 10 clicks
      const adBonus = adWatched ? 5 : 0; // 5 CO bonus for watching ad
      
      const totalReward = stepReward + clickReward + adBonus;

      if (totalReward <= 0) {
        return false; // No rewards to process
      }

      // Create settlement record
      const settlementRecord = {
        id: `settlement-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        userId: user.username,
        amount: totalReward,
        type: 'daily',
          timestamp: new Date().toISOString(),
        status: 'pending',
        details: {
          steps,
          clicks,
          adWatched,
          stepReward,
          clickReward,
          adBonus
        }
      };

      await this.dynamoClient.send(new PutItemCommand({
        TableName: 'Settlements',
        Item: marshall(settlementRecord)
      }));

      return true;
    } catch (error) {
      console.error('Failed to prepare daily data:', error);
      return false;
    }
  }

  async processSettlement(settlementId: string): Promise<SettlementResult> {
    try {
      // Get settlement record
      const result = await this.dynamoClient.send(new GetItemCommand({
        TableName: 'Settlements',
        Key: marshall({ id: settlementId })
      }));

      if (!result.Item) {
        return { success: false, error: 'Settlement not found' };
      }

      const settlement = unmarshall(result.Item);
      
      if (settlement.status !== 'pending') {
        return { success: false, error: 'Settlement already processed' };
      }

      // Update status to processing
      await this.dynamoClient.send(new UpdateItemCommand({
        TableName: 'Settlements',
        Key: marshall({ id: settlementId }),
        UpdateExpression: 'SET #status = :status, #updatedAt = :updatedAt',
        ExpressionAttributeNames: {
          '#status': 'status',
          '#updatedAt': 'updatedAt'
        },
        ExpressionAttributeValues: marshall({
          ':status': 'processing',
          ':updatedAt': new Date().toISOString()
        })
      }));

      // Here you would integrate with your blockchain service
      // For now, we'll simulate successful processing
      const processingSuccessful = true; // Replace with actual blockchain call

      if (!processingSuccessful) {
        // Update status to failed
        await this.dynamoClient.send(new UpdateItemCommand({
          TableName: 'Settlements',
          Key: marshall({ id: settlementId }),
          UpdateExpression: 'SET #status = :status, #updatedAt = :updatedAt',
          ExpressionAttributeNames: {
            '#status': 'status',
            '#updatedAt': 'updatedAt'
          },
          ExpressionAttributeValues: marshall({
            ':status': 'failed',
            ':updatedAt': new Date().toISOString()
          })
        }));

        return { success: false, error: 'Failed to process settlement on blockchain' };
      }

      // Update status to completed
      await this.dynamoClient.send(new UpdateItemCommand({
        TableName: 'Settlements',
        Key: marshall({ id: settlementId }),
        UpdateExpression: 'SET #status = :status, #updatedAt = :updatedAt',
        ExpressionAttributeNames: {
          '#status': 'status',
          '#updatedAt': 'updatedAt'
        },
        ExpressionAttributeValues: marshall({
          ':status': 'completed',
          ':updatedAt': new Date().toISOString()
        })
      }));

      return {
        success: true, 
        settlementId 
      };
    } catch (error) {
      console.error('Failed to process settlement:', error);
      return {
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async getUserSettlements(userId: string): Promise<SettlementData[]> {
    try {
      const result = await this.dynamoClient.send(new ScanCommand({
        TableName: 'Settlements',
        FilterExpression: '#userId = :userId',
        ExpressionAttributeNames: {
          '#userId': 'userId'
        },
        ExpressionAttributeValues: marshall({
          ':userId': userId
        })
      }));

      return (result.Items || []).map(item => unmarshall(item) as SettlementData);
    } catch (error) {
      console.error('Failed to get user settlements:', error);
      return [];
    }
  }

  async getSettlementStats(): Promise<{ total: number; pending: number; processing: number; completed: number; failed: number }> {
    try {
      const result = await this.dynamoClient.send(new ScanCommand({
        TableName: 'Settlements'
      }));

      const settlements = (result.Items || []).map(item => unmarshall(item));

      return {
        total: settlements.length,
        pending: settlements.filter(s => s.status === 'pending').length,
        processing: settlements.filter(s => s.status === 'processing').length,
        completed: settlements.filter(s => s.status === 'completed').length,
        failed: settlements.filter(s => s.status === 'failed').length
      };
    } catch (error) {
      console.error('Failed to get settlement stats:', error);
      return { total: 0, pending: 0, processing: 0, completed: 0, failed: 0 };
    }
  }
}

// Export the function for Amplify Gen 2
export const settlementOrchestratorService = defineFunction({
  name: 'settlementOrchestratorService',
  entry: './SettlementOrchestratorService.ts'
}); 