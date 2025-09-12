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
  // Base Rate
  onlineBaseRate: number;      // Fixed 10 CO for being online
  stepsPerCoin: number;        // Steps required for 0.1 CO (1000 steps)
  clicksPerCoin: number;       // Clicks required for 0.01 CO (1000 clicks)
  
  // Boosters
  circleOfTrustRate: number;   // Rate per member in Circle of Trust (0.142857142857)
  connectBoost: number;        // Connect boost (1.0)
  
  // Bonuses
  bondRatePerMember: number;   // Bonus % per bond (1%)
  maxBondsBonus: number;       // Maximum bonds bonus (100%)
  streakBonus: number;         // Bonus % per day streak (1%)
}

const client = generateClient<Schema>();

export default class RewardCalculationService {
  private static instance: RewardCalculationService;
  private defaultFactors: RewardFactors = {
    // Base Rate
    onlineBaseRate: 10,           // 10 CO for being online/verified
    stepsPerCoin: 1000,           // 0.1 CO per 1000 steps
    clicksPerCoin: 1000,          // 0.01 CO per 1000 clicks
    
    // Boosters
    circleOfTrustRate: 0.142857142857, // Rate per member in Circle of Trust
    connectBoost: 1.0,            // Connect boost value
    
    // Bonuses
    bondRatePerMember: 0.01,      // 1% bonus per bond
    maxBondsBonus: 1.0,           // 100% maximum bonds bonus
    streakBonus: 0.01             // 1% bonus per day streak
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
    streakDays: number = 0,
    circleOfTrustMembers: number = 0,
    connectedWallet: boolean = false,
    onlineBonds: number = 0
  ): Promise<RewardCalculation> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // For now, use local calculation since Lambda invocation is complex
      // In production, you can implement Lambda invocation using AWS SDK
      return this.calculateRewardLocally(
        userId, 
        steps, 
        clicks, 
        verified, 
        streakDays, 
        circleOfTrustMembers, 
        connectedWallet, 
        onlineBonds
      );
    } catch (error) {
      console.error('Failed to calculate reward:', error);
      // Fallback to local calculation if anything fails
      return this.calculateRewardLocally(
        userId, 
        steps, 
        clicks, 
        verified, 
        streakDays, 
        circleOfTrustMembers, 
        connectedWallet, 
        onlineBonds
      );
    }
  }

  private calculateRewardLocally(
    userId: string,
    steps: number,
    clicks: number,
    verified: boolean = false,
    streakDays: number = 0,
    circleOfTrustMembers: number = 0,
    connectedWallet: boolean = false,
    onlineBonds: number = 0
  ): RewardCalculation {
    // Only calculate rewards if user is verified (watched ad)
    if (!verified) {
      return {
        userId,
        steps,
        clicks,
        verified: false,
        baseReward: 0,
        bonusMultiplier: 0,
        finalReward: 0,
        timestamp: new Date().toISOString()
      };
    }

    // 1. Calculate Base Rate
    // Online base rate (fixed 10 CO)
    const onlineReward = this.defaultFactors.onlineBaseRate;
    
    // Walking reward (0.1 CO per 1000 steps)
    const stepReward = Math.floor(steps / this.defaultFactors.stepsPerCoin) * 0.1;
    
    // Clicking reward (0.01 CO per 1000 clicks)
    const clickReward = Math.floor(clicks / this.defaultFactors.clicksPerCoin) * 0.01;
    
    // Total base rate
    const baseReward = onlineReward + stepReward + clickReward;

    // 2. Calculate Boosters
    // Online booster (always 1 if verified)
    const onlineBooster = 1;
    
    // Circle of Trust booster (0.142857142857 per member, up to 7 members)
    const circleOfTrustBooster = Math.min(circleOfTrustMembers, 7) * this.defaultFactors.circleOfTrustRate;
    
    // Connect booster (1.0 if wallet connected)
    const connectBooster = connectedWallet ? this.defaultFactors.connectBoost : 0;
    
    // Total booster multiplier
    const boosterMultiplier = onlineBooster + circleOfTrustBooster + connectBooster;

    // 3. Calculate Bonuses
    // Online bonus (always 100%)
    const onlineBonus = 1.0;
    
    // Bonds bonus (1% per bond, up to 100%)
    const bondsBonus = Math.min(
      onlineBonds * this.defaultFactors.bondRatePerMember, 
      this.defaultFactors.maxBondsBonus
    );
    
    // Streak bonus (1% per day)
    const streakBonus = streakDays * this.defaultFactors.streakBonus;
    
    // Total bonus multiplier
    const bonusMultiplier = onlineBonus + bondsBonus + streakBonus;

    // Final reward calculation: Base Rate × Booster × Bonus
    const finalReward = Math.floor(baseReward * boosterMultiplier * bonusMultiplier * 100) / 100;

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
    dailyData: { 
      steps: number; 
      clicks: number; 
      verified: boolean;
      streakDays?: number;
      circleOfTrustMembers?: number;
      connectedWallet?: boolean;
      onlineBonds?: number;
    }
  ): Promise<RewardCalculation> {
    return this.calculateReward(
      userId,
      dailyData.steps,
      dailyData.clicks,
      dailyData.verified,
      dailyData.streakDays || 0,
      dailyData.circleOfTrustMembers || 0,
      dailyData.connectedWallet || false,
      dailyData.onlineBonds || 0
    );
  }

  async calculateMiningReward(
    userId: string,
    miningSession: { 
      duration: number; 
      intensity: number; 
      verified: boolean;
      streakDays?: number;
      circleOfTrustMembers?: number;
      connectedWallet?: boolean;
      onlineBonds?: number;
    }
  ): Promise<RewardCalculation> {
    try {
      // Convert mining session to steps/clicks equivalent
      const steps = Math.floor(miningSession.duration * miningSession.intensity * 10);
      const clicks = Math.floor(miningSession.duration * 5);

      return this.calculateReward(
        userId,
        steps,
        clicks,
        miningSession.verified,
        miningSession.streakDays || 0,
        miningSession.circleOfTrustMembers || 0,
        miningSession.connectedWallet || false,
        miningSession.onlineBonds || 0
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

      // If not verified, reward should be zero
      if (!calculation.verified && calculation.finalReward > 0) {
        return false;
      }

      // If verified, base reward should include at least the online base rate
      if (calculation.verified && calculation.baseReward < this.defaultFactors.onlineBaseRate) {
        return false;
      }

      // Check if base reward calculation makes sense
      const expectedStepReward = Math.floor(calculation.steps / this.defaultFactors.stepsPerCoin) * 0.1;
      const expectedClickReward = Math.floor(calculation.clicks / this.defaultFactors.clicksPerCoin) * 0.01;
      const expectedBaseReward = calculation.verified ? 
        (this.defaultFactors.onlineBaseRate + expectedStepReward + expectedClickReward) : 0;
      
      if (Math.abs(calculation.baseReward - expectedBaseReward) > 0.01) {
        return false;
      }

      return true;
    } catch (error) {
      console.error('Failed to validate reward calculation:', error);
      return false;
    }
  }
} 