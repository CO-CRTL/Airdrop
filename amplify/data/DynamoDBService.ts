// Updated for Gen 2 - using direct GraphQL operations
import { API, graphqlOperation } from 'aws-amplify';
import { UserInfo } from '../../src/services/AWSAuthService';

// For Gen 2, we'll use the generated client from the backend
// This will be available after running: npx ampx generate client-config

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

class DynamoDBService {
  // Mining Records
  async createMiningRecord(record: Omit<MiningRecord, 'id'>): Promise<MiningRecord> {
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