import { Auth } from 'aws-amplify';
import RewardCalculationService, { RewardCalculation } from '../../src/services/RewardCalculationService';
import S3StorageService, { DailyDataPackage, SettlementBatch } from '../../src/services/S3StorageService';
import CardanoBlockchainService from '../../src/services/CardanoBlockchainService';
import DynamoDBService from '../data/DynamoDBService';
import HealthService from './HealthService';
import ClickService from '../../src/services/ClickService';
import VerificationService from '../data/VerificationService';

export interface SettlementStatus {
  status: 'pending' | 'processing' | 'completed' | 'failed';
  userId: string;
  date: string;
  steps: number;
  clicks: number;
  miningVerified: boolean;
  rewardAmount: number;
  error?: string;
  txHash?: string;
}

export interface WindowAnalytics {
  onlineUsers: number;
  totalVerifiedUsers: number;
  totalRewards: number;
  eligibleForAirdrops: boolean;
}

class SettlementOrchestratorService {
  private static instance: SettlementOrchestratorService;

  private constructor() {}

  public static getInstance(): SettlementOrchestratorService {
    if (!SettlementOrchestratorService.instance) {
      SettlementOrchestratorService.instance = new SettlementOrchestratorService();
    }
    return SettlementOrchestratorService.instance;
  }

  /**
   * Main method called daily at 02:00 UTC by Lambda
   * Processes all user data and settles on-chain
   */
  public async processDailySettlement(date: string): Promise<SettlementStatus[]> {
    console.log(`Starting daily settlement for ${date}`);
    
    try {
      // 1. Get all users who have data for this date
      const userIds = await S3StorageService.listUsersForDate(date);
      console.log(`Found ${userIds.length} users with data for ${date}`);

      if (userIds.length === 0) {
        console.log('No users to process for settlement');
        return [];
      }

      // 2. Process each user's data
      const settlementResults: SettlementStatus[] = [];
      const validSettlements: RewardCalculation[] = [];
      
      for (const userId of userIds) {
        try {
          const userResult = await this.processUserData(userId, date);
          settlementResults.push(userResult);
          
          if (userResult.status === 'completed' && userResult.miningVerified) {
            // Only add to batch if user verified by mining (watching ad)
            const rewardCalc = await RewardCalculationService.calculateDailyReward(
              userId,
              userResult.steps,
              userResult.clicks,
              userResult.miningVerified
            );
            validSettlements.push(rewardCalc);
          }
        } catch (error) {
          console.error(`Error processing user ${userId}:`, error);
          settlementResults.push({
            status: 'failed',
            userId,
            date,
            steps: 0,
            clicks: 0,
            miningVerified: false,
            rewardAmount: 0,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      // 3. Calculate window analytics (for airdrop eligibility)
      const analytics = await this.calculateWindowAnalytics(validSettlements);
      console.log('Window analytics:', analytics);

      // 4. Create settlement batch
      if (validSettlements.length > 0) {
        const batch: SettlementBatch = {
          batchId: `batch-${date}-${Date.now()}`,
          timestamp: new Date().toISOString(),
          users: [], // Will be populated
          totalUsers: validSettlements.length,
          totalRewards: validSettlements.reduce((sum, calc) => sum + calc.finalReward, 0),
          onlineUsersWindow: analytics.onlineUsers
        };

        // Store batch to S3
        await S3StorageService.storeSettlementBatch(batch);

        // 5. Submit to blockchain
        const txHash = await this.submitToBlockchain(validSettlements, analytics);
        
        // 6. Update settlement results with tx hash
        settlementResults.forEach(result => {
          if (result.status === 'completed' && result.miningVerified) {
            result.txHash = txHash || undefined;
          }
        });

        console.log(`Daily settlement completed for ${date}. TX Hash: ${txHash}`);
      }

      return settlementResults;
    } catch (error) {
      console.error('Error in daily settlement:', error);
      throw error;
    }
  }

  /**
   * Process individual user's daily data
   */
  private async processUserData(userId: string, date: string): Promise<SettlementStatus> {
    try {
      // Get user's daily data from S3
      const dailyData = await S3StorageService.getDailyData(userId, date);
      
      if (!dailyData) {
        return {
          status: 'failed',
          userId,
          date,
          steps: 0,
          clicks: 0,
          miningVerified: false,
          rewardAmount: 0,
          error: 'No daily data found'
        };
      }

      // Only process if user verified by mining (watching ad)
      if (!dailyData.miningVerified) {
        return {
          status: 'completed',
          userId,
          date,
          steps: dailyData.steps,
          clicks: dailyData.clicks,
          miningVerified: false,
          rewardAmount: 0,
          error: 'User did not verify by mining'
        };
      }

      // Calculate rewards
      const rewardCalc = await RewardCalculationService.calculateDailyReward(
        userId,
        dailyData.steps,
        dailyData.clicks,
        dailyData.miningVerified
      );

      // Update user stats in DynamoDB
      await DynamoDBService.updateUserStats({
        userId,
        totalSteps: dailyData.steps,
        totalClicks: dailyData.clicks,
        lastMined: dailyData.timestamp,
        totalMined: rewardCalc.finalReward
      });

      return {
        status: 'completed',
        userId,
        date,
        steps: dailyData.steps,
        clicks: dailyData.clicks,
        miningVerified: dailyData.miningVerified,
        rewardAmount: rewardCalc.finalReward
      };
    } catch (error) {
      console.error(`Error processing user data for ${userId}:`, error);
      return {
        status: 'failed',
        userId,
        date,
        steps: 0,
        clicks: 0,
        miningVerified: false,
        rewardAmount: 0,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Calculate window analytics for airdrop eligibility
   */
  private async calculateWindowAnalytics(settlements: RewardCalculation[]): Promise<WindowAnalytics> {
    const onlineUsers = settlements.length;
    const totalVerifiedUsers = settlements.filter(s => s.verified).length;
    const totalRewards = settlements.reduce((sum, s) => sum + s.finalReward, 0);
    const eligibleForAirdrops = onlineUsers >= 7; // Minimum 7 users for airdrop distribution

    return {
      onlineUsers,
      totalVerifiedUsers,
      totalRewards,
      eligibleForAirdrops
    };
  }

  /**
   * Submit settlement batch to Cardano blockchain
   */
  private async submitToBlockchain(
    settlements: RewardCalculation[],
    analytics: WindowAnalytics
  ): Promise<string | null> {
    try {
      const onChainSettlement = {
        txHash: '', // Will be set by blockchain service
        timestamp: new Date().toISOString(),
        users: settlements.map(settlement => ({
          userId: settlement.userId,
          address: '', // TODO: Get user's Cardano address
          coReward: settlement.finalReward
        })),
        totalCO: settlements.reduce((sum, s) => sum + s.finalReward, 0),
        lockPeriod: 365 // 365-day lock period
      };

      return await CardanoBlockchainService.submitSettlement(onChainSettlement);
    } catch (error) {
      console.error('Error submitting to blockchain:', error);
      return null;
    }
  }

  /**
   * Prepare and store user's daily data for settlement
   * This is called when user mines (watches ad) during the day
   */
  public async prepareDailyData(steps: number, clicks: number, miningVerified: boolean): Promise<boolean> {
    try {
      const user = await Auth.currentAuthenticatedUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const today = new Date().toISOString().split('T')[0];
      
      // Calculate rewards
      const rewardCalc = await RewardCalculationService.calculateDailyReward(
        user.username,
        steps,
        clicks,
        miningVerified
      );

      // Prepare daily data package
      const dailyData: DailyDataPackage = {
        userId: user.username,
        date: today,
        steps,
        clicks,
        miningVerified,
        rewardCalculation: rewardCalc,
        timestamp: new Date().toISOString(),
        deviceInfo: {
          platform: 'mobile', // or 'web'
          version: '1.0.0'
        }
      };

      // Store to S3 for later settlement
      await S3StorageService.storeDailyData(dailyData);
      
      console.log('Daily data prepared and stored for settlement');
      return true;
    } catch (error) {
      console.error('Error preparing daily data:', error);
      return false;
    }
  }

  /**
   * Check if user has already prepared data for today
   */
  public async hasUserDataForToday(userId: string): Promise<boolean> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const data = await S3StorageService.getDailyData(userId, today);
      return !!data;
    } catch (error) {
      console.error('Error checking user data:', error);
      return false;
    }
  }

  /**
   * Get settlement status for a user and date
   */
  public async getSettlementStatus(userId: string, date: string): Promise<SettlementStatus | null> {
    try {
      const dailyData = await S3StorageService.getDailyData(userId, date);
      
      if (!dailyData) {
        return null;
      }

      return {
        status: 'completed',
        userId,
        date,
        steps: dailyData.steps,
        clicks: dailyData.clicks,
        miningVerified: dailyData.miningVerified,
        rewardAmount: dailyData.rewardCalculation?.finalReward || 0
      };
    } catch (error) {
      console.error('Error getting settlement status:', error);
      return null;
    }
  }
}

export default SettlementOrchestratorService.getInstance(); 