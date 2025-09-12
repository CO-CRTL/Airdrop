import { getCurrentUser } from 'aws-amplify/auth';
import type { Schema } from '../../amplify/data/resource';
import S3StorageService from './S3StorageService';
import RewardCalculationService from './RewardCalculationService';
import ClickService from './ClickService';
import { client } from '../aws-config';

export interface MiningSession {
  userId: string;
  date: string;
  stepsCount: number;
  clicksCount: number;
  coEarned: number;
  isVerified: boolean;
  adWatched: boolean;
  verificationTime?: string;
  settlementStatus: 'pending' | 'uploaded' | 'settled' | 'failed';
}

export interface VerificationResult {
  success: boolean;
  miningSession?: MiningSession;
  error?: string;
  coEarned?: number;
}

export default class MiningVerificationService {
  private static instance: MiningVerificationService;
  private s3Service: S3StorageService;
  private rewardService: RewardCalculationService;
  private clickService: ClickService;

  private constructor() {
    this.s3Service = S3StorageService.getInstance();
    this.rewardService = RewardCalculationService.getInstance();
    this.clickService = ClickService;
  }

  public static getInstance(): MiningVerificationService {
    if (!MiningVerificationService.instance) {
      MiningVerificationService.instance = new MiningVerificationService();
    }
    return MiningVerificationService.instance;
  }

  async verifyMiningSession(
    stepsCount: number,
    clicksCount: number,
    adWatched: boolean = false
  ): Promise<VerificationResult> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const today = new Date().toISOString().split('T')[0];
      
      // Check if user has already mined today
      const existingSession = await this.getTodayMiningSession(user.userId, today);
      if (existingSession && existingSession.isVerified) {
        return {
          success: false,
          error: 'User has already mined today',
          miningSession: existingSession
        };
      }

      // Only allow mining if ad was watched
      if (!adWatched) {
        return {
          success: false,
          error: 'Ad must be watched to verify mining session'
        };
      }

      // Calculate CO rewards based on verified activity
      const rewardCalculation = await this.rewardService.calculateReward(
        user.userId,
        stepsCount,
        clicksCount,
        true, // verified = true since ad was watched
        0 // streak days (can be enhanced later)
      );

      const coEarned = rewardCalculation.finalReward;

      // Create mining session data
      const miningData = {
        date: today,
        stepsCount,
        clicksCount,
        coEarned,
        isVerified: true,
        adWatched: true,
        owner: user.userId
      };

      // Upload to S3
      const uploadResult = await this.s3Service.uploadMiningData(user.userId, miningData);
      
      if (!uploadResult.success) {
        throw new Error(`Failed to upload mining data: ${uploadResult.error}`);
      }

      // Record click for mining
      await this.clickService.recordClick('mining', {
        stepsCount,
        clicksCount,
        coEarned,
        verified: true,
        adWatched: true
      });

      const miningSession: MiningSession = {
        userId: user.userId,
        ...miningData,
        verificationTime: new Date().toISOString(),
        settlementStatus: 'pending'
      };

      console.log(`Mining session verified: ${coEarned} CO earned`);
      
      return {
        success: true,
        miningSession,
        coEarned
      };

    } catch (error) {
      console.error('Error verifying mining session:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async getTodayMiningSession(userId: string, date?: string): Promise<MiningSession | null> {
    try {
      const targetDate = date || new Date().toISOString().split('T')[0];
      
      const { data: verificationRecords } = await client.models.MiningVerification.list({
        filter: {
          userId: { eq: userId },
          date: { eq: targetDate },
          owner: { eq: userId } 
        }
      });

      if (!verificationRecords || verificationRecords.length === 0) {
        return null;
      }

      const record = verificationRecords[0];
      return {
        userId: record.userId,
        date: record.date,
        stepsCount: record.stepsCount || 0,
        clicksCount: record.clicksCount || 0,
        coEarned: record.coEarned || 0,
        isVerified: record.isVerified,
        adWatched: record.adWatched,
        verificationTime: record.verificationTime || undefined,
        settlementStatus: record.settlementStatus as 'pending' | 'uploaded' | 'settled' | 'failed'
      };
    } catch (error) {
      console.error('Error getting today\'s mining session:', error);
      return null;
    }
  }

  async getUserMiningHistory(userId: string, limit: number = 30): Promise<MiningSession[]> {
    try {
      const { data: verificationRecords } = await client.models.MiningVerification.list({
        filter: {
          userId: { eq: userId },
          owner: { eq: userId } 
        }
      });

      if (!verificationRecords) {
        return [];
      }

      return verificationRecords
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, limit)
        .map(record => ({
          userId: record.userId,
          date: record.date,
          stepsCount: record.stepsCount || 0,
          clicksCount: record.clicksCount || 0,
          coEarned: record.coEarned || 0,
          isVerified: record.isVerified,
          adWatched: record.adWatched,
          verificationTime: record.verificationTime || undefined,
          settlementStatus: record.settlementStatus as 'pending' | 'uploaded' | 'settled' | 'failed'
        }));
    } catch (error) {
      console.error('Error getting user mining history:', error);
      return [];
    }
  }

  async canMineToday(userId: string): Promise<boolean> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const session = await this.getTodayMiningSession(userId, today);
      return !session || !session.isVerified;
    } catch (error) {
      console.error('Error checking if user can mine today:', error);
      return false;
    }
  }

  async getSettlementStatus(userId: string, date?: string): Promise<{
    status: 'pending' | 'uploaded' | 'settled' | 'failed';
    transactionHash?: string;
  }> {
    try {
      const targetDate = date || new Date().toISOString().split('T')[0];
      const session = await this.getTodayMiningSession(userId, targetDate);
      
      if (!session) {
        return { status: 'pending' };
      }

      return {
        status: session.settlementStatus,
        transactionHash: session.settlementStatus === 'settled' ? 'tx_hash_placeholder' : undefined
      };
    } catch (error) {
      console.error('Error getting settlement status:', error);
      return { status: 'pending' };
    }
  }
}
