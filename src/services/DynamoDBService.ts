import { API, graphqlOperation } from 'aws-amplify';
import { UserInfo } from './AWSAuthService';

// Define types for our data models
export interface MiningRecord {
  id: string;
  userId: string;
  timestamp: string;
  type: 'click' | 'walk' | 'online';
  amount: number;
}

export interface UserStats {
  userId: string;
  totalMined: number;
  lastMined: string;
  dailyStreak: number;
  totalSteps: number;
  totalClicks: number;
}

export interface WalletInfo {
  userId: string;
  cardanoAddress: string;
  balance: number;
  lastClaimed: string;
}

// Check if we're in a build environment
const isBuildTime = process.env.EAS_BUILD_RUNNER || 
                   process.env.EXPO_BUILD_RUNNER || 
                   process.env.EAS_BUILD || 
                   process.env.CI;

class DynamoDBService {
  private checkBuildTime() {
    if (isBuildTime) {
      console.log('🚫 DynamoDBService: Skipping GraphQL call during build');
      throw new Error('GraphQL calls disabled during build time');
    }
  }

  // Mining Records
  async createMiningRecord(record: Omit<MiningRecord, 'id'>): Promise<MiningRecord> {
    this.checkBuildTime();
    try {
      const result = await API.graphql(graphqlOperation(`
        mutation CreateMiningRecord($input: CreateMiningRecordInput!) {
          createMiningRecord(input: $input) {
            id
            userId
            timestamp
            type
            amount
          }
        }
      `, { input: record }));
      
      return result.data.createMiningRecord;
    } catch (error) {
      console.error('Error creating mining record:', error);
      throw error;
    }
  }

  async getUserMiningRecords(userId: string): Promise<MiningRecord[]> {
    this.checkBuildTime();
    try {
      const result = await API.graphql(graphqlOperation(`
        query GetUserMiningRecords($userId: String!) {
          getUserMiningRecords(userId: $userId) {
            items {
              id
              userId
              timestamp
              type
              amount
            }
          }
        }
      `, { userId }));
      
      return result.data.getUserMiningRecords.items;
    } catch (error) {
      console.error('Error fetching mining records:', error);
      throw error;
    }
  }

  // User Stats
  async updateUserStats(stats: Partial<UserStats> & { userId: string }): Promise<UserStats> {
    this.checkBuildTime();
    try {
      const result = await API.graphql(graphqlOperation(`
        mutation UpdateUserStats($input: UpdateUserStatsInput!) {
          updateUserStats(input: $input) {
            userId
            totalMined
            lastMined
            dailyStreak
            totalSteps
            totalClicks
          }
        }
      `, { input: stats }));
      
      return result.data.updateUserStats;
    } catch (error) {
      console.error('Error updating user stats:', error);
      throw error;
    }
  }

  async getUserStats(userId: string): Promise<UserStats> {
    this.checkBuildTime();
    try {
      const result = await API.graphql(graphqlOperation(`
        query GetUserStats($userId: String!) {
          getUserStats(userId: $userId) {
            userId
            totalMined
            lastMined
            dailyStreak
            totalSteps
            totalClicks
          }
        }
      `, { userId }));
      
      return result.data.getUserStats;
    } catch (error) {
      console.error('Error fetching user stats:', error);
      throw error;
    }
  }

  // Wallet Info
  async updateWalletInfo(wallet: Partial<WalletInfo> & { userId: string }): Promise<WalletInfo> {
    this.checkBuildTime();
    try {
      const result = await API.graphql(graphqlOperation(`
        mutation UpdateWalletInfo($input: UpdateWalletInfoInput!) {
          updateWalletInfo(input: $input) {
            userId
            cardanoAddress
            balance
            lastClaimed
          }
        }
      `, { input: wallet }));
      
      return result.data.updateWalletInfo;
    } catch (error) {
      console.error('Error updating wallet info:', error);
      throw error;
    }
  }

  async getWalletInfo(userId: string): Promise<WalletInfo> {
    this.checkBuildTime();
    try {
      const result = await API.graphql(graphqlOperation(`
        query GetWalletInfo($userId: String!) {
          getWalletInfo(userId: $userId) {
            userId
            cardanoAddress
            balance
            lastClaimed
          }
        }
      `, { userId }));
      
      return result.data.getWalletInfo;
    } catch (error) {
      console.error('Error fetching wallet info:', error);
      throw error;
    }
  }

  // User Profile
  async updateUserProfile(userId: string, profile: Partial<UserInfo>): Promise<UserInfo> {
    this.checkBuildTime();
    try {
      const result = await API.graphql(graphqlOperation(`
        mutation UpdateUserProfile($input: UpdateUserProfileInput!) {
          updateUserProfile(input: $input) {
            id
            email
            username
            profileIcon
            socialAccounts {
              twitter
              telegram
              discord
            }
          }
        }
      `, { input: { userId, ...profile } }));
      
      return result.data.updateUserProfile;
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw error;
    }
  }
}

export default new DynamoDBService(); 