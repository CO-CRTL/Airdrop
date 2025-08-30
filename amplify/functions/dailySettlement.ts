import { DynamoDBClient, ScanCommand, UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';
import { defineFunction } from '@aws-amplify/backend';

export interface DailySettlementData {
  userId: string;
  date: string;
  steps: number;
  clicks: number;
  miningVerified: boolean;
  rewardAmount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
}

export const dailySettlement = defineFunction({
  name: 'dailySettlement',
  entry: './dailySettlement.ts'
});

export default class DailySettlementService {
  private static instance: DailySettlementService;
  private dynamoClient: DynamoDBClient;

  private constructor() {
    this.dynamoClient = new DynamoDBClient({ region: 'us-east-1' });
  }

  public static getInstance(): DailySettlementService {
    if (!DailySettlementService.instance) {
      DailySettlementService.instance = new DailySettlementService();
    }
    return DailySettlementService.instance;
  }

  async processDailySettlement(date: string): Promise<DailySettlementData[]> {
    console.log(`Starting daily settlement for ${date}`);
    
    try {
      // Get all users who have data for this date
      const result = await this.dynamoClient.send(new ScanCommand({
        TableName: 'DailyData',
        FilterExpression: '#date = :date',
        ExpressionAttributeNames: {
          '#date': 'date'
        },
        ExpressionAttributeValues: marshall({
          ':date': date
        })
      }));

      const dailyData = (result.Items || []).map(item => unmarshall(item) as DailySettlementData);
      console.log(`Found ${dailyData.length} users with data for ${date}`);

      if (dailyData.length === 0) {
        console.log('No users to process for settlement');
        return [];
      }

      // Process each user's data
      const settlementResults: DailySettlementData[] = [];
      
      for (const data of dailyData) {
        try {
          const result = await this.processUserData(data);
          settlementResults.push(result);
            } catch (error) {
          console.error(`Error processing user ${data.userId}:`, error);
          settlementResults.push({
            ...data,
            status: 'failed'
                });
            }
        }
        
      console.log(`Daily settlement completed for ${date}`);
      return settlementResults;
    } catch (error) {
      console.error('Error in daily settlement:', error);
      throw error;
    }
  }

  private async processUserData(data: DailySettlementData): Promise<DailySettlementData> {
    try {
      // Update status to processing
      await this.dynamoClient.send(new UpdateItemCommand({
        TableName: 'DailyData',
        Key: marshall({ 
          userId: data.userId,
          date: data.date
        }),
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

      // Calculate rewards (simplified calculation)
      let rewardAmount = 0;
      if (data.miningVerified) {
        const stepReward = Math.floor(data.steps / 1000); // 1 CO per 1000 steps
        const clickReward = Math.floor(data.clicks / 10); // 1 CO per 10 clicks
        const adBonus = 5; // 5 CO bonus for watching ad
        rewardAmount = stepReward + clickReward + adBonus;
      }

      // Update status to completed
      await this.dynamoClient.send(new UpdateItemCommand({
        TableName: 'DailyData',
        Key: marshall({ 
          userId: data.userId,
          date: data.date
        }),
        UpdateExpression: 'SET #status = :status, #rewardAmount = :rewardAmount, #updatedAt = :updatedAt',
        ExpressionAttributeNames: {
          '#status': 'status',
          '#rewardAmount': 'rewardAmount',
          '#updatedAt': 'updatedAt'
        },
        ExpressionAttributeValues: marshall({
          ':status': 'completed',
          ':rewardAmount': rewardAmount,
          ':updatedAt': new Date().toISOString()
        })
      }));
        
        return {
        ...data,
        status: 'completed',
        rewardAmount
      };
    } catch (error) {
      console.error(`Error processing user data for ${data.userId}:`, error);
      
      // Update status to failed
      await this.dynamoClient.send(new UpdateItemCommand({
        TableName: 'DailyData',
        Key: marshall({ 
          userId: data.userId,
          date: data.date
        }),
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

        return {
        ...data,
        status: 'failed'
      };
    }
  }
}
