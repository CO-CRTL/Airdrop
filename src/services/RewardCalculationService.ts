import { getCurrentUser } from 'aws-amplify/auth';

export interface RewardCalculation {
  userId: string;
  steps: number;
  clicks: number;
  verified: boolean;
  baseReward: number;
  bonusMultiplier: number;
  finalReward: number;
  timestamp: string;
}

export default class RewardCalculationService {
  private static instance: RewardCalculationService;

  private constructor() {}

  public static getInstance(): RewardCalculationService {
    if (!RewardCalculationService.instance) {
      RewardCalculationService.instance = new RewardCalculationService();
    }
    return RewardCalculationService.instance;
  }

  async calculateDailyReward(
    userId: string,
    steps: number,
    clicks: number,
    verified: boolean
  ): Promise<RewardCalculation> {
    try {
      // Get current user to verify authentication
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Base reward calculation
      const stepReward = Math.floor(steps / 1000); // 1 CO per 1000 steps
      const clickReward = Math.floor(clicks / 10); // 1 CO per 10 clicks
      const baseReward = stepReward + clickReward;

      // Bonus multiplier for verified users (watching ads)
      const bonusMultiplier = verified ? 1.5 : 1.0;

      // Calculate final reward
      const finalReward = Math.floor(baseReward * bonusMultiplier);

      const calculation: RewardCalculation = {
        userId,
        steps,
        clicks,
        verified,
        baseReward,
        bonusMultiplier,
        finalReward,
        timestamp: new Date().toISOString()
      };

      return calculation;
    } catch (error) {
      console.error('Failed to calculate daily reward:', error);
      throw error;
    }
  }

  async calculateBonusReward(
    userId: string,
    baseAmount: number,
    bonusType: 'referral' | 'streak' | 'achievement'
  ): Promise<number> {
    try {
      // Get current user to verify authentication
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      let bonusMultiplier = 1.0;

      switch (bonusType) {
        case 'referral':
          bonusMultiplier = 1.2; // 20% bonus for referrals
          break;
        case 'streak':
          bonusMultiplier = 1.1; // 10% bonus for daily streaks
          break;
        case 'achievement':
          bonusMultiplier = 1.3; // 30% bonus for achievements
          break;
        default:
          bonusMultiplier = 1.0;
      }

      return Math.floor(baseAmount * bonusMultiplier);
    } catch (error) {
      console.error('Failed to calculate bonus reward:', error);
      throw error;
    }
  }

  async calculateTotalRewards(userId: string): Promise<{
    dailyRewards: number;
    bonusRewards: number;
    totalRewards: number;
  }> {
    try {
      // Get current user to verify authentication
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // This would typically query your database for actual reward history
      // For now, returning mock data
      const dailyRewards = 50; // Mock daily rewards
      const bonusRewards = 25; // Mock bonus rewards
      const totalRewards = dailyRewards + bonusRewards;

      return {
        dailyRewards,
        bonusRewards,
        totalRewards
      };
    } catch (error) {
      console.error('Failed to calculate total rewards:', error);
      throw error;
    }
  }
}

export default RewardCalculationService.getInstance(); 