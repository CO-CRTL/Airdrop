import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/api';
import { DynamoDBClient, PutItemCommand, GetItemCommand, UpdateItemCommand, ScanCommand } from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';
import { defineFunction } from '@aws-amplify/backend';
import CardanoBlockchainService, { AirdropTransaction, TokenClaim } from '../../src/services/CardanoBlockchainService';

export interface AirdropCreate {
  userId: string;
  amount: number;
  type: 'daily' | 'bonus' | 'referral';
  description?: string;
}

export interface AirdropResult {
  success: boolean;
  transactionId?: string;
  error?: string;
}

export default class AirdropService {
  private static instance: AirdropService;
  private dynamoClient: DynamoDBClient;
  private cardanoService: CardanoBlockchainService;

  private constructor() {
    this.dynamoClient = new DynamoDBClient({ region: 'us-east-1' });
    this.cardanoService = new CardanoBlockchainService();
  }

  public static getInstance(): AirdropService {
    if (!AirdropService.instance) {
      AirdropService.instance = new AirdropService();
    }
    return AirdropService.instance;
  }

  async createAirdrop(airdrop: AirdropCreate): Promise<string | null> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Create airdrop record in DynamoDB
      const airdropRecord = {
        id: `airdrop-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        userId: airdrop.userId,
        amount: airdrop.amount,
        type: airdrop.type,
        description: airdrop.description || '',
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await this.dynamoClient.send(new PutItemCommand({
        TableName: 'Airdrops',
        Item: marshall(airdropRecord)
      }));

      return airdropRecord.id;
    } catch (error) {
      console.error('Failed to create airdrop:', error);
      return null;
    }
  }

  async processAirdrop(airdropId: string): Promise<AirdropResult> {
    try {
      // Get airdrop record
      const result = await this.dynamoClient.send(new GetItemCommand({
        TableName: 'Airdrops',
        Key: marshall({ id: airdropId })
      }));

      if (!result.Item) {
        return { success: false, error: 'Airdrop not found' };
      }

      const airdrop = unmarshall(result.Item);
      
      if (airdrop.status !== 'pending') {
        return { success: false, error: 'Airdrop already processed' };
      }

      // Process the airdrop on Cardano blockchain
      const transaction = await this.cardanoService.processAirdrop({
        userId: airdrop.userId,
        amount: airdrop.amount,
        type: airdrop.type
      });

      if (!transaction.success) {
        // Update status to failed
        await this.dynamoClient.send(new UpdateItemCommand({
          TableName: 'Airdrops',
          Key: marshall({ id: airdropId }),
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

        return { success: false, error: transaction.error || 'Failed to process airdrop' };
      }

      // Update status to completed
      await this.dynamoClient.send(new UpdateItemCommand({
        TableName: 'Airdrops',
        Key: marshall({ id: airdropId }),
        UpdateExpression: 'SET #status = :status, #transactionId = :transactionId, #updatedAt = :updatedAt',
        ExpressionAttributeNames: {
          '#status': 'status',
          '#transactionId': 'transactionId',
          '#updatedAt': 'updatedAt'
        },
        ExpressionAttributeValues: marshall({
          ':status': 'completed',
          ':transactionId': transaction.transactionId,
          ':updatedAt': new Date().toISOString()
        })
      }));

      return { 
        success: true, 
        transactionId: transaction.transactionId 
      };
    } catch (error) {
      console.error('Failed to process airdrop:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  async getUserAirdrops(userId: string): Promise<any[]> {
    try {
      // This would need a GSI on userId for efficient querying
      // For now, we'll scan and filter (not recommended for production)
      const result = await this.dynamoClient.send(new ScanCommand({
        TableName: 'Airdrops',
        FilterExpression: '#userId = :userId',
        ExpressionAttributeNames: {
          '#userId': 'userId'
        },
        ExpressionAttributeValues: marshall({
          ':userId': userId
        })
      }));

      return (result.Items || []).map(item => unmarshall(item));
    } catch (error) {
      console.error('Failed to get user airdrops:', error);
      return [];
    }
  }

  async getAirdropStats(): Promise<{ total: number; pending: number; completed: number; failed: number }> {
    try {
      const result = await this.dynamoClient.send(new ScanCommand({
        TableName: 'Airdrops'
      }));

      const airdrops = (result.Items || []).map(item => unmarshall(item));
      
      return {
        total: airdrops.length,
        pending: airdrops.filter(a => a.status === 'pending').length,
        completed: airdrops.filter(a => a.status === 'completed').length,
        failed: airdrops.filter(a => a.status === 'failed').length
      };
    } catch (error) {
      console.error('Failed to get airdrop stats:', error);
      return { total: 0, pending: 0, completed: 0, failed: 0 };
    }
  }
}

// Export the function for Amplify Gen 2
export const airdropService = defineFunction({
  name: 'airdropService',
  entry: './AirdropService.ts'
}); 