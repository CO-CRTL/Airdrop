import DynamoDBService from './DynamoDBService';
import SettlementOrchestratorService from '../functions/SettlementOrchestratorService';
import { generateClient } from 'aws-amplify/api';
import { getCurrentUser } from 'aws-amplify/auth';

export interface VerificationResult {
  success: boolean;
  message: string;
  data?: any;
}

export interface VerificationRequest {
  userId: string;
  type: 'mining' | 'airdrop' | 'settlement';
  amount: number;
    timestamp: string;
}

export default class VerificationService {
  private static instance: VerificationService;
  private dynamoService: DynamoDBService;
  private settlementService: SettlementOrchestratorService;

  private constructor() {
    this.dynamoService = DynamoDBService.getInstance();
    this.settlementService = SettlementOrchestratorService.getInstance();
  }

  public static getInstance(): VerificationService {
    if (!VerificationService.instance) {
      VerificationService.instance = new VerificationService();
    }
    return VerificationService.instance;
  }

  async verifyMiningActivity(userId: string, amount: number): Promise<VerificationResult> {
    try {
      // Get current user
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Verify user exists
      const userData = await this.dynamoService.getUser(userId);
      if (!userData) {
        return {
          success: false,
          message: 'User not found'
        };
      }

      // Check if user has sufficient balance for mining
      if (userData.coBalance < amount) {
        return {
          success: false,
          message: 'Insufficient balance for mining'
        };
      }

      // Verify mining is allowed (not too frequent)
      const now = new Date();
      const lastMined = userData.lastMined ? new Date(userData.lastMined) : null;
      
      if (lastMined) {
        const timeDiff = now.getTime() - lastMined.getTime();
        const minInterval = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
        
        if (timeDiff < minInterval) {
          return {
            success: false,
            message: 'Mining too frequent. Please wait 24 hours between mining sessions.'
          };
        }
      }

      return {
        success: true,
        message: 'Mining activity verified',
        data: {
          userId,
          amount,
          timestamp: now.toISOString()
        }
      };
    } catch (error) {
      console.error('Mining verification failed:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Verification failed'
      };
    }
  }

  async verifyAirdropEligibility(userId: string): Promise<VerificationResult> {
    try {
      // Get current user
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Verify user exists
      const userData = await this.dynamoService.getUser(userId);
      if (!userData) {
        return {
          success: false,
          message: 'User not found'
        };
      }

      // Check if user is eligible for airdrop (e.g., active for 7 days)
      const createdAt = new Date(userData.createdAt);
      const now = new Date();
      const daysSinceCreation = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24);

      if (daysSinceCreation < 7) {
        return {
          success: false,
          message: 'User must be active for at least 7 days to be eligible for airdrops'
        };
      }

      return {
        success: true,
        message: 'User eligible for airdrop',
        data: {
          userId,
          eligibilityDate: new Date(createdAt.getTime() + (7 * 24 * 60 * 60 * 1000)).toISOString()
        }
      };
    } catch (error) {
      console.error('Airdrop eligibility verification failed:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Verification failed'
      };
    }
  }

  async verifySettlementRequest(userId: string, amount: number): Promise<VerificationResult> {
    try {
      // Get current user
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Verify user exists
      const userData = await this.dynamoService.getUser(userId);
      if (!userData) {
        return {
          success: false,
          message: 'User not found'
        };
      }

      // Check if user has sufficient balance for settlement
      if (userData.coBalance < amount) {
        return {
          success: false,
          message: 'Insufficient balance for settlement'
        };
      }

      // Check if settlement amount meets minimum threshold
      const minSettlementAmount = 100; // Minimum CO tokens required for settlement
      if (amount < minSettlementAmount) {
        return {
          success: false,
          message: `Minimum settlement amount is ${minSettlementAmount} CO tokens`
        };
      }

      return {
        success: true,
        message: 'Settlement request verified',
        data: {
          userId,
          amount,
          timestamp: new Date().toISOString()
        }
      };
    } catch (error) {
      console.error('Settlement verification failed:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Verification failed'
      };
    }
  }

  async processVerification(request: VerificationRequest): Promise<VerificationResult> {
    switch (request.type) {
      case 'mining':
        return this.verifyMiningActivity(request.userId, request.amount);
      case 'airdrop':
        return this.verifyAirdropEligibility(request.userId);
      case 'settlement':
        return this.verifySettlementRequest(request.userId, request.amount);
      default:
        return {
          success: false,
          message: 'Unknown verification type'
        };
    }
  }
} 