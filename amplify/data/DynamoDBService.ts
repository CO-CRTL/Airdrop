import { generateClient } from 'aws-amplify/api';
import { getCurrentUser } from 'aws-amplify/auth';
import { DynamoDBClient, GetItemCommand, PutItemCommand, QueryCommand, ScanCommand, UpdateItemCommand, DeleteItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';

// For Gen 2, we'll use the generated client from the backend
const client = generateClient();

export interface UserInfo {
  id: string;
  username: string;
  email: string;
  coBalance: number;
  totalMined: number;
  lastMined?: string;
  createdAt: string;
  updatedAt: string;
}

export default class DynamoDBService {
  private static instance: DynamoDBService;
  private dynamoClient: DynamoDBClient;

  private constructor() {
    this.dynamoClient = new DynamoDBClient({ region: 'us-east-1' });
  }

  public static getInstance(): DynamoDBService {
    if (!DynamoDBService.instance) {
      DynamoDBService.instance = new DynamoDBService();
    }
    return DynamoDBService.instance;
  }

  async getUser(userId: string): Promise<UserInfo | null> {
    try {
      const result = await this.dynamoClient.send(new GetItemCommand({
        TableName: 'Users',
        Key: marshall({ id: userId })
      }));

      if (!result.Item) {
        return null;
      }

      return unmarshall(result.Item) as UserInfo;
    } catch (error) {
      console.error('Failed to get user:', error);
      return null;
    }
  }

  async createUser(user: Omit<UserInfo, 'createdAt' | 'updatedAt'>): Promise<UserInfo | null> {
    try {
      const now = new Date().toISOString();
      const userWithTimestamps = {
        ...user,
        createdAt: now,
        updatedAt: now
      };

      await this.dynamoClient.send(new PutItemCommand({
        TableName: 'Users',
        Item: marshall(userWithTimestamps)
      }));

      return userWithTimestamps;
    } catch (error) {
      console.error('Failed to create user:', error);
      return null;
    }
  }

  async updateUser(userId: string, updates: Partial<UserInfo>): Promise<UserInfo | null> {
    try {
      const updateExpression = [];
      const expressionAttributeNames: Record<string, string> = {};
      const expressionAttributeValues: Record<string, any> = {};

      Object.entries(updates).forEach(([key, value]) => {
        if (key !== 'id' && value !== undefined) {
          updateExpression.push(`#${key} = :${key}`);
          expressionAttributeNames[`#${key}`] = key;
          expressionAttributeValues[`:${key}`] = value;
        }
      });

      if (updateExpression.length === 0) {
        return null;
      }

      updateExpression.push('#updatedAt = :updatedAt');
      expressionAttributeNames['#updatedAt'] = 'updatedAt';
      expressionAttributeValues[':updatedAt'] = new Date().toISOString();

      const result = await this.dynamoClient.send(new UpdateItemCommand({
        TableName: 'Users',
        Key: marshall({ id: userId }),
        UpdateExpression: `SET ${updateExpression.join(', ')}`,
        ExpressionAttributeNames: expressionAttributeNames,
        ExpressionAttributeValues: marshall(expressionAttributeValues),
        ReturnValues: 'ALL_NEW'
      }));

      return unmarshall(result.Attributes!) as UserInfo;
    } catch (error) {
      console.error('Failed to update user:', error);
      return null;
    }
  }

  async deleteUser(userId: string): Promise<boolean> {
    try {
      await this.dynamoClient.send(new DeleteItemCommand({
        TableName: 'Users',
        Key: marshall({ id: userId })
      }));
      return true;
    } catch (error) {
      console.error('Failed to delete user:', error);
      return false;
    }
  }

  async queryUsersByEmail(email: string): Promise<UserInfo[]> {
    try {
      const result = await this.dynamoClient.send(new QueryCommand({
        TableName: 'Users',
        IndexName: 'email-index',
        KeyConditionExpression: 'email = :email',
        ExpressionAttributeValues: marshall({ ':email': email })
      }));

      return (result.Items || []).map((item: any) => unmarshall(item) as UserInfo);
    } catch (error) {
      console.error('Failed to query users by email:', error);
      return [];
    }
  }

  async scanUsers(limit: number = 100): Promise<UserInfo[]> {
    try {
      const result = await this.dynamoClient.send(new ScanCommand({
        TableName: 'Users',
        Limit: limit
      }));

      return (result.Items || []).map(item => unmarshall(item) as UserInfo);
    } catch (error) {
      console.error('Failed to scan users:', error);
      return [];
    }
  }

  async updateUserProfile(userId: string, profile: Partial<UserInfo>): Promise<UserInfo> {
    try {
      const updates = { ...profile };
      delete updates.id; // Don't allow updating the ID
      delete updates.createdAt; // Don't allow updating creation time

      const result = await this.updateUser(userId, updates);
      if (!result) {
        throw new Error('Failed to update user profile');
      }

      return result;
    } catch (error) {
      console.error('Failed to update user profile:', error);
      throw error;
    }
  }
}