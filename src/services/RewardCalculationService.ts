import { Auth } from 'aws-amplify';
import DynamoDBService from '../../amplify/data/DynamoDBService';

export interface BaseRates {
  steps: number; // CO per step
  clicks: number; // CO per click  
  mine: number; // CO per daily mine
}

export interface Booster {
  circleOfTrust: number; // Multiplier based on trusted connections
  shares: number; // Multiplier based on social sharing
}

export interface Bonuses {
  bonds: number; // Additional bonus multiplier
  streak: number; // Daily streak bonus
}

export interface RewardCalculation {
  userId: string;
  timestamp: string;
  baseReward: {
    steps: number;
    clicks: number;
    mine: number;
    total: number;
  };
  boosterMultiplier: number;
  bonusMultiplier: number;
  finalReward: number;
  verified: boolean;
}

class RewardCalculationService {
  private static instance: RewardCalculationService;

  // Base rates configuration
  private readonly BASE_RATES: BaseRates = {
    steps: 0.0001, // 1 CO per 10,000 steps (bundled every 1000)
    clicks: 0.00001, // 1 CO per 100,000 clicks (bundled every 1000)
    mine: 10 // 10 CO per daily mine
  };

  private constructor() {}

  public static getInstance(): RewardCalculationService {
    if (!RewardCalculationService.instance) {
      RewardCalculationService.instance = new RewardCalculationService();
    }
    return RewardCalculationService.instance;
  }

  public async calculateDailyReward(
    userId: string,
    steps: number,
    clicks: number,
    mined: boolean
  ): Promise<RewardCalculation> {
    try {
      // Get user stats for booster calculation
      const userStats = await DynamoDBService.getUserStats(userId);
      
      // Calculate base rewards
      const baseReward = {
        steps: Math.floor(steps / 1000) * this.BASE_RATES.steps * 1000, // Bundled every 1000 steps
        clicks: Math.floor(clicks / 1000) * this.BASE_RATES.clicks * 1000, // Bundled every 1000 clicks
        mine: mined ? this.BASE_RATES.mine : 0,
        total: 0
      };
      baseReward.total = baseReward.steps + baseReward.clicks + baseReward.mine;

      // Calculate booster multiplier
      const booster = await this.calculateBooster(userId);
      const boosterMultiplier = booster.circleOfTrust * booster.shares;

      // Calculate bonus multiplier
      const bonuses = await this.calculateBonuses(userId, userStats?.dailyStreak || 0);
      const bonusMultiplier = bonuses.bonds * bonuses.streak;

      // Final reward calculation
      const finalReward = baseReward.total * boosterMultiplier * bonusMultiplier;

      const calculation: RewardCalculation = {
        userId,
        timestamp: new Date().toISOString(),
        baseReward,
        boosterMultiplier,
        bonusMultiplier,
        finalReward,
        verified: mined // Only verified if user mined (watched ad)
      };

      return calculation;
    } catch (error) {
      console.error('Error calculating daily reward:', error);
      throw error;
    }
  }

  private async calculateBooster(userId: string): Promise<Booster> {
    try {
      // TODO: Implement circle of trust calculation (capped at 7)
      // This would query user's connections and trust relationships
      const circleOfTrust = 1.0; // Base multiplier, max 7

      // TODO: Implement shares calculation
      // This would track user's social media sharing activity
      const shares = 1.0; // Base multiplier

      return {
        circleOfTrust,
        shares
      };
    } catch (error) {
      console.error('Error calculating booster:', error);
      return {
        circleOfTrust: 1.0,
        shares: 1.0
      };
    }
  }

  private async calculateBonuses(userId: string, dailyStreak: number): Promise<Bonuses> {
    try {
      // TODO: Implement bonds calculation
      // This would track user's bond purchases or commitments
      const bonds = 1.0; // Base multiplier

      // Streak bonus: +5% per day up to 100%
      const streak = Math.min(1 + (dailyStreak * 0.05), 2.0);

      return {
        bonds,
        streak
      };
    } catch (error) {
      console.error('Error calculating bonuses:', error);
      return {
        bonds: 1.0,
        streak: 1.0
      };
    }
  }

  public getBaseRates(): BaseRates {
    return { ...this.BASE_RATES };
  }
}

export default RewardCalculationService.getInstance(); 