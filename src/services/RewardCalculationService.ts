import { getCurrentUser } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

export interface RewardCalculation {
  userId: string;
  steps: number;
  clicks: number;
  verified: boolean;
  baseReward: number;
  boosterMultiplier: number;
  bonusMultiplier: number;
  finalReward: number;
  timestamp: string;
  // Detailed breakdown
  onlineReward: number;
  walkingReward: number;
  clickingReward: number;
  circleOfTrustMembers: number;
  bondsCount: number;
  streakDays: number;
  walletConnected: boolean;
}

export interface RewardFactors {
  // Base Rates
  onlineBaseRate: number;           // 10 CO for being online and verified
  walkingRatePer1000Steps: number;  // 0.1 CO per 1000 steps
  clickingRatePer1000Clicks: number; // 0.01 CO per 1000 clicks
  
  // Boosters
  circleOfTrustRequiredMembers: number; // 7 members required for 1x booster
  connectBooster: number;               // 1x for wallet connection
  
  // Bonuses
  maxBondsBonus: number;            // 100% bonus for 100 bonds online
  maxStreakBonus: number;           // 100% bonus for 100 day streak
  bondsPerPercent: number;          // 1% per bond online
  streakPerPercent: number;         // 1% per day streak
  
  // Click Rate Limiting
  maxClicksPerSecond: number;       // 1 CPS limit
}

const client = generateClient<Schema>();

export default class RewardCalculationService {
  private static instance: RewardCalculationService;
  private defaultFactors: RewardFactors = {
    // Base Rates (as specified)
    onlineBaseRate: 10,                    // 10 CO for being online and verified
    walkingRatePer1000Steps: 0.1,          // 0.1 CO per 1000 steps
    clickingRatePer1000Clicks: 0.01,       // 0.01 CO per 1000 clicks
    
    // Boosters
    circleOfTrustRequiredMembers: 7,       // 7 members required for 1x booster
    connectBooster: 1,                     // 1x for wallet connection
    
    // Bonuses
    maxBondsBonus: 100,                    // 100% bonus for 100 bonds online
    maxStreakBonus: 100,                   // 100% bonus for 100 day streak
    bondsPerPercent: 1,                    // 1% per bond online
    streakPerPercent: 1,                   // 1% per day streak
    
    // Click Rate Limiting
    maxClicksPerSecond: 1                  // 1 CPS limit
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

      // Get additional data needed for calculation
      const [circleOfTrustMembers, bondsCount, walletConnected] = await Promise.all([
        this.getCircleOfTrustMembers(userId),
        this.getBondsCount(userId),
        this.getWalletConnectionStatus(userId)
      ]);

      return this.calculateRewardWithFactors(
        userId, 
        steps, 
        clicks, 
        verified, 
        streakDays,
        circleOfTrustMembers,
        bondsCount,
        walletConnected
      );
    } catch (error) {
      console.error('Failed to calculate reward:', error);
      // Fallback to basic calculation if data fetch fails
      return this.calculateRewardWithFactors(
        userId, 
        steps, 
        clicks, 
        verified, 
        streakDays,
        0, // circleOfTrustMembers
        0, // bondsCount
        false // walletConnected
      );
    }
  }

  private calculateRewardWithFactors(
    userId: string,
    steps: number,
    clicks: number,
    verified: boolean = false,
    streakDays: number = 0,
    circleOfTrustMembers: number = 0,
    bondsCount: number = 0,
    walletConnected: boolean = false
  ): RewardCalculation {
    // Apply CPS (Clicks Per Second) limit to prevent abuse
    const maxClicksAllowed = this.calculateMaxClicksAllowed(clicks);
    const effectiveClicks = Math.min(clicks, maxClicksAllowed);

    // BASE RATES CALCULATION
    // Online: 10 CO (only if verified)
    const onlineReward = verified ? this.defaultFactors.onlineBaseRate : 0;
    
    // Walking: 0.1 CO per 1000 steps
    const walkingReward = Math.floor(steps / 1000) * this.defaultFactors.walkingRatePer1000Steps;
    
    // Clicking: 0.01 CO per 1000 clicks (with CPS limit applied)
    const clickingReward = Math.floor(effectiveClicks / 1000) * this.defaultFactors.clickingRatePer1000Clicks;
    
    const baseReward = onlineReward + walkingReward + clickingReward;

    // BOOSTERS CALCULATION
    let boosterMultiplier = 1.0;
    
    // Circle of Trust: 1x if 7 members online
    if (circleOfTrustMembers >= this.defaultFactors.circleOfTrustRequiredMembers) {
      boosterMultiplier += 1.0; // 1x booster
    }
    
    // Connect: 1x if wallet connected
    if (walletConnected) {
      boosterMultiplier += this.defaultFactors.connectBooster; // 1x booster
    }

    // BONUSES CALCULATION
    let bonusMultiplier = 1.0;
    
    // Bonds: 1% per bond online, max 100% for 100 bonds
    const bondsBonus = Math.min(bondsCount * this.defaultFactors.bondsPerPercent, this.defaultFactors.maxBondsBonus);
    bonusMultiplier += bondsBonus / 100; // Convert percentage to multiplier
    
    // Streak: 1% per day, max 100% for 100 days
    const streakBonus = Math.min(streakDays * this.defaultFactors.streakPerPercent, this.defaultFactors.maxStreakBonus);
    bonusMultiplier += streakBonus / 100; // Convert percentage to multiplier

    // FINAL CALCULATION: Base Rate × Boosters × Bonuses
    const finalReward = Math.floor(baseReward * boosterMultiplier * bonusMultiplier * 100) / 100;

    return {
      userId,
      steps,
      clicks: effectiveClicks, // Return effective clicks after CPS limit
      verified,
      baseReward,
      boosterMultiplier,
      bonusMultiplier,
      finalReward,
      timestamp: new Date().toISOString(),
      // Detailed breakdown
      onlineReward,
      walkingReward,
      clickingReward,
      circleOfTrustMembers,
      bondsCount,
      streakDays,
      walletConnected
    };
  }

  private calculateMaxClicksAllowed(totalClicks: number): number {
    // Calculate maximum clicks allowed based on 1 CPS limit
    // Assuming a 24-hour window (86400 seconds)
    const maxClicksPerDay = this.defaultFactors.maxClicksPerSecond * 86400;
    return Math.min(totalClicks, maxClicksPerDay);
  }

  private async getCircleOfTrustMembers(userId: string): Promise<number> {
    try {
      const { data: members } = await client.models.CircleOfTrustMember.list({
        filter: { userId: { eq: userId } }
      });
      
      // Count online members
      const onlineMembers = members.filter(member => member.isOnline).length;
      console.log(`Circle of Trust: ${onlineMembers}/${members.length} members online`);
      return onlineMembers;
    } catch (error) {
      console.error('Error fetching Circle of Trust members:', error);
      return 0;
    }
  }

  private async getBondsCount(userId: string): Promise<number> {
    try {
      const { data: bonds } = await client.models.Bond.list({
        filter: { userId: { eq: userId } }
      });
      
      // Count online bonds
      const onlineBonds = bonds.filter(bond => bond.isOnline).length;
      console.log(`Bonds: ${onlineBonds}/${bonds.length} bonds online`);
      return onlineBonds;
    } catch (error) {
      console.error('Error fetching bonds:', error);
      return 0;
    }
  }

  private async getWalletConnectionStatus(userId: string): Promise<boolean> {
    try {
      const { data: connections } = await client.models.WalletConnection.list({
        filter: { 
          userId: { eq: userId },
          isConnected: { eq: true } as any
        }
      });
      
      const isConnected = connections.length > 0;
      console.log(`Wallet connection status: ${isConnected}`);
      return isConnected;
    } catch (error) {
      console.error('Error fetching wallet connection status:', error);
      return false;
    }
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
      // For mining, we use the actual user activity data instead of converting duration
      // This ensures we use real steps and clicks from the user's daily activity
      const activityService = await import('./ActivityDataService');
      const activityData = await activityService.default.getInstance().getTodayActivityData();
      
      return this.calculateReward(
        userId,
        activityData.stepsCount,
        activityData.clicksCount,
        miningSession.verified
      );
    } catch (error) {
      console.error('Failed to calculate mining reward:', error);
      // Fallback to basic calculation
      return this.calculateReward(userId, 0, 0, miningSession.verified);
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
    Object.assign(this.defaultFactors, newFactors);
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

      if (calculation.boosterMultiplier < 1.0 || calculation.bonusMultiplier < 1.0) {
        return false;
      }

      // Check if base reward calculation is correct
      const expectedOnlineReward = calculation.verified ? this.defaultFactors.onlineBaseRate : 0;
      const expectedWalkingReward = Math.floor(calculation.steps / 1000) * this.defaultFactors.walkingRatePer1000Steps;
      const expectedClickingReward = Math.floor(calculation.clicks / 1000) * this.defaultFactors.clickingRatePer1000Clicks;
      const expectedBaseReward = expectedOnlineReward + expectedWalkingReward + expectedClickingReward;
      
      if (Math.abs(calculation.baseReward - expectedBaseReward) > 0.01) {
        console.warn('Base reward calculation mismatch:', {
          expected: expectedBaseReward,
          actual: calculation.baseReward,
          online: expectedOnlineReward,
          walking: expectedWalkingReward,
          clicking: expectedClickingReward
        });
        return false;
      }

      // Check if final reward calculation is correct
      const expectedFinalReward = Math.floor(calculation.baseReward * calculation.boosterMultiplier * calculation.bonusMultiplier * 100) / 100;
      if (Math.abs(calculation.finalReward - expectedFinalReward) > 0.01) {
        console.warn('Final reward calculation mismatch:', {
          expected: expectedFinalReward,
          actual: calculation.finalReward,
          base: calculation.baseReward,
          booster: calculation.boosterMultiplier,
          bonus: calculation.bonusMultiplier
        });
        return false;
      }

      return true;
    } catch (error) {
      console.error('Failed to validate reward calculation:', error);
      return false;
    }
  }
} 