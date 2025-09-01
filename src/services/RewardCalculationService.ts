import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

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

export interface RewardFactors {
  stepsPerCoin: number;
  clicksPerCoin: number;
  baseMultiplier: number;
  verificationBonus: number;
  streakBonus: number;
}

const client = generateClient<Schema>();

export default class RewardCalculationService {
  private static instance: RewardCalculationService;
  private readonly defaultFactors: RewardFactors = {
    stepsPerCoin: 1000, // 1 CO per 1000 steps
    clicksPerCoin: 10000,   // 1 CO per 10 clicks
    baseMultiplier: 1.0,
    verificationBonus: 1.5, // 50% bonus for verified activity
    streakBonus: 0.05       // 10% bonus per day streak
  };

  private constructor() {}

  public static getInstance(): RewardCalculationService {
    if (!RewardCalculationService.instance) {
      RewardCalculationService.instance = new RewardCalculationService();
    }
    return RewardCalculationService.instance;
  }

  async calculateReward(
    userId: string,
    steps: number,
    clicks: number,
    verified: boolean = false,
    streakDays: number = 0
  ): Promise<RewardCalculation> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // For now, use local calculation since Lambda invocation is complex
      // In production, you can implement Lambda invocation using AWS SDK
      return this.calculateRewardLocally(userId, steps, clicks, verified, streakDays);
    } catch (error) {
      console.error('Failed to calculate reward:', error);
      // Fallback to local calculation if anything fails
      return this.calculateRewardLocally(userId, steps, clicks, verified, streakDays);
    }
  }

  private calculateRewardLocally(
    userId: string,
    steps: number,
    clicks: number,
    verified: boolean = false,
    streakDays: number = 0
  ): RewardCalculation {
    // Calculate base reward
    const stepReward = Math.floor(steps / this.defaultFactors.stepsPerCoin);
    const clickReward = Math.floor(clicks / this.defaultFactors.clicksPerCoin);
    const baseReward = stepReward + clickReward;

    // Apply bonuses
    let bonusMultiplier = this.defaultFactors.baseMultiplier;

    if (verified) {
      bonusMultiplier *= this.defaultFactors.verificationBonus;
    }

    if (streakDays > 0) {
      const streakBonus = Math.min(streakDays * this.defaultFactors.streakBonus, 1.0);
      bonusMultiplier += streakBonus;
    }

    const finalReward = Math.floor(baseReward * bonusMultiplier * 100) / 100;

    return {
      userId,
      steps,
      clicks,
      verified,
      baseReward,
      bonusMultiplier,
      finalReward,
      timestamp: new Date().toISOString()
    };
  }

  async calculateDailyReward(
    userId: string,
    dailyData: { steps: number; clicks: number; verified: boolean }
  ): Promise<RewardCalculation> {
    return this.calculateReward(
      userId,
      dailyData.steps,
      dailyData.clicks,
      dailyData.verified
    );
  }

  async calculateMiningReward(
    userId: string,
    miningSession: { duration: number; intensity: number; verified: boolean }
  ): Promise<RewardCalculation> {
    try {
      // Convert mining session to steps/clicks equivalent
      const steps = Math.floor(miningSession.duration * miningSession.intensity * 10);
      const clicks = Math.floor(miningSession.duration * 5);

      return this.calculateReward(
        userId,
        steps,
        clicks,
        miningSession.verified
      );
    } catch (error) {
      console.error('Failed to calculate mining reward:', error);
      throw error;
    }
  }

  async calculateReferralReward(
    userId: string,
    referredUsers: number,
    activeReferrals: number
  ): Promise<number> {
    try {
      const baseReferralReward = 10; // 10 CO per referral
      const activeBonus = activeReferrals * 2; // 2 CO bonus per active referral
      
      const totalReward = (referredUsers * baseReferralReward) + activeBonus;
      
      console.log('Referral reward calculated:', { userId, referredUsers, activeReferrals, totalReward });
      return totalReward;
    } catch (error) {
      console.error('Failed to calculate referral reward:', error);
      return 0;
    }
  }

  async calculateLoyaltyReward(
    userId: string,
    daysActive: number,
    totalMined: number
  ): Promise<number> {
    try {
      const baseLoyaltyReward = Math.floor(daysActive / 30) * 5; // 5 CO per month
      const miningBonus = Math.floor(totalMined / 1000) * 1; // 1 CO per 1000 CO mined
      
      const totalReward = baseLoyaltyReward + miningBonus;
      
      console.log('Loyalty reward calculated:', { userId, daysActive, totalMined, totalReward });
      return totalReward;
    } catch (error) {
      console.error('Failed to calculate loyalty reward:', error);
      return 0;
    }
  }

  getRewardFactors(): RewardFactors {
    return { ...this.defaultFactors };
  }

  updateRewardFactors(newFactors: Partial<RewardFactors>): void {
    this.defaultFactors = { ...this.defaultFactors, ...newFactors };
    console.log('Reward factors updated:', this.defaultFactors);
  }

  async validateRewardCalculation(calculation: RewardCalculation): Promise<boolean> {
    try {
      // Basic validation
      if (calculation.steps < 0 || calculation.clicks < 0) {
        return false;
      }

      if (calculation.baseReward < 0 || calculation.finalReward < 0) {
        return false;
      }

      if (calculation.bonusMultiplier < 0) {
        return false;
      }

      // Check if final reward makes sense
      const expectedBase = Math.floor(calculation.steps / this.defaultFactors.stepsPerCoin) +
                          Math.floor(calculation.clicks / this.defaultFactors.clicksPerCoin);
      
      if (Math.abs(calculation.baseReward - expectedBase) > 0.01) {
        return false;
      }

      return true;
    } catch (error) {
      console.error('Failed to validate reward calculation:', error);
      return false;
    }
  }
} 